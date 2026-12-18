import { useCallback, useEffect, useState } from 'react'
import {
  Alert,
  Button,
  Card,
  Checkbox,
  Form,
  Input,
  Modal,
  Select,
  Space,
  Table,
  Tag,
  Typography,
  message,
} from 'antd'
import { PlusOutlined, UserAddOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { api } from '../../lib/api.js'
import { trackProductEvent } from '../../lib/product-events.js'
import { reportApiClientError } from '../../lib/client-errors.js'
import { useActiveCareCircle } from '../../contexts/ActiveCareCircleContext.js'
import { useDesignPreviewMode } from '../../contexts/DesignPreviewModeContext.js'
import {
  DESIGN_CARE_CIRCLE_DEMO,
  DESIGN_FAMILY_INVITES,
  DESIGN_OWNED_PATIENTS,
} from '../../fixtures/design-l0-fixtures.js'
import { useCompactAppShell } from '../../hooks/useCompactAppShell.js'
import { FamilyAccessMobileList } from './FamilyAccessMobileList.js'
import { FamilyHubHelpEntry } from './FamilyHubHelpEntry.js'
import './family-hub.css'

const { Text, Paragraph } = Typography

interface OwnedPatient {
  id: string
  name: string
}

interface FamilyInvite {
  id: string
  inviteeEmail: string
  patientIds: string[]
  careCircleId?: string | null
  accessLevel: string
  status: string
  expiresAt: string
}

interface InviteCircle {
  id: string
  name: string
  memberRole?: string
}

export function FamilyInviteCard() {
  const { t } = useTranslation()
  const designPreview = useDesignPreviewMode()
  const compactRows = useCompactAppShell()
  const { activeCircleId, setActiveCircleId, hasMultipleCircles } = useActiveCareCircle()
  const [invites, setInvites] = useState<FamilyInvite[]>([])
  const [circles, setCircles] = useState<InviteCircle[]>([])
  const [ownedPatients, setOwnedPatients] = useState<OwnedPatient[]>([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [lastAcceptUrl, setLastAcceptUrl] = useState<string | null>(null)
  const [form] = Form.useForm()

  const load = useCallback(async () => {
    if (designPreview) {
      setInvites(DESIGN_FAMILY_INVITES.map((row) => ({ ...row, patientIds: [...row.patientIds] })))
      setCircles([
        {
          id: DESIGN_CARE_CIRCLE_DEMO.id,
          name: DESIGN_CARE_CIRCLE_DEMO.name,
          memberRole: 'owner',
        },
      ])
      setOwnedPatients([...DESIGN_OWNED_PATIENTS])
      setLoading(false)
      return
    }
    setLoading(true)
    try {
      const [inv, circleRows] = await Promise.all([
        api.familyAccess.listInvites(),
        api.careCircles.list(),
      ])
      setInvites(inv)
      const manageable = circleRows.filter(
        (c) => c.memberRole === 'owner' || c.memberRole === 'admin',
      )
      setCircles(manageable)
      const circleForPatients = activeCircleId ?? manageable[0]?.id
      if (circleForPatients) {
        const owned = await api.familyAccess.listOwnedPatients(circleForPatients)
        setOwnedPatients(owned)
      } else {
        const owned = await api.familyAccess.listOwnedPatients()
        setOwnedPatients(owned)
      }
    } catch {
      message.error(t('family.invite.loadError'))
    } finally {
      setLoading(false)
    }
  }, [t, activeCircleId, designPreview])

  useEffect(() => {
    if (designPreview) return
    if (activeCircleId) {
      void loadPatientsForCircle(activeCircleId)
      form.setFieldValue('careCircleId', activeCircleId)
    }
  }, [activeCircleId, designPreview, form])

  const loadPatientsForCircle = async (circleId?: string) => {
    try {
      const owned = await api.familyAccess.listOwnedPatients(circleId)
      setOwnedPatients(owned)
    } catch {
      message.error(t('family.invite.loadError'))
    }
  }

  useEffect(() => {
    void load()
  }, [load])

  const handleCreate = async () => {
    const values = await form.validateFields()
    setSubmitting(true)
    try {
      const result = await api.familyAccess.createInvite({
        inviteeEmail: values.email,
        patientIds: values.patientIds,
        accessLevel: values.accessLevel ?? 'full',
        careCircleId: values.careCircleId ?? activeCircleId,
        legitimacyAck: true,
      })
      setLastAcceptUrl(result.acceptUrl)
      trackProductEvent('family_invite_created', {
        patient_count: values.patientIds.length,
        access_level: values.accessLevel ?? 'full',
      })
      message.success(t('family.invite.created'))
      setModalOpen(false)
      form.resetFields()
      void load()
    } catch (e) {
      const msg = e instanceof Error ? e.message : t('family.invite.createError')
      trackProductEvent('family_invite_failed', { error_code: 'create_failed', step: 'create' })
      reportApiClientError('/family-access/invites', 0, { message: msg })
      message.error(msg)
    } finally {
      setSubmitting(false)
    }
  }

  const handleRevoke = async (id: string) => {
    try {
      await api.familyAccess.revokeInvite(id)
      trackProductEvent('family_invite_revoked', {})
      message.success(t('family.invite.revoked'))
      void load()
    } catch {
      message.error(t('family.invite.revokeError'))
    }
  }

  const patientName = (id: string) => ownedPatients.find((p) => p.id === id)?.name ?? id.slice(0, 8)

  return (
    <Card className="family-access-card family-invite-card" data-testid="family-invite-card">
      <Space direction="vertical" size="middle" style={{ width: '100%' }}>
        <FamilyHubHelpEntry
          testId="family-invite-help"
          title={t('family.invite.helpTitle')}
          teaser={t('family.invite.helpTeaser')}
          body={t('family.invite.helpBody')}
        />
        <div className="family-access-card__header">
          <div className="family-access-card__header-text">
            <Typography.Title level={5} style={{ marginTop: 0 }}>
              <UserAddOutlined /> {t('family.invite.title')}
            </Typography.Title>
            <Paragraph type="secondary" style={{ marginBottom: 0 }}>
              {t('family.invite.subtitle')}
            </Paragraph>
          </div>
          <div className="family-access-card__header-actions">
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => setModalOpen(true)}
              disabled={ownedPatients.length === 0}
            >
              {t('family.invite.action')}
            </Button>
          </div>
        </div>

        {ownedPatients.length === 0 && !loading && (
          <Alert type="info" showIcon message={t('family.invite.noOwnedPatients')} />
        )}

        {lastAcceptUrl && (
          <Alert
            type="success"
            showIcon
            message={t('family.invite.linkReady')}
            description={
              <Text copyable={{ text: lastAcceptUrl }} style={{ wordBreak: 'break-all' }}>
                {lastAcceptUrl}
              </Text>
            }
            closable
            onClose={() => setLastAcceptUrl(null)}
          />
        )}

        {compactRows ? (
          <FamilyAccessMobileList
            rows={invites}
            empty={loading ? null : <Text type="secondary">{t('family.invite.empty')}</Text>}
            fields={[
              { key: 'email', label: t('family.invite.colEmail'), render: (r) => r.inviteeEmail },
              {
                key: 'profiles',
                label: t('family.invite.colProfiles'),
                render: (r) => (
                  <Space size={[4, 4]} wrap>
                    {r.patientIds.map((id) => (
                      <Tag key={id}>{patientName(id)}</Tag>
                    ))}
                  </Space>
                ),
              },
              {
                key: 'status',
                label: t('family.invite.colStatus'),
                render: (r) => <Tag>{r.status}</Tag>,
              },
              {
                key: 'actions',
                label: t('common.actions'),
                render: (r) =>
                  r.status === 'pending' ? (
                    <Button type="link" danger size="small" onClick={() => void handleRevoke(r.id)}>
                      {t('family.invite.revoke')}
                    </Button>
                  ) : (
                    '—'
                  ),
              },
            ]}
          />
        ) : (
          <div className="family-access-card__table-wrap">
            <Table
              size="small"
              loading={loading}
              rowKey="id"
              pagination={false}
              scroll={{ x: 'max-content' }}
              dataSource={invites}
              locale={{ emptyText: t('family.invite.empty') }}
              columns={[
                { title: t('family.invite.colEmail'), dataIndex: 'inviteeEmail' },
                {
                  title: t('family.invite.colProfiles'),
                  render: (_, row) => row.patientIds.map((id) => (
                    <Tag key={id}>{patientName(id)}</Tag>
                  )),
                },
                {
                  title: t('family.invite.colStatus'),
                  dataIndex: 'status',
                  render: (s: string) => <Tag>{s}</Tag>,
                },
                {
                  title: '',
                  render: (_, row) =>
                    row.status === 'pending' ? (
                      <Button type="link" danger size="small" onClick={() => void handleRevoke(row.id)}>
                        {t('family.invite.revoke')}
                      </Button>
                    ) : null,
                },
              ]}
            />
          </div>
        )}
      </Space>

      <Modal
        open={modalOpen}
        title={t('family.invite.modalTitle')}
        onCancel={() => setModalOpen(false)}
        onOk={() => void handleCreate()}
        confirmLoading={submitting}
        okText={t('family.invite.send')}
      >
        <Form form={form} layout="vertical" initialValues={{ accessLevel: 'full' }}>
          {circles.length > 0 && (
            <Form.Item name="careCircleId" label={t('family.invite.circleLabel')} initialValue={activeCircleId}>
              <Select
                options={circles.map((c) => ({ value: c.id, label: c.name }))}
                disabled={hasMultipleCircles}
                onChange={(id: string) => {
                  setActiveCircleId(id)
                  form.setFieldValue('patientIds', [])
                  void loadPatientsForCircle(id)
                }}
              />
            </Form.Item>
          )}
          <Form.Item
            name="email"
            label={t('family.invite.emailLabel')}
            rules={[{ required: true, type: 'email' }]}
          >
            <Input placeholder="cuidador@email.com" />
          </Form.Item>
          <Form.Item
            name="patientIds"
            label={t('family.invite.profilesLabel')}
            rules={[{ required: true, message: t('family.invite.profilesRequired') }]}
          >
            <Select
              mode="multiple"
              options={ownedPatients.map((p) => ({ value: p.id, label: p.name }))}
              placeholder={t('family.invite.profilesPlaceholder')}
            />
          </Form.Item>
          <Form.Item name="accessLevel" label={t('family.invite.accessLabel')}>
            <Select
              options={[
                { value: 'full', label: t('family.invite.accessFull') },
                { value: 'read_only', label: t('family.invite.accessReadOnly') },
              ]}
            />
          </Form.Item>
          <Form.Item
            name="legitimacyAck"
            valuePropName="checked"
            rules={[
              {
                validator: (_, v) =>
                  v ? Promise.resolve() : Promise.reject(new Error(t('family.invite.legitimacyRequired'))),
              },
            ]}
          >
            <Checkbox>{t('family.invite.legitimacyLabel')}</Checkbox>
          </Form.Item>
        </Form>
      </Modal>
    </Card>
  )
}
