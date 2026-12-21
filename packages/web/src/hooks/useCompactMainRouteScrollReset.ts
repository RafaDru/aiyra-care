import { useLayoutEffect, useRef } from 'react'
import { useLocation, useNavigationType } from 'react-router-dom'
import {
  shouldResetDesignL0MainScroll,
  type RouterNavigationType,
} from '../lib/compact-main-route-scroll-reset.js'

/**
 * Resets **window** scroll when switching `/design/*` L0 gallery routes (bottom nav).
 * Does not run on authenticated compact routes or browser back/forward (POP).
 */
export function useCompactMainRouteScrollReset(designPreview: boolean) {
  const location = useLocation()
  const navigationType = useNavigationType() as RouterNavigationType
  const pathnameRef = useRef(location.pathname)

  useLayoutEffect(() => {
    const previousPathname = pathnameRef.current
    const pathname = location.pathname

    if (
      shouldResetDesignL0MainScroll({
        designPreview,
        navigationType,
        pathname,
        previousPathname,
      })
    ) {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior })
    }

    pathnameRef.current = pathname
  }, [designPreview, location.pathname, navigationType])
}