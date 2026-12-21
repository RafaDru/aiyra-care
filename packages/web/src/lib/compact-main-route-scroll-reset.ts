import { isDesignL0GalleryPath } from './design-preview-nav.js'

export type RouterNavigationType = 'POP' | 'PUSH' | 'REPLACE'

/**
 * Galeria L0 only: `window` scroll reset on bottom-nav route changes.
 * Prod compact PWA and browser back (POP) are excluded — scroll position is preserved.
 */
export function shouldResetDesignL0MainScroll(input: {
  designPreview: boolean
  navigationType: RouterNavigationType
  pathname: string
  previousPathname: string
}): boolean {
  const { designPreview, navigationType, pathname, previousPathname } = input
  if (!designPreview) return false
  if (navigationType === 'POP') return false
  if (pathname === previousPathname) return false
  if (!isDesignL0GalleryPath(pathname)) return false
  return true
}