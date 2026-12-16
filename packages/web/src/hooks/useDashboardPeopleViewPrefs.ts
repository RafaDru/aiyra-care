import { useCallback, useState } from 'react'
import {
  DEFAULT_DASHBOARD_PEOPLE_VIEW,
  type DashboardPeopleViewPrefs,
} from '../lib/dashboard/dashboard-people-view.js'

const STORAGE_KEY = 'aiyracare.dashboard_people_view'
const DESIGN_SESSION_KEY = 'aiyracare.design.dashboard_people_view'

function readStored(storage: Storage, key: string): DashboardPeopleViewPrefs | null {
  try {
    const raw = storage.getItem(key)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<DashboardPeopleViewPrefs>
    if (parsed.layout !== 'cards' && parsed.layout !== 'list') return null
    return {
      layout: parsed.layout,
      ageFilter: parsed.ageFilter ?? DEFAULT_DASHBOARD_PEOPLE_VIEW.ageFilter,
      circleFilterId:
        parsed.circleFilterId === undefined ? null : parsed.circleFilterId,
      sortField: parsed.sortField === 'age' ? 'age' : 'name',
      sortDirection: parsed.sortDirection === 'desc' ? 'desc' : 'asc',
    }
  } catch {
    return null
  }
}

export function useDashboardPeopleViewPrefs(designPreview: boolean) {
  const [prefs, setPrefsState] = useState<DashboardPeopleViewPrefs>(() => {
    if (designPreview) {
      return readStored(sessionStorage, DESIGN_SESSION_KEY) ?? DEFAULT_DASHBOARD_PEOPLE_VIEW
    }
    return readStored(localStorage, STORAGE_KEY) ?? DEFAULT_DASHBOARD_PEOPLE_VIEW
  })

  const setPrefs = useCallback(
    (patch: Partial<DashboardPeopleViewPrefs>) => {
      setPrefsState((prev) => {
        const next = { ...prev, ...patch }
        const storage = designPreview ? sessionStorage : localStorage
        const key = designPreview ? DESIGN_SESSION_KEY : STORAGE_KEY
        storage.setItem(key, JSON.stringify(next))
        return next
      })
    },
    [designPreview],
  )

  return { prefs, setPrefs }
}