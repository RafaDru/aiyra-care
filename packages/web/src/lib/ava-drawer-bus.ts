const EVENT = 'aiyracare:ava-drawer-open-change'

/** Sinaliza modo chat (drawer Neri aberto no compact) para layout / FAB / bottom nav. */
export function setAvaDrawerOpen(open: boolean): void {
  if (typeof document !== 'undefined') {
    if (open) {
      document.documentElement.dataset.neriChatMode = 'true'
    } else {
      delete document.documentElement.dataset.neriChatMode
    }
  }
  window.dispatchEvent(new CustomEvent<boolean>(EVENT, { detail: open }))
}

export function subscribeAvaDrawerOpen(handler: (open: boolean) => void): () => void {
  const listener = (event: Event) => {
    handler((event as CustomEvent<boolean>).detail)
  }
  window.addEventListener(EVENT, listener)
  return () => window.removeEventListener(EVENT, listener)
}