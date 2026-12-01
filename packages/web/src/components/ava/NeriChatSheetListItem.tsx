import type { ReactNode } from 'react'
import { List } from 'antd'

interface Props {
  icon?: ReactNode
  children: ReactNode
  meta?: ReactNode
  active?: boolean
  onClick?: () => void
}

/** Linha de bottom sheet Neri — ícone + label, padding PAT B+. */
export function NeriChatSheetListItem({ icon, children, meta, active, onClick }: Props) {
  return (
    <List.Item
      className={[
        'neri-chat-mh__sheet-item',
        active ? 'neri-chat-mh__sheet-item--active' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      onClick={onClick}
    >
      <span className="neri-chat-mh__sheet-item-inner">
        {icon ? (
          <span className="neri-chat-mh__sheet-item-icon" aria-hidden>
            {icon}
          </span>
        ) : null}
        <span className="neri-chat-mh__sheet-item-label">
          <span className="neri-chat-mh__sheet-item-title">{children}</span>
          {meta ? <span className="neri-chat-mh__sheet-item-meta">{meta}</span> : null}
        </span>
      </span>
    </List.Item>
  )
}