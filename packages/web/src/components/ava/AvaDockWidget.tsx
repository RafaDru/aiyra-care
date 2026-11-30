import { useEffect, useMemo, useRef, useState } from 'react'
import { App, Badge, Button, Drawer, List, Typography } from 'antd'
import { MessageFilled } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { AvaAvatar } from './AvaAvatar.js'
import { AvaChatPanel, type AvaChatPanelHandle } from './AvaChatPanel.js'
import {
  NeriChatMobileHeader,
  type NeriChatMobileChipId,
} from './NeriChatMobileHeader.js'
import { setAvaDrawerOpen } from '../../lib/ava-drawer-bus.js'
import type { AvaConversation } from '../../lib/api.types.js'
import './neri-chat-mobile-header.css'
import { AvaDockFlyingBubble } from './AvaDockFlyingBubble.js'
import { AvaPatientLensChips } from './AvaPatientLensChips.js'
import { useAvaPatientSwitchHook } from './useAvaPatientSwitchHook.js'
import { useAvaDockIntro } from './useAvaDockIntro.js'
import { useAvaExpression } from './useAvaExpression.js'
import { caregiverFirstName } from '../../lib/ava-personalization.js'
import { api } from '../../lib/api.js'
import type { LlmUsageQuota, Patient } from '../../lib/api.types.js'
import { isLlmQuotaExhausted } from '../../lib/llm-quota.js'
import { useAuth } from '../../contexts/AuthContext.js'
import { useLlmActivity } from '../../contexts/LlmActivityContext.js'
import type { AvaOpenRequest } from '../../lib/ava-dock-bus.js'
import { useCompactAppShell } from '../../hooks/useCompactAppShell.js'
import { useDesignPreviewMode } from '../../contexts/DesignPreviewModeContext.js'

/** Ava no header: círculo grande, balão à esquerda, CTA após intro. */
const AVA_SIZE_RATIO = 1

interface Props {
  patientId: string
  patients: Patient[]
  onPatientChange: (patientId: string) => void
  routePatientId?: string | null
  lensOverridesRoute?: boolean
  healthThreadId?: string
  /** Diâmetro do avatar do paciente no header (px). */
  patientAvatarSize?: number
  openRequest?: AvaOpenRequest | null
  openRequestEpoch?: number
  onOpenRequestConsumed?: () => void
}

