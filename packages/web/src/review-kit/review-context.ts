/** Pure helpers for review-kit page/element context (testable; shared with ReviewKit.jsx). */

export function normalizeReviewText(text: unknown) {
  return String(text ?? '').replace(/\s+/g, ' ').trim()
}

export function formatContextLines(
  context: {
    sectionTitle?: string
    screen?: string
    pagePath?: string
    headings?: string[]
  } | null,
  target: { label?: string } | null,
) {
  const lines: Array<{ key: string; text: string }> = []
  const section = normalizeReviewText(context?.sectionTitle || context?.screen)
  if (target?.label) {
    lines.push({ key: 'element', text: normalizeReviewText(target.label).slice(0, 160) })
  }
  if (section) lines.push({ key: 'section', text: section.slice(0, 160) })
  if (context?.pagePath) lines.push({ key: 'path', text: context.pagePath.slice(0, 200) })
  const headings = (context?.headings ?? [])
    .map((h) => normalizeReviewText(h))
    .filter(Boolean)
    .filter((h) => h !== section)
  if (headings.length) {
    lines.push({
      key: 'headings',
      text: headings.slice(0, 4).join(' · ').slice(0, 280),
    })
  }
  return lines
}

export function readViewportMetrics() {
  const vv = typeof visualViewport !== 'undefined' ? visualViewport : null
  return {
    width: Math.max(1, Math.round(vv?.width ?? innerWidth)),
    height: Math.max(1, Math.round(vv?.height ?? innerHeight)),
    scrollX,
    scrollY,
    offsetTop: Math.round(vv?.offsetTop ?? 0),
    offsetLeft: Math.round(vv?.offsetLeft ?? 0),
  }
}

function headingLevel(element: Element) {
  const tag = element.tagName?.toLowerCase()
  if (tag && /^h[1-6]$/.test(tag)) return tag
  const aria = element.getAttribute?.('aria-level')
  if (aria) return `h${aria}`
  return 'heading'
}

export function collectNearbyHeadings(
  root: ParentNode | null,
  { limit = 5, viewportHeight = innerHeight } = {},
) {
  if (!root) return []
  const seen = new Set<string>()
  const result: Array<{ level: string; text: string }> = []
  for (const el of root.querySelectorAll('h1, h2, h3, [role="heading"]')) {
    if (el.closest?.('.review-kit')) continue
    const rect = el.getBoundingClientRect()
    if (rect.width === 0 && rect.height === 0) continue
    if (rect.bottom < -48 || rect.top > viewportHeight + 48) continue
    const text = normalizeReviewText((el as HTMLElement).innerText ?? el.textContent)
    if (text.length < 2 || seen.has(text)) continue
    seen.add(text)
    result.push({ level: headingLevel(el), text: text.slice(0, 120) })
    if (result.length >= limit) break
  }
  return result
}

export function elementLabel(element: Element | null) {
  if (!element) return ''
  const aria = element.getAttribute?.('aria-label')
  if (aria) return normalizeReviewText(aria).slice(0, 160)

  const labelledBy = element.getAttribute?.('aria-labelledby')
  if (labelledBy) {
    const parts = labelledBy
      .split(/\s+/)
      .map((id) => document.getElementById(id))
      .filter(Boolean)
      .map((node) => normalizeReviewText((node as HTMLElement).innerText ?? node?.textContent))
    if (parts.length) return parts.join(' · ').slice(0, 160)
  }

  const htmlEl = element as HTMLInputElement
  if (htmlEl.labels?.[0]) {
    return normalizeReviewText(htmlEl.labels[0].innerText ?? htmlEl.labels[0].textContent).slice(0, 160)
  }

  const tag = element.tagName?.toLowerCase()
  if (tag === 'img' && (element as HTMLImageElement).alt) {
    return normalizeReviewText((element as HTMLImageElement).alt).slice(0, 160)
  }
  if (tag === 'input' || tag === 'textarea') {
    const placeholder = element.getAttribute?.('placeholder')
    if (placeholder) return normalizeReviewText(placeholder).slice(0, 160)
    if (htmlEl.value) return normalizeReviewText(String(htmlEl.value)).slice(0, 80)
  }

  return normalizeReviewText((element as HTMLElement).innerText ?? element.textContent).slice(0, 160)
}

