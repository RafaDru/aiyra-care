import type { MainNavKey } from '../components/layout/app-main-nav-items.js'
import type { MobileBottomNavKey } from '../components/layout/mobile-menu-shell-types.js'

export const DESIGN_INDEX_PATH = '/design'
export const DESIGN_HOME_PATH = '/design/home'
export const DESIGN_FAMILY_PATH = '/design/family'
export const DESIGN_EMERGENCY_PATH = '/design/emergency'
export const DESIGN_INTEGRATIONS_PATH = '/design/integrations'
export const DESIGN_SERVICES_PATH = '/design/services'
export const DESIGN_NERI_CHAT_PATH = '/design/neri-chat'

/** Prod nav key → rota galeria (bottom nav / sider). */
export function designRouteForMainNav(path: MainNavKey): string {
  switch (path) {
    case '/':
      return DESIGN_HOME_PATH
    case '/family':
      return DESIGN_FAMILY_PATH
    case '/emergency':
      return DESIGN_EMERGENCY_PATH
    case '/settings':
      return DESIGN_SERVICES_PATH
    default:
      return DESIGN_HOME_PATH
  }
}

/** Mapeia pathname `/design/*` para chave de bottom nav (como prod). */
export function designNavSelectedKey(pathname: string): MobileBottomNavKey | '' {
  if (pathname === DESIGN_HOME_PATH || pathname.startsWith(`${DESIGN_HOME_PATH}/`)) return '/'
  if (pathname === DESIGN_FAMILY_PATH || pathname.startsWith(`${DESIGN_FAMILY_PATH}/`)) return '/family'
  if (pathname === DESIGN_EMERGENCY_PATH || pathname.startsWith(`${DESIGN_EMERGENCY_PATH}/`)) return '/emergency'
  if (pathname === DESIGN_SERVICES_PATH || pathname.startsWith(`${DESIGN_SERVICES_PATH}/`)) return 'services'
  if (pathname === DESIGN_INTEGRATIONS_PATH) return ''
  return ''
}

export function isDesignL0GalleryPath(pathname: string): boolean {
  return (
    pathname === DESIGN_HOME_PATH ||
    pathname === DESIGN_FAMILY_PATH ||
    pathname === DESIGN_EMERGENCY_PATH ||
    pathname === DESIGN_INTEGRATIONS_PATH ||
    pathname === DESIGN_SERVICES_PATH
  )
}