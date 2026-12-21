import { describe, expect, it } from 'vitest'

import { shouldResetDesignL0MainScroll } from '../src/lib/compact-main-route-scroll-reset.js'
import {
  DESIGN_EMERGENCY_PATH,
  DESIGN_FAMILY_PATH,
  DESIGN_HOME_PATH,
} from '../src/lib/design-preview-nav.js'

describe('shouldResetDesignL0MainScroll', () => {
  const base = {
    designPreview: true,
    navigationType: 'PUSH' as const,
    previousPathname: DESIGN_HOME_PATH,
  }

  it('returns false when not in design preview', () => {
    expect(
      shouldResetDesignL0MainScroll({
        ...base,
        designPreview: false,
        pathname: DESIGN_FAMILY_PATH,
      }),
    ).toBe(false)
  })

  it('returns false on POP (browser back)', () => {
    expect(
      shouldResetDesignL0MainScroll({
        ...base,
        navigationType: 'POP',
        pathname: DESIGN_HOME_PATH,
        previousPathname: DESIGN_FAMILY_PATH,
      }),
    ).toBe(false)
  })

  it('returns false when pathname unchanged', () => {
    expect(
      shouldResetDesignL0MainScroll({
        ...base,
        pathname: DESIGN_HOME_PATH,
        previousPathname: DESIGN_HOME_PATH,
      }),
    ).toBe(false)
  })

  it('returns false when landing on non-L0 design route', () => {
    expect(
      shouldResetDesignL0MainScroll({
        ...base,
        pathname: '/design/patient-chrome',
        previousPathname: DESIGN_HOME_PATH,
      }),
    ).toBe(false)
  })

  it('returns true for PUSH between L0 gallery routes', () => {
    expect(
      shouldResetDesignL0MainScroll({
        ...base,
        pathname: DESIGN_FAMILY_PATH,
        previousPathname: DESIGN_HOME_PATH,
      }),
    ).toBe(true)
    expect(
      shouldResetDesignL0MainScroll({
        ...base,
        pathname: DESIGN_EMERGENCY_PATH,
        previousPathname: DESIGN_FAMILY_PATH,
      }),
    ).toBe(true)
  })

  it('returns true when entering L0 from design hub', () => {
    expect(
      shouldResetDesignL0MainScroll({
        ...base,
        pathname: DESIGN_HOME_PATH,
        previousPathname: '/design',
      }),
    ).toBe(true)
  })
})