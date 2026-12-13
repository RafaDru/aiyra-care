import type { ReactNode } from 'react'
import {
  FolderFilled,
  FolderOutlined,
  IdcardFilled,
  IdcardOutlined,
  SnippetsFilled,
  SnippetsOutlined,
  ProfileFilled,
  ProfileOutlined,
} from '@ant-design/icons'
import type { PatientSection } from '../../lib/patient-navigation.js'

/** Ícones macro PAT compact — outline inativo, filled ativo (paridade bottom nav + Canvas). */
const MACRO_ICON_PAIRS: Record<
  PatientSection,
  { idle: ReactNode; active: ReactNode }
> = {
  overview: { idle: <ProfileOutlined />, active: <ProfileFilled /> },
  clinical: { idle: <SnippetsOutlined />, active: <SnippetsFilled /> },
  plan: { idle: <IdcardOutlined />, active: <IdcardFilled /> },
  files: { idle: <FolderOutlined />, active: <FolderFilled /> },
}

/** @deprecated usar `patientCompactMacroIcon` — mantém mapa outline para Segmented desktop. */
export const PATIENT_COMPACT_MACRO_ICONS: Record<PatientSection, ReactNode> = {
  overview: MACRO_ICON_PAIRS.overview.idle,
  clinical: MACRO_ICON_PAIRS.clinical.idle,
  plan: MACRO_ICON_PAIRS.plan.idle,
  files: MACRO_ICON_PAIRS.files.idle,
}

export function patientCompactMacroIcon(section: PatientSection, selected: boolean): ReactNode {
  const pair = MACRO_ICON_PAIRS[section]
  return selected ? pair.active : pair.idle
}