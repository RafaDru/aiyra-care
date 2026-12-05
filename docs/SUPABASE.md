# Supabase — Ananeri

Projeto cloud existente: **lyljosprzmtapkocmxxa**

- Dashboard: https://supabase.com/dashboard/project/lyljosprzmtapkocmxxa
- Auth → URL Configuration: `http://localhost:5173` em Site URL e Redirect URLs
- Auth → Providers: habilitar Google (OAuth) e Email

## Variáveis (máquina do Rafael)

```powershell
# User env (já configuradas)
$env:SUPABASE_OPENHEALTH_FRONTEND_KEY
$env:SUPABASE_OPENHEALTH_SERVICE_ROLE_KEY
$env:SUPABASE_OPENHEALTH_DB_PASSWORD

# Gerar .env do monorepo
powershell -File scripts/setup-env.ps1 -Cloud
```

## Aplicar migration no Postgres cloud

```powershell
node scripts/apply-sql.mjs database/relational/018_app_accounts.sql --cloud
```

## CLI (criar novos projetos)

Requer token pessoal (não service role):

```powershell
supabase login
supabase projects list
```

OpenCode MCP já aponta ao projeto: `~/.config/opencode/opencode.json` → `project_ref=lyljosprzmtapkocmxxa`

## Google OAuth

