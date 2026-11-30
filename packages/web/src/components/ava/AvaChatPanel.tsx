import { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react'
import { Avatar, Button, Checkbox, Input, Modal, Select, Switch, Typography, App } from 'antd'
import { FileTextOutlined, PictureOutlined, SendOutlined } from '@ant-design/icons'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { api } from '../../lib/api.js'
import type { AvaActivityEvent, AvaChatResponse, AvaConversation, AvaProposedAction, AvaSessionPin, LlmUsageQuota } from '../../lib/api.types.js'
import { useLlmActivity } from '../../contexts/LlmActivityContext.js'
import { useAuth } from '../../contexts/AuthContext.js'
import { DismissibleHint } from '../ui/DismissibleHint.js'
import { AvaAvatar } from './AvaAvatar.js'
import { AvaQuotaBar } from './AvaQuotaBar.js'
import { AvaChatHeading } from './AvaChatHeading.js'
import { useAvaThinkingPhrase } from './useAvaThinkingPhrase.js'
import { useAvaExpression } from './useAvaExpression.js'
import { caregiverFirstName } from '../../lib/ava-personalization.js'
import { AvaThinkingAura } from './AvaThinkingAura.js'
import {
  AVA_CHAT_STAGE_AVATAR_SIZE,
  AVA_CHAT_USER_STAGE_SIZE,
} from './ava-sizes.js'
import {
  readAvaAllowLlmDataSharing,
  readAvaImageAttachWarningDismissed,
  readAvaLastActivityAt,
  touchAvaLastActivity,
  writeAvaAllowLlmDataSharing,
  writeAvaImageAttachWarningDismissed,
} from '../../lib/ava-llm-preferences.js'
import { trackProductEvent } from '../../lib/product-events.js'
import { useAccountFreshnessSnapshot } from '../../hooks/useAccountFreshness.js'
import { isLlmQuotaExhausted } from '../../lib/llm-quota.js'
import type { AvaEntityPin } from '../../lib/ava-dock-bus.js'
import { AvaChatBubble } from './AvaChatBubble.js'
import { AvaReportModal } from './AvaReportModal.js'
import { AvaContextChips } from './AvaContextChips.js'
import { AvaContextAccelerators } from './AvaContextAccelerators.js'
import { AvaProposedActions } from './AvaProposedActions.js'
import {
  DESIGN_FIXTURE_CONVERSATIONS,
  DESIGN_FIXTURE_CONVERSATION_MESSAGES,
} from '../../fixtures/design-neri-chat.js'
import './ava-chat.css'
import './ava-report.css'

interface ChatMessage {
  role: 'user' | 'assistant'
  text: string
  revised?: boolean
  proposedActions?: AvaProposedAction[]
  streaming?: boolean
}

export interface AvaChatPanelHandle {
  startNewConversation: () => void
  requestAttachImage: () => void
  scrollToAccelerators: () => void
  selectConversation: (id: string) => void
  addFixtureContextPin: (label: string, entityType?: AvaSessionPin['entityType']) => void
}

interface Props {
  patientId: string
  healthThreadId?: string
  variant?: 'card' | 'embedded'
  showTitle?: boolean
  initialMessage?: string
  entityPin?: AvaEntityPin
  autoSend?: boolean
  conversationId?: string | null
  onConversationIdChange?: (id: string | null) => void
  onAcceleratorConsumed?: () => void
  /** Drawer compacto: header Neri no shell — esconde avatar lateral e barra de conversa. */
  mobileHeroHeader?: boolean
  onConversationCatalogChange?: (items: AvaConversation[]) => void
  /** Galeria `/design/patient-chrome` sem API — thread mock local. */
  designFixtureChat?: boolean
  onThinkingChange?: (thinking: boolean) => void
}

interface PendingAttachment {
  documentId: string
  filename: string
}

const AVA_INACTIVITY_MS = 45 * 60 * 1000

function initialsOf(name: string | null | undefined): string {
  if (!name) return '?'
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join('')
}

export const AvaChatPanel = forwardRef<AvaChatPanelHandle, Props>(function AvaChatPanel(
  {
    patientId,
    healthThreadId,
    variant = 'card',
    showTitle = true,
    initialMessage,
    entityPin,
    autoSend = false,
    conversationId = null,
    onConversationIdChange,
    onAcceleratorConsumed,
    mobileHeroHeader = false,
    onConversationCatalogChange,
    designFixtureChat = false,
    onThinkingChange,
  },
  ref,
) {
  const designFixture = designFixtureChat
  const { t } = useTranslation()
  const { message } = App.useApp()
  const { account } = useAuth()
  const { runLlmTask } = useLlmActivity()
  const [quota, setQuota] = useState<LlmUsageQuota | null>(null)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [lastModel, setLastModel] = useState<string | null>(null)
  const [allowLlmDataSharing, setAllowLlmDataSharing] = useState(() => readAvaAllowLlmDataSharing())
  const [reportOpen, setReportOpen] = useState(false)
  const [activityTrace, setActivityTrace] = useState<AvaActivityEvent[]>([])
  const [conversationOptions, setConversationOptions] = useState<AvaConversation[]>([])
  const [contextPins, setContextPins] = useState<AvaSessionPin[]>([])
  const [attachment, setAttachment] = useState<PendingAttachment | null>(null)
  const [imageWarningOpen, setImageWarningOpen] = useState(false)
  const [liteDisclaimerOpen, setLiteDisclaimerOpen] = useState(false)
  const [imageWarningDismiss, setImageWarningDismiss] = useState(false)
  const [uploadingAttachment, setUploadingAttachment] = useState(false)
  const [showInactivityHint, setShowInactivityHint] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const autoSendDoneRef = useRef(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const resumeAttemptedRef = useRef(false)
  /** Evita que listConversations em voo reative conversa após «Nova conversa». */
  const userClearedConversationRef = useRef(false)
  /** GET /messages em voo não pode sobrescrever bolhas do turno local (corrida no CI). */
  const suppressMessageHydrationRef = useRef(false)
  const conversationIdRef = useRef<string | null>(conversationId ?? null)
  conversationIdRef.current = conversationId ?? null

  const thinkingPhrase = useAvaThinkingPhrase(loading)
  const statusLabel = useMemo(() => {
    const last = activityTrace[activityTrace.length - 1]
    if (last) return last.label
    return thinkingPhrase
  }, [activityTrace, thinkingPhrase])
  const avaExpression = useAvaExpression(loading, statusLabel, { context: 'chat' })

  useEffect(() => {
    onThinkingChange?.(loading)
  }, [loading, onThinkingChange])
  const freshness = useAccountFreshnessSnapshot()
  const caregiverName = caregiverFirstName(account?.displayName, account?.email)
  const quotaBlocked = isLlmQuotaExhausted(quota)

  useEffect(() => {
    if (initialMessage?.trim()) {
      setInput(initialMessage.trim())
    }
  }, [initialMessage])

  const loadQuota = useCallback(() => {
    if (designFixture) {
      setQuota(null)
      return
    }
    api.llm.quota().then(setQuota).catch(() => setQuota(null))
  }, [designFixture])

  useEffect(() => { loadQuota() }, [loadQuota])

  const loadConversationList = useCallback(() => {
    if (designFixture) {
      const items = DESIGN_FIXTURE_CONVERSATIONS.map((c) =>
        c.patientId === patientId ? c : { ...c, patientId },
      )
      setConversationOptions(items)
      onConversationCatalogChange?.(items)
      return
    }
    api.ava.listConversations(patientId)
      .then((r) => {
        setConversationOptions(r.items)
        onConversationCatalogChange?.(r.items)
      })
      .catch(() => {
        setConversationOptions([])
        onConversationCatalogChange?.([])
      })
  }, [patientId, onConversationCatalogChange, designFixture])

  const loadConversationMessages = useCallback((id: string, opts?: { force?: boolean }) => {
    api.ava.getMessages(id)
      .then((r) => {
        if (conversationIdRef.current !== id) return
        if (!opts?.force && suppressMessageHydrationRef.current) return
        if (r.messages.length === 0) return
        setMessages(r.messages.map((m) => ({
          role: m.role,
          text: m.content,
          revised: Boolean(m.metadata?.reflection && (m.metadata.reflection as { revised?: boolean }).revised),
        })))
      })
      .catch(() => {
        // Falha transitória de sync não deve apagar bolhas já renderizadas (ex.: corrida pós-turno no CI).
        if (conversationIdRef.current !== id) return
      })
  }, [])

  const loadContextPins = useCallback(() => {
    if (designFixture) {
      setContextPins([])
      setShowInactivityHint(false)
      return
    }
    if (!conversationId) {
      setContextPins([])
      setShowInactivityHint(false)
      return
    }
    api.ava.getContext(conversationId)
      .then((r) => {
        setContextPins(r.pins)
        const last = readAvaLastActivityAt()
        setShowInactivityHint(
          r.pins.length > 0
          && last !== null
          && Date.now() - last >= AVA_INACTIVITY_MS,
        )
      })
      .catch(() => {
        setContextPins([])
        setShowInactivityHint(false)
      })
  }, [conversationId, designFixture])

  useEffect(() => {
    loadContextPins()
  }, [loadContextPins])

  useEffect(() => {
    touchAvaLastActivity()
  }, [])

  useEffect(() => {
    loadConversationList()
    resumeAttemptedRef.current = false
    userClearedConversationRef.current = false
  }, [patientId, loadConversationList])

  useEffect(() => {
    if (designFixture) {
      if (!conversationId && !userClearedConversationRef.current) {
        onConversationIdChange?.('design-conversation-febre')
      }
      if (conversationId && !userClearedConversationRef.current) {
        const mock = DESIGN_FIXTURE_CONVERSATION_MESSAGES[conversationId]
        if (mock && messages.length === 0 && !loading) setMessages(mock)
      }
      return
    }
    if (conversationId) {
      if (!loading && messages.length === 0) loadConversationMessages(conversationId)
      return
    }
    if (resumeAttemptedRef.current || initialMessage?.trim() || autoSend || loading) return
    resumeAttemptedRef.current = true
    api.ava.listConversations(patientId)
      .then((r) => {
        if (userClearedConversationRef.current) return
        const latest = r.items[0]
        if (latest) onConversationIdChange?.(latest.id)
      })
      .catch(() => {})
  }, [conversationId, patientId, initialMessage, autoSend, loading, messages.length, loadConversationMessages, onConversationIdChange])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  const send = async (overrideText?: string, pinForTurn?: AvaEntityPin) => {
    const text = (overrideText ?? input).trim()
    if (!text || loading) return
    if (designFixture) {
      if (!overrideText) setInput('')
      setMessages((prev) => [...prev, { role: 'user', text }])
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: 'No preview PAT, a Neri usa o header integrado — com login, a resposta viria da API ao vivo.',
        },
      ])
      if (!conversationId) onConversationIdChange?.('design-conversation-febre')
      return
    }
    if (isLlmQuotaExhausted(quota)) {
      message.warning(t('ava.quotaExhausted'))
      return
    }

    const pin = pinForTurn ?? entityPin
    const attachmentForTurn = attachment

    suppressMessageHydrationRef.current = true
    if (!overrideText) setInput('')
    setMessages((prev) => [...prev, { role: 'user', text }])
    setMessages((prev) => [...prev, { role: 'assistant', text: '', streaming: true }])
    setLoading(true)
    setActivityTrace([])
    touchAvaLastActivity()
    setShowInactivityHint(false)
    const startedAt = Date.now()
    trackProductEvent('ava_chat_started', {}, { patientId })
    try {
      const res: AvaChatResponse = await runLlmTask(() =>
        api.ava.chatWithActivity(
          patientId,
          {
            message: text,
            healthThreadId,
            conversationId: conversationId ?? undefined,
            attachmentDocumentId: attachmentForTurn?.documentId,
            allowLlmDataSharing,
            entityPin: pin,
          },
          (event) => setActivityTrace((prev) => [...prev, event]),
          (delta) => {
            setMessages((prev) => {
              const next = [...prev]
              const idx = next.findIndex((m, i) => i === next.length - 1 && m.role === 'assistant' && m.streaming)
              if (idx < 0) return prev
              next[idx] = { ...next[idx], text: next[idx].text + delta }
              return next
            })
          },
        ))
      if (res.conversationId) onConversationIdChange?.(res.conversationId)
      loadConversationList()
      loadContextPins()
      setAttachment(null)
      if (res.activityTrace?.length) setActivityTrace(res.activityTrace)
      setLastModel(`${res.provider} · ${res.model}`)
      setQuota(res.quota)
      setMessages((prev) => {
        const next = [...prev]
        const idx = next.findIndex((m, i) => i === next.length - 1 && m.role === 'assistant' && m.streaming)
        if (idx >= 0) {
          next[idx] = {
            role: 'assistant',
            text: res.reply,
            revised: res.reflection.revised,
            proposedActions: res.proposedActions ?? [],
          }
          return next
        }
        return [...next, {
          role: 'assistant',
          text: res.reply,
          revised: res.reflection.revised,
          proposedActions: res.proposedActions ?? [],
        }]
      })
      trackProductEvent('ava_chat_completed', {
        duration_ms: Date.now() - startedAt,
        conversation_id: res.conversationId,
        tokens_total: res.usage.tokensTotal,
        provider: res.provider,
        tier: res.tier,
        reflection_satisfactory: res.reflection.satisfactory,
        reflection_revised: res.reflection.revised,
        reflection_severity: res.reflection.severity,
        proposed_action_count: res.proposedActions?.length ?? 0,
        insights_included: res.insightsIncluded,
      }, { patientId })
    } catch (e) {
      setMessages((prev) => {
        const idx = prev.findIndex((m, i) => i === prev.length - 1 && m.role === 'assistant' && m.streaming)
        if (idx >= 0) return prev.slice(0, idx)
        return prev
      })
      const errMsg = e instanceof Error ? e.message : String(e)
      if (errMsg.includes('402') || errMsg.includes('Franquia') || errMsg.includes('LLM_QUOTA')) {
        trackProductEvent('ava_quota_blocked', { error_code: 'LLM_QUOTA_EXCEEDED' }, { patientId })
        message.error(t('ava.quotaExhausted'))
        loadQuota()
      } else {
        trackProductEvent('ava_chat_failed', {
          duration_ms: Date.now() - startedAt,
          error_code: errMsg.slice(0, 64),
        }, { patientId })
        message.error(errMsg)
      }
    } finally {
      suppressMessageHydrationRef.current = false
      setLoading(false)
    }
  }

  const openFilePicker = () => {
    fileInputRef.current?.click()
  }

  const requestAttachImage = () => {
    if (readAvaImageAttachWarningDismissed()) {
      openFilePicker()
      return
    }
    setImageWarningDismiss(false)
    setImageWarningOpen(true)
  }

  const confirmImageWarning = () => {
    if (imageWarningDismiss) writeAvaImageAttachWarningDismissed(true)
    setImageWarningOpen(false)
    openFilePicker()
  }

  const handleFileSelected = async (file: File) => {
    if (designFixture) {
      setAttachment({
        documentId: `design-doc-${Date.now()}`,
        filename: file.name || 'documento-preview.jpg',
      })
      message.success(t('ava.attachmentReady', { name: file.name || 'documento' }))
      return
    }
    if (!file.type.startsWith('image/')) {
      message.warning(t('ava.imageAttachFailed'))
      return
    }
    setUploadingAttachment(true)
    try {
      const doc = await api.documents.upload(patientId, 'exam', file)
      setAttachment({ documentId: doc.id, filename: doc.originalFilename })
    } catch (e) {
      message.error(e instanceof Error ? e.message : t('ava.imageAttachFailed'))
    } finally {
      setUploadingAttachment(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  const startNewConversation = () => {
    userClearedConversationRef.current = true
    suppressMessageHydrationRef.current = false
    onConversationIdChange?.(null)
    setMessages([])
    setAttachment(null)
    setContextPins([])
    resumeAttemptedRef.current = true
  }

  const scrollToAccelerators = () => {
    messagesEndRef.current?.parentElement
      ?.querySelector('.ava-context-accelerators')
      ?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }

  const archiveCurrentConversation = async () => {
    if (!conversationId) return
    try {
      await api.ava.archiveConversation(conversationId)
      message.success(t('ava.conversationArchived'))
      onConversationIdChange?.(null)
      startNewConversation()
      loadConversationList()
    } catch (e) {
      message.error(e instanceof Error ? e.message : t('common.error'))
    }
  }

  const deleteCurrentConversation = async () => {
    if (!conversationId) return
    Modal.confirm({
      title: t('ava.deleteConversationTitle'),
      content: t('ava.deleteConversationBody'),
      okText: t('common.delete'),
      okType: 'danger',
      cancelText: t('common.cancel'),
      onOk: async () => {
        await api.ava.deleteConversation(conversationId)
        message.success(t('ava.conversationDeleted'))
        onConversationIdChange?.(null)
        startNewConversation()
        loadConversationList()
      },
    })
  }

  const handleConversationSelect = (id: string) => {
    suppressMessageHydrationRef.current = false
    userClearedConversationRef.current = false
    onConversationIdChange?.(id)
    if (designFixture) {
      setMessages(DESIGN_FIXTURE_CONVERSATION_MESSAGES[id] ?? [])
      return
    }
    loadConversationMessages(id, { force: true })
  }

  const addFixtureContextPin = (label: string, entityType: AvaSessionPin['entityType'] = 'exam') => {
    const cid = conversationId ?? 'design-conversation-febre'
    if (!conversationId) onConversationIdChange?.(cid)
    const pin: AvaSessionPin = {
      id: `design-pin-${Date.now()}`,
      conversationId: cid,
      entityType,
      entityId: `design-entity-${Date.now()}`,
      patientId,
      label,
      source: 'user',
      active: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }
    setContextPins((prev) => [...prev, pin])
  }

  useImperativeHandle(
    ref,
    () => ({
      startNewConversation,
      requestAttachImage,
      scrollToAccelerators,
      selectConversation: handleConversationSelect,
      addFixtureContextPin,
    }),
    // requestAttachImage / scroll tied to stable closures in render
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [patientId, conversationId],
  )

  useEffect(() => {
    if (!autoSend || autoSendDoneRef.current) return
    if (!initialMessage?.trim()) return
    if (quota === null) return
    if (isLlmQuotaExhausted(quota)) return
    autoSendDoneRef.current = true
    onAcceleratorConsumed?.()
    void send(initialMessage.trim(), entityPin)
  }, [autoSend, initialMessage, entityPin, quota, onAcceleratorConsumed])

  const quotaAlert = quota && !quota.quotaBypassed && quota.status !== 'ok' ? (
    <DismissibleHint
      hintId={`ava.quota.${quota.monthlyPeriod}.${quota.status}`}
      type={quota.status === 'exhausted' ? 'error' : 'warning'}
      showIcon
      acknowledge={false}
      style={{ marginBottom: 8 }}
      message={
        quota.status === 'exhausted'
          ? t('ava.quotaExhausted')
          : t('ava.quotaWarn', { percent: quota.usagePercent })
      }
      action={
        <Link to="/settings/plan">
          <Button size="small" type="link">{t('ava.upgradePlan')}</Button>
        </Link>
      }
    />
  ) : null

  const avaLiteBanner = freshness?.runtime?.avaLite ? (
    <DismissibleHint
      hintId="ava.lite_mode"
      type="warning"
      showIcon
      acknowledge={false}
      style={{ marginBottom: 8 }}
      message={t('ava.liteModeBanner')}
    />
  ) : null

  const panelClass = [
    'ava-chat-panel',
    variant === 'embedded' && 'ava-chat-panel--embedded',
    mobileHeroHeader && 'ava-chat-panel--mobile-hero',
  ].filter(Boolean).join(' ')

  const userAvatarUrl = account?.avatarUrl ?? null
  const userDisplayName = account?.displayName ?? account?.email ?? null

  const userAvatar = (
    <span title={userDisplayName ?? undefined}>
      <Avatar
        size={AVA_CHAT_USER_STAGE_SIZE}
        src={userAvatarUrl ?? undefined}
        style={{
          backgroundColor: userAvatarUrl ? undefined : '#4F46E5',
          fontSize: 18,
          border: '2px solid rgba(79, 70, 229, 0.2)',
        }}
      >
        {initialsOf(userDisplayName)}
      </Avatar>
    </span>
  )

  return (
    <div className={panelClass}>
      {showTitle && (
        <div style={{ marginBottom: 8 }}>
          <AvaChatHeading />
        </div>
      )}

      {quota && quota.llmEnabled && (
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8, padding: '0 18px' }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <AvaQuotaBar quota={quota} lastModel={lastModel} />
          </div>
          {messages.length > 0 && (
            <Button
              size="small"
              type="text"
              icon={<FileTextOutlined />}
              onClick={() => setReportOpen(true)}
              title={t('ava.report')}
            >
              {t('ava.report')}
            </Button>
          )}
        </div>
      )}

      {!quota?.llmEnabled && messages.length > 0 && (
        <Button
          size="small"
          type="text"
          icon={<FileTextOutlined />}
          onClick={() => setReportOpen(true)}
          style={{ alignSelf: 'flex-end', marginRight: 18 }}
        >
          {t('ava.report')}
        </Button>
      )}

      {quotaAlert}
      {avaLiteBanner && !mobileHeroHeader ? avaLiteBanner : null}

      {showInactivityHint && conversationId && (
        <DismissibleHint
          hintId={`ava.inactivity.${conversationId}`}
          type="info"
          showIcon
          style={{ margin: '0 18px 8px' }}
          message={t('ava.inactivityHint')}
        />
      )}

      {variant === 'embedded' && !mobileHeroHeader && (
        <div className="ava-chat-panel__conversation-bar">
          <Typography.Text type="secondary" className="ava-chat-panel__conversation-label">
            {t('ava.conversationLabel')}
          </Typography.Text>
          <Select
            size="small"
            className="ava-chat-panel__conversation-select"
            placeholder={t('ava.newConversation')}
            value={conversationId ?? undefined}
            allowClear
            onClear={() => startNewConversation()}
            onChange={(id) => id && handleConversationSelect(id)}
            options={conversationOptions.map((c) => ({
              value: c.id,
              label: c.title ?? t('ava.resumeConversation'),
            }))}
          />
          <Button size="small" type="link" onClick={startNewConversation}>
            {t('ava.newConversation')}
          </Button>
          {conversationId && (
            <>
              <Button size="small" type="link" onClick={() => void archiveCurrentConversation()}>
                {t('ava.archiveConversation')}
              </Button>
              <Button size="small" type="link" danger onClick={() => void deleteCurrentConversation()}>
                {t('ava.deleteConversation')}
              </Button>
            </>
          )}
        </div>
      )}

      {(conversationId || designFixture) && contextPins.length > 0 && (
        <AvaContextChips
          conversationId={conversationId ?? 'design-conversation-febre'}
          pins={contextPins}
          onPinsChange={loadContextPins}
          designFixture={designFixture}
          onDesignUnpin={(pin) => setContextPins((prev) => prev.filter((p) => p.id !== pin.id))}
        />
      )}

      <div className="ava-chat-stage">
        <div className="ava-chat-stage__ava">
          <div
            className="ava-chat-stage__ava-anchor"
            style={{
              width: AVA_CHAT_STAGE_AVATAR_SIZE,
              height: AVA_CHAT_STAGE_AVATAR_SIZE,
            }}
          >
            <AvaAvatar
              size={AVA_CHAT_STAGE_AVATAR_SIZE}
              analyzing={loading}
              expression={avaExpression}
              className="ava-chat-stage__ava-face"
              neural={false}
              softCrossfade
              crossfadeVariant="lite"
              crossfadeMs={1000}
            />
            {loading && (
              <div className="ava-thinking-stack">
                <AvaThinkingAura text={statusLabel} activityTrace={activityTrace} />
              </div>
            )}
          </div>
        </div>

        <div className="ava-chat-stage__thread">
          <div className="ava-chat-panel__messages">
            {messages.length === 0 && !loading && (
              <>
                <Typography.Paragraph className="ava-chat-panel__intro">
                  {caregiverName
                    ? t('ava.introPersonal', { name: caregiverName })
                    : t('ava.intro')}
                </Typography.Paragraph>
                <AvaContextAccelerators
                  patientId={patientId}
                  disabled={loading || quotaBlocked}
                  designFixture={designFixture}
                  onSelect={(msg) => void send(msg)}
                />
              </>
            )}

            {messages.map((item, idx) => (
              <div
                key={idx}
                data-testid={item.role === 'assistant' ? 'ava-assistant-bubble' : 'ava-user-bubble'}
                className={[
                  'ava-chat-bubble-row',
                  item.role === 'user' ? 'ava-chat-bubble-row--user' : 'ava-chat-bubble-row--ava',
                ].join(' ')}
              >
                <AvaChatBubble
                  role={item.role}
                  text={item.text}
                  revised={item.revised}
                />
                {item.role === 'assistant' && item.proposedActions && item.proposedActions.length > 0 && (
                  <AvaProposedActions
                    patientId={patientId}
                    actions={item.proposedActions}
                  />
                )}
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>
        </div>

        {!mobileHeroHeader ? (
          <div className="ava-chat-stage__user">
            {userAvatar}
          </div>
        ) : null}
      </div>

      <div className="ava-chat-panel__composer">
        {mobileHeroHeader ? (
          <div
            className="ava-chat-panel__composer-lite-row"
            role="group"
            aria-labelledby="ava-lite-model-label"
            data-testid="ava-composer-lite-row"
          >
            <Switch
              id="ava-lite-model-switch"
              size="small"
              className="ava-chat-panel__lite-model-switch"
              checked={allowLlmDataSharing}
              aria-labelledby="ava-lite-model-label"
              onChange={(next) => {
                setAllowLlmDataSharing(next)
                writeAvaAllowLlmDataSharing(next)
              }}
            />
            <label id="ava-lite-model-label" className="ava-chat-panel__lite-model-switch-label" htmlFor="ava-lite-model-switch">
              {t('ava.liteModelLabel')}
            </label>
            <button
              type="button"
              className="ava-chat-panel__lite-model-details"
              onClick={() => setLiteDisclaimerOpen(true)}
            >
              {t('ava.liteModelDetails')}
            </button>
          </div>
        ) : (
          <>
            <Checkbox
              className="ava-chat-panel__sharing-opt"
              checked={allowLlmDataSharing}
              onChange={(e) => {
                const next = e.target.checked
                setAllowLlmDataSharing(next)
                writeAvaAllowLlmDataSharing(next)
              }}
            >
              <span className="ava-chat-panel__sharing-label">{t('ava.allowDataSharing')}</span>
            </Checkbox>
            <Typography.Paragraph type="secondary" className="ava-chat-panel__sharing-hint">
              {t('ava.allowDataSharingHint')}
            </Typography.Paragraph>
          </>
        )}
        {attachment && (
          <div className="ava-chat-panel__attachment">
            <PictureOutlined />
            <Typography.Text>{t('ava.attachmentReady', { name: attachment.filename })}</Typography.Text>
            <Button type="link" size="small" onClick={() => setAttachment(null)}>
              {t('ava.removeAttachment')}
            </Button>
          </div>
        )}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="ava-chat-panel__file-input"
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) void handleFileSelected(file)
          }}
        />
        {mobileHeroHeader ? (
          <div className="ava-chat-panel__composer-input-row">
            <Input.TextArea
              className="ava-chat-panel__composer-input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t('ava.placeholder')}
              autoSize={{ minRows: 2, maxRows: 4 }}
              disabled={loading || quotaBlocked}
              onPressEnter={(e) => {
                if (!e.shiftKey) {
                  e.preventDefault()
                  send()
                }
              }}
            />
            <button
              type="button"
              className="ava-chat-panel__composer-help"
              aria-label={t('ava.chatHelpAria')}
              onClick={() => setLiteDisclaimerOpen(true)}
            >
              ?
            </button>
          </div>
        ) : (
          <Input.TextArea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={t('ava.placeholder')}
            autoSize={{ minRows: 2, maxRows: 4 }}
            disabled={loading || quotaBlocked}
            onPressEnter={(e) => {
              if (!e.shiftKey) {
                e.preventDefault()
                send()
              }
            }}
          />
        )}
        <div className="ava-chat-panel__composer-actions">
          <Button
            icon={<PictureOutlined />}
            onClick={requestAttachImage}
            disabled={loading || quotaBlocked || uploadingAttachment}
            loading={uploadingAttachment}
          >
            {t('ava.attachImage')}
          </Button>
          <Button
            type="primary"
            icon={<SendOutlined />}
            loading={loading}
            onClick={() => send()}
            disabled={!input.trim() || quotaBlocked}
          >
            {t('ava.send')}
          </Button>
        </div>
      </div>

      <Modal
        open={imageWarningOpen}
        title={t('ava.imageAttachWarningTitle')}
        onOk={confirmImageWarning}
        onCancel={() => setImageWarningOpen(false)}
        okText={t('ava.attachImage')}
      >
        <Typography.Paragraph>{t('ava.imageAttachWarningBody')}</Typography.Paragraph>
        <Checkbox
          checked={imageWarningDismiss}
          onChange={(e) => setImageWarningDismiss(e.target.checked)}
        >
          {t('ava.imageAttachWarningDontShow')}
        </Checkbox>
      </Modal>

      <Modal
        open={liteDisclaimerOpen}
        title={t('ava.liteModelDisclaimerTitle')}
        onCancel={() => setLiteDisclaimerOpen(false)}
        onOk={() => setLiteDisclaimerOpen(false)}
        cancelButtonProps={{ style: { display: 'none' } }}
        okText={t('common.close')}
        width={360}
      >
        <Typography.Paragraph style={{ marginBottom: 12 }}>{t('ava.liteModelDisclaimerBody')}</Typography.Paragraph>
        <Checkbox
          checked={allowLlmDataSharing}
          onChange={(e) => {
            const next = e.target.checked
            setAllowLlmDataSharing(next)
            writeAvaAllowLlmDataSharing(next)
          }}
        >
          <span style={{ fontSize: 12 }}>{t('ava.allowDataSharing')}</span>
        </Checkbox>
      </Modal>

      <AvaReportModal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        title={`${t('ava.name')} — ${t('ava.report')}`}
        messages={messages}
      />
    </div>
  )
})
