import { expect, test } from '@playwright/test'

/** PAT — orb Neri preso ao rail fixo; não sobe com scroll do dashboard. */
test.describe('design home Neri orb', () => {
  test.use({ viewport: { width: 390, height: 844 } })

  test('orb center overlaps arch (~half radius above rail top)', async ({ page }) => {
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
        innerCenterY: cy,
      }
    })
    expect(beforeScroll?.position).toBe('fixed')
    expect(beforeScroll?.gapCenterToRailTop).toBeGreaterThan(-34)
    expect(beforeScroll?.gapCenterToRailTop).toBeLessThan(-20)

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