/**
 * Corpo PAT compact (hero + rail macro/B+ + Resumo) — paridade patient/detail × Canvas v7.4.
 */
import { useRef, useState, type CSSProperties } from 'react'
import { useCompactPatientChrome } from '../../contexts/CompactPatientChromeContext.js'
import { Card, Checkbox, Modal, Switch, Tag, Typography } from 'antd'
import { useTranslation } from 'react-i18next'
import {
  readAvaAllowLlmDataSharing,
  writeAvaAllowLlmDataSharing,
} from '../../lib/ava-llm-preferences.js'
import type { PatientSection, PatientTabKey } from '../../lib/patient-navigation.js'
import { SECTION_TABS } from '../../lib/patient-navigation.js'
import { PatientCompactMacroSections } from '../../components/patient/PatientCompactMacroSections.js'
import { PatientCompactSubTabs } from '../../components/patient/PatientCompactSubTabs.js'
import { PatientCompactPersonContextBar } from '../../components/patient/PatientCompactPersonContextBar.js'
import { PatientCompactProfileHero } from '../../components/patient/PatientCompactProfileHero.js'
import {
  chromeHeaderPhase,
  chromeMacroCompactLeftIcon,
  chromeMacroPhase,
} from '../../lib/patient-chrome-phases.js'
import { PatientChromeMacroSentinel } from '../../components/patient/PatientChromeMacroSentinel.js'
import {
  DESIGN_CLINICAL_HISTORY_ROWS,
  DESIGN_PATIENT_BRUNO,
  DESIGN_PATIENT_FAMILY,
} from '../../fixtures/design-patient-chrome.js'
import { requestPatientProfileSwap } from '../../lib/patient-profile-swap-bus.js'
import { ContextHelpButton } from '../../components/ui/ContextHelpButton.js'

const { Title, Text } = Typography

function VaccineFixtureRow({
  name,
  meta,
  pill,
  ok,
}: {
  name: string
  meta: string
  pill: string
  ok: boolean
}) {
  return (
    <div className="design-preview-vaccine-row">
      <div>
        <Text strong style={{ display: 'block', fontSize: 14 }}>
          {name}
        </Text>
        <Text type="secondary" style={{ fontSize: 13 }}>
          {meta}
        </Text>
      </div>
      <Tag color={ok ? 'success' : 'warning'}>{pill}</Tag>
    </div>
  )
}

function BadgeSpacer({ small }: { small?: boolean }) {
  return <div style={{ height: small ? 8 : 12 }} />
}

export type DesignPatientChromePreviewContentProps = {
  chromeP?: number
  /** Rolagem extra no preset Auto (só rota interativa). */
  showScrollSpacer?: boolean
  className?: string
  'data-testid'?: string
}

