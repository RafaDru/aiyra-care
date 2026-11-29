import { test, expect } from '@playwright/test'
import { emulateCompactAppShell } from '../helpers/compact-shell'

test.describe('design-patient-chrome-preview', () => {
  test.use({ viewport: { width: 390, height: 844 } })

  test.beforeEach(async ({ page }) => {
    await emulateCompactAppShell(page)
  })

  test('bottom nav visível na galeria PAT', async ({ page }) => {
    test.skip(!process.env.VITE_DESIGN_ROUTES && process.env.CI, 'design routes off em CI')

    await page.goto('/design/patient-chrome?chrome=auto')
    await expect(page.locator('.design-chrome-preset-bar')).toHaveCount(0)
    await expect(page.getByTestId('patient-compact-profile-hero-swap')).toBeVisible()
    const bottomNav = page.getByTestId('app-mobile-bottom-nav')
    await expect(bottomNav).toBeVisible({ timeout: 15_000 })
    await expect(page.getByTestId('design-patient-chrome-rail')).toBeVisible()

    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
    const fixedBottom = await bottomNav.evaluate((el) => {
      const nav = el as HTMLElement
      const style = window.getComputedStyle(nav)
      if (style.position !== 'fixed') return false
      const rect = nav.getBoundingClientRect()
      const tolerance = 4
      return Math.abs(rect.bottom - window.innerHeight) <= tolerance
    })
    expect(fixedBottom).toBe(true)

    await expect(page.locator('.app-layout.design-preview-viewport')).not.toHaveClass(
      /app-layout--bottom-nav-dense/,
    )
    const homeIcon = page.locator('.app-mobile-bottom-nav__icon-wrap').first()
    await expect(homeIcon).toBeVisible()
    const iconsStayOpaque = await page.locator('.app-mobile-bottom-nav__icon-wrap').first().evaluate((el) => {
      const style = window.getComputedStyle(el)
      return parseFloat(style.opacity) > 0.85 && style.maxHeight !== '0px'
    })
    expect(iconsStayOpaque).toBe(true)
  })
})