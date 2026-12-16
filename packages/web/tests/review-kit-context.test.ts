import { describe, expect, it } from 'vitest'
import { formatContextLines, normalizeReviewText } from '../src/review-kit/review-context'

describe('review-kit context', () => {
  it('normalizes mashed whitespace', () => {
    expect(normalizeReviewText('família\nRegistre   consulta')).toBe('família Registre consulta')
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