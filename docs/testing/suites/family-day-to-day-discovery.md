# Suite — `family-day-to-day-discovery`

| Campo | Valor |
|-------|--------|
| **ID** | `family-day-to-day-discovery` |
| **Feature** | [`family-day-to-day-discovery`](../../features/family-day-to-day-discovery.md) |
| **Lane** | `business-full` |
| **Fixture** | `core-demo` |
| **parallelSafe** | `true` |
| **Automação** | `done` |

## Pré-requisitos

- [ ] API e web em execução
- [ ] Conta QA E2E com compliance aceito; **≥1 perfil** (FAB no dashboard)
- [ ] Shell PWA compact (E2E `emulateCompactAppShell`)

## Passos

| # | Ação | Resultado esperado | ✅/❌ |
|---|------|-------------------|-------|
| 1 | Login → dashboard `/` (compact) | FAB `app-mobile-fab-stack` visível; hub **não** visível com perfis | |
| 2 | Abrir FAB → **Registrar agora** | Drawer «Registro rápido» abre | |
| 3 | Fechar; FAB → **Preparar consulta** | Modal «Levar na consulta» abre | |
| 4 | Conta sem perfis (opcional) | Hub `day-to-day-discovery-hub` no corpo; dismiss (×) persiste | |
| 5 | Dark mode (`aiyracare-dark-mode=1`) | Hub vazio legível **ou** FAB visível em home com perfis (P0-8) | |