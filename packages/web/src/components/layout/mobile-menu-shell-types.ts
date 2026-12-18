import type { MainNavKey } from './app-main-nav-items.js'

export type MobileBottomNavKey = MainNavKey | 'services'

export type MobileMenuShellProps = {
  selectedKey: MobileBottomNavKey | ''
  onNavigate: (path: MainNavKey) => void
  onOpenServices: () => void
  onOpenNeriChat: () => void
  servicesActive: boolean
  /** Galeria: largura do rail SVG (default 390). */
  railViewportWidth?: number
}