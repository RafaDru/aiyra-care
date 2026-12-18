import { expect, test } from '@playwright/test'

import {
  NERI_ARCH_APEX_ABOVE_RAIL,
  NERI_ORB_CENTER_ABOVE_RAIL,
} from '../../src/lib/compact-bottom-nav-rail-metrics.js'

/** PAT — orb Neri preso ao rail fixo; não sobe com scroll do dashboard. */
test.describe('design home Neri orb', () => {
  test.use({ viewport: { width: 390, height: 844 } })

  /** `gap*ToRailTop` negativo = acima do topo reto do rail (`getBoundingClientRect`). */
  const centerGapLo = -(NERI_ORB_CENTER_ABOVE_RAIL + 4)
  const centerGapHi = -(NERI_ORB_CENTER_ABOVE_RAIL - 4)
  const apexGapLo = -(NERI_ARCH_APEX_ABOVE_RAIL + 4)
  const apexGapHi = -(NERI_ARCH_APEX_ABOVE_RAIL - 4)

  test('orb top near arch apex; center seated in cup (not half hull over list)', async ({ page }) => {
    test.skip(!!process.env.CI, 'vite dev / design shell — notebook smoke')

    await page.goto('/design/home')
    await expect(page.getByTestId('app-mobile-bottom-nav')).toBeVisible()

    const beforeScroll = await page.evaluate(() => {
      const inner = document.querySelector('.app-mobile-bottom-nav__neri-inner')
      const rail = document.querySelector('.app-mobile-bottom-nav__rail')
      const nav = document.querySelector('.app-mobile-bottom-nav')
      if (!inner || !rail || !nav) return null
      const ir = inner.getBoundingClientRect()
      const rr = rail.getBoundingClientRect()
      const cy = (ir.top + ir.bottom) / 2
      return {
        position: getComputedStyle(nav).position,
        gapCenterToRailTop: cy - rr.top,
        gapTopToRailTop: ir.top - rr.top,
        innerCenterY: cy,
      }
    })
    expect(beforeScroll?.position).toBe('fixed')
    expect(beforeScroll?.gapCenterToRailTop).toBeGreaterThan(centerGapLo)
    expect(beforeScroll?.gapCenterToRailTop).toBeLessThan(centerGapHi)
    expect(beforeScroll?.gapTopToRailTop).toBeGreaterThan(apexGapLo)
    expect(beforeScroll?.gapTopToRailTop).toBeLessThan(apexGapHi)

    await page.evaluate(() => window.scrollTo(0, 600))
    const afterScroll = await page.evaluate(() => {
      const inner = document.querySelector('.app-mobile-bottom-nav__neri-inner')
      if (!inner) return null
      const ir = inner.getBoundingClientRect()
      return (ir.top + ir.bottom) / 2
    })
    expect(afterScroll).toBeCloseTo(beforeScroll!.innerCenterY, 0)
  })
})