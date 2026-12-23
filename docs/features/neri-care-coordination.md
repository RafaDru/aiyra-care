# Neri — coordenação de cuidado e agenda (secretária de saúde)

| Campo | Valor |
|-------|--------|
| **ID** | `neri-care-coordination` |
| **Épico** | `agentes` |
| **Status** | `planned` |
| **Categoria** | negócio |
| **Prioridade** | P2 (horizonte — pós-MVP episódio + rede credenciada) |
| **Tier (doc atual)** | 1 — design e backlog; implementação WhatsApp sobe para **tier 2** |
| **Reviews (antes piloto)** | legal · security · business (+ medical se template clínico) |

## Resumo

Durante um **ciclo de acompanhamento** (check-up, encaminhamento, pós-alta, trilha preventiva), a **Neri** atua como **secretária autônoma orientada a tarefas**: monta o que falta fazer, cruza orientação médica e fontes oficiais com o histórico da família, busca profissionais na rede e — quando o usuário autorizar — **adianta marcação** de consultas e exames com base em plano, localidade e disponibilidade.

**Posicionamento:** Neri = produto que a família sente; Ananeri = substrato de dados e conexão. Ver visão no Project store: `docs/neri-primary-product-vision-2026-12-23.md`.

## Objetivo de negócio

- Reduzir carga cognitiva e tempo gasto **marcando médicos, consultas e exames** (dor explícita do titular).
- Transformar um plano clínico vago (“fazer check-up dos 40”) em **lista acionável** com próximos passos e lembretes.
- Manter o humano no comando: confirmações, consentimento e canais de contato explícitos.

## Comportamento (usuário) — visão desejada

1. Usuário inicia ou a Neri sugere um **ciclo** (ex.: check-up 40 anos, seguimento pediátrico, encaminhamento a cardiologia).
2. Neri **consulta fontes oficiais** (diretrizes preventivas, calendário nacional quando aplicável) e resume o que costuma ser aconselhado verificar — com disclaimers, sem prescrever.
3. **Entrevista curta** (sintomas, medos, preferências de local/horário, planos ativos) e leitura do **histórico interno**: profissionais já vistos, indicações, convênios/carteiras cadastrados.
4. Lista de tarefas autônoma: exames pendentes, consultas sugeridas, documentos a levar; priorização e prazos.
5. **Busca na rede credenciada** (especialidade, distância, plano): sugere contatos e opções de agenda quando dados existirem (integrações Connect / rede agregada).
6. **Piloto (decidido 2026-12-23):** WhatsApp do cuidador como **dispositivo vinculado**, escopo fechado ao episódio Ananeri — rascunho → aprovação in-app → envio; **sem** executor Windows.

## Design e pesquisa

| Artefato | Local |
|----------|--------|
| **Design técnico WhatsApp escopado** | [`docs/design/NERI_SCOPED_WHATSAPP_SESSION.md`](../design/NERI_SCOPED_WHATSAPP_SESSION.md) |
| **Visão Neri produto principal** | Project store: `docs/neri-primary-product-vision-2026-12-23.md` |
| **Pesquisa de dor (rascunho)** | Project store: `docs/neri-care-pain-survey-2026-12-23.md` |
| **Decisão canal / escopo** | Project store: `internal/neri-whatsapp-device-scope-2026-12-23.md` |
| **Análise reuse Operina** | Project store: `internal/operina-whatsapp-connector-for-neri-2026-12-23.md` |
| **Sketch SQL** | [`database/relational/090_whatsapp_scoped_communications.sketch.sql`](../../database/relational/090_whatsapp_scoped_communications.sketch.sql) |
| **Ports (domínio)** | [`packages/api/src/domain/communications/`](../../packages/api/src/domain/communications/) |

## Superfície técnica (horizonte)

| Tipo | Referência provável |
|------|---------------------|
| Épicos relacionados | `agent-runtime`, `rede-credenciada`, episódio illness-watch (API) |
| Dados | paciente, convênios, professional_bookmarks, care episodes, tarefas/lembretes |
| Canais externos | Connect operadoras, portais de agendamento, **WhatsApp escopado** (opt-in, auditoria) |

## Fora de escopo (MVP desta capacidade)

- Diagnóstico, prescrição ou substituição de decisão médica.
- Agendamento automático **sem** confirmação humana onde a lei/contrato exigir.
- Spam ou contato não solicitado a clínicas.
- Executor Windows / leitura de chats pessoais fora do episódio.

## Dependências

- Episódios / trilhas estruturadas no prontuário (`AC-191` e afins).
- Rede credenciada e adapters (`rede-credenciada`).
- Runtime Neri com ferramentas mutáveis confirmadas (`agent-runtime` G3+).
- Revisão **médica, jurídica, regulatória** para contato proativo e representação da família.
- Termo LGPD + worker Baileys cloud (ver design P0).

## Métricas / sucesso

- % de ciclos com lista de tarefas gerada e aceita pelo usuário.
- Tempo médio até primeira consulta/exame **marcado** (com confirmação).
- NPS / feedback “Neri adiantou minha agenda”.
- Taxa de aprovação de drafts WhatsApp; revogações de sessão.

## Ajuda relacionada

- (futuro) `docs/help/neri-agenda-consultas.md`

## QA (quando implementar)

- Suite dedicada `care-coordination-whatsapp` quando houver UI + fluxos de confirmação; até lá: feature card + design + cenários em `docs/testing/`.

## Origem

- Backlog Rafael, 21–23/12/2026 (chat Project AnaNeri).
- Design WhatsApp escopado: agente cloud 23/12/2026, branch `cursor/neri-whatsapp-scoped-design-46a5`.