export function DesignPatientChromePreviewContent({
  chromeP,
  showScrollSpacer = false,
  className,
  'data-testid': testId = 'design-patient-chrome-preview',
}: DesignPatientChromePreviewContentProps) {
  const { t } = useTranslation()
  const { macroProgress: liveMacroProgress } = useCompactPatientChrome()
  const heroSentinelRef = useRef<HTMLDivElement>(null)
  const [activeSection, setActiveSection] = useState<PatientSection>('clinical')
  const [activeTab, setActiveTab] = useState<PatientTabKey>('growth')
  const sectionTabKeys = SECTION_TABS[activeSection]
  const fixtureChrome = chromeP !== undefined
  const macroProgress = fixtureChrome
    ? chromeP >= 0.5
      ? 1
      : chromeMacroPhase(chromeP)
    : liveMacroProgress
  const macroCompactLeftIcon = chromeMacroCompactLeftIcon(macroProgress)
  const [patLiteModel, setPatLiteModel] = useState(() => readAvaAllowLlmDataSharing())
  const [patLiteDisclaimerOpen, setPatLiteDisclaimerOpen] = useState(false)

  const macroCompactItems = (['overview', 'clinical', 'plan', 'files'] as PatientSection[]).map((section) => ({
    section,
    label: t(`sections.${section}`),
  }))

  const tabTextLabel = (key: PatientTabKey) => {
    const labels: Partial<Record<PatientTabKey, string>> = {
      growth: 'Resumo',
      vaccines: 'Vacinas',
      medications: 'Medicações',
      allergies: 'Alergias',
      exams: 'Exames',
      records: 'Prontuário',
      authorizations: 'Autorizações',
      diagnoses: 'Diagnósticos',
    }
    return labels[key] ?? t(`patient.tabs.${key}`, { defaultValue: key })
  }

  const phaseStyle = fixtureChrome
    ? ({
        '--patient-chrome-p': chromeP,
        '--patient-chrome-p-macro': macroProgress,
        '--patient-chrome-p-header': chromeHeaderPhase(chromeP),
      } as CSSProperties)
    : undefined

  return (
    <div
      className={className ?? 'design-patient-chrome-preview'}
      data-testid={testId}
      style={phaseStyle}
    >
      <div ref={heroSentinelRef}>
        <PatientCompactProfileHero
          patient={DESIGN_PATIENT_BRUNO}
          age="8 anos"
          onBack={() => undefined}
          onProfileSwap={requestPatientProfileSwap}
          showActions={false}
        />
      </div>

      <PatientCompactPersonContextBar
        patient={DESIGN_PATIENT_BRUNO}
        patients={DESIGN_PATIENT_FAMILY}
        heroSentinelRef={heroSentinelRef}
      />

      <div
        className="design-pat-lite-model-row"
        role="group"
        aria-labelledby="design-pat-lite-model-label"
        data-testid="design-pat-lite-model-row"
      >
        <Switch
          id="design-pat-lite-model-switch"
          size="small"
          checked={patLiteModel}
          aria-labelledby="design-pat-lite-model-label"
          onChange={(next) => {
            setPatLiteModel(next)
            writeAvaAllowLlmDataSharing(next)
          }}
        />
        <label id="design-pat-lite-model-label" className="design-pat-lite-model-row__label" htmlFor="design-pat-lite-model-switch">
          {t('ava.liteModelLabel')}
        </label>
        <ContextHelpButton
          aria-label={t('ava.contextHelpAria')}
          onClick={() => setPatLiteDisclaimerOpen(true)}
        />
        <Typography.Text type="secondary" className="design-pat-lite-model-row__hint">
          {t('ava.designPatLiteModelHint')}
        </Typography.Text>
      </div>

      <Card
        className="design-patient-chrome-card patient-chrome-content-stack"
        style={{ borderRadius: 16, overflow: 'visible', marginTop: 8, border: 'none', boxShadow: 'none' }}
        styles={{ body: { padding: 0, overflow: 'visible' } }}
      >
        <PatientChromeMacroSentinel />
        <div className="patient-detail-sticky-nav" data-testid="design-patient-chrome-rail">
          <PatientCompactMacroSections
            activeSection={activeSection}
            items={macroCompactItems}
            onChange={setActiveSection}
            compactLeftIcon={macroCompactLeftIcon}
          />
          <PatientCompactSubTabs
            activeKey={activeTab}
            items={sectionTabKeys.map((key) => ({ key, label: tabTextLabel(key) }))}
            onChange={(key) => setActiveTab(key as PatientTabKey)}
            sectionLabel={t(`sections.${activeSection}`)}
          />
        </div>
        <div className="patient-tab-body--compact patient-chrome-org-shell" style={{ padding: 16 }}>
          <Title level={5} style={{ margin: 0, fontSize: 15 }}>
            Resumo do histórico
          </Title>
          <BadgeSpacer />
          {DESIGN_CLINICAL_HISTORY_ROWS.map((row, index) => (
            <div key={row.name}>
              {index > 0 ? <BadgeSpacer small /> : null}
              <VaccineFixtureRow name={row.name} meta={row.meta} pill={row.pill} ok={row.ok} />
            </div>
          ))}
          {showScrollSpacer ? <div className="design-preview-scroll-spacer" aria-hidden /> : null}
        </div>
      </Card>

      <Modal
        open={patLiteDisclaimerOpen}
        title={t('ava.liteModelDisclaimerTitle')}
        onCancel={() => setPatLiteDisclaimerOpen(false)}
        onOk={() => setPatLiteDisclaimerOpen(false)}
        cancelButtonProps={{ style: { display: 'none' } }}
        okText={t('common.close')}
        width={360}
      >
        <Typography.Paragraph style={{ marginBottom: 12 }}>{t('ava.liteModelDisclaimerBody')}</Typography.Paragraph>
        <Checkbox
          checked={patLiteModel}
          onChange={(e) => {
            const next = e.target.checked
            setPatLiteModel(next)
            writeAvaAllowLlmDataSharing(next)
          }}
        >
          <span style={{ fontSize: 12 }}>{t('ava.allowDataSharing')}</span>
        </Checkbox>
      </Modal>
    </div>
  )
}
