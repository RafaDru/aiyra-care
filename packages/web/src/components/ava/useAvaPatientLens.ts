import { useCallback, useEffect, useMemo, useState } from 'react'
import { useLocation, useParams } from 'react-router-dom'
import { api } from '../../lib/api.js'
import type { Patient } from '../../lib/api.types.js'
import {
  resolveAvaPatientLens,
  writeAvaLastPatientId,
} from '../../lib/ava-patient-lens.js'
import { subscribePatientsListChanged } from '../../lib/patient-list-bus.js'
import { useDesignPreviewMode } from '../../contexts/DesignPreviewModeContext.js'
import {
  DESIGN_FIXTURE_PATIENT_ID,
  DESIGN_PATIENT_CHROME_COMPARE_PATH,
  DESIGN_PATIENT_CHROME_PATH,
} from '../../lib/design-preview-env.js'
import { isDesignL0GalleryPath } from '../../lib/design-preview-nav.js'
import { DESIGN_PATIENT_FAMILY } from '../../fixtures/design-patient-chrome.js'

function routePatientIdFromLocation(
  params: Record<string, string | undefined>,
  search: string,
): string | null {
  const fromParams = params.id
  if (fromParams) return fromParams
  const q = new URLSearchParams(search).get('patientId')
  return q ?? null
}

/**
 * Lente de paciente da Ava global: rota → último usado → self → primeiro.
 * Override manual persiste em localStorage e sobrescreve até mudar de rota.
 */
export function useAvaPatientLens() {
  const designPreview = useDesignPreviewMode()
  const location = useLocation()
  const params = useParams()
  const onDesignPatientChrome =
    designPreview &&
    (location.pathname.startsWith(DESIGN_PATIENT_CHROME_PATH) ||
      location.pathname.startsWith(DESIGN_PATIENT_CHROME_COMPARE_PATH))
  const onDesignL0Gallery = designPreview && isDesignL0GalleryPath(location.pathname)
  const routePatientId =
    onDesignPatientChrome || onDesignL0Gallery
      ? DESIGN_FIXTURE_PATIENT_ID
      : routePatientIdFromLocation(params as Record<string, string | undefined>, location.search)

  const [patients, setPatients] = useState<Patient[]>([])
  const [overrideId, setOverrideId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  const refreshPatients = useCallback(() => {
    if (onDesignPatientChrome || onDesignL0Gallery) {
      setPatients(DESIGN_PATIENT_FAMILY)
      setLoading(false)
      return Promise.resolve()
    }
    setLoading(true)
    return api.patients
      .list()
      .then((list) => setPatients(list))
      .catch(() => setPatients([]))
      .finally(() => setLoading(false))
  }, [onDesignPatientChrome, onDesignL0Gallery])

  useEffect(() => {
    void refreshPatients()
  }, [refreshPatients])

  useEffect(() => subscribePatientsListChanged(refreshPatients), [refreshPatients])

  useEffect(() => {
    setOverrideId(null)
  }, [routePatientId])

  const preferSelfOnHome =
    !routePatientId &&
    (location.pathname === '/' || location.pathname === '/dashboard')

  const patientId = useMemo(() => {
    if (patients.length === 0) return null
    if (overrideId && patients.some((p) => p.id === overrideId)) return overrideId
    return resolveAvaPatientLens(patients, routePatientId, { preferSelfOnHome })
  }, [patients, overrideId, routePatientId, preferSelfOnHome])

  const setPatientId = useCallback(
    (id: string) => {
      if (!patients.some((p) => p.id === id)) return
      setOverrideId(id)
      writeAvaLastPatientId(id)
    },
    [patients],
  )

  const activePatient = patients.find((p) => p.id === patientId) ?? null

  return {
    patients,
    patientId,
    activePatient,
    routePatientId,
    loading,
    setPatientId,
    lensOverridesRoute: Boolean(
      routePatientId && patientId && patientId !== routePatientId,
    ),
  }
}
