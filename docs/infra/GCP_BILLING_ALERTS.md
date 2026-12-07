# GCP — alertas de custo (billing budgets)

> Projeto de produção/preview GCP: **`openhealth-503119`** (ver `scripts/setup-env.ps1`).  
> Billing account: **`01D669-5010DA-C81EE4`**.

## Objetivo

Receber e-mail quando gastos de infra (GCS, Compute, APIs de IA) ultrapassam limites mensais — antes de surpresa na fatura.

Na fase **pré-receita**, o teto mensal e o **auto-park** ao atingir 100% estão documentados em **[`GCP_BILLING_AUTO_PARK.md`](./GCP_BILLING_AUTO_PARK.md)** (budget → Pub/Sub → Function + hold de wake).

## Checklist no Console (≈15 min)

1. [Google Cloud Console](https://console.cloud.google.com/) → projeto **openhealth-503119**
2. **Billing** → **Budgets & alerts** → **Create budget**
3. Sugestão de budgets separados (ou um agregado com thresholds):

| Budget | Foco | Threshold sugerido |
|--------|------|-------------------|
| **Preview — teto mensal** | Projeto `openhealth-503119` | 50% / 90% e-mail; **100% atual + forecast → Pub/Sub** (auto-park) |
| **Storage** | Cloud Storage (documentos, laudos) | R$ fixo conforme uso esperado |
| **Vertex / Vision / Speech** | OCR e LLM pagos | Alinhar com `OCR_ALLOW_PAID` e uso real |

4. **Alert recipients** — e-mail do responsável técnico/financeiro (50% / 90%)
5. **Pub/Sub** — tópico `gcp-billing-auto-park` + Cloud Function (ver runbook auto-park)

Teto sugerido etapa atual: **`GCP_MONTHLY_CAP_BRL=110`** (parametrizável — Rafael ajusta conforme caixa).

## gcloud (alternativa CLI)

Script repo (dry-run primeiro):

```bash
npm run setup:gcp:billing-budget -- --dry-run
GCP_MONTHLY_CAP_BRL=110 npm run setup:gcp:billing-budget
```

Equivalente manual:

```bash
# Listar billing accounts
gcloud billing accounts list

# Exemplo: criar budget (ajuste BILLING_ACCOUNT e AMOUNT)
gcloud billing budgets create \
  --billing-account=01D669-5010DA-C81EE4 \
  --display-name="Ananeri preview — teto mensal" \
  --budget-amount=110BRL \
  --filter-projects=projects/openhealth-503119 \
  --threshold-rule=percent=0.5,basis=CURRENT_SPEND \
  --threshold-rule=percent=0.9,basis=CURRENT_SPEND \
  --threshold-rule=percent=1.0,basis=CURRENT_SPEND \
  --threshold-rule=percent=1.0,basis=FORECASTED_SPEND \
  --notifications-rule-pubsub-topic=projects/openhealth-503119/topics/gcp-billing-auto-park \
  --notifications-rule-schema-version=1.0
```

## Relação com o produto

| Controle | Onde |
|----------|------|
| Franquia OCR/manuscrito por conta | `handwriting_credit_accounts`, `OCR_ALLOW_PAID` |
| Telemetria de custo em eventos | `handwriting_credit_events` (provider, tier, `estimatedCostCents`) |
| Billing Stripe (receita) | `docs/BILLING.md` — separado de custo GCP |
| Auto-park + bloqueio wake | [`GCP_BILLING_AUTO_PARK.md`](./GCP_BILLING_AUTO_PARK.md) |

## Roadmap

Item `bill-gcp-infra` — budgets operacionais no GCP; automação de park no monorepo (`scripts/gcp-billing-*.mjs`, `infra/gcp/billing-auto-park/`).

Relacionado: `docs/GO_LIVE_TECHNICAL_READINESS.md`, `docs/legal/FISCAL_NFSE.md`.