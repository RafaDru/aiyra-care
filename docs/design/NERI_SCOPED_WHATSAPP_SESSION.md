# Neri — sessão WhatsApp com escopo fechado (care coordination)

| Campo | Valor |
|-------|--------|
| **Status** | Design técnico (P0 — pré-implementação) |
| **Feature** | [`neri-care-coordination`](../features/neri-care-coordination.md) |
| **Decisão produto** | Dispositivo vinculado no WhatsApp **do usuário**; **sem** executor Windows; escopo **somente** gestão Ananeri |
| **Inspiração reuse** | Operina `feat/wa-02-binding-policy`, spec `codex/whatsapp-baileys-fallback-spec` (contratos, não `.exe`) |
| **Tier doc** | 1 (design; revisões jurídica/segurança antes de piloto real) |

---

## 1. Objetivos

### 1.1 Goals

- Permitir que o titular/cuidador **pareie** o Ananeri como dispositivo vinculado no WhatsApp pessoal (modelo linked device / Web).
- Habilitar a **Neri** a **preparar rascunhos** de mensagem administrativa para contatos do **ciclo de cuidado ativo** (clínica, laboratório, secretaria), com **aprovação in-app** antes de qualquer envio.
- **Ingerir apenas** mensagens inbound de números **allowlisted** e classificáveis como continuação de coordenação (agendamento, confirmação, documentação pedida).
- Registrar **auditoria** (quem aprovou, quando, para qual contato/episódio) sem tratar o WhatsApp como prontuário primário.
- Suportar **piloto familiar real** (Rafael) sem instalador Windows nem Puppeteer no notebook do usuário.

### 1.2 Non-goals

- Cliente WhatsApp genérico ou leitura da agenda pessoal inteira.
- Envio autônomo pela IA sem human-in-the-loop.
- Substituir app WhatsApp do usuário ou exigir número dedicado Ananeri no v1.
- Integração Meta Cloud API / WABA (horizonte P2+; não bloqueia desenho da porta).
- Mensagens clínicas detalhadas (sintomas, laudos) por canal não oficial — ver política de conteúdo (§8).

### 1.3 Caso de uso piloto (placeholder — Rafael)

**Persona:** titular adulto, dor explícita em **marcar médicos, consultas e exames**.

**Fluxo alvo (P0 piloto):**

1. Rafael inicia ciclo «check-up / encaminhamento» no Ananeri (ou Neri sugere a partir de health thread).
2. Neri monta tarefas e identifica clínica/contato já cadastrado (bookmark ou lugar de cuidado).
3. Neri propõe **rascunho** («boa tarde, gostaria de agendar consulta com Dr. X, preferência manhã, plano Y»).
4. Rafael revisa no drawer Neri → **Aprovar e enviar** → mensagem sai do **WhatsApp dele** (pareado).
5. Resposta da secretaria chega inbound → classificada como «agendamento» → card na thread de coordenação; resto **descartado** sem persistir corpo.

---

## 2. Arquitetura hexagonal

```mermaid
flowchart TB
  subgraph web [packages/web]
    Settings[Configurações WhatsApp]
    NeriDrawer[Neri — preparar mensagem]
    Approve[Approve and send]
  end

  subgraph api [packages/api — application]
    CCO[CareCoordinationOrchestrator]
    OMP[ScopedMessagingPolicy]
  end

  subgraph domain [domain / communications]
    WSP[WhatsAppSessionPort]
    EVT[CommunicationEventRecorder]
  end

  subgraph worker [whatsapp-session-worker]
    Baileys[Baileys adapter]
  end

  subgraph wa [WhatsApp do usuário]
    Phone[Telefone titular]
  end

  web -->|JWT| api
  CCO --> OMP
  CCO --> WSP
  CCO --> EVT
  WSP -->|commands/events| worker
  worker --> Baileys
  Baileys --> Phone
```

### 2.1 Portas (domain)

Implementação inicial de interfaces: [`packages/api/src/domain/communications/`](../packages/api/src/domain/communications/).

