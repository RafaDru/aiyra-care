# GCP — auto-park por teto de gasto (pré-receita)

> Projeto: **`openhealth-503119`** · Billing account: **`01D669-5010DA-C81EE4`** (ver `docs/HISTORICO.md`).

## Objetivo

Na etapa **pré-receita**, quando o gasto mensal do projeto atinge o **teto** (`GCP_MONTHLY_CAP_BRL`, padrão **R$ 110**), **interromper tudo** no Preview GCP (mesma lógica do park manual) e **bloquear wake** até segunda ordem do Rafael.

## O que o GCP faz sozinho (e o que não faz)

| Recurso | Comportamento |
|---------|----------------|
| **Billing Budget** | Alerta por e-mail e/ou **Pub/Sub** nos thresholds — **não** desliga Cloud Run, SQL nem Scheduler. |
| **Pub/Sub + Cloud Function** | Automatização que nós provisionamos — executa park + flag de hold. |
| **GitHub Actions fallback** | Cron diário com Billing/Monitoring — disparo de park se métrica ultrapassar o teto. |

## Arquitetura recomendada

```mermaid
flowchart LR
  subgraph gcp [GCP]
    B[Budget filtrado ao projeto]
    PS[Pub/Sub gcp-billing-auto-park]
    CF[Cloud Function Gen2 billingAutoPark]
    SM[Secret gcp_preview_spend_hold=1]
    B -->|100% atual ou forecast| PS --> CF
    CF --> SM
    CF --> Park[Park inline APIs ou GitHub dispatch]
  end
  subgraph gh [GitHub]
    W[gcp-preview-park.yml]
    Hold[var GCP_PREVIEW_SPEND_HOLD=true]
    Wake[gcp-preview-wake.yml bloqueado]
    Park --> W
    CF --> Hold
    Hold --> Wake
  end
```

1. **Budget** filtrado a `projects/openhealth-503119`, valor `GCP_MONTHLY_CAP_BRL` em BRL.
2. **Thresholds**
   - **50%** — e-mail (destinatários no Console / monitoring channels).
   - **90%** — e-mail.
   - **100%** gasto **atual** ou **forecast** → notificação Pub/Sub → **AUTO-PARK**.
3. **Cloud Function** (SA recomendada: ops do projeto, ex. conta usada em deploy preview / `ananeri-ops` se existir) com papéis mínimos: Cloud Run admin (delete), Cloud SQL admin, Cloud Scheduler admin, Secret Manager admin, `roles/pubsub.subscriber` no tópico.
4. A função:
   - grava **`gcp_preview_spend_hold=1`** no Secret Manager;
   - executa park (Scheduler pause, delete Run preview, SQL stop) — espelha `scripts/gcp-preview-park.mjs`;
   - opcional: `repository_dispatch` → workflow **GCP Preview — Park** (se `GITHUB_DISPATCH_TOKEN` na função).
5. **Wake bloqueado** enquanto `GCP_PREVIEW_SPEND_HOLD=true` no Environment `preview` (ver abaixo).

Documento resumido para Rafael (Project store Cursor): `docs/gcp-billing-cap-auto-park-2026-12-06.md`.

## Provisionamento (uma vez)

### 0. IAM + APIs (owner, uma vez — AC-185 / AC-186)

Workflow **GCP Billing — budget + auto-park provision** autentica com `secrets.GCP_SA_KEY` → SA **`github-preview-deploy@openhealth-503119.iam.gserviceaccount.com`**. Antes do primeiro apply real, um principal **owner** (Console ou `gcloud auth login` no notebook) executa:

```bash
node scripts/gcp-preview-billing-iam-bootstrap.mjs --dry-run
node scripts/gcp-preview-billing-iam-bootstrap.mjs --apply
```

| Escopo | Papel (preview deploy SA) | Uso |
|--------|---------------------------|-----|
| Projeto `openhealth-503119` | `roles/pubsub.admin` | Tópico `gcp-billing-auto-park` + IAM publisher p/ SA de billing |
| | `roles/cloudfunctions.admin` | Deploy Gen2 `billingAutoPark` |
| | `roles/run.admin` | Backend Gen2 (Cloud Run) |
| | `roles/eventarc.admin` | Trigger Pub/Sub → função |
| | `roles/iam.serviceAccountUser` | Rodar função como runtime SA |
| | `roles/storage.objectAdmin` | Upload fonte / build |
| | `roles/serviceusage.serviceUsageConsumer` | Consumir APIs habilitadas |
| | `roles/resourcemanager.projectViewer` | `gcloud projects describe` (fallback; número fixo em `preview.defaults.json`) |
| Billing `01D669-5010DA-C81EE4` | `roles/billing.costsManager` | `gcloud billing budgets create` |
| | `roles/billing.viewer` | Fallback cron `gcp-billing-check.yml` |

APIs habilitadas no projeto (script): Cloud Resource Manager, Cloud Billing, Pub/Sub, Cloud Functions, Cloud Build, Eventarc, Cloud Run.

