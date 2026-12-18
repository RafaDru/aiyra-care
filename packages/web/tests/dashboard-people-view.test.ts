import { describe, expect, it } from 'vitest'
import type { Patient } from '../src/lib/api.types.js'
import {
  applyDashboardPeopleViewFilters,
  DEFAULT_DASHBOARD_PEOPLE_VIEW,
  isElderlyPatient,
  isOrganizeFilterNonDefault,
  isOrganizeGroupNonDefault,
  isOrganizeSortNonDefault,
  isOrganizeViewNonDefault,
  sortPatientsForDashboardView,
} from '../src/lib/dashboard/dashboard-people-view.js'

const basePatient = (overrides: Partial<Patient>): Patient => ({
  id: 'p1',
  name: 'Zara',
  birthDate: '2010-01-01',
  gender: 'female',
  bloodType: null,
  weightKg: null,
  heightCm: null,
  photoUrl: null,
  parentIds: [],
  cpf: null,
  cns: null,
  ageCategory: 'adolescents',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  isOwner: false,
  ...overrides,
})

describe('dashboard-people-view', () => {
  it('filters children and sorts by name', () => {
    const patients = [
      basePatient({ id: 'c1', name: 'Bruno', ageCategory: 'children', birthDate: '2018-01-01' }),
      basePatient({ id: 'a1', name: 'Ana', ageCategory: 'adults', birthDate: '1980-01-01' }),
    ]
    const filtered = applyDashboardPeopleViewFilters(
      patients,
      { ageFilter: 'children', circleFilterId: null },
      [],
    )
    expect(filtered.map((p) => p.id)).toEqual(['c1'])
    const sorted = sortPatientsForDashboardView(filtered, { sortField: 'name', sortDirection: 'asc' })
    expect(sorted[0]!.name).toBe('Bruno')
  })

  it('chip defaults — family, cards, all, name A-Z', () => {
    expect(isOrganizeGroupNonDefault('family')).toBe(false)
    expect(isOrganizeGroupNonDefault('age')).toBe(true)
    expect(isOrganizeViewNonDefault(DEFAULT_DASHBOARD_PEOPLE_VIEW)).toBe(false)
    expect(isOrganizeFilterNonDefault(DEFAULT_DASHBOARD_PEOPLE_VIEW)).toBe(false)
    expect(isOrganizeSortNonDefault(DEFAULT_DASHBOARD_PEOPLE_VIEW)).toBe(false)
  })

  it('detects elderly adults', () => {
    const senior = basePatient({ ageCategory: 'adults', birthDate: '1950-06-01' })
    expect(isElderlyPatient(senior)).toBe(true)
    const adult = basePatient({ ageCategory: 'adults', birthDate: '1990-06-01' })
    expect(isElderlyPatient(adult)).toBe(false)
  })
})