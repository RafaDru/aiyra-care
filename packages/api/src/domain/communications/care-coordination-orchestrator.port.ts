import type {
  CareCoordinationDraftStatus,
  CareCoordinationTemplateCategory,
} from './whatsapp-session.types.js'

export interface CareCoordinationMessageDraft {
  id: string
  episodeId: string
  bindingId: string
  templateCategory: CareCoordinationTemplateCategory
  bodyRendered: string
  slotPayload: Record<string, string>
  status: CareCoordinationDraftStatus
  createdByAccountId: string
  approvedByAccountId?: string
}

/** Casos de uso: draft Neri → aprovação → envio escopado. */
export interface CareCoordinationOrchestrator {
  createDraft(input: {
    episodeId: string
    patientId: string
    contactE164: string
    templateCategory: CareCoordinationTemplateCategory
    slotPayload: Record<string, string>
    createdByAccountId: string
  }): Promise<CareCoordinationMessageDraft>

  approveAndSend(input: {
    draftId: string
    approvedByAccountId: string
  }): Promise<{ externalMessageId: string }>

  listDraftsForEpisode(episodeId: string): Promise<CareCoordinationMessageDraft[]>
}