import type { ReactNode } from 'react'

export type FamilyAccessMobileField<T> = {
  key: string
  label: string
  render: (row: T) => ReactNode
}

interface Props<T extends { id: string }> {
  rows: T[]
  fields: FamilyAccessMobileField<T>[]
  empty?: ReactNode
}

/** Lista em cards — uma linha de cabeçalho por registro (PWA / galeria). */
export function FamilyAccessMobileList<T extends { id: string }>({ rows, fields, empty }: Props<T>) {
  if (rows.length === 0) {
    return empty ?? null
  }

  return (
    <ul className="family-access-mobile-list" data-testid="family-access-mobile-list">
      {rows.map((row) => (
        <li key={row.id} className="family-access-mobile-list__item">
          {fields.map((field) => (
            <div key={field.key} className="family-access-mobile-list__field">
              <span className="family-access-mobile-list__label">{field.label}</span>
              <span className="family-access-mobile-list__value">{field.render(row)}</span>
            </div>
          ))}
        </li>
      ))}
    </ul>
  )
}