| Porta | Responsabilidade |
|-------|------------------|
| **`WhatsAppSessionPort`** | Ciclo de vida da sessão: `requestPairing`, `getStatus`, `heartbeat`, `revoke`; comandos `sendScopedMessage`; callback inbound normalizado. |
| **`ScopedMessagingPolicy`** | Valida outbound/inbound contra binding: `episode_id`, allowlist E.164, categorias de template, quiet hours, rate limits. |
| **`CareCoordinationOrchestrator`** | Caso de uso: ligar episódio + contato + draft Neri → política → fila de aprovação → port → eventos; **não** fala Baileys diretamente. |
| **`CommunicationEventRecorder`** | Persistir eventos de auditoria (sem corpo clínico em telemetria de produto). |

### 2.2 Limites de pacote

| Pacote | Papel |
|--------|--------|
| `@ananeri/api` | Orquestração, HTTP, RLS, política de escopo |
| **`whatsapp-session-worker`** (novo deployable, P1) | Processo único Baileys por sessão ativa; credenciais em volume criptografado |
| Operina patterns | Tipos comando/evento inspirados em `packages/contracts/src/whatsapp-v2.ts` — **não** importar monorepo Operina |

---

## 3. Ciclo de vida da sessão

| Estado | Descrição |
|--------|-----------|
| `unpaired` | Nenhuma sessão; UI convida a parear + termo LGPD |
| `awaiting_qr` | Worker emitiu QR / pairing code; TTL curto; não logar imagem |
| `connected` | Heartbeat ok; pode enviar/receber **no escopo** |
| `degraded` | Heartbeat falhou; somente leitura de status; retry backoff |
| `revoked` | Usuário ou ops revogou; worker destrói credenciais locais |

### 3.1 Operações

| Operação | Ator | Notas |
|----------|------|--------|
| **Pair** | Usuário owner/cuidador com grant | Consent version gravada; uma sessão primária por titular no v1 |
| **Heartbeat** | Worker → API | A cada 30–60s; atualiza `last_seen_at`; dispara alerta se ausente > N min |
| **Revoke** | Usuário em Settings | Idempotente; cancela drafts pendentes; evento `session_revoked` |
| **Multi-device** | Política WhatsApp | Ananeri é **mais um** linked device; documentar limite Meta (~4 companions) na UI |

### 3.2 Onde roda a sessão (recomendação v1)

| Opção | Prós | Contras |
|-------|------|---------|
| **A. Baileys worker cloud/container** (recomendado v1) | Sem `.exe`; Rafael pareia QR na web; revogação central; mesmo modelo Operina Baileys spec | Credenciais de sessão no servidor — exige KMS, DPIA, contrato claro |
| **B. Baileys no celular via PWA bridge** | Menor superfície cloud | Não existe bridge maduro; fricção técnica alta |
| **C. Executor Windows local** | Operina `main` | **Rejeitado** por decisão produto 2026-12-23 |

**Escolha v1 Ananeri:** **A** — serviço `whatsapp-session-worker` (container) com auth por token de sessão rotacionável, alinhado à spec Baileys do Operina sem copiar executor Windows.

---

## 4. Enforcement de escopo (binding v2)

Modelo inspirado em Operina `feat/wa-02-binding-policy` e migration `operina_whatsapp_v2_bindings`.

### 4.1 Entidade lógica: `WhatsAppScopedBinding`

| Campo | Tipo | Descrição |
|-------|------|-----------|
| `id` | uuid | |
| `account_id` | uuid | Titular Supabase |
| `patient_id` | uuid | Paciente do ciclo (pode ser dependente) |
| `episode_id` | uuid | `care_episode` ou thread de coordenação |
| `session_id` | uuid | FK sessão pareada |
| `allowed_e164` | `text[]` | Allowlist normalizada (E.164) |
| `template_categories` | `text[]` | ex. `scheduling_request`, `scheduling_confirm`, `doc_request` |
| `read_only` | boolean | Default **true** no v1 até opt-in explícito por categoria |
| `expires_at` | timestamptz | Opcional; fecha binding ao encerrar episódio |
| `consent_version` | text | ex. `whatsapp-care-v1` |

