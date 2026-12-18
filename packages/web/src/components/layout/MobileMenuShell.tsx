import { useTranslation } from 'react-i18next'
import { BottomNavBar } from './BottomNavBar.js'
import { NeriOrbLayer } from './NeriOrbLayer.js'
import type { MobileMenuShellProps } from './mobile-menu-shell-types.js'

export type { MobileBottomNavKey, MobileMenuShellProps } from './mobile-menu-shell-types.js'

export function MobileMenuShell({
  selectedKey,
  onNavigate,
  onOpenServices,
  onOpenNeriChat,
  servicesActive,
  railViewportWidth,
}: MobileMenuShellProps) {
  const { t } = useTranslation()

  return (
    <nav
      className="app-mobile-bottom-nav"
      data-testid="mobile-menu-shell"
      aria-label={t('nav.main')}
    >
      <BottomNavBar
        selectedKey={selectedKey}
        servicesActive={servicesActive}
        onNavigate={onNavigate}
        onOpenServices={onOpenServices}
        railViewportWidth={railViewportWidth}
      />
      <NeriOrbLayer onOpenNeriChat={onOpenNeriChat} />
    </nav>
  )
}