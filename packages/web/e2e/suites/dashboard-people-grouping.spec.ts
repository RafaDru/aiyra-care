import { test, expect } from '@playwright/test'
import { requireQaTestCredentials } from '../helpers/env'
import { ensureQaE2eSession } from '../helpers/session'
import { emulateCompactAppShell } from '../helpers/compact-shell'

test.describe('dashboard-people-grouping', () => {
  test('Início — chips Agrupar / Visualizar e sheet de agrupamento', async ({ page }) => {
    requireQaTestCredentials()
    await emulateCompactAppShell(page)
    await ensureQaE2eSession(page)

    await expect(page.getByRole('heading', { name: 'Quem você cuida' })).toBeVisible({ timeout: 30_000 })
    await expect(page.getByTestId('dashboard-group-mode-toolbar')).toBeVisible()
    await expect(page.getByTestId('dashboard-organize-chip-group')).toBeVisible()
    await expect(page.getByTestId('dashboard-organize-chip-view')).toBeVisible()
    await expect(page.getByTestId('dashboard-organize-chip-filter')).toBeVisible()
    await expect(page.getByTestId('dashboard-organize-chip-sort')).toBeVisible()

    await page.getByTestId('dashboard-organize-chip-group').click()
    await expect(page.getByTestId('dashboard-organize-sheet')).toBeVisible()
    await expect(page.getByText('Por família')).toBeVisible()
    await expect(page.getByText('Por idade')).toBeVisible()
  })
})