Regras:

- Outbound: destinatário ∈ `allowed_e164`; corpo deve corresponder a **template category** aprovada (estrutura + slots, não texto livre ilimitado da IA).
- Inbound: se `from` ∉ allowlist → **drop** (contador métrico apenas, sem persistir corpo).
- Inbound allowlisted: classificador leve (regras + opcional LLM interno) → `scheduling_reply` \| `unknown_admin` \| `drop_non_scope`; só as duas primeiras persistem snippet na thread de coordenação.

### 4.2 Classificador inbound (P0 mínimo)

1. Normalizar telefone BR (reuso padrão domain communication, a implementar).
2. Match exato allowlist.
3. Keywords administrativas («horário», «confirmar», «agendar», «documento») + ausência de blocklist clínica.
4. Falha → descartar.

---

## 5. Outbound: draft → aprovar → enviar

```mermaid
sequenceDiagram
  participant Neri
  participant API
  participant Policy as ScopedMessagingPolicy
  participant User
  participant Worker
  participant WA as WhatsApp

  Neri->>API: POST draft (episode, contact, template, slots)
  API->>Policy: validateDraft
  Policy-->>API: ok / reject
  API-->>User: card Pendente aprovação
  User->>API: POST approve (draftId)
  API->>Policy: validateSend
  API->>Worker: sendScopedMessage
  Worker->>WA: message
  WA-->>Worker: ack + external_id
  Worker->>API: delivery event
  API->>API: communication_events + thread note
```

| Regra | Detalhe |
|-------|---------|
| IA | Neri **nunca** chama envio direto; tool `send_whatsapp` **ausente** ou negada na política de agente |
| Aprovação | JWT do aprovador; RBAC família (`patient_access_grants`) |
| Idempotência | `client_message_id` + unique `(session_id, external_message_id)` |
| Retry | Fila com backoff; não duplicar se worker reporta «already sent» |

---

## 6. Persistência e auditoria

### 6.1 Tabelas propostas (sketch)

Arquivo de referência (não aplicar em migração até P1): [`whatsapp_scoped_communications_migration.sketch.sql`](./whatsapp_scoped_communications_migration.sketch.sql) (futuro `database/relational/090_whatsapp_scoped_communications.sql`).

| Tabela | Função |
|--------|--------|
| `whatsapp_sessions` | Sessão pareada por conta; status; `provider` (`baileys`); sem credenciais em PG |
| `whatsapp_scoped_bindings` | Allowlist + episódio + categorias |
| `care_coordination_message_drafts` | Rascunho, slots JSON, status `pending` \| `approved` \| `sent` \| `cancelled` |
| `communication_events` | Auditoria estilo Operina: tipo, ids, metadata **redigida** |

### 6.2 Eventos `communication_events` (tipos iniciais)

`session_pairing_started`, `session_connected`, `session_revoked`, `draft_created`, `draft_approved`, `message_sent`, `message_delivered`, `inbound_accepted`, `inbound_dropped`, `policy_violation`, `worker_heartbeat_lost`.

---

## 7. API HTTP (sketch)

Prefixo recomendado: **`/patients/:patientId/care-coordination/...`** (domínio de negócio), com sub-recurso WhatsApp.

| Método | Rota | Função |
|--------|------|--------|
| `POST` | `/patients/:patientId/care-coordination/whatsapp/sessions` | Inicia pareamento (+ consent body) |
| `GET` | `.../whatsapp/sessions/current` | Status + QR polling token |
| `DELETE` | `.../whatsapp/sessions/current` | Revogar |
| `POST` | `.../whatsapp/bindings` | Cria/atualiza binding para episódio |
| `GET` | `.../episodes/:episodeId/message-drafts` | Lista rascunhos |
| `POST` | `.../episodes/:episodeId/message-drafts` | Neri/usuário cria draft |
| `POST` | `.../message-drafts/:id/approve` | Human-in-the-loop send |
| `GET` | `.../episodes/:episodeId/communication-events` | Trilha auditável (família) |

