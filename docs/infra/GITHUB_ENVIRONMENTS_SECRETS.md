# GitHub Environments — secrets e variáveis

> **Última atualização:** 2026-12-05  
> Matriz para configurar **Settings → Environments** quando houver hosts cloud.  
> Local hoje: `.env` (integração) + `.env.preview` (preview paralelo) — ver `npm run setup:ops-preview`.

## Environments

| Environment | Uso | Workflow |
|-------------|-----|----------|
| *(repository)* | Supabase Management API (redirect URLs túnel) | `supabase-patch-tunnel.yml` (secret repo `SUPABASE_ACCESS_TOKEN`) |
| `staging` | Host staging legado (opcional) | `staging.yml` |
| `preview` | Ambiente 2 estável (Rafael) | `promote-preview.yml` |
| `integration` | Host integração futuro (opcional) | — |
| `production` | Go-live | `deploy-prod.yml` (futuro) |

**Isolamento obrigatório:** `DATABASE_URL`, `CRYPTO_KEY`, `OPS_METRICS_KEY`, `OPS_ALERT_WEBHOOK_URL` — **nunca** reutilizar entre camadas.

## Repository secret (Actions) — opcional

| Secret | Obrigatório | Uso |
|--------|-------------|-----|
| `SUPABASE_ACCESS_TOKEN` | Não | Personal Access Token ([Supabase account tokens](https://supabase.com/dashboard/account/tokens)). Workflow **`supabase-patch-tunnel.yml`** (`workflow_dispatch`): executa `npm run supabase:patch-tunnel` com input `tunnel_origin` (default túnel Cloudflare ativo). **Sem este secret o workflow falha no gate** — não há PATCH automático em push. Cadastrar em **Settings → Secrets and variables → Actions** (escopo repositório, não Environment). |

Disparo manual: Actions → *Supabase — patch tunnel redirect URLs* → Run workflow. Opcional `set_site_url` só para teste OAuth no celular (reverter com patch LAN local).

## Secrets comuns (preview / staging / prod)

| Secret | Preview | Integração local | Produção |
|--------|---------|------------------|----------|
| `DATABASE_URL` | PG dedicado preview | `aiyracare` | PG prod |
| `CRYPTO_KEY` | 64 hex único | dev key | prod key |
| `SUPABASE_URL` | projeto staging | dev | prod |
| `SUPABASE_SERVICE_ROLE` | staging | dev | prod |
| `STRIPE_SECRET_KEY` | test | test | live |
| `STRIPE_WEBHOOK_SECRET` | test endpoint | test | live |
| `API_PUBLIC_URL` | `https://preview...` ou `http://127.0.0.1:3020` | `http://127.0.0.1:3010` | `https://api...` |
| `WEB_PUBLIC_URL` | URL Cloud Run web preview (ex. `https://…-web-….run.app`) — **obrigatório** para `deploy_gcp` (ops console sonda web + header CH) | `http://127.0.0.1:5173` | `https://…` |
| `OPS_METRICS_KEY` | preview-only | integration-only | prod-only |
| `OPS_ALERT_WEBHOOK_URL` | ntfy `ananeri-preview` | local `:3012` ou off | ntfy prod |
| `OPS_ALERT_DASHBOARD_URL` | console preview | `:3013` | ops prod URL |

### GCP Preview (Environment `preview`)

| Secret / Variable | Uso |
|-------------------|-----|
| `GCP_SA_KEY` | JSON service account — Cloud Run + Artifact Registry deploy |
| `GCP_PROJECT_ID` | Variable — ex. `openhealth-503119` |
| `GCP_REGION` | Variable — ex. `us-central1` |
| `GCP_ARTIFACT_REGISTRY` | Variable — ex. `ananeri-preview` |
| `VITE_SUPABASE_ANON_KEY` | Build imagem web no deploy GCP |

| `GCP_SCHEDULER_SA_EMAIL` | Variable — SA para Cloud Scheduler invocar Run Jobs |
| `GCP_CLOUDSQL_INSTANCE` | Variable (opcional) no Environment `preview` — `project:region:instance`; alias `CLOUDSQL_CONNECTION_NAME`. Passa `--add-cloudsql-instances` no deploy GCP da API e do ops (não na web). |
| `DATABASE_URL` (socket) | Secret — com Cloud SQL: usar host unix no formato documentado em `scripts/gcp-preview-deploy.mjs` (`host=/cloudsql/...` com o mesmo connection name). |

Workflow `promote-preview.yml` — `deploy_gcp=true` (API/web/ops) · `deploy_worker=true` (jobs).

**GCP ops console:** `scripts/gcp-preview-deploy.mjs` injeta no serviço ops `API_PUBLIC_URL`, `WEB_PUBLIC_URL`, `NEO4J_SYNC_ENABLED=0` e `OPS_STACK_CONTROL_ENABLED=0` (probes e alertas infra sem localhost). Após criar o serviço web, grave `WEB_PUBLIC_URL` no Environment `preview` (NotebookRafael: `gh secret set WEB_PUBLIC_URL --env preview`); não commitar URLs no repositório.

```powershell
npm run provision:preview:gcp -- --dry-run
npm run deploy:preview:gcp -- --dry-run --tag local
```

## Variáveis (não secretas) — preview host

Configurar no host ou como Environment variables no GitHub:

| Variável | Preview host | Integração |
|----------|--------------|------------|
| `DEPLOYMENT_TIER` | `preview` | `integration` |
| `CONNECT_WORKER_EXTERNAL` | `1` | `0` ou `1` |
| `OPS_WORKER_MONITOR` | `1` | `0` |
| `OPS_ALERTS_DISPATCH_MODE` | `human_required` | `human_required` |
| `OPS_ALERTS_MIN_SEVERITY` | `critical` | `critical` |
| `OPS_ALERTS_INTERVAL_MS` | `900000` (worker) | `0` na API |
| `COMPLIANCE_GATE_ENABLED` | `0` ou `1` | `0` local |

## Setup scripts por camada

```powershell
# Integração (Ambiente 1)
npm run setup:ops-alerts
# DEPLOYMENT_TIER=integration no .env

# Preview (Ambiente 2)
npm run setup:ops-preview
# DEPLOYMENT_TIER=preview no .env

# Produção (só quando host prod existir)
npm run setup:ops-prod
# DEPLOYMENT_TIER=production
```

Validar alinhamento: `npm run validate:env-tier` (integração) · `npm run validate:env-tier -- --preview` · `npm run validate:ops-dual-keys`

## Post-deploy preview

Local ou CI após deploy:

```powershell
npm run preview:post-deploy
# Host cloud após migrate: SKIP_SEED=1 npm run preview:post-deploy
```

Workflow `promote-preview.yml` — job `post-deploy` quando secrets `API_PUBLIC_URL` + `DATABASE_URL` existem no Environment `preview` e input `run_post_deploy=true`.

## Portas locais paralelas

| Serviço | Integração | Preview local |
|---------|------------|---------------|
| API | 3010 | 3020 |
| Web | 5173 | 5174 |
| Ops console | 3013 | 3023 |
| Notifier | 3012 | 3022 |

Ver [`OPS_TWO_ENV_SETUP.md`](./OPS_TWO_ENV_SETUP.md), [`ENV_PREVIEW.md`](./ENV_PREVIEW.md).

## Checklist novo Environment `preview`

1. Criar Environment `preview` no GitHub (required reviewers opcional).
2. Adicionar secrets da tabela acima.
3. Configurar host: Node 22 + PostgreSQL dedicado.
4. Rodar migrations no host (`apply-all-migrations.mjs`).
5. Primeiro deploy via `promote-preview.yml` (workflow_dispatch).
6. `SKIP_SEED=1 npm run preview:post-deploy` no host ou job CI `post-deploy`.
7. Subir `connect-worker` com `OPS_ALERTS_INTERVAL_MS=900000`.
8. Smoke manual web preview.

Ver [`DEPLOY_PREVIEW.md`](./DEPLOY_PREVIEW.md).
