import { chromium } from 'playwright'

const base = process.env.PREVIEW_URL ?? 'http://127.0.0.1:4173'
const out = process.env.OUT ?? '/cursor/stores/self/media/neri-from-pat-preview-2026-11-30.png'

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 390, height: 844 } })
await page.goto(`${base}/design/patient-chrome?chrome=collapsed`)
await page.getByTestId('design-patient-chrome-preview').waitFor({ timeout: 15000 })
const cookieOk = page.getByRole('button', { name: /Entendi|Got it/i })
if (await cookieOk.isVisible().catch(() => false)) await cookieOk.click()
await page.locator('.app-mobile-bottom-nav__neri').click({ force: true })
await page.getByTestId('neri-chat-mobile-header').waitFor({ timeout: 15000 })
await page.screenshot({ path: out, fullPage: false })
await browser.close()
console.log(`saved ${out}`)