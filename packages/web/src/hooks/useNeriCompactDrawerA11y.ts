import { useCallback, useEffect, useRef } from 'react'
import {
  getFocusableElements,
  handleTabWrapInContainer,
  isFocusWithinElement,
} from '../lib/focus-trap.js'

/** Ant Design 6: focusable shell is `.ant-drawer-section` inside the open drawer. */
const CHAT_TRAP_SEL = '.ava-chat-drawer--compact.ant-drawer-open .ant-drawer-section'
const SUBSHEET_TRAP_SEL = '.neri-chat-mh__subsheet.ant-drawer-open .ant-drawer-section'
const NERI_ORB_TRIGGER = '[data-testid="app-mobile-bottom-nav-neri"]'

const INERT_APP_SELECTORS = [
  '.app-main-content',
  '.app-mobile-bottom-nav',
  '.app-mobile-capture-fab-stack',
  '.app-header.app-header--compact-brand',
  '.design-preview-scope-notice',
]

function setInertSelectors(inert: boolean) {
  for (const sel of INERT_APP_SELECTORS) {
    document.querySelectorAll(sel).forEach((node) => {
      if (!(node instanceof HTMLElement)) return
      if (inert) node.setAttribute('inert', '')
      else node.removeAttribute('inert')
    })
  }
}

type Options = {
  enabled: boolean
  chatOpen: boolean
  mobileSubSheetOpen: boolean
  onCloseSubSheet: () => void
  onCloseChat: () => void
}

/**
 * Compact Neri stack: inert page chrome, trap Tab in active drawer layer (sub-sheet over chat).
 */
export function useNeriCompactDrawerA11y({
  enabled,
  chatOpen,
  mobileSubSheetOpen,
  onCloseSubSheet,
  onCloseChat,
}: Options) {
  const triggerRef = useRef<HTMLElement | null>(null)

  const activeTrapContainer = useCallback((): HTMLElement | null => {
    if (!enabled || !chatOpen) return null
    if (mobileSubSheetOpen) {
      const subsheets = document.querySelectorAll<HTMLElement>(SUBSHEET_TRAP_SEL)
      return subsheets.length ? subsheets[subsheets.length - 1]! : null
    }
    return document.querySelector<HTMLElement>(CHAT_TRAP_SEL)
  }, [enabled, chatOpen, mobileSubSheetOpen])

  const restoreOrbFocus = useCallback(() => {
    const el =
      triggerRef.current ??
      document.querySelector<HTMLElement>(NERI_ORB_TRIGGER)
    el?.focus({ preventScroll: true })
  }, [])

  useEffect(() => {
    if (!enabled || !chatOpen) {
      setInertSelectors(false)
      document.querySelector<HTMLElement>(CHAT_TRAP_SEL)?.removeAttribute('inert')
      return
    }

    triggerRef.current = document.querySelector<HTMLElement>(NERI_ORB_TRIGGER)
    setInertSelectors(true)

    const chatContent = document.querySelector<HTMLElement>(CHAT_TRAP_SEL)
    if (chatContent) {
      if (mobileSubSheetOpen) chatContent.setAttribute('inert', '')
      else chatContent.removeAttribute('inert')
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Tab') {
        const container = activeTrapContainer()
        if (container) handleTabWrapInContainer(container, event)
        return
      }
      if (event.key !== 'Escape' || !enabled || !chatOpen) return
      const chatContainer = document.querySelector<HTMLElement>(CHAT_TRAP_SEL)
      const subsheetContainer = document.querySelector<HTMLElement>(SUBSHEET_TRAP_SEL)
      if (mobileSubSheetOpen && subsheetContainer) {
        event.preventDefault()
        event.stopPropagation()
        onCloseSubSheet()
        const next = chatContainer ? getFocusableElements(chatContainer)[0] : null
        next?.focus()
        return
      }
      const focusInStack =
        isFocusWithinElement(chatContainer) || isFocusWithinElement(subsheetContainer)
      if (!focusInStack) {
        event.preventDefault()
        event.stopPropagation()
        onCloseChat()
        restoreOrbFocus()
      }
    }

    document.addEventListener('keydown', onKeyDown, true)
    return () => {
      document.removeEventListener('keydown', onKeyDown, true)
      setInertSelectors(false)
      chatContent?.removeAttribute('inert')
    }
  }, [
    enabled,
    chatOpen,
    mobileSubSheetOpen,
    activeTrapContainer,
    onCloseSubSheet,
    onCloseChat,
    restoreOrbFocus,
  ])

  useEffect(() => {
    if (enabled && chatOpen && mobileSubSheetOpen) {
      requestAnimationFrame(() => {
        const container = document.querySelector<HTMLElement>(SUBSHEET_TRAP_SEL)
        const first = container ? getFocusableElements(container)[0] : null
        first?.focus()
      })
    }
  }, [enabled, chatOpen, mobileSubSheetOpen])

  return { restoreOrbFocus }
}