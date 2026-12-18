import { describe, expect, it } from 'vitest'

import {
  NERI_ARCH_APEX_ABOVE_RAIL,
  NERI_NAV_R,
  NERI_ORB_CENTER_ABOVE_RAIL,
  NERI_RAIL_R,
  NERI_VISUAL_LIFT,
} from './compact-bottom-nav-rail-metrics.js'

describe('compact-bottom-nav-rail-metrics', () => {
  it('orb center lift seats hull top on arch apex', () => {
    expect(NERI_ARCH_APEX_ABOVE_RAIL).toBeCloseTo(NERI_RAIL_R + NERI_VISUAL_LIFT, 5)
    expect(NERI_ORB_CENTER_ABOVE_RAIL).toBeCloseTo(NERI_ARCH_APEX_ABOVE_RAIL - NERI_NAV_R, 5)
    expect(NERI_ORB_CENTER_ABOVE_RAIL).toBeLessThan(NERI_NAV_R)
  })
})