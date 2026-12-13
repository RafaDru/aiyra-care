# Neri — illness watch (timers proativos)

| Campo | Valor |
|-------|--------|
| **ID** | `illness-watch-neri-timers` |
| **Épico** | `agentes` / apoio familiar |
| **Tier** | 1 |
| **Status** | `planned` |
| **Categoria** | negócio |
| **Prioridade** | P1 |
| **Task** | AC-190 |

## Resumo

Modo **acompanhamento de episódio** (febre, gripe, ciclo antitérmico): a Neri agenda **nudges** determinísticos (reaferir temperatura, check-in, janela de dose conforme bula) em vez de depender só do cuidador lembrar. Piloto validado no episódio Bruno (dez/2026); backend e entrega UI seguem backlog versionado.

## Objetivo de negócio

- Reduzir ansiedade do cuidador com **proatividade segura** (bula/receita como fonte, sem prescrever).
- Fechar o loop entre registro de vitals/medicação e **acompanhamento ao longo das horas**.
- Complementar health thread e chat Ava com **timers canceláveis** quando o episódio melhora.

## Comportamento (usuário)

1. Após febre + (opcional) antitérmico, opt-in **«Acompanhar episódio»** ou gatilho automático configurável.
2. Neri/notificações in-app lembram reaferição (~50 min), check-in (~90 min se sem nova temp), aviso de efeito passando e janela de nova dose (bula q6h).
3. Usuário pode **encerrar** episódio («melhorou») — nudges pendentes cancelam.
4. Fase 2: horários de receita confirmados na UI com lembretes T−10 min.

## Superfície técnica (planejada)

| Tipo | Referência |
|------|------------|
| Rotas web | Drawer Neri, deep link medir temp, badge nudges (futuro) |
| API | `CareEpisode`, `CareNudge`, `DrugProfile` — ver backlog |
| Worker | `care-nudge-dispatcher` (fired nudges) |
| Tabelas PG | `care_episodes`, `care_nudges`, `drug_profiles` (MVP) |

Backlog completo (B1–B8): [`docs/product/illness-watch-backend-backlog.md`](../product/illness-watch-backend-backlog.md).

Spec produto: [`docs/product/illness-watch-proactive-timers-spec.md`](../product/illness-watch-proactive-timers-spec.md).

## Fora de escopo v1

- Cálculo automático de dose sem peso confirmado
- Triagem regulatória / telemedicina
- Push FCM completo (pode ser PR web paralelo)
- Parser de receita sem confirmação humana

## Dependências

- Escopo paciente / measurements existentes (mesmo gate de vitals).
- Ava: LLM lê structs de bula; **não** inventa intervalos.
- Relacionado a [`patient-health-thread`](./patient-health-thread.md) (investigação clínica) — episódio de illness watch é fluxo mais curto e orientado a timers.

## Métricas / sucesso

- Episódios iniciados vs resolvidos; taxa ack de nudges; cancel rate por melhora.
- Piloto: casos Bruno (T0 13:00 / segunda dose ~18:50) cobertos por testes com relógio fake.

## QA (obrigatório ao entregar implementação)

| Campo | Valor |
|-------|--------|
| **Suite** | `docs/testing/suites/illness-watch-timers.md` (a criar) |
| **Comando manual** | `npm run qa:run -- --suite illness-watch-timers` |
| **Automação** | `planned` |

Nesta entrega **só documentação** — sem suite nem código API.

## Ver também

- [`docs/roadmap.json`](../roadmap.json) — item `illness-watch-neri-timers` no épico `agentes`
- [`docs/AGENTS_APOIO.md`](../AGENTS_APOIO.md) — apoio familiar existente
- [`docs/features/patient-health-thread.md`](./patient-health-thread.md)