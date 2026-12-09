import { useState } from 'react'
import type { AvaExpression } from '../../ava/ava-expressions.js'
import {
  NeriChatPreviewHeader,
  type NeriChatCarouselChipId,
} from './NeriChatPreviewHeader.js'
import './neri-chat-preview.css'

export type NeriChatSessionPreset = 'febre' | 'vacinas' | 'exames'

const SESSION_COPY: Record<
  NeriChatSessionPreset,
  { line1: string; line2: string; neriMsg: string; userMsg: string }
> = {
  febre: {
    line1: 'Febre ontem',
    line2: 'Luís · sessão ativa',
    neriMsg: 'Anotei a febre de 38,2 °C ontem à noite. Quer registrar medicação ou só acompanhar?',
    userMsg: 'Só acompanhar por enquanto.',
  },
  vacinas: {
    line1: 'Vacinas e calendário',
    line2: 'Jenifer · conversa nova',
    neriMsg: 'O calendário pediátrico está em dia até os 24 meses. Falta apenas reforço da tríplice viral no próximo mês.',
    userMsg: 'Me lembra uma semana antes.',
  },
  exames: {
    line1: 'Revisar hemograma e laudo',
    line2: 'Luís · pin: exame 12/11',
    neriMsg: 'Organizei os exames do Luís — quer ver a tabela resumida dos marcadores?',
    userMsg: 'Sim, por favor.',
  },
}

interface Props {
  expression: AvaExpression
  session: NeriChatSessionPreset
  initialChip?: NeriChatCarouselChipId
}

export function NeriChatPreviewShell({ expression, session, initialChip = 'falar' }: Props) {
  const [activeChip, setActiveChip] = useState<NeriChatCarouselChipId>(initialChip)
  const copy = SESSION_COPY[session]

  return (
    <div
      className="neri-chat-preview-shell"
      data-testid="neri-chat-preview-shell"
      data-chat-mode="true"
    >
      <NeriChatPreviewHeader
        expression={expression}
        titleLine1={copy.line1}
        titleLine2={copy.line2}
        activeChip={activeChip}
        onChipChange={setActiveChip}
      />

      <div className="neri-chat-preview-thread" role="log" aria-live="polite">
        <div className="neri-chat-preview-bubble neri-chat-preview-bubble--neri">{copy.neriMsg}</div>
        <div className="neri-chat-preview-bubble neri-chat-preview-bubble--user">{copy.userMsg}</div>
      </div>

      <footer className="neri-chat-preview-composer">
        <div className="neri-chat-preview-composer__field">Pergunte sobre a saúde…</div>
        <button type="button" className="neri-chat-preview-composer__send" aria-label="Enviar" tabIndex={-1} />
      </footer>
    </div>
  )
}