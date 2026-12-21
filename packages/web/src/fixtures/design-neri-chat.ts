import type { AvaConversation } from '../lib/api.types.js'
import { DESIGN_FIXTURE_PATIENT_ID } from '../lib/design-preview-env.js'

export type DesignFixtureChatMessage = {
  role: 'user' | 'assistant'
  text: string
}

const accountId = 'design-account'

export const DESIGN_FIXTURE_CONVERSATIONS: AvaConversation[] = [
  {
    id: 'design-conversation-febre',
    accountId,
    patientId: DESIGN_FIXTURE_PATIENT_ID,
    healthThreadId: null,
    title: 'Febre ontem à noite',
    status: 'active',
    lastActivityAt: '2026-11-29T23:10:00.000Z',
    createdAt: '2026-11-29T22:40:00.000Z',
    updatedAt: '2026-11-29T23:10:00.000Z',
  },
  {
    id: 'design-conversation-vacinas',
    accountId,
    patientId: DESIGN_FIXTURE_PATIENT_ID,
    healthThreadId: null,
    title: 'Calendário de vacinas — Bruno',
    status: 'active',
    lastActivityAt: '2026-11-28T14:20:00.000Z',
    createdAt: '2026-11-28T14:00:00.000Z',
    updatedAt: '2026-11-28T14:20:00.000Z',
  },
  {
    id: 'design-conversation-hemograma',
    accountId,
    patientId: DESIGN_FIXTURE_PATIENT_ID,
    healthThreadId: null,
    title: 'Revisar hemograma de outubro',
    status: 'active',
    lastActivityAt: '2026-11-27T11:05:00.000Z',
    createdAt: '2026-11-27T10:50:00.000Z',
    updatedAt: '2026-11-27T11:05:00.000Z',
  },
]

export const DESIGN_FIXTURE_CONVERSATION_MESSAGES: Record<string, DesignFixtureChatMessage[]> = {
  'design-conversation-febre': [
    {
      role: 'user',
      text: 'Bruno teve 38,2 °C ontem à noite. Devo levar ao PS?',
    },
    {
      role: 'assistant',
      text: '[Resposta ilustrativa — galeria] Com febre isolada, muitas famílias observam 24–48 h e registram o pico no app. Aqui não há gravação real: com login, você poderia anotar medicação ou só acompanhar no episódio.',
    },
  ],
  'design-conversation-vacinas': [
    {
      role: 'user',
      text: 'Quais reforços faltam no calendário do Bruno?',
    },
    {
      role: 'assistant',
      text: '[Fixture] No calendário de exemplo o Bruno está em dia até os 6 anos. Em produção, lembretes de reforço dependem de conta e fuso horário.',
    },
  ],
  'design-conversation-hemograma': [
    {
      role: 'user',
      text: 'O hemograma de outubro tem algo fora do normal?',
    },
    {
      role: 'assistant',
      text: '[Fixture] Valores ilustrativos do hemograma de outubro — não substituem laudo nem orientação médica. Com login, a Neri usa documentos reais do perfil.',
    },
  ],
}

export type DesignFalarEntityKind = 'exam' | 'vaccine' | 'document' | 'suggestions'

export const DESIGN_FALAR_ENTITY_STUBS: Record<
  Exclude<DesignFalarEntityKind, 'suggestions'>,
  { label: string; pinLabel: string; entityType: 'exam' }
> = {
  exam: {
    label: 'Exame ou laudo',
    pinLabel: 'Hemograma · 28/10/2025',
    entityType: 'exam',
  },
  vaccine: {
    label: 'Vacina ou calendário',
    pinLabel: 'Reforço tríplice viral',
    entityType: 'exam',
  },
  document: {
    label: 'Documento ou receita',
    pinLabel: 'Receita — salbutamol',
    entityType: 'exam',
  },
}