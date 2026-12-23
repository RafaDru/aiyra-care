import type {
  CareCoordinationTemplateCategory,
  ScopedInboundMessage,
  ScopedOutboundMessage,
  WhatsAppScopedBinding,
} from './whatsapp-session.types.js'

export type PolicyViolationCode =
  | 'recipient_not_allowlisted'
  | 'template_not_allowed'
  | 'binding_expired'
  | 'read_only_binding'
  | 'inbound_not_allowlisted'

export interface PolicyDecision {
  allowed: boolean
  code?: PolicyViolationCode
}

/** Regras de escopo Ananeri (binding v2). */
export interface ScopedMessagingPolicy {
  validateOutbound(
    binding: WhatsAppScopedBinding,
    message: ScopedOutboundMessage,
  ): PolicyDecision

  validateInbound(
    binding: WhatsAppScopedBinding,
    message: ScopedInboundMessage,
  ): PolicyDecision

  isTemplateCategoryAllowed(
    binding: WhatsAppScopedBinding,
    category: CareCoordinationTemplateCategory,
  ): boolean
}