# Neri — coordenação de cuidado e agenda (secretária de saúde)

| Campo | Valor |
|-------|--------|
| **ID** | `neri-care-coordination` |
| **Épico** | `agentes` |
| **Status** | `planned` |
| **Categoria** | negócio |
| **Prioridade** | P2 (horizonte — pós-MVP episódio + rede credenciada) |

## Resumo

Durante um **ciclo de acompanhamento** (check-up, encaminhamento, pós-alta, trilha preventiva), a **Neri** atua como **secretária autônoma orientada a tarefas**: monta o que falta fazer, cruza orientação médica e fontes oficiais com o histórico da família, busca profissionais na rede e — quando o usuário autorizar — **adianta marcação** de consultas e exames com base em plano, localidade e disponibilidade.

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
6. **Desejável (fase posterior):** com meios digitais e opt-in, preparar mensagem para o consultório (e-mail, chat, WhatsApp; voz em horizonte), **disparar rascunho**, acompanhar respostas e reagendar proativamente dentro de políticas de privacidade.

## Superfície técnica (horizonte)

| Tipo | Referência provável |
|------|---------------------|
| Épicos relacionados | `agent-runtime`, `rede-credenciada`, episódio illness-watch (API) |
| Dados | paciente, convênios, professional_bookmarks, care episodes, tarefas/lembretes |
| Canais externos | Connect operadoras, portais de agendamento, messaging (opt-in, auditoria) |

## Fora de escopo (MVP desta capacidade)

- Diagnóstico, prescrição ou substituição de decisão médica.
- Agendamento automático **sem** confirmação humana onde a lei/contrato exigir.
- Spam ou contato não solicitado a clínicas.

## Dependências

- Episódios / trilhas estruturadas no prontuário (`AC-191` e afins).
- Rede credenciada e adapters (`rede-credenciada`).
- Runtime Neri com ferramentas mutáveis confirmadas (`agent-runtime` G3+).
- Revisão **médica, jurídica, regulatória** para contato proativo e representação da família.

## Métricas / sucesso

- % de ciclos com lista de tarefas gerada e aceita pelo usuário.
- Tempo médio até primeira consulta/exame **marcado** (com confirmação).
- NPS / feedback “Neri adiantou minha agenda”.

## Ajuda relacionada

- (futuro) `docs/help/neri-agenda-consultas.md`

## QA (quando implementar)

- Suite dedicada quando houver UI + fluxos de confirmação; até lá: feature card + cenários em `docs/testing/`.

## Origem

- Backlog Rafael, 21–23/12/2026 (chat Project AnaNeri).