import { describe, expect, it } from 'vitest'
import {
  formatContextLines,
  formatReviewCaptureError,
  normalizeReviewText,
  reviewCaptureScale,
  sanitizeCssTextForHtml2canvas,
} from '../src/review-kit/review-context'

describe('review-kit context', () => {
  it('normalizes mashed whitespace', () => {
    expect(normalizeReviewText('família\nRegistre   consulta')).toBe('família Registre consulta')
  })

  it('maps color-mix parse errors to a clear PT message', () => {
    const msg = formatReviewCaptureError(
      new Error('Attempting to parse an unsupported color function "color"'),
    )
    expect(msg).toMatch(/color-mix|shell compacto/i)
  })

  it('caps capture scale for large viewports', () => {
    expect(reviewCaptureScale(1920, 1080)).toBe(1)
    expect(reviewCaptureScale(2400, 1200)).toBeLessThan(1)
  })

  it('strips color-mix for html2canvas clone sanitization', () => {
    const input =
      '.x { background: color-mix(in srgb, var(--primary, #7e22ce) 10%, transparent); }'
    expect(sanitizeCssTextForHtml2canvas(input)).not.toMatch(/color-mix/i)
    expect(sanitizeCssTextForHtml2canvas(input)).toContain('rgb(250, 245, 255)')
  })

  it('formats structured context lines with separators', () => {
    const lines = formatContextLines(
      {
        screen: 'Dashboard',
        sectionTitle: 'Quem você cuida',
        pagePath: '/design/home',
        headings: ['Quem você cuida', 'Família', 'Registre'],
      },
      null,
    )
    expect(lines.map((l) => l.text)).toEqual([
      'Quem você cuida',
      '/design/home',
      'Família · Registre',
    ])
  })
})