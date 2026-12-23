/** Estados da sessão WhatsApp pareada (dispositivo vinculado). */
export type WhatsAppSessionStatus =
  | 'unpaired'
  | 'awaiting_qr'
  | 'connected'
  | 'degraded'
  | 'revoked'

export type WhatsAppSessionProvider = 'baileys'

export interface WhatsAppPairingChallenge {
  sessionId: string
  /** QR payload ou instrução; nunca persistir em logs de aplicação. */
  qrPayload?: string
  expiresAt: string
}

export interface WhatsAppSessionSnapshot {
  id: string
  accountId: string
  patientId?: string
  provider: WhatsAppSessionProvider
  status: WhatsAppSessionStatus
  consentVersion?: string
  sharingConsentAt?: string
  lastHeartbeatAt?: string
  revokedAt?: string
}

export type CareCoordinationTemplateCategory =
  | 'scheduling_request'
  | 'scheduling_confirm'
  | 'doc_request'

export type CareCoordinationDraftStatus =
  | 'pending'
  | 'approved'
  | 'sent'
  | 'cancelled'
  | 'failed'

export interface WhatsAppScopedBinding {
  id: string
  sessionId: string
  patientId: string
  episodeId: string
  allowedE164: string[]
  templateCategories: CareCoordinationTemplateCategory[]
  readOnly: boolean
  expiresAt?: string
}

export interface ScopedOutboundMessage {
  bindingId: string
  toE164: string
  templateCategory: CareCoordinationTemplateCategory
  body: string
  clientMessageId: string
}

export interface ScopedInboundMessage {
  fromE164: string
  externalMessageId: string
  body: string
  receivedAt: string
}

export type InboundClassification =
  | 'scheduling_reply'
  | 'unknown_admin'
  | 'drop_non_scope'