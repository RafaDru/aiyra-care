import { Fragment } from 'react'
import { useTranslation } from 'react-i18next'
import type { MainNavKey } from './app-main-nav-items.js'
import type { MobileBottomNavKey } from './mobile-menu-shell-types.js'
import { BottomNavRail } from './BottomNavRail.js'
import { MobileMenuCenterPlaceholder } from './MobileMenuCenterPlaceholder.js'
import {
  MobileNavIconEmergency,
  MobileNavIconFamily,
  MobileNavIconHome,
  MobileNavIconServices,
} from './app-mobile-bottom-nav-icons.js'

const MUTED = 'var(--text-secondary, #64748b)'
const PRIMARY = 'var(--primary, #7e22ce)'
const EMERGENCY = 'var(--emergency-nav, #cf1322)'
const FAMILY_PINK = '#ec4899'

const ROUTE_KEYS: MainNavKey[] = ['/', '/family', '/emergency']

type Props = {
  selectedKey: MobileBottomNavKey | ''
  servicesActive: boolean
  onNavigate: (path: MainNavKey) => void
  onOpenServices: () => void
  railViewportWidth?: number
}

export function BottomNavBar({
  selectedKey,
  servicesActive,
  onNavigate,
  onOpenServices,
  railViewportWidth = 390,
}: Props) {
  const { t } = useTranslation()
  const labels: Record<MainNavKey | 'services', string> = {
    '/': t('nav.dashboard'),
    '/family': t('nav.familyCompact'),
    '/emergency': t('nav.emergency'),
    '/settings': t('nav.settings'),
    services: t('nav.services'),
  }

  const renderRouteItem = (key: MainNavKey) => {
    const active = selectedKey === key
    const emergency = key === '/emergency'
    const icon =
      key === '/' ? (
        <MobileNavIconHome active={active} muted={MUTED} primary={PRIMARY} />
      ) : key === '/family' ? (
        <MobileNavIconFamily
          active={active}
          muted={MUTED}
          primary={PRIMARY}
          familyPink={FAMILY_PINK}
        />
      ) : (
        <MobileNavIconEmergency active={active} muted={MUTED} emergency={EMERGENCY} />
      )
    const family = key === '/family'
    return (
      <div key={key} className="app-mobile-bottom-nav__col">
        <button
          type="button"
          className={`app-mobile-bottom-nav__item${active ? ' app-mobile-bottom-nav__item--active' : ''}${
            emergency ? ' app-mobile-bottom-nav__item--emergency' : ''
          }`}
          aria-current={active ? 'page' : undefined}
          onClick={() => onNavigate(key)}
        >
          <span
            className={`app-mobile-bottom-nav__icon-wrap${
              active ? ' app-mobile-bottom-nav__icon-wrap--active' : ''
            }${family ? ' app-mobile-bottom-nav__icon-wrap--family' : ''}`}
            data-nav-icon-state={active ? 'filled' : 'outline'}
          >
            {icon}
          </span>
          <span className="app-mobile-bottom-nav__label">{labels[key]}</span>
        </button>
      </div>
    )
  }

  return (
    <Fragment>
      <BottomNavRail width={railViewportWidth} />
      {renderRouteItem(ROUTE_KEYS[0])}
      {renderRouteItem(ROUTE_KEYS[1])}
      <MobileMenuCenterPlaceholder />
      {renderRouteItem(ROUTE_KEYS[2])}
      <div className="app-mobile-bottom-nav__col">
        <button
          type="button"
          className={`app-mobile-bottom-nav__item${
            servicesActive ? ' app-mobile-bottom-nav__item--active' : ''
          }`}
          aria-expanded={servicesActive}
          aria-haspopup="dialog"
          onClick={onOpenServices}
        >
          <span
            className={`app-mobile-bottom-nav__icon-wrap${
              servicesActive ? ' app-mobile-bottom-nav__icon-wrap--active' : ''
            }`}
            data-nav-icon-state={servicesActive ? 'filled' : 'outline'}
          >
            <MobileNavIconServices active={servicesActive} muted={MUTED} primary={PRIMARY} />
          </span>
          <span className="app-mobile-bottom-nav__label">{labels.services}</span>
        </button>
      </div>
    </Fragment>
  )
}