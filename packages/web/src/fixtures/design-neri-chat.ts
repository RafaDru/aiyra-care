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
      text: 'Com febre isolada e criança ativa, costuma valer observar 24–48 h. Anotei o pico; quer registrar medicação dada ou só acompanhar?',
    },
  ],
  'design-conversation-vacinas': [
    {
      role: 'user',
      text: 'Quais reforços faltam no calendário do Bruno?',
    },
    {
      role: 'assistant',
      text: 'Está em dia até os 6 anos. Falta agendar o reforço da tríplice viral previsto para dezembro — posso montar um lembrete.',
    },
  ],
  'design-conversation-hemograma': [
    {
      role: 'user',
      text: 'O hemograma de outubro tem algo fora do normal?',
    },
    {
      role: 'assistant',
      text: 'Hemoglobina e leucócitos dentro do esperado para a idade. Destaque leve em eosinófilos — comum em alergia sazonal; vale conversar na próxima consulta.',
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