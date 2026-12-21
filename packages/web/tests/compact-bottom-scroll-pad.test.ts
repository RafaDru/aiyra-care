import { describe, expect, it } from 'vitest'

import {
  COMPACT_NAV_ARCH_RISE,
  COMPACT_NAV_H,
  NERI_HULL_SIZE,
} from '../src/lib/compact-bottom-nav-rail-metrics.js'

/** Paridade com `--compact-bottom-scroll-pad` em app-layout-mobile.css (fab + orb clearance). */
const FAB_CLEARANCE = 56
const ORB_CONTENT_CLEARANCE = 16

describe('compact bottom scroll reserve', () => {
  it('reserves at least hull extension above the nav rail', () => {
    const archRise = COMPACT_NAV_ARCH_RISE
    const pad = COMPACT_NAV_H + archRise + FAB_CLEARANCE + ORB_CONTENT_CLEARANCE
    expect(pad).toBeGreaterThanOrEqual(COMPACT_NAV_H + archRise + NERI_HULL_SIZE / 2)
  })
})