export function AvaDockWidget({
  patientId,
  patients,
  onPatientChange,
  routePatientId,
  lensOverridesRoute,
  healthThreadId,
  patientAvatarSize = 96,
  openRequest,
  openRequestEpoch = 0,
  onOpenRequestConsumed,
}: Props) {
  const { t } = useTranslation()
  const { message: antMessage } = App.useApp()
  const designPreview = useDesignPreviewMode()
  const { user } = useAuth()
  const designFixtureChat = designPreview && !user
  const compactShell = useCompactAppShell()
  const [open, setOpen] = useState(false)
  const panelRef = useRef<AvaChatPanelHandle>(null)
  const [conversationCatalog, setConversationCatalog] = useState<AvaConversation[]>([])
  const [activeChip, setActiveChip] = useState<NeriChatMobileChipId>('falar')
  const [menuSheetOpen, setMenuSheetOpen] = useState(false)
  const [pessoaSheetOpen, setPessoaSheetOpen] = useState(false)
  const [conversasSheetOpen, setConversasSheetOpen] = useState(false)
  const { active: llmAnalyzing } = useLlmActivity()
  const { account } = useAuth()
  const caregiverName = caregiverFirstName(account?.displayName, account?.email)
  const [quota, setQuota] = useState<LlmUsageQuota | null>(null)
  const [conversationId, setConversationId] = useState<string | null>(null)
  const { phase, introDone } = useAvaDockIntro()
  const dockExpression = useAvaExpression(llmAnalyzing, '', {
    context: 'dock',
    introPhase: phase,
  })
  const [chatEpoch, setChatEpoch] = useState(0)
  const [panelThinking, setPanelThinking] = useState(false)
  const neriThinking = panelThinking || llmAnalyzing
  const headerExpression = useAvaExpression(neriThinking, '', { context: 'chat' })

  const activePatient = useMemo(
    () => patients.find((p) => p.id === patientId),
    [patients, patientId],
  )

  const sessionTitleLine1 = useMemo(() => {
    if (!conversationId) return t('ava.newConversation')
    const match = conversationCatalog.find((c) => c.id === conversationId)
    return match?.title ?? t('ava.resumeConversation')
  }, [conversationId, conversationCatalog, t])

  const sessionTitleLine2 = useMemo(() => {
    const who = activePatient?.name ?? '—'
    const meta = conversationId ? t('ava.sessionActive') : t('ava.sessionNew')
    return `${who} · ${meta}`
  }, [activePatient?.name, conversationId, t])

  const avaSize = Math.round(patientAvatarSize * AVA_SIZE_RATIO)
  const chatBadgeSize = Math.max(28, Math.round(avaSize * 0.32))
  const chatIconSize = Math.max(15, Math.round(chatBadgeSize * 0.52))

  useEffect(() => {
    api.llm.quota().then(setQuota).catch(() => setQuota(null))
  }, [open])

  const handlePatientChange = (id: string) => {
    if (id === patientId) return
    onPatientChange(id)
    setConversationId(null)
    setChatEpoch((n) => n + 1)
  }

  const { requestPatientChange, patientSwitchModal } = useAvaPatientSwitchHook({
    patients,
    conversationId,
    currentPatientId: patientId,
    onApplyPatientChange: handlePatientChange,
  })

  useEffect(() => {
    if (!openRequest) return
    setOpen(true)
  }, [openRequest, openRequestEpoch])

  useEffect(() => {
    setAvaDrawerOpen(compactShell && open)
    return () => setAvaDrawerOpen(false)
  }, [compactShell, open])

  useEffect(() => {
    if (!open) setPanelThinking(false)
  }, [open])

  const handleCloseDrawer = () => setOpen(false)

  const handleMobileChip = (chipId: NeriChatMobileChipId) => {
    setActiveChip(chipId)
    switch (chipId) {
      case 'pessoa':
        setPessoaSheetOpen(true)
        break
      case 'falar':
        panelRef.current?.scrollToAccelerators()
        antMessage.info(t('ava.mobileChipStubFalarScroll'))
        break
      case 'conversas':
        setConversasSheetOpen(true)
        break
      case 'anexar':
        panelRef.current?.requestAttachImage()
        break
      case 'vacinas':
        antMessage.info(t('ava.mobileChipStubVacinas'))
        break
      default:
        break
    }
  }

  const quotaDot = quota?.quotaBypassed
    ? undefined
    : quota?.status === 'exhausted'
      ? 'error'
      : quota?.status === 'warn'
        ? 'warning'
        : undefined

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="ava-dock-trigger"
        aria-label={t('ava.openChat')}
      >
        <div className="ava-dock-stack">
          <div className="ava-dock-hero">
            <AvaDockFlyingBubble phase={phase} caregiverName={caregiverName} />
            <div className="ava-dock-avatar-wrap">
              <Badge dot={quotaDot !== undefined} status={quotaDot} offset={[-2, 2]}>
                <AvaAvatar
                  size={avaSize}
                  className="ava-dock-avatar"
                  analyzing={llmAnalyzing}
                  expression={dockExpression}
                  softCrossfade
                  crossfadeMs={2200}
                />
              </Badge>
              <span
                className="ava-dock-chat-badge"
                style={{ width: chatBadgeSize, height: chatBadgeSize }}
                aria-hidden="true"
              >
                <MessageFilled style={{ fontSize: chatIconSize }} />
              </span>
            </div>
          </div>
          <div className="ava-dock-cta-slot">
            <span
              className={[
                'ava-dock-cta-pill',
                introDone && 'ava-dock-cta-pill--show',
              ].filter(Boolean).join(' ')}
            >
              {t('ava.dockCta')}
            </span>
          </div>
        </div>
      </button>

      <Drawer
        rootClassName={
          compactShell ? 'ava-chat-drawer ava-chat-drawer--compact' : 'ava-chat-drawer'
        }
        styles={{
          wrapper: compactShell
            ? { width: '100vw', minWidth: 0, maxWidth: '100vw' }
            : {
                width: '50vw',
                minWidth: 420,
                maxWidth: '50vw',
              },
          header: { display: 'none' },
          body: { padding: 0 },
        }}
        placement="right"
        open={open}
        onClose={() => setOpen(false)}
        destroyOnClose={false}
      >
        <div
          className={[
            'ava-chat-shell',
            compactShell && 'ava-chat-shell--neri-mobile',
          ]
            .filter(Boolean)
            .join(' ')}
          data-chat-mode={compactShell ? 'true' : undefined}
        >
          {compactShell ? (
            <NeriChatMobileHeader
              expression={headerExpression}
              titleLine1={sessionTitleLine1}
              titleLine2={sessionTitleLine2}
              activeChip={activeChip}
              onChipPress={handleMobileChip}
              onMenuPress={() => setMenuSheetOpen(true)}
              onClose={handleCloseDrawer}
              thinking={neriThinking}
            />
          ) : (
            <div className="ava-chat-shell__head">
              <div className="ava-chat-shell__head-main">
                <Typography.Text type="secondary" className="ava-chat-shell__head-label">
                  {t('ava.patientLensLabel')}
                </Typography.Text>
                <AvaPatientLensChips
                  patients={patients}
                  value={patientId}
                  onChange={(id) => void requestPatientChange(id)}
                />
                {lensOverridesRoute && (
                  <Typography.Text type="warning" className="ava-chat-shell__head-hint">
                    {t('ava.patientLensOverrideHint')}
                  </Typography.Text>
                )}
              </div>
              <Button type="link" size="small" onClick={handleCloseDrawer}>
                {t('common.close')}
              </Button>
            </div>
          )}
          <div className="ava-chat-shell__body">
            <AvaChatPanel
              ref={panelRef}
              key={`${patientId}-${chatEpoch}`}
              patientId={patientId}
              healthThreadId={healthThreadId}
              variant="embedded"
              showTitle={false}
              mobileHeroHeader={compactShell}
              initialMessage={openRequest?.initialMessage}
              entityPin={openRequest?.entityPin}
              autoSend={openRequest?.autoSend}
              conversationId={conversationId}
              onConversationIdChange={setConversationId}
              onConversationCatalogChange={setConversationCatalog}
              onAcceleratorConsumed={onOpenRequestConsumed}
              designFixtureChat={designFixtureChat}
              onThinkingChange={setPanelThinking}
            />
          </div>
        </div>
      </Drawer>

      {compactShell && (
        <>
          <Drawer
            title={t('ava.mobileMenuSheetTitle')}
            placement="bottom"
            open={menuSheetOpen}
            onClose={() => setMenuSheetOpen(false)}
            height="auto"
            className="neri-chat-mh__menu-sheet"
            styles={{ body: { padding: '8px 0 16px', maxHeight: 'min(70vh, 420px)' } }}
          >
            <List
              dataSource={[
                'pessoa',
                'falar',
                'conversas',
                'anexar',
                'vacinas',
              ] as NeriChatMobileChipId[]}
              renderItem={(id) => (
                <List.Item
                  className="neri-chat-mh__menu-item"
                  onClick={() => {
                    setMenuSheetOpen(false)
                    handleMobileChip(id)
                  }}
                >
                  {t(`ava.mobileChip.${id}`)}
                </List.Item>
              )}
            />
          </Drawer>

          <Drawer
            title={t('ava.patientLensLabel')}
            placement="bottom"
            open={pessoaSheetOpen}
            onClose={() => setPessoaSheetOpen(false)}
            height="auto"
            styles={{ body: { padding: '12px 16px 20px' } }}
          >
            <AvaPatientLensChips
              patients={patients}
              value={patientId}
              onChange={(id) => {
                void requestPatientChange(id)
                setPessoaSheetOpen(false)
              }}
            />
            {lensOverridesRoute && (
              <Typography.Text type="warning" className="ava-chat-shell__head-hint">
                {t('ava.patientLensOverrideHint')}
              </Typography.Text>
            )}
          </Drawer>

          <Drawer
            title={t('ava.mobileChip.conversas')}
            placement="bottom"
            open={conversasSheetOpen}
            onClose={() => setConversasSheetOpen(false)}
            height="auto"
            styles={{ body: { padding: '8px 0 16px', maxHeight: 'min(70vh, 420px)' } }}
          >
            <List
              dataSource={conversationCatalog}
              locale={{ emptyText: t('ava.newConversation') }}
              renderItem={(item) => {
                const selected = conversationId === item.id
                return (
                  <List.Item
                    className={selected ? 'neri-chat-mh__menu-item--active' : undefined}
                    onClick={() => {
                      panelRef.current?.selectConversation(item.id)
                      setConversasSheetOpen(false)
                    }}
                  >
                    {item.title ?? t('ava.resumeConversation')}
                  </List.Item>
                )
              }}
            />
            <Button
              type="link"
              block
              onClick={() => {
                panelRef.current?.startNewConversation()
                setConversasSheetOpen(false)
              }}
            >
              {t('ava.newConversation')}
            </Button>
          </Drawer>
        </>
      )}
      {patientSwitchModal}
    </>
  )
}
