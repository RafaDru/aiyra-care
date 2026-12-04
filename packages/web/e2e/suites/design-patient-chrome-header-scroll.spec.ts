import { test, expect } from '@playwright/test'

test.describe('design-patient-chrome header scroll', () => {
  test.use({ viewport: { width: 390, height: 844 } })

  test('conteúdo não aparece através da faixa do header ao rolar (chrome=auto)', async ({ page }) => {
    await page.goto('/design/patient-chrome?chrome=auto')
    await expect(page.getByTestId('design-patient-chrome-preview')).toBeVisible({ timeout: 15_000 })

    const header = page.locator('.app-header--compact-brand')
    await expect(header).toBeVisible()

    await page.evaluate(() => window.scrollTo({ top: 900, behavior: 'instant' }))
    await page.waitForTimeout(300)

    const headerOccludesContent = await page.evaluate(() => {
      const headerEl = document.querySelector<HTMLElement>('.app-header--compact-brand')
      if (!headerEl) return false
      const rect = headerEl.getBoundingClientRect()
      const sampleYs = [rect.top + rect.height * 0.25, rect.top + rect.height * 0.5, rect.top + rect.height * 0.75]
      const sampleX = rect.left + rect.width * 0.55
      const blockedSelectors = ['.design-preview-vaccine-row', '.patient-compact-profile-hero']

      return sampleYs.every((y) => {
        const hit = document.elementFromPoint(sampleX, y)
        if (!hit) return false
        if (headerEl.contains(hit)) return true
        return !blockedSelectors.some((sel) => hit.closest(sel))
      })
    })

    expect(headerOccludesContent).toBe(true)

    const headerBottom = await page.evaluate(() => {
      const headerEl = document.querySelector<HTMLElement>('.app-header--compact-brand')
      if (!headerEl) return 0
      return headerEl.getBoundingClientRect().bottom
    })
    const stickyNavBox = await page.locator('[data-testid="design-patient-chrome-rail"]').boundingBox()
    expect(stickyNavBox).not.toBeNull()
    expect(headerBottom).toBeGreaterThan(40)
    expect(stickyNavBox!.y).toBeGreaterThanOrEqual(headerBottom - 2)
  })

  test('Neri — centro do avatar alinha com arco do rail (chrome=auto)', async ({ page }) => {
    await page.goto('/design/patient-chrome?chrome=auto')
    await expect(page.getByTestId('design-patient-chrome-preview')).toBeVisible({ timeout: 15_000 })
    await page.getByRole('button', { name: /entendi/i }).click({ timeout: 5_000 }).catch(() => {})

    const metrics = await page.evaluate(() => {
      const inner = document.querySelector<HTMLElement>('.app-mobile-bottom-nav__neri-inner')
      const photo = document.querySelector<HTMLElement>('.app-mobile-bottom-nav__neri-inner .ava-avatar__photo')
      const rail = document.querySelector<HTMLElement>('.app-mobile-bottom-nav__rail')
      if (!inner || !photo || !rail) return null
      const ir = inner.getBoundingClientRect()
      const pr = photo.getBoundingClientRect()
      const rr = rail.getBoundingClientRect()
      const lift = parseFloat(
        getComputedStyle(document.documentElement).getPropertyValue('--compact-neri-visual-lift') || '2.88',
      )
      const archCenterY = rr.top - lift
      const archCenterX = rr.left + rr.width / 2
      const hullCenterY = ir.top + ir.height / 2
      const hullCenterX = ir.left + ir.width / 2
      const photoCenterY = pr.top + pr.height / 2
      const photoCenterX = pr.left + pr.width / 2
      return {
        archCenterY,
        hullCenterY,
        photoCenterY,
        hullDeltaY: Math.abs(hullCenterY - archCenterY),
        hullDeltaX: Math.abs(hullCenterX - archCenterX),
        photoDeltaY: Math.abs(photoCenterY - archCenterY),
        photoDeltaX: Math.abs(photoCenterX - archCenterX),
      }
    })

    expect(metrics).not.toBeNull()
    expect(metrics!.hullDeltaY).toBeLessThan(2.5)
    expect(metrics!.hullDeltaX).toBeLessThan(2)
    expect(metrics!.photoDeltaY).toBeLessThan(8)
    expect(metrics!.photoDeltaX).toBeLessThan(6)

    await page.locator('.app-mobile-bottom-nav').screenshot({
      path: 'test-results/design-patient-chrome-bottom-nav-390.png',
    })
  })

  test('Neri — círculo acima do rail abre chat (chrome=auto)', async ({ page }) => {
    await page.goto('/design/patient-chrome?chrome=auto')
    await expect(page.getByTestId('design-patient-chrome-preview')).toBeVisible({ timeout: 15_000 })

    const circleHit = await page.evaluate(() => {
      const inner = document.querySelector<HTMLElement>('.app-mobile-bottom-nav__neri-inner')
      const btn = document.querySelector<HTMLElement>('[data-testid="app-mobile-bottom-nav-neri"]')
      if (!inner || !btn) return null
      const ir = inner.getBoundingClientRect()
      const br = btn.getBoundingClientRect()
      const tapY = ir.top + ir.height * 0.22
      return {
        x: ir.left + ir.width / 2,
        y: tapY,
        inBtn: tapY >= br.top && tapY <= br.bottom,
      }
    })
    expect(circleHit).not.toBeNull()
    expect(circleHit!.inBtn).toBe(true)

    await page.mouse.click(circleHit!.x, circleHit!.y)
    await expect(page.locator('.ava-chat-drawer--compact .ant-drawer-content-wrapper')).toBeVisible({
      timeout: 10_000,
    })
  })
})