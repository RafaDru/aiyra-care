import { describe, expect, it } from 'vitest'
import { formatDesignFixtureLabel } from '../src/lib/design-display-label.js'

describe('formatDesignFixtureLabel', () => {
  it('strips (fixture) suffix in design preview only', () => {
    expect(formatDesignFixtureLabel('Rafael (fixture)', true)).toBe('Rafael')
    expect(formatDesignFixtureLabel('Rafael (fixture)', false)).toBe('Rafael (fixture)')
    expect(formatDesignFixtureLabel('Normal', true)).toBe('Normal')
  })
})