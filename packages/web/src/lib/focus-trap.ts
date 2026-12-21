const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

/** Focusable descendants inside `root` (visible, not inside nested inert). */
export function getFocusableElements(root: HTMLElement): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter((el) => {
    if (el.hasAttribute('disabled') || el.getAttribute('aria-hidden') === 'true') return false
    if (el.closest('[inert]') && !root.contains(el.closest('[inert]')!)) return false
    const style = getComputedStyle(el)
    if (style.visibility === 'hidden' || style.display === 'none') return false
    return true
  })
}

/** Next focus index for a strict circular trap (always consumes Tab inside the layer). */
export function resolveTabWrapTarget(
  focusableCount: number,
  activeIndex: number,
  activeInsideContainer: boolean,
  focusEscapedToBody: boolean,
  shiftKey: boolean,
): number | null {
  if (focusableCount === 0) return null
  if (!activeInsideContainer || focusEscapedToBody) {
    return shiftKey ? focusableCount - 1 : 0
  }
  if (shiftKey) {
    return activeIndex <= 0 ? focusableCount - 1 : activeIndex - 1
  }
  return activeIndex === -1 || activeIndex >= focusableCount - 1 ? 0 : activeIndex + 1
}

/** Tab / Shift+Tab wrap inside a modal layer; pulls focus back when it escaped to `body`. */
export function handleTabWrapInContainer(container: HTMLElement, event: KeyboardEvent): void {
  if (event.key !== 'Tab') return
  const focusables = getFocusableElements(container)
  const active = document.activeElement instanceof HTMLElement ? document.activeElement : null
  const activeInside = active !== null && container.contains(active)
  const targetIndex = resolveTabWrapTarget(
    focusables.length,
    active ? focusables.indexOf(active) : -1,
    activeInside,
    active === document.body,
    event.shiftKey,
  )
  if (targetIndex === null) return
  event.preventDefault()
  focusables[targetIndex]?.focus()
}

export function isFocusWithinElement(container: HTMLElement | null): boolean {
  if (!container) return false
  const active = document.activeElement
  return active instanceof HTMLElement && container.contains(active)
}