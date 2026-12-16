import { List, Avatar, Typography, Tag, Space } from 'antd'
import { ManOutlined, WomanOutlined, RightOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import type { Patient } from '../../lib/api.types.js'
import type { PatientCircleMeta } from '../../lib/dashboard/group-patients-for-dashboard.js'

const { Text } = Typography

const CATEGORY_I18N: Record<string, string> = {
  children: 'dashboard.ageBand.children',
  adolescents: 'dashboard.ageBand.adolescents',
  adults: 'dashboard.ageBand.adults',
}

interface Props {
  patient: Patient
  onClick: () => void
  circleMeta?: PatientCircleMeta | null
  showCircleTag?: boolean
}

function formatAge(birthDate: string, t: (key: string) => string): string {
  if (!birthDate) return '-'
  const months = Math.floor((Date.now() - new Date(birthDate).getTime()) / (1000 * 60 * 60 * 24 * 30.44))
  return months < 24 ? `${months} ${t('patient.months')}` : `${Math.floor(months / 12)} ${t('patient.age')}`
}

export function DashboardPatientListRow({
  patient,
  onClick,
  circleMeta,
  showCircleTag = false,
}: Props) {
  const { t } = useTranslation()
  const catKey = CATEGORY_I18N[patient.ageCategory]

  return (
    <List.Item
      className="dashboard-patient-list-row"
      onClick={onClick}
      style={{ cursor: 'pointer', paddingInline: 12 }}
      actions={[<RightOutlined key="go" style={{ color: 'var(--ant-color-text-secondary)' }} />]}
    >
      <List.Item.Meta
        avatar={
          <Avatar
            size={48}
            src={patient.photoUrl}
            style={{
              backgroundColor: patient.gender === 'female' ? '#EC4899' : '#4F46E5',
            }}
          >
            {patient.name.charAt(0).toUpperCase()}
          </Avatar>
        }
        title={<Text strong>{patient.name}</Text>}
        description={
          <Space size={6} wrap>
            <Text type="secondary">{formatAge(patient.birthDate, t)}</Text>
            {catKey && <Tag>{t(catKey)}</Tag>}
            {showCircleTag && circleMeta?.circleName && (
              <Tag color={circleMeta.circleColor}>{circleMeta.circleName}</Tag>
            )}
            {patient.gender === 'male' && <Tag icon={<ManOutlined />}>{t('patient.male')}</Tag>}
            {patient.gender === 'female' && <Tag icon={<WomanOutlined />}>{t('patient.female')}</Tag>}
            {patient.isSelf && <Tag color="purple">{t('patient.you')}</Tag>}
          </Space>
        }
      />
    </List.Item>
  )
}