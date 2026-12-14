import { createRoot } from 'react-dom/client'

/** DEV-only overlay — upstream https://github.com/RafaDru/frontend-ai-review-kit */
export function mountReviewKitIfEnabled(): void {
  if (!import.meta.env.DEV) return
  const params = new URLSearchParams(location.search)
  if (!params.has('revisao') && !params.has('review')) return

  const host = document.body.appendChild(document.createElement('div'))
  void import('./ReviewKit.jsx').then(({ ReviewKit }) => {
    createRoot(host).render(<ReviewKit rootSelector="#root" />)
  })
}