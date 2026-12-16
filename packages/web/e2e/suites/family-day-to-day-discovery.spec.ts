import { test, expect } from '@playwright/test'
import { requireQaTestCredentials } from '../helpers/env'
import { ensureQaE2eSession } from '../helpers/session'
import { emulateCompactAppShell } from '../helpers/compact-shell'

test.describe('family-day-to-day-discovery', () => {
  test.beforeEach(() => {
    requireQaTestCredentials()
  })

  test('FAB compact abre captura e consulta (hub só sem perfis)', async ({ page }) => {
    await emulateCompactAppShell(page)
    await ensureQaE2eSession(page)
    await page.goto('/')
    await page.reload()

    const fab = page.getByTestId('app-mobile-fab-stack')
    await expect(fab).toBeVisible({ timeout: 20_000 })
    await fab.locator('.app-mobile-fab-stack__main').click()

    await fab.getByRole('button', { name: 'Registrar agora' }).click()
    const capture = page.getByRole('dialog', { name: 'Registro rápido' })
    await capture.waitFor({ state: 'visible' })
    await capture.getByRole('button', { name: 'Cancelar' }).click()
    await capture.waitFor({ state: 'hidden' })

    await fab.locator('.app-mobile-fab-stack__main').click()
    await fab.getByRole('button', { name: /Preparar consulta/ }).click()
    const consult = page.getByRole('dialog', { name: 'Levar na consulta' })
    await consult.waitFor({ state: 'visible' })
    await consult.getByRole('button', { name: 'Fechar' }).click()
  })

  test('hub discovery só em família vazia (P0-8 dark)', async ({ page }) => {
    await emulateCompactAppShell(page)
    await ensureQaE2eSession(page)
    await page.addInitScript(() => {
      localStorage.setItem('aiyracare-dark-mode', '1')
      const key = 'aiyracare.dismissedHints'
      const raw = localStorage.getItem(key)
      try {
        const list = raw ? (JSON.parse(raw) as string[]) : []
        const next = list.filter((id) => id !== 'day-to-day-discovery-hub')
        localStorage.setItem(key, JSON.stringify(next))
      } catch {
        /* ignore */
      }
    })
    await page.goto('/')
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')

    const hub = page.getByTestId('day-to-day-discovery-hub')
    const emptyFamily = page.getByTestId('dashboard-empty-family')
    if (await emptyFamily.isVisible().catch(() => false)) {
      await expect(hub.getByText('Dia a dia da família')).toBeVisible({ timeout: 20_000 })
      const bg = await hub.evaluate((el) => getComputedStyle(el).backgroundColor)
      expect(bg).not.toContain('255, 255, 255')
    } else {
      await expect(hub).toBeHidden()
      await expect(page.getByTestId('app-mobile-fab-stack')).toBeVisible()
    }
  })
})