import type { ReactNode } from 'react'
import {
  AlertFilled,
  AlertOutlined,
  ApiFilled,
  ApiOutlined,
  CalendarFilled,
  CalendarOutlined,
  ExperimentFilled,
  ExperimentOutlined,
  FileFilled,
  FileTextFilled,
  FileTextOutlined,
  FundFilled,
  FundOutlined,
  HeartFilled,
  HeartOutlined,
  IdcardFilled,
  IdcardOutlined,
  MedicineBoxFilled,
  MedicineBoxOutlined,
  ProfileFilled,
  ProfileOutlined,
  SafetyCertificateFilled,
  SafetyCertificateOutlined,
  ThunderboltFilled,
  ThunderboltOutlined,
} from '@ant-design/icons'
import type { PatientTabKey } from '../../lib/patient-navigation.js'

type IconPair = { idle: ReactNode; active: ReactNode }

const SUBTAB_ICON_PAIRS: Partial<Record<PatientTabKey, IconPair>> = {
  basic: { idle: <ProfileOutlined />, active: <ProfileFilled /> },
  agenda: { idle: <CalendarOutlined />, active: <CalendarFilled /> },
  'personal-documents': { idle: <FileTextOutlined />, active: <FileTextFilled /> },
  wallet: { idle: <IdcardOutlined />, active: <IdcardFilled /> },
  coverage: { idle: <SafetyCertificateOutlined />, active: <SafetyCertificateFilled /> },
  integrations: { idle: <ApiOutlined />, active: <ApiFilled /> },
  growth: { idle: <FundOutlined />, active: <FundFilled /> },
  vaccines: { idle: <MedicineBoxOutlined />, active: <MedicineBoxFilled /> },
  medications: { idle: <ThunderboltOutlined />, active: <ThunderboltFilled /> },
  allergies: { idle: <AlertOutlined />, active: <AlertFilled /> },
  exams: { idle: <ExperimentOutlined />, active: <ExperimentFilled /> },
  records: { idle: <FileTextOutlined />, active: <FileTextFilled /> },
  authorizations: { idle: <SafetyCertificateOutlined />, active: <SafetyCertificateFilled /> },
  diagnoses: { idle: <HeartOutlined />, active: <HeartFilled /> },
  documents: { idle: <FileTextOutlined />, active: <FileFilled /> },
}

export function patientCompactSubTabIcon(tab: PatientTabKey, selected: boolean): ReactNode | null {
  const pair = SUBTAB_ICON_PAIRS[tab]
  if (!pair) return null
  return selected ? pair.active : pair.idle
}