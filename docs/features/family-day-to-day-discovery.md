# Discovery UI — dia a dia da família

| Campo | Valor |
|-------|--------|
| **ID** | `family-day-to-day-discovery` |
| **Épico** | `family-day-to-day` |
| **Status** | `done` |
| **Categoria** | negócio |
| **Prioridade** | P1 |

## Resumo

Card **Dia a dia da família** no dashboard (Início) onboarding quando **não há perfis**; com perfis, os três fluxos do discovery [`day-to-day-clinician-access.md`](../discovery/day-to-day-clinician-access.md) ficam no **FAB** PWA (`AppMobileCaptureFabStack`). Dismissível por conta (`dismissedHints`).

## Comportamento (usuário)

1. **Família vazia:** guia no corpo até fechar (×); CTAs levam a novo perfil ou sheets quando aplicável.
2. **Com perfis (PWA compact):** FAB (+) — **Registrar agora**, **Ver hoje** (rola até `WalletTodayPanel` se visível), **Preparar consulta**.
3. Bloco **Hoje** no corpo só aparece quando há ≥1 item hoje na lente Ava; sem chips de pessoa (grade abaixo cobre contexto). Galeria `/design/home` não monta o bloco.

## Superfície técnica

| Tipo | Referência |
|------|------------|
| UI | `DayToDayDiscoveryHub.tsx`, `DashboardDayToDaySection.tsx`, `dashboard.tsx` |
| Layout | Início: grade `auto-fit` / `minmax(min(100%, 280px), 1fr)` — hub + **Hoje** lado a lado só quando couber (~≥576px úteis); PWA compacto empilha verticalmente (`dashboard-day-to-day-section.css`) |
| Persistência | `dismissed-hints.ts` — id `day-to-day-discovery-hub` |
| Bus | `quick-capture-bus`, `clinical-export-bus`, `patient-create-bus` |

## QA

- Suite: [`family-day-to-day-discovery`](../testing/suites/family-day-to-day-discovery.md)
- Comando: `npm run qa:run -- --suite family-day-to-day-discovery`

## Relacionado

- D1–D5 do épico (`patient-clinical-export`, `family-quick-capture`, `family-day-timeline`)
