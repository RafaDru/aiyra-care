import { useMemo, useState } from 'react'
import { Select } from 'antd'
import type { AvaExpression } from '../../components/ava/ava-expressions.js'
import {
  NeriChatPreviewShell,
  type NeriChatSessionPreset,
} from '../../components/design/neri-chat/NeriChatPreviewShell.js'
import '../../components/design/neri-chat/neri-chat-preview.css'

const BUILD_TAG = '2026-11-29 · preview realista · header Neri + B+'

const SESSION_OPTIONS: { value: NeriChatSessionPreset; label: string }[] = [
  { value: 'febre', label: 'Febre ontem' },
  { value: 'vacinas', label: 'Vacinas em dia' },
  { value: 'exames', label: 'Exames pendentes' },
]

const EXPR_OPTIONS: { value: AvaExpression; label: string }[] = [
  { value: 'listening', label: 'listening' },
  { value: 'greeting', label: 'greeting' },
  { value: 'present', label: 'present' },
  { value: 'reflective', label: 'reflective' },
  { value: 'researching', label: 'researching' },
  { value: 'warm', label: 'warm' },
]

/** Rota de design — modo chat Neri (390px), sem FAB / bottom nav. */
export function NeriChatDesignPreviewPage() {
  const [session, setSession] = useState<NeriChatSessionPreset>('febre')
  const [expression, setExpression] = useState<AvaExpression>('listening')

  const shellKey = useMemo(() => `${session}-${expression}`, [session, expression])

  return (
    <main className="neri-chat-preview-page" data-testid="neri-chat-design-preview-page">
      <section className="neri-chat-preview-page__banner" aria-labelledby="neri-chat-preview-title">
        <h1 id="neri-chat-preview-title">Neri — preview realista (modo chat)</h1>
        <p>
          Wireframe 29/11: Neri 56px com pílula, título em 2 linhas, ≡ + carrossel B+ (sem scrollbar
          visível). Sem FAB nem bottom nav.
        </p>
        <span className="neri-chat-preview-badge">{BUILD_TAG}</span>
      </section>

      <div className="neri-chat-preview-page__controls" aria-label="Controles do preview">
        <label>
          Título sessão{' '}
          <Select
            size="small"
            value={session}
            onChange={setSession}
            options={SESSION_OPTIONS}
            style={{ minWidth: 160 }}
            popupMatchSelectWidth={false}
          />
        </label>
        <label>
          Expressão Neri{' '}
          <Select
            size="small"
            value={expression}
            onChange={setExpression}
            options={EXPR_OPTIONS}
            style={{ minWidth: 140 }}
            popupMatchSelectWidth={false}
          />
        </label>
      </div>

      <div className="neri-chat-preview-phone" data-testid="neri-chat-preview-phone">
        <NeriChatPreviewShell key={shellKey} expression={expression} session={session} />
      </div>
    </main>
  )
}