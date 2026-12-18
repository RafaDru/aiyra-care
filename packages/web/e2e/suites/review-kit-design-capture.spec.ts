import { expect, test } from '@playwright/test'

/**
 * Regressão: captura review-kit em /design/* (shell compacto + color-mix).
 * Dev-only (`mountReviewKitIfEnabled`); CI preview não monta o kit — teste manual/notebook.
 */
test.describe('review-kit design gallery capture', () => {
  test('Comentar gera miniatura em /design/home?revisao=1', async ({ page }) => {
    test.skip(!!process.env.CI, 'review-kit só em vite dev; preview prod não monta overlay')
    test.skip(process.env.VITE_DESIGN_ROUTES === '0', 'design routes off')

    await page.setViewportSize({ width: 1400, height: 900 })
    await page.goto('/design/home?revisao=1')
    const launch = page.locator('.review-launch').first()
    if ((await launch.count()) === 0) {
      test.skip(true, 'sem review-kit — use vite dev e ?revisao=1')
    }
    await launch.click()
    await page.getByRole('button', { name: /Comentar/i }).click()

    const fail = page.getByText(/captura falhou/i)
    const thumb = page.locator('.review-kit img[src^="data:image/jpeg"]')
    await expect(thumb.or(fail)).toBeVisible({ timeout: 20_000 })
    await expect(fail).toHaveCount(0)
    await expect(thumb).toHaveCount(1)
  })
})