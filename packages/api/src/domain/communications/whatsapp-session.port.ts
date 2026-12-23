import type {
  ScopedInboundMessage,
  ScopedOutboundMessage,
  WhatsAppPairingChallenge,
  WhatsAppSessionSnapshot,
} from './whatsapp-session.types.js'

/** Infraestrutura: transporte WhatsApp (worker Baileys). */
export interface WhatsAppSessionPort {
  beginPairing(input: {
    accountId: string
    patientId?: string
    consentVersion: string
  }): Promise<WhatsAppPairingChallenge>

  getSession(sessionId: string): Promise<WhatsAppSessionSnapshot | null>

  getCurrentSessionForAccount(accountId: string): Promise<WhatsAppSessionSnapshot | null>

  revokeSession(sessionId: string, reason: string): Promise<void>

  sendScopedMessage(
    sessionId: string,
    message: ScopedOutboundMessage,
  ): Promise<{ externalMessageId: string }>

  /** Worker notifica mensagem recebida (já descriptografada no edge). */
  handleInbound(sessionId: string, message: ScopedInboundMessage): Promise<void>
}