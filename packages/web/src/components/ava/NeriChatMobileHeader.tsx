import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { MenuOutlined } from '@ant-design/icons'
import type { AvaExpression } from './ava-expressions.js'
import { AvaAvatar } from './AvaAvatar.js'
import {
  NERI_MOBILE_HEADER_CHIP_IDS,
  type NeriMobileHeaderChipId,
} from '../../lib/neri-mobile-chips.js'
import { NERI_MOBILE_CHIP_ICON } from '../../lib/neri-mobile-chip-icons.js'
import '../patient/patient-detail-nav.css'
import './neri-chat-mobile-header.css'

export type NeriChatMobileChipId = NeriMobileHeaderChipId

export type NeriChatMobileChip = {
  id: NeriChatMobileChipId
  label: string
  peek?: boolean
}

const DEFAULT_CHIP_IDS: NeriChatMobileChipId[] = [...NERI_MOBILE_HEADER_CHIP_IDS]

interface Props {
  expression: AvaExpression
  titleLine1: string
  titleLine2: string
  activeChip: NeriChatMobileChipId
  onChipPress: (id: NeriChatMobileChipId) => void
  onMenuPress: () => void
  onClose: () => void
  chips?: NeriChatMobileChip[]
  /** Resposta/stream ativo — pulsa o glow do badge (paridade bottom nav). */
  thinking?: boolean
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
  thinking = false,
}: Props) {
  const { t } = useTranslation()
  const chipRefs = useRef<Map<string, HTMLButtonElement>>(new Map())

  const resolvedChips: NeriChatMobileChip[] =
    chips ??
    DEFAULT_CHIP_IDS.map((id) => ({
      id,
      label: t(`ava.mobileChip.${id}`),
    }))

  useEffect(() => {
    const el = chipRefs.current.get(activeChip)
    el?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' })
  }, [activeChip])

  return (
    <header className="neri-chat-mh" data-testid="neri-chat-mobile-header">
      <div className="neri-chat-mh__title-row">
        <div
          className={[
            'neri-chat-mh__neri-badge',
            'ananeri-avatar-chrome',
            'ananeri-avatar-chrome--glow',
            'ananeri-avatar-chrome--glow-chat',
            thinking && 'ananeri-avatar-chrome--glow-thinking',
          ]
            .filter(Boolean)
            .join(' ')}
        >
          <AvaAvatar
            size={56}
            className="neri-chat-mh__neri-avatar ananeri-avatar-chrome-ring"
            expression={expression}
            analyzing={thinking}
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

      <div
        className="patient-sub-tabs-bplus patient-chrome-org-shell neri-chat-mh__chip-rail"
        data-testid="neri-chat-mobile-carousel"
      >
        <button
          type="button"
          className="patient-sub-tabs-bplus__menu"
          aria-label={t('ava.mobileMenu')}
          aria-haspopup="dialog"
          onClick={onMenuPress}
        >
          <MenuOutlined />
        </button>
        <div className="patient-sub-tabs-bplus__rail-wrap">
          <div className="patient-sub-tabs-bplus__rail" role="tablist" aria-label={t('ava.mobileCarousel')}>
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
                  className={`patient-sub-tabs-bplus__chip${selected ? ' patient-sub-tabs-bplus__chip--active' : ''}`}
                  onClick={() => onChipPress(chip.id)}
                >
                  <span className="patient-sub-tabs-bplus__chip-icon" aria-hidden>
                    {NERI_MOBILE_CHIP_ICON[chip.id]}
                  </span>
                  <span className="patient-sub-tabs-bplus__chip-label">
                    {chip.label}
                    {chip.peek ? (
                      <span className="neri-chat-mh__chip-peek" aria-hidden>
                        {' '}
                        ▸
                      </span>
                    ) : null}
                  </span>
                </button>
              )
            })}
          </div>
          <div className="patient-sub-tabs-bplus__peek-fade" aria-hidden />
        </div>
      </div>
    </header>
  )
}