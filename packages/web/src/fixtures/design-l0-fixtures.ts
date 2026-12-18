import type { EmergencyDirectoryEntry, PatientEmergencyContact } from '../lib/api.types.js'
import type { CareCircleOption } from '../contexts/ActiveCareCircleContext.js'
import type { DashboardPeopleAgeFilter } from '../lib/dashboard/dashboard-people-view.js'
import { DESIGN_FIXTURE_PATIENT_ID } from '../lib/design-preview-env.js'
import { DESIGN_PATIENT_FAMILY } from './design-patient-chrome.js'

/** Filtros idade/família — labels via i18n na galeria. */
export const DESIGN_DASHBOARD_FILTER_PRESETS: Array<{ id: DashboardPeopleAgeFilter; labelKey: string }> = [
  { id: 'all', labelKey: 'dashboard.peopleFilter.all' },
  { id: 'children', labelKey: 'dashboard.peopleFilter.children' },
  { id: 'adolescents', labelKey: 'dashboard.peopleFilter.adolescents' },
  { id: 'adults', labelKey: 'dashboard.peopleFilter.adults' },
  { id: 'elderly', labelKey: 'dashboard.peopleFilter.elderly' },
]

export const DESIGN_CARE_CIRCLE_DEMO: CareCircleOption = {
  id: 'design-circle-familia-demo',
  name: 'Família demo',
  memberRole: 'owner',
}

export const DESIGN_CARE_CIRCLES: CareCircleOption[] = [
  DESIGN_CARE_CIRCLE_DEMO,
  { id: 'design-circle-avos', name: 'Avós BH', memberRole: 'member' },
]

/** Linhas demo na galeria `/design/family` — validação de tabela compacta. */
export const DESIGN_PROFILE_SHARE_SENT = [
  {
    id: 'design-ps-sent-1',
    patientId: DESIGN_FIXTURE_PATIENT_ID,
    patientName: 'Bruno',
    ownerDisplayName: null,
    targetAccountEmail: 'marina@exemplo.com',
    targetCircleId: DESIGN_CARE_CIRCLE_DEMO.id,
    targetCircleName: DESIGN_CARE_CIRCLE_DEMO.name,
    status: 'pending',
    expiresAt: '2026-12-31T12:00:00.000Z',
  },
] as const

export const DESIGN_FAMILY_INVITES = [
  {
    id: 'design-invite-1',
    inviteeEmail: 'cuidador@exemplo.com',
    patientIds: [DESIGN_FIXTURE_PATIENT_ID],
    careCircleId: DESIGN_CARE_CIRCLE_DEMO.id,
    accessLevel: 'full',
    status: 'pending',
    expiresAt: '2026-12-31T12:00:00.000Z',
  },
] as const

export const DESIGN_OWNED_PATIENTS = DESIGN_PATIENT_FAMILY.map((p) => ({ id: p.id, name: p.name }))

export const DESIGN_DASHBOARD_CIRCLE_GROUPS = [
  {
    id: DESIGN_CARE_CIRCLE_DEMO.id,
    name: DESIGN_CARE_CIRCLE_DEMO.name,
    patientIds: [DESIGN_PATIENT_FAMILY[0]!.id, DESIGN_PATIENT_FAMILY[1]!.id],
  },
  {
    id: 'design-circle-avos',
    name: 'Avós BH',
    patientIds: [DESIGN_PATIENT_FAMILY[2]!.id],
  },
]

const designEmergency = (
  id: string,
  category: EmergencyDirectoryEntry['category'],
  name: string,
  phone: string,
  description: string,
): EmergencyDirectoryEntry => ({
  id,
  category,
  scope: 'national',
  stateCode: null,
  cityName: null,
  name,
  phone,
  phoneAlt: null,
  description,
  instructions: null,
  sourceUrl: null,
  officialOrg: null,
  available24h: true,
  sortOrder: 0,
})

export const DESIGN_EMERGENCY_DIRECTORY: EmergencyDirectoryEntry[] = [
  designEmergency('samu_192', 'medical', 'SAMU', '192', 'Atendimento médico de urgência'),
  designEmergency('bombeiros_193', 'fire_rescue', 'Bombeiros', '193', 'Incêndio, resgate e afogamento'),
  designEmergency('cvv_188', 'mental_health', 'CVV', '188', 'Apoio emocional 24h'),
]

const designContact = (
  id: string,
  name: string,
  phone: string,
  relationship: string,
  notes: string | null,
): PatientEmergencyContact => ({
  id,
  patientId: DESIGN_FIXTURE_PATIENT_ID,
  name,
  phone,
  phoneAlt: null,
  relationship,
  notes,
  sortOrder: 0,
  deletedAt: null,
  deletedBy: null,
  createdAt: '2026-11-27T12:00:00.000Z',
  updatedAt: '2026-11-27T12:00:00.000Z',
})

export const DESIGN_EMERGENCY_CONTACTS: PatientEmergencyContact[] = [
  designContact('design-ec-1', 'Marina (mãe)', '(31) 99999-1001', 'mother', null),
  designContact('design-ec-2', 'Pediatra plantão', '(31) 3333-4400', 'doctor', 'Dr. Silva — Mater Dei'),
]