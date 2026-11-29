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

    const iconFootprints = await page.evaluate(() => {
      const rect = (sel: string) => document.querySelector(sel)?.getBoundingClientRect().width ?? 0
      return {
        home: rect('.app-mobile-bottom-nav__col:nth-child(1) .app-mobile-bottom-nav__icon-wrap svg'),
        family: rect('.app-mobile-bottom-nav__icon-wrap--family svg'),
      }
    })
    expect(iconFootprints.family).toBeGreaterThanOrEqual(19)
    expect(iconFootprints.family).toBeGreaterThanOrEqual(iconFootprints.home * 0.95)

    const orgOpacityCompact = await page.locator('.app-layout').evaluate((el) =>
      parseFloat(getComputedStyle(el).getPropertyValue('--compact-organizational-surface-opacity').trim()),
    )
    expect(orgOpacityCompact).toBeCloseTo(0.9, 2)
  })

  test('header compact-brand 35% wash no PAT expandido', async ({ page }) => {
    test.skip(!process.env.VITE_DESIGN_ROUTES && process.env.CI, 'design routes off em CI')

    await page.goto('/design/patient-chrome?chrome=expanded')
    await expect(page.locator('.app-header.app-header--compact-brand')).toBeVisible()

    const headerOpacity = await page.locator('.app-layout').evaluate((el) => {
      return parseFloat(getComputedStyle(el).getPropertyValue('--compact-header-surface-opacity').trim())
    })
    expect(headerOpacity).toBeCloseTo(0.35, 2)

    const mainGap = await page.locator('.app-layout').evaluate((el) =>
      parseFloat(getComputedStyle(el).getPropertyValue('--compact-patient-main-gap-top').trim()),
    )
    expect(mainGap).toBeCloseTo(4, 1)

    await expect(page.locator('.app-layout')).toHaveClass(/app-layout--patient-chrome-expanded/)

    const lockup = page.locator('img.app-header__lockup-full')
    await expect(lockup).toBeVisible({ timeout: 10_000 })

    const lockupBand = await lockup.evaluate((img) => {
      const header = img.closest('.app-header--compact-brand') as HTMLElement
      const hr = header.getBoundingClientRect()
      const ir = img.getBoundingClientRect()
      const topGap = ir.top - hr.top
      const bottomGap = hr.bottom - ir.bottom
      return { topGap, bottomGap, logoH: ir.height }
    })
    expect(lockupBand.logoH).toBeGreaterThanOrEqual(38)
    expect(Math.abs(lockupBand.topGap - lockupBand.bottomGap)).toBeLessThan(2.5)

    const activeFooterRodape = async (sel: string) =>
      page.locator(sel).first().evaluate((el) => {
        const after = getComputedStyle(el, '::after')
        const h = parseFloat(after.height)
        return (
          after.content !== 'none' &&
          h >= 2.5 &&
          (after.backgroundImage !== 'none' || parseFloat(after.opacity) > 0.01)
        )
      })

    expect(await activeFooterRodape('.patient-macro-tile--active')).toBe(true)
    expect(await activeFooterRodape('.patient-sub-tabs-bplus__chip--active')).toBe(true)

    await expect(page.locator('.patient-macro-tile--active .patient-macro-tile__icon')).toHaveAttribute(
      'data-nav-icon-state',
      'filled',
    )
    await expect(
      page.locator('.patient-sub-tabs-bplus__chip--active .patient-sub-tabs-bplus__chip-icon'),
    ).toHaveAttribute('data-nav-icon-state', 'filled')
  })

  test('shells organizacionais — um nó, ::before org, card transparente', async ({ page }) => {
    test.skip(!process.env.VITE_DESIGN_ROUTES && process.env.CI, 'design routes off em CI')

    await page.goto('/design/patient-chrome?chrome=expanded')

    const shells = [
      '.patient-section-nav--compact-grid',
      '.patient-sub-tabs-bplus',
      '.patient-tab-body--compact',
    ] as const

    const probe = async () => {
      const out: Record<string, { beforeBg: string; hasOrgClass: boolean }> = {}
      for (const sel of shells) {
        const locator = page.locator(sel)
        await expect(locator).toHaveCount(1)
        out[sel] = await locator.evaluate((el) => {
          const before = getComputedStyle(el, '::before')
          return {
            beforeBg: before.backgroundColor,
            hasOrgClass: el.classList.contains('patient-chrome-org-shell'),
          }
        })
      }
      const card = await page.locator('.patient-chrome-content-stack').evaluate((el) => {
        const style = getComputedStyle(el)
        return { bg: style.backgroundColor, bodyBg: getComputedStyle(el.querySelector('.ant-card-body')!).backgroundColor }
      })
      return { shells: out, card }
    }

    const top = await probe()
    expect(top.card.bg).toMatch(/rgba\(0,\s*0,\s*0,\s*0\)|transparent/i)
    expect(top.card.bodyBg).toMatch(/rgba\(0,\s*0,\s*0,\s*0\)|transparent/i)
    const orgOpacity = await page.locator('.app-layout').evaluate((el) =>
      parseFloat(getComputedStyle(el).getPropertyValue('--compact-organizational-surface-opacity').trim()),
    )
    expect(orgOpacity).toBeCloseTo(0.4, 2)

    for (const sel of shells) {
      expect(top.shells[sel].hasOrgClass, sel).toBe(true)
      expect(top.shells[sel].beforeBg, `${sel} ::before`).not.toBe('rgba(0, 0, 0, 0)')
    }

    await page.evaluate(() => window.scrollTo(0, 420))
    await page.waitForTimeout(200)

    const scrolled = await probe()
    for (const sel of shells) {
      expect(scrolled.shells[sel].hasOrgClass).toBe(top.shells[sel].hasOrgClass)
      expect(scrolled.shells[sel].beforeBg).toBe(top.shells[sel].beforeBg)
    }
  })

  test('header compact-brand 35% wash no PAT expandido', async ({ page }) => {
    test.skip(!process.env.VITE_DESIGN_ROUTES && process.env.CI, 'design routes off em CI')

    await page.goto('/design/patient-chrome?chrome=expanded')
    await expect(page.locator('.app-header.app-header--compact-brand')).toBeVisible()

    const headerOpacity = await page.locator('.app-layout').evaluate((el) => {
      return parseFloat(getComputedStyle(el).getPropertyValue('--compact-header-surface-opacity').trim())
    })
    expect(headerOpacity).toBeCloseTo(0.35, 2)

    const mainGap = await page.locator('.app-layout').evaluate((el) =>
      parseFloat(getComputedStyle(el).getPropertyValue('--compact-patient-main-gap-top').trim()),
    )
    expect(mainGap).toBeCloseTo(4, 1)
  })

  test('conteúdo não passa por baixo do carrossel B+ (faixa interna)', async ({ page }) => {
    test.skip(!process.env.VITE_DESIGN_ROUTES && process.env.CI, 'design routes off em CI')

    await page.goto('/design/patient-chrome?chrome=collapsed')
    await page.evaluate(() => {
      window.scrollTo(0, 0)
      document.querySelector('.patient-detail-sticky-nav')?.scrollIntoView({ block: 'start' })
    })
    await page.waitForTimeout(150)
    const band = page.getByTestId('patient-chrome-scroll-band')
    await expect(band).toBeVisible()
    const bandScrollable = await band.evaluate((el) => el.scrollHeight > el.clientHeight + 8)
    expect(bandScrollable).toBe(true)

    const probeLeak = () =>
      page.evaluate(() => {
        const rail = document.querySelector('.patient-sub-tabs-bplus')!.getBoundingClientRect()
        const band = document.querySelector('.patient-chrome-scroll-band')!.getBoundingClientRect()
        const row = document.querySelector('.design-preview-vaccine-row')!.getBoundingClientRect()
        const bandBelowRail = band.top >= rail.bottom - 2
        const cx = (row.left + row.right) / 2
        const cy = (row.top + row.bottom) / 2
        const hit = document.elementFromPoint(cx, cy)
        const rowHit = Boolean(hit && row instanceof Element && (row === hit || row.contains(hit)))
        const leakedUnderCarousel = rowHit && row.top < rail.bottom - 2
        return { bandBelowRail, leakedUnderCarousel, railBottom: rail.bottom, bandTop: band.top, rowTop: row.top }
      })

    const atTop = await probeLeak()
    expect(atTop.bandBelowRail).toBe(true)
    expect(atTop.rowTop).toBeGreaterThanOrEqual(atTop.railBottom - 2)

    await band.evaluate((el) => {
      el.scrollTop = 200
    })
    const scrolled = await probeLeak()
    expect(scrolled.bandBelowRail).toBe(true)
    expect(scrolled.leakedUnderCarousel).toBe(false)
  })

  test('shells organizacionais — um nó, ::before org, card transparente', async ({ page }) => {
    test.skip(!process.env.VITE_DESIGN_ROUTES && process.env.CI, 'design routes off em CI')

    await page.goto('/design/patient-chrome?chrome=expanded')

    const shells = [
      '.patient-section-nav--compact-grid',
      '.patient-sub-tabs-bplus',
      '.patient-tab-body--compact',
    ] as const

    const probe = async () => {
      const out: Record<string, { beforeBg: string; hasOrgClass: boolean }> = {}
      for (const sel of shells) {
        const locator = page.locator(sel)
        await expect(locator).toHaveCount(1)
        out[sel] = await locator.evaluate((el) => {
          const before = getComputedStyle(el, '::before')
          return {
            beforeBg: before.backgroundColor,
            hasOrgClass: el.classList.contains('patient-chrome-org-shell'),
          }
        })
      }
      const card = await page.locator('.patient-chrome-content-stack').evaluate((el) => {
        const style = getComputedStyle(el)
        return { bg: style.backgroundColor, bodyBg: getComputedStyle(el.querySelector('.ant-card-body')!).backgroundColor }
      })
      return { shells: out, card }
    }

    const top = await probe()
    expect(top.card.bg).toMatch(/rgba\(0,\s*0,\s*0,\s*0\)|transparent/i)
    expect(top.card.bodyBg).toMatch(/rgba\(0,\s*0,\s*0,\s*0\)|transparent/i)
    const orgOpacity = await page.locator('.app-layout').evaluate((el) =>
      parseFloat(getComputedStyle(el).getPropertyValue('--compact-organizational-surface-opacity').trim()),
    )
    expect(orgOpacity).toBeCloseTo(0.4, 2)

    for (const sel of shells) {
      expect(top.shells[sel].hasOrgClass, sel).toBe(true)
      expect(top.shells[sel].beforeBg, `${sel} ::before`).not.toBe('rgba(0, 0, 0, 0)')
    }

    await page.evaluate(() => window.scrollTo(0, 420))
    await page.waitForTimeout(200)

    const scrolled = await probe()
    for (const sel of shells) {
      expect(scrolled.shells[sel].hasOrgClass).toBe(top.shells[sel].hasOrgClass)
      expect(scrolled.shells[sel].beforeBg).toBe(top.shells[sel].beforeBg)
    }
  })
})