export function buildScreenContext(rootSelector: string) {
  const root = document.querySelector(rootSelector)
  const headings = collectNearbyHeadings(root)
  const h1 = root?.querySelector('h1') as HTMLElement | null
  const h1Text = normalizeReviewText(h1?.innerText ?? h1?.textContent)
  const pageTitle = h1Text || normalizeReviewText(document.title)
  const sectionTitle =
    headings.find((h) => h.level === 'h1' || h.level === 'h2')?.text || pageTitle
  const pagePath =
    location.pathname + (/^#[a-z][a-z0-9_-]*$/i.test(location.hash) ? location.hash : '')

  return {
    screen: pageTitle.slice(0, 160),
    sectionTitle: sectionTitle.slice(0, 160),
    headings: headings.map((h) => h.text),
    pagePath,
    viewport: readViewportMetrics(),
  }
}

export function isValidJpegDataUrl(dataUrl: string | null | undefined) {
  if (!dataUrl || typeof dataUrl !== 'string') return false
  const match = /^data:image\/jpeg;base64,([A-Za-z0-9+/]+={0,2})$/.exec(dataUrl)
  if (!match) return false
  try {
    const bytes = Uint8Array.from(atob(match[1]), (c) => c.charCodeAt(0))
    return (
      bytes.length >= 4 &&
      bytes[0] === 0xff &&
      bytes[1] === 0xd8 &&
      bytes[bytes.length - 2] === 0xff &&
      bytes[bytes.length - 1] === 0xd9
    )
  } catch {
    return false
  }
}

/** html2canvas 1.4.x cannot parse modern color functions used in compact PAT CSS. */
const UNSUPPORTED_COLOR_FN =
  /(?:color-mix|lab|oklch|lch)\((?:[^()"]|\([^()]*\))*\)/gi

export function sanitizeCssTextForHtml2canvas(cssText: string) {
  return cssText.replace(UNSUPPORTED_COLOR_FN, 'rgb(250, 245, 255)')
}

export function prepareClonedDocumentForHtml2canvas(doc: Document) {
  doc.querySelectorAll('style').forEach((el) => {
    if (el.textContent) {
      el.textContent = sanitizeCssTextForHtml2canvas(el.textContent)
    }
  })
  doc.querySelectorAll('[style]').forEach((el) => {
    const attr = el.getAttribute('style')
    if (attr && UNSUPPORTED_COLOR_FN.test(attr)) {
      el.setAttribute('style', sanitizeCssTextForHtml2canvas(attr))
    }
  })
  doc.querySelectorAll('.review-kit').forEach((node) => node.remove())
  /** `background-attachment: fixed` quebra html2canvas em shells PAT / silk watermark. */
  doc.querySelectorAll('.app-layout--neri-fab-refinement, html, body').forEach((node) => {
    const el = node as HTMLElement
    el.style.backgroundAttachment = 'scroll'
  })
}

export function reviewCaptureScale(width: number, height: number) {
  return Math.min(1, 1920 / Math.max(width, height))
}

export function buildReviewCaptureRect(
  rootEl: HTMLElement,
  viewport: ReturnType<typeof readViewportMetrics>,
) {
  const rootRect = rootEl.getBoundingClientRect()
  return {
    x: Math.max(0, viewport.offsetLeft + viewport.scrollX - rootRect.left),
    y: Math.max(0, viewport.offsetTop + viewport.scrollY - rootRect.top),
    scrollX: viewport.scrollX,
    scrollY: viewport.scrollY,
    width: viewport.width,
    height: viewport.height,
    windowWidth: viewport.width,
    windowHeight: viewport.height,
    scale: reviewCaptureScale(viewport.width, viewport.height),
  }
}

export function formatReviewCaptureError(error: unknown) {
  const message = error instanceof Error ? error.message : String(error ?? '')
  if (/unsupported color function/i.test(message)) {
    return (
      'A captura falhou (CSS color-mix/oklch no shell compacto). Recarregue a página após pull — o kit usa modo alternativo automaticamente.'
    )
  }
  if (/security|taint|cross.?origin/i.test(message)) {
    return 'A captura falhou (canvas bloqueado por imagem externa). Tente em outra tela ou sem fotos de terceiros.'
  }
  return 'A captura falhou. Use «Tentar captura novamente» ou cancele para voltar sem salvar.'
}

type Html2CanvasLike = (
  element: HTMLElement,
  options?: Record<string, unknown>,
) => Promise<HTMLCanvasElement>

/** Tenta foreignObjectRendering e fallback clássico (com CSS sanitizado no clone). */
export async function captureReviewRoot(
  rootEl: HTMLElement,
  html2canvas: Html2CanvasLike,
  {
    ignoreElement,
  }: {
    ignoreElement?: (element: Element) => boolean
  } = {},
) {
  const viewport = readViewportMetrics()
  const base = {
    ...buildReviewCaptureRect(rootEl, viewport),
    logging: false,
    useCORS: true,
    backgroundColor: '#ffffff',
    ignoreElements: ignoreElement,
    onclone: (clonedDoc: Document) => {
      prepareClonedDocumentForHtml2canvas(clonedDoc)
    },
  }

  let lastError: unknown
  for (const foreignObjectRendering of [true, false]) {
    try {
      const canvas = await html2canvas(rootEl, { ...base, foreignObjectRendering })
      if (canvas.width < 1 || canvas.height < 1) {
        throw new Error('empty canvas')
      }
      return { canvas, viewport }
    } catch (error) {
      lastError = error
    }
  }
  throw lastError ?? new Error('capture failed')
}

export async function shrinkJpegDataUrl(dataUrl: string, maxBytes = 2_400_000) {
  if (!dataUrl || dataUrl.length <= maxBytes) return dataUrl
  return new Promise<string>((resolve) => {
    const img = new Image()
    img.onload = () => {
      const scale = Math.min(1, Math.sqrt(maxBytes / Math.max(dataUrl.length, 1)))
      const canvas = document.createElement('canvas')
      canvas.width = Math.max(1, Math.round(img.width * scale))
      canvas.height = Math.max(1, Math.round(img.height * scale))
      const ctx = canvas.getContext('2d')
      if (!ctx) {
        resolve(dataUrl)
        return
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
      let quality = 0.75
      let out = canvas.toDataURL('image/jpeg', quality)
      while (out.length > maxBytes && quality > 0.35) {
        quality -= 0.1
        out = canvas.toDataURL('image/jpeg', quality)
      }
      resolve(out)
    }
    img.onerror = () => resolve(dataUrl)
    img.src = dataUrl
  })
}