import { useEffect, useRef } from 'react'
import type { AvaExpression } from '../../ava/ava-expressions.js'
import { AvaAvatar } from '../../ava/AvaAvatar.js'
import './neri-chat-preview.css'

export type NeriChatCarouselChipId =
  | 'pessoa'
  | 'falar'
  | 'conversas'
  | 'anexar'
  | 'vacinas'

const CAROUSEL_CHIPS: { id: NeriChatCarouselChipId; label: string; peek?: boolean }[] = [
  { id: 'pessoa', label: 'Pessoa' },
  { id: 'falar', label: 'Falar sobre' },
  { id: 'conversas', label: 'Conversas' },
  { id: 'anexar', label: 'Anexar' },
  { id: 'vacinas', label: 'Vacinas', peek: true },
]

interface Props {
  expression: AvaExpression
  titleLine1: string
  titleLine2: string
  activeChip: NeriChatCarouselChipId
  onChipChange: (id: NeriChatCarouselChipId) => void
}

export function NeriChatPreviewHeader({
  expression,
  titleLine1,
  titleLine2,
  activeChip,
  onChipChange,
}: Props) {
  const chipRefs = useRef<Map<string, HTMLButtonElement>>(new Map())

  useEffect(() => {
    const el = chipRefs.current.get(activeChip)
    el?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' })
  }, [activeChip])

  return (
    <header className="neri-chat-preview-header" data-testid="neri-chat-preview-header">
      <div className="neri-chat-preview-header__title-row">
        <div className="neri-chat-preview-neri-badge">
          <AvaAvatar
            size={56}
            className="neri-chat-preview-neri-badge__avatar"
            expression={expression}
            softCrossfade
            crossfadeVariant="lite"
          />
          <span className="neri-chat-preview-neri-badge__pill" aria-hidden>
            Neri
          </span>
        </div>
        <div className="neri-chat-preview-session-title">
          <p className="neri-chat-preview-session-title__line1">{titleLine1}</p>
          <p className="neri-chat-preview-session-title__line2">{titleLine2}</p>
        </div>
        <button
          type="button"
          className="neri-chat-preview-header__close"
          aria-label="Fechar chat"
          tabIndex={-1}
        >
          ×
        </button>
      </div>

      <div className="neri-chat-preview-header__actions-row">
        <button
          type="button"
          className="neri-chat-preview-header__menu"
          aria-label="Menu do chat"
          tabIndex={-1}
        >
          ≡
        </button>
        <div className="neri-chat-preview-carousel" data-testid="neri-chat-preview-carousel">
          <div className="neri-chat-preview-carousel__rail" role="tablist" aria-label="Atalhos do chat">
            {CAROUSEL_CHIPS.map((chip) => {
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
                  className={`neri-chat-preview-carousel__chip${
                    selected ? ' neri-chat-preview-carousel__chip--active' : ''
                  }`}
                  onClick={() => onChipChange(chip.id)}
                >
                  {chip.label}
                  {chip.peek ? (
                    <span className="neri-chat-preview-carousel__chip-peek" aria-hidden>
                      ▸
                    </span>
                  ) : null}
                </button>
              )
            })}
          </div>
          <div className="neri-chat-preview-carousel__peek" aria-hidden />
        </div>
      </div>
    </header>
  )
}