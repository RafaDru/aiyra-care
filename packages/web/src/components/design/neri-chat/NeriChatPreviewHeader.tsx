import type { AvaExpression } from '../../ava/ava-expressions.js'
import {
  NeriChatMobileHeader,
  type NeriChatMobileChipId,
} from '../../ava/NeriChatMobileHeader.js'

export type NeriChatCarouselChipId = NeriChatMobileChipId

interface Props {
  expression: AvaExpression
  titleLine1: string
  titleLine2: string
  activeChip: NeriChatCarouselChipId
  onChipChange: (id: NeriChatCarouselChipId) => void
}

/** Preview route — reutiliza header de produção; close/menu são no-op. */
export function NeriChatPreviewHeader({
  expression,
  titleLine1,
  titleLine2,
  activeChip,
  onChipChange,
}: Props) {
  return (
    <NeriChatMobileHeader
      expression={expression}
      titleLine1={titleLine1}
      titleLine2={titleLine2}
      activeChip={activeChip}
      onChipPress={onChipChange}
      onMenuPress={() => {}}
      onClose={() => {}}
    />
  )
}