1. **Supabase Dashboard** → [Authentication → Providers → Google](https://supabase.com/dashboard/project/lyljosprzmtapkocmxxa/auth/providers)
   - Ativar **Google**
   - Preencher **Client ID** e **Client Secret** (não basta salvar vazio)
2. **Google Cloud Console** → APIs & Services → Credentials → OAuth client (Web)
   - Authorized redirect URI: `https://lyljosprzmtapkocmxxa.supabase.co/auth/v1/callback`
3. **Supabase** → Authentication → URL Configuration
   - Site URL: `http://localhost:5173` (dev)
   - Redirect URLs (web): `http://localhost:5173/**`, `http://127.0.0.1:5173/**`
   - Redirect URLs (**mobile / Expo Go** — obrigatório para Google OAuth no app):
     - `exp://**` (LAN / tunnel do Metro)
     - `aiyracare://**` e `aiyracare://auth/callback` (dev build / deep link)
   - LAN dev: `http://<IP-LAN>:5173/**` e `http://<IP-LAN>:5173/mobile-oauth-return`
   - Sem allow list **e** sem `redirectTo` LAN no app, o Supabase ignora o mobile e cai no **Site URL** (`localhost:5173` no celular).
   - **Site URL** no projeto cloud deve ser **LAN** no teste físico (`http://<IP>:5173`), não `localhost` — senão o celular abre `localhost:5173` no fallback. Script: `node scripts/patch-supabase-auth-redirect-urls.mjs` (atualiza `site_url` + allow list).
   - App Expo Go: padrão **bridge** `http://<LAN>:5173/mobile-oauth-return` (Custom Tabs). A página repassa hash/query para `exp://<LAN>:8081/--/auth/callback` (Expo Go). `exp://` direto com `EXPO_PUBLIC_OAUTH_USE_EXP_REDIRECT=1`. `VITE_MOBILE_LAN_IP` no `.env` raiz se o celular cair em `localhost:5173` na bridge.
   - Script LAN (com PAT): `SUPABASE_ACCESS_TOKEN=sbp_... npm run supabase:patch-lan`
   - **Preview Cloudflare** (merge allow list; `site_url` intact):  
     `ANANERI_PREVIEW_TUNNEL_ORIGIN=https://<subdomain>.trycloudflare.com npm run supabase:patch-tunnel`  
     Login OAuth no celular pelo túnel (temporário): acrescentar `ANANERI_PREVIEW_SET_SITE_URL=1` — repatch LAN depois para não manter fallback no host do túnel.
   - **Google Cloud** (OAuth Web client): adicionar **Authorized JavaScript origins** `https://<subdomain>.trycloudflare.com` (manual no GCP; redirect URI continua `https://lyljosprzmtapkocmxxa.supabase.co/auth/v1/callback`).

### Erro: `Unsupported provider: provider is not enabled`

O provedor Google está **desligado** (ou sem credenciais) no projeto Supabase cloud. O frontend está correto; a correção é só no dashboard:

1. Abrir Providers → Google → **Enable**
2. Colar Client ID/Secret do Google Cloud
3. Salvar e tentar login novamente

Variáveis `GOOGLE_OAUTH_CLIENT_ID` / `GOOGLE_OAUTH_CLIENT_SECRET` no `.env` servem para **Supabase local** (`supabase/config.toml`), não substituem a configuração do projeto cloud.

## Microsoft (Azure) OAuth

1. **Azure Portal** → Microsoft Entra ID → App registrations → app **Ananeri**
   - Redirect URI (Web): `https://lyljosprzmtapkocmxxa.supabase.co/auth/v1/callback`
2. **Supabase Dashboard** → [Authentication → Providers → Azure](https://supabase.com/dashboard/project/lyljosprzmtapkocmxxa/auth/providers)
   - Ativar **Azure**, Client ID + Secret da Azure
   - Tenant URL: vazio ou `https://login.microsoftonline.com/common` (trabalho + pessoal)
3. Frontend: `signInWithOAuth({ provider: 'azure', options: { scopes: 'email' } })`

**Agenda Outlook (sync calendário):** no mesmo app Azure, adicione também o redirect da **API** (não é o do Supabase):

`http://localhost:3010/calendar/microsoft/oauth/callback` (local; Azure **não** aceita `http://127.0.0.1` na plataforma Web) — ver `MICROSOFT_CALENDAR_*` no `.env.example`.

### Erro: provider Azure não habilitado

Igual ao Google — ativar e salvar credenciais no dashboard cloud (não só no `.env` local).

## Controle de acesso na API (sessão)

Com `SUPABASE_URL` e `SUPABASE_SERVICE_ROLE` no `.env` da API, **todas** as rotas (exceto `/health`, `/health/db` e `/auth/*`) exigem `Authorization: Bearer <access_token>` do Supabase.

Fluxo:

1. O hook global valida o JWT e sincroniza `app_accounts` (`auth_subject` = `user.id` do Supabase).
2. A API carrega `allowedPatientIds` = união de `patient_memberships` + pacientes com `owner_account_id`.
3. Controllers usam `assertPatientAccess` / `guardPatientEntity` — o `patientId` vem do recurso ou do body, mas **só é aceito se estiver em `allowedPatientIds` da sessão** (nunca confiar em `accountId` enviado pelo cliente).

Pacientes legados (ex.: Luís/Bruno) sem membership nem `owner_account_id` **não aparecem** até vincular:

```sql
-- Substituir :account_id pelo id em app_accounts do usuário logado
INSERT INTO patient_memberships (account_id, patient_id, role)
SELECT :account_id, id, 'guardian' FROM patients
ON CONFLICT (account_id, patient_id) DO NOTHING;
```

Sem as variáveis Supabase na API, o enforcement fica desligado (dev local aberto).

## RLS / PostgREST

O Postgres do projeto Supabase (`lyljosprzmtapkocmxxa`) expõe o schema `public` via **PostgREST** (roles `anon` e `authenticated`). Dados clínicos e vínculos de conta **não** devem ser lidos pelo cliente Supabase JS: web e mobile usam a **API** (`Authorization: Bearer` + rotas Fastify); a API conecta com `DATABASE_URL` (role `postgres` / pool direto) e valida escopo com `patient_memberships`, `owner_account_id` e guards na aplicação.

**Migration `080_clinical_tables_rls.sql`** (aplicar no cloud pelo Rafael):

- `ENABLE ROW LEVEL SECURITY` em: `patients`, `medical_records`, `diagnoses`, `medications`, `vaccines`, `allergies`, `exams`, `growth_records`, `documents`, e em `app_accounts` / `patient_memberships` **quando existirem** (`to_regclass` — cloud parcial sem 018 não falha).
- **Sem policies** para `anon` / `authenticated` → negação por padrão no PostgREST.
- `REVOKE ALL` dessas tabelas para `anon` e `authenticated` quando esses roles existem (Supabase); em PG vanilla (CI) só habilita RLS.
- **Não** altera o caminho da API: conexão direta e `service_role` no Auth/admin continuam fora do PostgREST clínico.

Aplicar local:

```powershell
node packages/api/scripts/apply-migration-080.mjs
```

Cloud (mesmo padrão das outras migrations):

```powershell
node scripts/apply-sql.mjs database/relational/080_clinical_tables_rls.sql --cloud
```

Se no futuro algum fluxo precisar de `supabase.from()` em tabela clínica, criar policy explícita (ex.: `patient_id` ∈ membership do `auth.uid()`) — hoje não há esse uso no monorepo.
