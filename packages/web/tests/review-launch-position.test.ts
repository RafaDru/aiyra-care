import { describe, expect, it } from 'vitest'
import {
  clampLaunchPosition,
  defaultLaunchPosition,
  parseLaunchPosition,
  reviewLaunchStorageKey,
} from '../src/review-kit/review-launch-position'

describe('review-launch-position', () => {
  it('builds sessionStorage key per origin and path', () => {
    expect(reviewLaunchStorageKey('http://localhost:5173', '/design/home')).toBe(
      'frontend-ai-review-kit.launch-position:http://localhost:5173:/design/home',
    )
  })

  it('parses stored coordinates', () => {
    expect(parseLaunchPosition('{"left":12,"top":34}')).toEqual({ left: 12, top: 34 })
    expect(parseLaunchPosition('{}')).toBeNull()
    expect(parseLaunchPosition('not-json')).toBeNull()
  })

  it('clamps inside viewport with margin', () => {
    expect(clampLaunchPosition(100, 50, 100, 40, 320, 200, 14)).toEqual({ left: 100, top: 50 })
    expect(clampLaunchPosition(-5, -5, 100, 40, 320, 200, 14)).toEqual({ left: 14, top: 14 })
    expect(clampLaunchPosition(900, 900, 100, 40, 320, 200, 14)).toEqual({ left: 206, top: 146 })
  })

  it('default position matches bottom-right inset', () => {
    expect(defaultLaunchPosition(100, 40, 320, 200, 14)).toEqual({ left: 206, top: 146 })
  })
})