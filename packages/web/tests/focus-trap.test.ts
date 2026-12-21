import { describe, expect, it } from 'vitest'

import { resolveTabWrapTarget } from '../src/lib/focus-trap.js'

describe('resolveTabWrapTarget', () => {
  it('returns null when nothing focusable', () => {
    expect(resolveTabWrapTarget(0, -1, false, false, false)).toBeNull()
  })

  it('pulls Tab forward into first item when focus escaped', () => {
    expect(resolveTabWrapTarget(3, -1, false, true, false)).toBe(0)
  })

  it('pulls Shift+Tab into last when focus escaped', () => {
    expect(resolveTabWrapTarget(3, -1, false, true, true)).toBe(2)
  })

  it('wraps Tab forward from last item', () => {
    expect(resolveTabWrapTarget(2, 1, true, false, false)).toBe(0)
  })

  it('wraps Shift+Tab from first item', () => {
    expect(resolveTabWrapTarget(2, 0, true, false, true)).toBe(1)
  })

  it('steps Tab forward between interior items', () => {
    expect(resolveTabWrapTarget(4, 1, true, false, false)).toBe(2)
    expect(resolveTabWrapTarget(4, 2, true, false, true)).toBe(1)
  })
})