Worker (mTLS ou token):

| Método | Rota | Função |
|--------|------|--------|
| `POST` | `/internal/whatsapp/worker/heartbeat` | |
| `POST` | `/internal/whatsapp/worker/inbound` | Payload normalizado |
| `POST` | `/internal/whatsapp/worker/command-result` | |

Autenticação: Supabase JWT nas rotas família; service role + token worker nas internas.

---

## 8. UI Web

| Superfície | Conteúdo |
|------------|----------|
| **Settings → WhatsApp** | Estado da sessão, parear (QR modal), revogar, link termo, último heartbeat |
| **Neri drawer / care coordination** | Ação «Preparar mensagem para clínica» → formulário template + preview → submete draft |
| **Inbox coordenação** | Respostas allowlisted; badge «aguardando sua confirmação» em drafts |

Hooks reuse: padrão de ações propostas Ava (`ava-proposed-action`) para card de aprovação.

---

## 9. Segurança e LGPD

| Tema | Diretriz |
|------|----------|
| **Base legal / consent** | Registro `consent_version` + timestamp; termo dedicado «mensagens a terceiros em meu nome» |
| **Minimização** | Sem sync de histórico completo; inbound fora do escopo não persistido |
| **Retenção** | Corpo de mensagem: política por episódio (ex. 12 meses); eventos audit sem corpo |
| **Art. 11** | Preferir conteúdo **administrativo** no piloto; sintomas/laudos ficam no prontuário in-app, não no WhatsApp |
| **Logs** | Sanitizar telefone/corpo em logs app (reuso `log-sanitization`) |
| **Revogação** | Efeito imediato: worker disconnect + apagar volume credenciais |
| **ToS Meta** | Piloto limitado; plano de migração Cloud API documentado em P2 |

---

## 10. Entrega faseada

### P0 — Piloto Rafael (design + slice mínimo)

- [ ] Termo LGPD + feature flag `WHATSAPP_CARE_COORDINATION_ENABLED`
- [ ] Tabelas `whatsapp_sessions`, `communication_events` (mínimo)
- [ ] Worker Baileys: pair + heartbeat + send texto simples pós-aprovação
- [ ] UI Settings pareamento + 1 template `scheduling_request`
- [ ] Binding manual (ops ou UI) com 1–3 E.164 por episódio
- [ ] Inbound: drop tudo fora da allowlist

### P1 — Coordenação utilizável

- [ ] `CareCoordinationOrchestrator` + drafts na API
- [ ] Integração Neri drawer «preparar mensagem»
- [ ] Classificador inbound básico + thread UI
- [ ] Métricas produto (aprovação, falhas, revogações)

### P2 — Escala e conformidade

- [ ] Templates múltiplos + quiet hours
- [ ] Avaliação Meta Cloud API / e-mail como canal paralelo
- [ ] Suite QA E2E `care-coordination-whatsapp`

---

## 11. Referências

| Recurso | Caminho |
|---------|---------|
| Feature card | [`docs/features/neri-care-coordination.md`](../features/neri-care-coordination.md) |
| Decisão escopo (Project store) | `internal/neri-whatsapp-device-scope-2026-12-23.md` |
| Análise Operina (Project store) | `internal/operina-whatsapp-connector-for-neri-2026-12-23.md` |
| Visão Neri produto (Project store) | `docs/neri-primary-product-vision-2026-12-23.md` — link no feature card |
| Pesquisa de dor (Project store) | `docs/neri-care-pain-survey-2026-12-23.md` — link no feature card |
| Episódios / timers | [`illness-watch-neri-timers`](../features/illness-watch-neri-timers.md) |

---

## Feature release (documento)

- **Tier:** 1 (design); implementação P0+ sobe para **tier 2** (API + dados sensíveis + canal externo).
- **Reviews required (antes de piloto):** legal, security, business; **medical** se templates incluírem conteúdo clínico.
- **Overall:** CONCERNS até termo + DPIA worker cloud assinados.