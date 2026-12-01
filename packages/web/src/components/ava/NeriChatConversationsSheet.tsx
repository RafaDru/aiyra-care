import { useEffect, useMemo, useState } from 'react'
import { Button, Input, List } from 'antd'
import { SearchOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import type { AvaConversation } from '../../lib/api.types.js'
import {
  filterConversationsBySearch,
  formatConversationLastActivity,
  sortConversationsByLastActivity,
} from '../../lib/format-conversation-activity.js'
import { NERI_CONVERSATION_ROW_ICON, NERI_NEW_CONVERSATION_ICON } from '../../lib/neri-mobile-chip-icons.js'
import { NeriChatSheetListItem } from './NeriChatSheetListItem.js'

interface Props {
  open: boolean
  conversations: AvaConversation[]
  selectedConversationId: string | null
  onSelectConversation: (id: string) => void
  onStartNewConversation: () => void
}

export function NeriChatConversationsSheet({
  open,
  conversations,
  selectedConversationId,
  onSelectConversation,
  onStartNewConversation,
}: Props) {
  const { t, i18n } = useTranslation()
  const [query, setQuery] = useState('')

  useEffect(() => {
    if (open) setQuery('')
  }, [open])

  const visibleConversations = useMemo(() => {
    const sorted = sortConversationsByLastActivity(conversations)
    return filterConversationsBySearch(sorted, query)
  }, [conversations, query])

  return (
    <>
      <div className="neri-chat-mh__sheet-search">
        <Input
          allowClear
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t('ava.conversationSearchPlaceholder')}
          prefix={<SearchOutlined aria-hidden />}
          aria-label={t('ava.conversationSearchPlaceholder')}
        />
      </div>
      <List
        dataSource={visibleConversations}
        locale={{
          emptyText: query.trim()
            ? t('ava.conversationSearchEmpty')
            : t('ava.newConversation'),
        }}
        renderItem={(item) => {
          const selected = selectedConversationId === item.id
          const title = item.title ?? t('ava.resumeConversation')
          const activity = formatConversationLastActivity(item.lastActivityAt, i18n.language)
          return (
            <NeriChatSheetListItem
              icon={NERI_CONVERSATION_ROW_ICON}
              active={selected}
              meta={
                activity ? (
                  <>
                    <span className="neri-chat-mh__sheet-item-meta-label">
                      {t('ava.conversationLastInteraction')}
                    </span>
                    <span className="neri-chat-mh__sheet-item-meta-value">{activity}</span>
                  </>
                ) : null
              }
              onClick={() => onSelectConversation(item.id)}
            >
              {title}
            </NeriChatSheetListItem>
          )
        }}
      />
      <div className="neri-chat-mh__sheet-footer">
        <Button
          type="link"
          block
          className="neri-chat-mh__sheet-action"
          icon={NERI_NEW_CONVERSATION_ICON}
          onClick={onStartNewConversation}
        >
          {t('ava.newConversation')}
        </Button>
      </div>
    </>
  )
}