import type { ReactNode } from 'react'
import {
  CommentOutlined,
  FileSearchOutlined,
  HistoryOutlined,
  MessageOutlined,
  PaperClipOutlined,
  PlusCircleOutlined,
  MedicineBoxOutlined,
  UserOutlined,
} from '@ant-design/icons'
import type { NeriMobileHeaderChipId } from './neri-mobile-chips.js'
import type { DesignFalarEntityKind } from '../fixtures/design-neri-chat.js'

export const NERI_MOBILE_CHIP_ICON: Record<NeriMobileHeaderChipId, ReactNode> = {
  pessoa: <UserOutlined />,
  falar: <CommentOutlined />,
  conversas: <HistoryOutlined />,
}

export const NERI_FALAR_KIND_ICON: Record<DesignFalarEntityKind, ReactNode> = {
  exam: <FileSearchOutlined />,
  vaccine: <MedicineBoxOutlined />,
  document: <PaperClipOutlined />,
  suggestions: <MessageOutlined />,
}

export const NERI_CONVERSATION_ROW_ICON = <MessageOutlined />
export const NERI_NEW_CONVERSATION_ICON = <PlusCircleOutlined />