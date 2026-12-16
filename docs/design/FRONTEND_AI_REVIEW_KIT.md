# Frontend AI Review Kit (DEV) — Ananeri Web/PWA

Ferramenta de anotação visual para revisão de layout com Rafael. **Só em desenvolvimento** (`vite dev`); não entra no build de produção.

Upstream: [RafaDru/frontend-ai-review-kit](https://github.com/RafaDru/frontend-ai-review-kit). Código vendored em `packages/web/src/review-kit/` e `packages/web/review-plugin.mjs`.

## Abrir o modo revisão

1. Subir web: `cd packages/web && npm run dev` (API opcional para rotas autenticadas).
2. Abrir a URL da tela **com** `?revisao=1` (alias: `?review=1`).
3. Clicar em **Revisar tela** no canto inferior direito.

O kit monta em um host **fora** de `#root`, com `rootSelector="#root"`, para apontar apenas na UI da aplicação.

## O que cada modo coleta (16/12/2026)

| Modo | Dados no POST | JPEG |
|------|----------------|------|
| **Apontar** | `target` (selector, `selectorKind`, tag, label, bounds) + metadados da página (`screen`, `pagePath`, `viewport`) — contexto atualizado no **salvar** | Não |
| **Riscar** | Metadados + `strokes` | Sim (viewport de `#root`, `html2canvas`; overlay do kit ignorado) |
| **Comentar** | Metadados da página | Sim (captura automática ao entrar no modo) |

Riscar e Comentar bloqueiam salvar sem captura; em falha, use **Tentar captura novamente** ou **Cancelar**. Apontar não exige `image`.

### URLs úteis (bookmark)

| Contexto | Exemplo |
|----------|---------|
| Landing | `http://localhost:5173/home?revisao=1` |
| Login | `http://localhost:5173/login?revisao=1` |
| Início autenticado (PWA desktop) | `http://localhost:5173/?revisao=1` |
| Galeria design (quando existir rota) | `http://localhost:5173/design/home?revisao=1` |

**PWA compacto:** redimensione o viewport ≤768px ou use DevTools device mode / janela estreita antes de anotar — priorize bottom nav, FAB e telas de paciente (`/patients/:id?revisao=1`).

Sem `revisao`/`review` na URL, a navegação é idêntica ao fluxo normal.

## Ritual no notebook (Rafael)

1. Pull + `scripts/up.ps1` (ou `packages/web` `npm run dev`).
2. Navegue até a tela desejada; acrescente `?revisao=1` (ou `&revisao=1` se já houver query).
3. Anote (apontar / riscar / comentar); recarregue para validar persistência local.
4. Agente Cloud lê o backlog autorizado, cria item no rastreador com captura e faz `PATCH` com `projectReference` (ver [AGENTS.md do kit](https://github.com/RafaDru/frontend-ai-review-kit/blob/main/AGENTS.md)).

## Backlog e capturas (fora do Git)

| Variável / padrão | Caminho |
|-------------------|---------|
| Padrão Ananeri | `~/.local/state/frontend-ai-review-kit/ananeri/` |
| `REVIEW_KIT_DIR` | Substitui o diretório inteiro (útil para notebook com nome `aiyra-care`) |

Arquivos: `backlog.jsonl` + `captures/*.jpg`. **Nunca commitar.** Conteúdo pode incluir dados visíveis da UI e comentários — manter privado.

API dev-only: `GET/POST/PATCH/DELETE` em `/__frontend-ai-review` (mesma origem + token de sessão).

| Controle | Detalhe |
|----------|---------|
| `Sec-Fetch-Site: same-origin` | Bloqueia chamadas cross-site no navegador |
| `X-Frontend-Ai-Review-Token` | Header nas requisições `fetch` (token por sessão `vite dev`) |
| `?token=` | Só nas URLs de miniatura JPEG (`<img>` não envia header) |
| `REVIEW_KIT_DEV_TOKEN` | Opcional — fixa o token entre reinícios do dev server (útil no notebook) |

O Vite imprime o token no log na subida: `[review-kit] Token desta sessão dev…`. Sem token válido, a API responde 403 mesmo na LAN (`host: true`).

## Agentes

Nota de integração no Agent Store: `docs/frontend-ai-review-kit-ananeri-2026-12-14.md` (fluxo annotate → task → PATCH).

Feature card: [`docs/features/frontend-ai-review-kit.md`](../features/frontend-ai-review-kit.md).