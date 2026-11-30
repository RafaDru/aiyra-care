import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import type { AvaExpression } from './ava-expressions.js'
import { AvaAvatar } from './AvaAvatar.js'
import './neri-chat-mobile-header.css'

export type NeriChatMobileChipId =
  | 'pessoa'
  | 'falar'
  | 'conversas'
  | 'anexar'
  | 'vacinas'

export type NeriChatMobileChip = {
  id: NeriChatMobileChipId
  label: string
  peek?: boolean
}

const DEFAULT_CHIP_IDS: NeriChatMobileChipId[] = [
  'pessoa',
  'falar',
  'conversas',
  'anexar',
  'vacinas',
]

interface Props {
  expression: AvaExpression
  titleLine1: string
  titleLine2: string
  activeChip: NeriChatMobileChipId
  onChipPress: (id: NeriChatMobileChipId) => void
  onMenuPress: () => void
  onClose: () => void
  chips?: NeriChatMobileChip[]
}

export function NeriChatMobileHeader({
  expression,
  titleLine1,
  titleLine2,
  activeChip,
  onChipPress,
  onMenuPress,
  onClose,
  chips,
}: Props) {
  const { t } = useTranslation()
  const chipRefs = useRef<Map<string, HTMLButtonElement>>(new Map())

  const resolvedChips: NeriChatMobileChip[] =
    chips ??
    DEFAULT_CHIP_IDS.map((id) => ({
      id,
      label: t(`ava.mobileChip.${id}`),
      peek: id === 'vacinas',
    }))

  useEffect(() => {
    const el = chipRefs.current.get(activeChip)
    el?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' })
  }, [activeChip])

  return (
    <header className="neri-chat-mh" data-testid="neri-chat-mobile-header">
      <div className="neri-chat-mh__title-row">
        <div className="neri-chat-mh__neri-badge">
          <AvaAvatar
            size={56}
            className="neri-chat-mh__neri-avatar"
            expression={expression}
            softCrossfade
            crossfadeVariant="lite"
          />
          <span className="neri-chat-mh__neri-pill" aria-hidden>
            {t('ava.name')}
          </span>
        </div>
        <div className="neri-chat-mh__session-title">
          <p className="neri-chat-mh__session-line1">{titleLine1}</p>
          <p className="neri-chat-mh__session-line2">{titleLine2}</p>
        </div>
        <button
          type="button"
          className="neri-chat-mh__close"
          aria-label={t('common.close')}
          onClick={onClose}
        >
          ×
        </button>
      </div>

      <div className="neri-chat-mh__actions-row">
        <button
          type="button"
          className="neri-chat-mh__menu"
          aria-label={t('ava.mobileMenu')}
          aria-haspopup="dialog"
          onClick={onMenuPress}
        >
          ≡
        </button>
        <div className="neri-chat-mh__carousel" data-testid="neri-chat-mobile-carousel">
          <div
            className="neri-chat-mh__carousel-rail"
            role="tablist"
            aria-label={t('ava.mobileCarousel')}
          >
            {resolvedChips.map((chip) => {
              const selected = activeChip === chip.id
              return (
                <button
                  key={chip.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  ref={(node) => {
                    if (node) chipRefs.current.set(chip.id, node)
                    else chipRefs.current.delete(chip.id)
                  }}
                  className={`neri-chat-mh__chip${selected ? ' neri-chat-mh__chip--active' : ''}`}
                  onClick={() => onChipPress(chip.id)}
                >
                  {chip.label}
                  {chip.peek ? (
                    <span className="neri-chat-mh__chip-peek" aria-hidden>
                      ▸
                    </span>
                  ) : null}
                </button>
              )
            })}
          </div>
          <div className="neri-chat-mh__carousel-peek" aria-hidden />
        </div>
      </div>
    </header>
  )
}