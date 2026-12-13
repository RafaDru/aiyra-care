# Backlog backend — Neri illness watch (timers proativos)

| Campo | Valor |
|-------|--------|
| **Task** | AC-190 |
| **Área** | `packages/api` |
| **Spec produto** | [`illness-watch-proactive-timers-spec.md`](./illness-watch-proactive-timers-spec.md) |
| **Feature card** | [`docs/features/illness-watch-neri-timers.md`](../features/illness-watch-neri-timers.md) |

Piloto: log Bruno no Project store `internal/beta/bruno-illness-log-2026-12-11.md`.

## Epic

**Modo episódio de cuidado** com nudges agendados, canceláveis, amarrados a paciente + opcional medicação/bula.

---

## B1 — Domínio `CareEpisode`

| Item | Detalhe |
|------|---------|
| Entidade | `CareEpisode`: `id`, `patientId`, `startedByUserId`, `status` (`active` \| `resolved` \| `canceled`), `startedAt`, `resolvedAt`, `summary` (texto curto) |
| Relação | 1 paciente, N episódios; no máximo 1 `active` por paciente (409 se duplicar) |
| Eventos de domínio | `CareEpisodeStarted`, `CareEpisodeResolved` (telemetria, sem INC clínico) |

**Aceite:** migration + repositório hexagonal + testes de regras de transição.

---

## B2 — Entidade `CareNudge` (timer)

| Campo | Tipo | Notas |
|-------|------|--------|
| `episodeId` | FK | |
| `kind` | enum | `remeasure_temp`, `check_in_general`, `antipyretic_window`, `antipyretic_effect_waning`, `prescription_dose`, `caregiver_pause` |
| `fireAt` | timestamptz | UTC |
| `payload` | jsonb | copy keys i18n, `medicationRef`, links bula |
| `status` | enum | `scheduled` \| `fired` \| `acknowledged` \| `canceled` |
| `canceledReason` | text? | user resolved, superseded, etc. |

**Aceite:** CRUD interno; índice `(status, fireAt)` para worker.

---

## B3 — HTTP (Fastify)

| Método | Rota | Uso |
|--------|------|-----|
| `POST` | `/patients/:patientId/care-episodes` | Inicia watch; body opcional `{ trigger: "fever_logged", measurementId? }` |
| `PATCH` | `/care-episodes/:id` | `resolve` \| `cancel` |
| `GET` | `/patients/:patientId/care-episodes/active` | Episódio ativo + próximos nudges |
| `GET` | `/care-episodes/:id/nudges` | Lista |
| `POST` | `/care-nudges/:id/ack` | Usuário viu/respondeu (payload resposta opcional: nova medida, texto) |

Auth: escopo paciente titular/família com permissão de saúde (mesmo gate de measurements).

---

## B4 — Orquestração ao registrar vitals/medicação

Hook application layer (não acoplar HTTP measurements handler a LLM):

1. `POST /measurements/batch` com `temperature` acima de limiar configurável (ex. ≥ 37.8 °C axilar equivalente — configurável) **ou** flag explícita `startCareEpisode: true` no batch metadata.
2. Se medicação antitérmica no mesmo fluxo (futuro `medication_administration` ou campo estruturado no chat confirmado via API): chamar `ScheduleAntipyreticNudgesUseCase` com `T0`, `weightKg`, `drugProfileId` (bula).

**ScheduleAntipyreticNudgesUseCase** (determinístico, sem LLM):

- `T0+50m` → `remeasure_temp`
- `T0+90m` → `check_in_general` (se sem temp nova)
- `T0+5h30m` → `antipyretic_effect_waning`
- `T0+5h50m` → `antipyretic_window` (copy máx intervalo 6 h)
- Cancelar nudges pendentes do mesmo `kind` ao receber nova temp ou resolve episode

**Aceite:** testes unitários com relógio fake; tabela de horários para dose 13:00 e 18:50 (casos Bruno).

---

## B5 — Perfil de medicamento / bula (MVP)

| Item | Detalhe |
|------|---------|
| `DrugProfile` | `slug` (`novalgina-infantil-50mg-ml`), faixas peso → `minDoseMl`, `maxDoseMl`, `minIntervalHours`, `maxDailyMl`, `escalationCopyPt` (texto fixo curado) |
| Seed | Uma entrada Novalgina faixa 9–15 kg (não OCR bula em v1) |
| API | `GET /drug-profiles/:slug` (read-only, compliance gate off em dev) |

---

## B6 — Worker `care-nudge-dispatcher`

| Item | Detalhe |
|------|---------|
| Job | A cada 1 min (ou connect-worker cron): `SELECT` nudges `scheduled` WHERE `fireAt <= now()` |
| Ação | Marca `fired`, grava outbox para push/email/PWA (v1: só registro + SSE ou polling web) |
| Entrega v1 | `GET /care-episodes/:id/nudges?status=fired` + notificação web via canal existente de alertas in-app se houver; senão só API para Neri pull |

**Aceite:** `npm run test:ops` ou vitest integration com DB.

---

## B7 — Prescrição (fase 2)

- `PrescriptionSchedule` + nudges `prescription_dose` em horários fixos.
- Parser fora do backend v1 (UI confirma horários).

---

## B8 — Observabilidade e limites

- Métricas: episódios ativos, nudges fired/ack, cancel rate.
- Rate limit: máx. 20 nudges agendados por episódio.
- LGPD: payload sem diagnóstico; logs sem texto livre sensível desnecessário.

---

## Ordem sugerida (PRs)

1. **B1+B2** migration + domínio  
2. **B3** rotas episódio  
3. **B5** seed Novalgina  
4. **B4** hook measurements + use case antitérmico  
5. **B6** dispatcher  
6. Web/Neri consome (fora deste backlog)

## Fora do escopo backend v1

- Cálculo de dose sem peso cadastrado
- Push FCM completo (pode ser PR web paralelo)
- Avaliação clínica / triagem regulatória