**Não** rodar o bootstrap com JSON da preview SA — precisa de `serviceusage.serviceUsageAdmin` + `resourcemanager.projectIamAdmin` + IAM na billing account.

### 1. Budget + Pub/Sub (CLI ou GitHub Actions)

**Actions (recomendado sem gcloud local):** workflow **GCP Billing — budget + auto-park provision** (`.github/workflows/gcp-billing-budget-setup.yml`) — Environment `preview` (`secrets.GCP_SA_KEY`). Agents sem `gh workflow run`: commit em `docs/infra/gcp-billing-provision-trigger.json` (`dry_run`, `deploy_function`, `monthly_cap_brl`) ou `repository_dispatch` tipo `gcp-billing-provision-request` com o mesmo `client_payload`. Rodar primeiro com `dry_run=true`, depois `dry_run=false` + `deploy_function=true`. Espelho do park: `docs/infra/gcp-park-trigger.json` + `gcp-preview-park.yml`.

```bash
cd /caminho/aiyra-care
GCP_MONTHLY_CAP_BRL=110 node scripts/gcp-billing-budget-setup.mjs --dry-run
# sem --dry-run: requer gcloud com billing.budgetsAdmin
GCP_MONTHLY_CAP_BRL=110 node scripts/gcp-billing-budget-setup.mjs
```

No Console, confira **e-mails** nos thresholds 50% / 90% (o CLI cria regras; destinatários podem precisar do passo manual em Billing → Budget).

### 2. Cloud Function Gen2

```bash
cd infra/gcp/billing-auto-park
npm ci
gcloud functions deploy billingAutoPark \
  --gen2 \
  --runtime=nodejs22 \
  --region=us-central1 \
  --source=. \
  --entry-point=billingAutoPark \
  --trigger-topic=gcp-billing-auto-park \
  --service-account=SA_OPS@openhealth-503119.iam.gserviceaccount.com \
  --set-env-vars="GCP_PROJECT_ID=openhealth-503119,GCP_REGION=us-central1,GCP_CLOUDSQL_INSTANCE=openhealth-503119:us-central1:ananeri-preview-pg,GITHUB_REPOSITORY=RafaDru/aiyra-care"
# GITHUB_DISPATCH_TOKEN: configure como secret da função se usar dispatch
```

Código: `infra/gcp/billing-auto-park/index.mjs`.

### 3. Flag de hold no GitHub (manual após auto-park)

Após o primeiro auto-park, agents ou Rafael definem no Environment **`preview`**:

| Nome | Valor |
|------|--------|
| `GCP_PREVIEW_SPEND_HOLD` | `true` |

```bash
gh variable set GCP_PREVIEW_SPEND_HOLD --env preview --body true
```

Para **liberar wake** (segunda ordem): `false` ou remover a variável; opcionalmente zerar secret `gcp_preview_spend_hold` no GCP.

O workflow **GCP Preview — Wake** falha no início se `GCP_PREVIEW_SPEND_HOLD=true` (exceto `--dry-run` nos inputs).

### 4. Fallback GitHub (cron)

Workflow `.github/workflows/gcp-billing-check.yml` — diário, usa `scripts/gcp-billing-check-spend.mjs`.

Secrets no Environment `preview`:

| Secret | Uso |
|--------|-----|
| `GCP_SA_KEY` | Auth GCP (já usado no park/wake) |
| `GITHUB_DISPATCH_TOKEN` | PAT com `repo` + permissão dispatch (opcional) |

Variáveis: `GCP_PROJECT_ID`, `GCP_MONTHLY_CAP_BRL` (opcional, default 110).

A SA precisa de **`roles/billing.viewer`** na billing account (fallback) e permissões de leitura Monitoring para `billing/billed_cost`.

## Custo residual após park

| Recurso | Após park |
|---------|-----------|
| Cloud Run preview | Serviços removidos — sem custo de instância |
| Cloud SQL | **Parada** — ainda há **armazenamento** e backups |
| GCS (documentos) | **Não** é apagado — storage continua |
| Artifact Registry | Imagens mantidas — storage mínimo |
| VPC connector | Se existir, custo baixo persistente |

## Parâmetros

| Variável | Default | Descrição |
|----------|---------|-----------|
| `GCP_MONTHLY_CAP_BRL` | `110` | Teto mensal etapa pré-receita (Rafael pode ajustar) |
| `GCP_BILLING_ACCOUNT_ID` | `01D669-5010DA-C81EE4` | Conta de faturamento |
| `GCP_PREVIEW_SPEND_HOLD` | (GitHub var) | Bloqueia wake quando `true` |

## Relacionados

- Park manual: `scripts/gcp-preview-park.mjs`, workflow `gcp-preview-park.yml`
- Wake: `gcp-preview-wake.yml`
- Alertas (sem auto-park): [`GCP_BILLING_ALERTS.md`](./GCP_BILLING_ALERTS.md)
- Runbook preview: [`GCP_PREVIEW_RUNBOOK.md`](./GCP_PREVIEW_RUNBOOK.md)