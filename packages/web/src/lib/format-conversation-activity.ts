/** Rótulo de última interação para lista de conversas Neri (relativo ao locale). */
export function formatConversationLastActivity(iso: string, language: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''

  const locale = language.startsWith('en') ? 'en-US' : 'pt-BR'
  const now = new Date()
  const sameDay = date.toDateString() === now.toDateString()

  if (sameDay) {
    return date.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })
  }

  const sameYear = date.getFullYear() === now.getFullYear()
  return date.toLocaleDateString(locale, {
    day: '2-digit',
    month: 'short',
    ...(sameYear ? {} : { year: 'numeric' }),
  })
}

export function sortConversationsByLastActivity<T extends { lastActivityAt: string }>(items: T[]): T[] {
  return [...items].sort(
    (a, b) => new Date(b.lastActivityAt).getTime() - new Date(a.lastActivityAt).getTime(),
  )
}

export function filterConversationsBySearch<T extends { title: string | null }>(
  items: T[],
  query: string,
): T[] {
  const q = query.trim().toLocaleLowerCase()
  if (!q) return items
  return items.filter((item) => {
    const title = (item.title ?? '').toLocaleLowerCase()
    return title.includes(q)
  })
}