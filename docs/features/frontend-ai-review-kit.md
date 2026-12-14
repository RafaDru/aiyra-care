# Frontend AI Review Kit — anotação visual DEV

| Campo | Valor |
|-------|--------|
| **ID** | `frontend-ai-review-kit` |
| **Tier** | 0 — ferramenta DEV, sem impacto em produção |
| **Status** | `done` |
| **Categoria** | técnico |
| **Prioridade** | P3 |

## Resumo

Overlay de revisão (apontar, riscar, comentar com captura) montado apenas quando `import.meta.env.DEV` e a URL contém `revisao` ou `review`. Backlog em disco local, fora do Git.

## Superfície técnica

| Tipo | Referência |
|------|------------|
| UI | `packages/web/src/review-kit/`, `mount-dev.tsx` |
| Vite plugin | `packages/web/review-plugin.mjs`, `vite.config.ts` |
| Doc operacional | [`docs/design/FRONTEND_AI_REVIEW_KIT.md`](../design/FRONTEND_AI_REVIEW_KIT.md) |

## QA

| Gate | Justificativa |
|------|----------------|
| Tier 0 | Sem alteração de comportamento em build de produção |
| `npm run build` em `@ananeri/web` | Garante que o plugin não quebra o bundle |
| `npm run test:critical` | Regressão mínima monorepo |

Não há suíte de negócio — login/fluxos não mudam sem `?revisao=1`.