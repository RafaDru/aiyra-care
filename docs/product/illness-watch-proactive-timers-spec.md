# Neri — acompanhamento de enfermidade com timers proativos

| Campo | Valor |
|-------|--------|
| **Task** | AC-190 |
| **Fonte piloto** | Bruno (episódio 11–14/12/2026) |
| **Status** | draft aprovado por Rafael (2026-12-14) |

## Problema (piloto Bruno, 11–14/12)

O cuidador registra febre, medicação e sinais no chat ou na timeline, mas **a Neri não retoma o fio**: não lembra de reaferir temperatura após antitérmico, não avisa quando o efeito está acabando, não amarra orientações à **bula** nem a **receitas** com horários. Rafael teve de lembrar sozinho; ansiedade do cuidador piora nesses ciclos.

## Objetivo

Modo **«acompanhamento de episódio»** (opt-in explícito ou disparado ao registrar febre + medicação): a Neri **programa lembretes** e **perguntas curtas** sobre o estado da criança, com linguagem familiar e **sem prescrever** — só bula genérica / o que o pediatra já orientou + sinais de alerta documentados.

## Princípios

| Princípio | Regra |
|-----------|--------|
| Proatividade | Push/in-app + opcional notificação PWA quando o usuário consentiu |
| Bula como fonte | Intervalo entre doses, dose máx/dia, «procure médico se» vêm de **bula cadastrada** ou snapshot informado pelo usuário (ex. Novalgina 50 mg/mL faixa 9–15 kg) |
| Não substituir médico | Mensagens tipo «isso não é diagnóstico»; escalação = sinais de alerta, não automação de INC clínico |
| Cuidador incluso | Timers leves para o titular ansioso («respire, próximo check em X») — opt-in |
| Encerramento | Episódio fecha quando usuário diz «melhorou» ou N aferições estáveis + sem febre |

## Gatilhos para iniciar «watch»

1. Registro de **temperatura elevada** + (opcional) **antitérmico** no quick capture / chat confirmado pela Neri.
2. Usuário diz «começou a gripe / febre do Bruno» e confirma **acompanhar por N dias**.
3. **Receita** com posologia salva e toggle «lembrar doses».

## Timers — antitérmico OTC (exemplo Novalgina)

Dado: dose às **T0** (ex. 13:00), faixa ponderal conhecida, bula q6h.

| Quando | Ação Neri (exemplo de copy) |
|--------|------------------------------|
| T0 + 45–60 min | «Se puder, meça a temperatura de novo — o antitérmico costuma começar a fazer efeito agora. Se ainda estiver alta, espere mais 30 min e meça outra vez.» |
| T0 + 90 min | Se **sem nova medida**: «Como está [nome]? Febre, humor, bebendo?» → atalho registrar temp |
| T0 + 5–6 h − 30 min | «Daqui a pouco faz 6 h da última Novalgina. Só nova dose se o pediatra/bula permitir e a febre voltar — máx. X mL no dia para o peso dele.» |
| T0 + 6 h | Se febre registrada: lembrete dose **ou** «febre persistente apesar do remédio → considere ligar pediatra» (texto bula) |
| ~fim efeito (T0 + 4–5 h) | «O efeito do antitérmico pode estar terminando. Observe estado geral, respiração e se a febre volta.» |

**Regra:** cada timer **cancela** se usuário registra melhora explícita ou encerra episódio.

## Timers — receita médica

- Parser humano-in-the-loop: horários confirmados na UI («08h, 14h, 20h»).
- T−10 min: «Hora da [medicamento] de [nome]» + checkbox «dei» / «pulei (motivo)».
- Após antibiótico dia 1–2: pergunta única «algum efeito novo?» (não medical advice).

## Dados e implementação (alto nível)

| Camada | Nota |
|--------|------|
| API | Entidade `care_episode` + `care_nudges` (cron/worker ou connect-worker) — ver [backlog backend](./illness-watch-backend-backlog.md) |
| Web/PWA | Notificações + badge no drawer Neri; deep link para medir temp |
| Ava | LLM **não** inventa intervalo — lê struct da bula/receita |
| QA | Suite `illness-watch-timers` com relógio mock (quando implementado) |

## Referência piloto

- Log episódio Bruno: Project store `internal/beta/bruno-illness-log-2026-12-11.md` (não versionado no repo).

## Fora do escopo v1

- Dose automática calculada sem peso/data nascimento confirmados
- Telemedicina ou triagem regulatória
- Lembretes sem consentimento de notificação

## Próximo passo de entrega

1. Wireframe 3 toques: «Acompanhar episódio» após registrar temp.
2. API MVP: criar/listar/cancelar nudges ([backlog B1–B6](./illness-watch-backend-backlog.md)).
3. Um fluxo E2E com bula Novalgina fixture.