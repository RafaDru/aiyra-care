import { useTranslation } from 'react-i18next'
import { AvaAvatar } from '../ava/AvaAvatar.js'

type Props = {
  onOpenNeriChat: () => void
}

export function NeriOrbLayer({ onOpenNeriChat }: Props) {
  const { t } = useTranslation()

  return (
    <button
      type="button"
      className="app-mobile-bottom-nav__neri-overlay"
      data-testid="app-mobile-bottom-nav-neri"
      aria-label={t('ava.openChat')}
      onClick={onOpenNeriChat}
    >
      <span className="app-mobile-bottom-nav__neri-inner">
        <AvaAvatar
          size={48}
          className="app-mobile-bottom-nav__neri-avatar"
          expression="present"
          softCrossfade
          crossfadeVariant="lite"
        />
      </span>
      <span className="app-mobile-bottom-nav__neri-caption">{t('nav.neriChat')}</span>
    </button>
  )
}