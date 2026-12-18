# Validação visual PWA / Web (Ananeri)

| Campo | Valor |
|-------|--------|
| **Decisão** | 2026-11-26 — operador solo **não** edita Figma; validação em **Canvas** antes do código |
| **Tier** | 1 — shell mobile |

## Revisão anotada (Rafael) — DEV

Use o [Frontend AI Review Kit](./FRONTEND_AI_REVIEW_KIT.md): `?revisao=1` no `vite dev`, com foco em shell compacto PWA e rotas `/design/*` quando disponíveis.

## Onde validar (Canvas)

**Canal oficial:** [Ananeri PWA — design system playground](https://cursor.com/canvas/store-1b70afcc-bd73-4856-b0a0-08659a158546/5ced97c4-0aad-4d7b-8b79-798357008230) (Cursor Canvas, componentizado 390px).

Store (espelho): `docs/ananeri-pwa-design-playground.md` no Agent Store do projeto.

Espelha CSS em:

- `packages/web/src/styles/app-layout-mobile.css`
- `packages/web/src/components/patient/patient-detail-nav.css`
- Componentes `AppLayout`, `PatientCompactMacroSections`, `PatientCompactSubTabs`

## Ritual (propor → confirmar → codificar)

1. **Propor** — Rafael descreve ajuste no chat ou altera controles do Canvas (S0–S3, trilho, Neri).
2. **Confirmar** — agente atualiza o Canvas + screenshot mental / valores de token na conversa.
3. **Codificar** — PR com diff mínimo; `npm run qa:run -- --suite pwa-mobile-shell` ou `pwa-mobile-patient-ux` quando tocar fluxo.
4. **Preview** — promote lote só para aceite final no celular (não para iteração estética fina).

## Figma

Arquivo Paciente (`dzbV8pL5bSnyUtMHh8Fzf2`) permanece como **arquivo histórico** (B+ `30-2`, fidel `23-86`). **Não** é fonte de verdade nem bloqueia entrega. Desconectar conta/MCP Figma no Cursor é opcional.

## Galeria dev (`VITE_DESIGN_ROUTES`)

Rotas **somente dev/preview** (mesmos `.tsx` de produção + fixtures, sem auth/API). Frame 390px via `design-preview-frame.css`.

| Rota | Espelha | Bottom nav ativo |
|------|---------|------------------|
| `/design` | Índice | — |
| `/design/home` | `/` Dashboard | Início |
| `/design/family` | `/family` | Família |
| `/design/emergency` | `/emergency` | Emergência |
| `/design/integrations` | `/integrations` | (nenhum) |
| `/design/services` | Sheet Serviços | Serviços |
| `/design/patient-chrome` | PAT L1 | Como PAT |
| `/design/patient-chrome-compare` | Dual PAT | Como PAT |
| `/design/neri-chat` | Chat Neri | (fora do `AppLayout`) |

Gate: `packages/web/src/lib/design-preview-env.ts` — `VITE_DESIGN_ROUTES=1` em preview build; dev local liga por padrão salvo `=0`.

**Segurança (preview):** em rotas `/design/*`, o cliente bloqueia mutações na API (`design-preview-guard.ts` — inclui `api.request` e `avaChatWithActivityStream`; POST/PUT/PATCH/DELETE, exceto `/telemetry/`). Neri no drawer usa modo fixture sempre que `DesignPreviewMode` (mesmo logado). Lente Ava global na galeria usa só pacientes fixture.

**Notebook (Cursor IDE aberto):** o IDE pode escutar `127.0.0.1:5173` e deixar `http://localhost:5173` vazio (`ERR_EMPTY_RESPONSE`) enquanto o Vite responde na LAN (`vite --host 0.0.0.0`). Use `http://<LAN-IP>:5173/design` ou deixe `scripts/up.ps1` migrar para **5175** / abrir a URL LAN automaticamente.

Ritual de validação L0: `docs/design-gallery-r6-first-test-2026-12-09.md` (Agent Store do projeto).

Fase roadmap **R6** · não substitui polish L0 em prod (**R3**).

## Ampliar o playground

Novos blocos no Canvas: pedir ao agente «adicionar ao playground» com referência ao componente React ou token. Um `.canvas.tsx` por onda (shell, perfil, auth) evita arquivo gigante.

## Outros checks

- Suíte Playwright `pwa-mobile-shell` — comportamento do shell instalável.
- Feature [`beta-pwa-mobile-shell`](../features/beta-pwa-mobile-shell.md) — critérios de aceite do canal PWA.