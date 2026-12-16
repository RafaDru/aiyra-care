import type { Patient } from '../api.types.js'
import type { CircleGroupInput } from './group-patients-for-dashboard.js'

export type DashboardPeopleLayout = 'cards' | 'list'

export type DashboardPeopleAgeFilter = 'all' | 'children' | 'adolescents' | 'adults' | 'elderly'

export type DashboardPeopleSortField = 'name' | 'age'
export type DashboardPeopleSortDirection = 'asc' | 'desc'

export interface DashboardPeopleViewPrefs {
  layout: DashboardPeopleLayout
  ageFilter: DashboardPeopleAgeFilter
  /** Quando ≥2 círculos: restringe a um círculo; `null` = todos visíveis na lente. */
  circleFilterId: string | null
  sortField: DashboardPeopleSortField
  sortDirection: DashboardPeopleSortDirection
}

export const DEFAULT_DASHBOARD_PEOPLE_VIEW: DashboardPeopleViewPrefs = {
  layout: 'cards',
  ageFilter: 'all',
  circleFilterId: null,
  sortField: 'name',
  sortDirection: 'asc',
}

export function patientAgeYears(birthDate: string): number {
  if (!birthDate) return 0
  const months = Math.floor((Date.now() - new Date(birthDate).getTime()) / (1000 * 60 * 60 * 24 * 30.44))
  return Math.floor(months / 12)
}

export function isElderlyPatient(patient: Patient): boolean {
  return patient.ageCategory === 'adults' && patientAgeYears(patient.birthDate) >= 60
}

export function applyDashboardPeopleViewFilters(
  patients: Patient[],
  prefs: Pick<DashboardPeopleViewPrefs, 'ageFilter' | 'circleFilterId'>,
  circleGroups: CircleGroupInput[],
): Patient[] {
  let list = patients

  if (prefs.circleFilterId) {
    const allowed = new Set(
      circleGroups.find((g) => g.id === prefs.circleFilterId)?.patientIds ?? [],
    )
    list = list.filter((p) => allowed.has(p.id))
  }

  switch (prefs.ageFilter) {
    case 'children':
      return list.filter((p) => p.ageCategory === 'children')
    case 'adolescents':
      return list.filter((p) => p.ageCategory === 'adolescents')
    case 'adults':
      return list.filter((p) => p.ageCategory === 'adults' && !isElderlyPatient(p))
    case 'elderly':
      return list.filter((p) => isElderlyPatient(p))
    default:
      return list
  }
}

export function sortPatientsForDashboardView(
  patients: Patient[],
  prefs: Pick<DashboardPeopleViewPrefs, 'sortField' | 'sortDirection'>,
): Patient[] {
  const dir = prefs.sortDirection === 'asc' ? 1 : -1
  return [...patients].sort((a, b) => {
    if (prefs.sortField === 'name') {
      return dir * a.name.localeCompare(b.name, undefined, { sensitivity: 'base' })
    }
    const ageA = patientAgeYears(a.birthDate)
    const ageB = patientAgeYears(b.birthDate)
    return dir * (ageA - ageB)
  })
}