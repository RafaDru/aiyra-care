import { describe, expect, it } from 'vitest'
import {
  filterConversationsBySearch,
  sortConversationsByLastActivity,
} from '../src/lib/format-conversation-activity.js'

describe('sortConversationsByLastActivity', () => {
  it('orders newest lastActivityAt first', () => {
    const items = [
      { id: 'a', lastActivityAt: '2026-01-01T10:00:00.000Z' },
      { id: 'b', lastActivityAt: '2026-01-03T10:00:00.000Z' },
      { id: 'c', lastActivityAt: '2026-01-02T10:00:00.000Z' },
    ]
    expect(sortConversationsByLastActivity(items).map((x) => x.id)).toEqual(['b', 'c', 'a'])
  })
})

describe('filterConversationsBySearch', () => {
  it('matches title case-insensitively', () => {
    const items = [{ title: 'Febre ontem' }, { title: 'Vacinas Bruno' }]
    expect(filterConversationsBySearch(items, 'febre').map((x) => x.title)).toEqual(['Febre ontem'])
  })
})