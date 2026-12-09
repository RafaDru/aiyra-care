/**
 * Galeria dev — paridade PAT compact × Canvas (S0 expandido ↔ S3 recolhido).
 * Viewport alvo: 390×844 (iPhone). Preset: somente `?chrome=expanded|collapsed|auto`.
 */
import { useEffect, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useCompactPatientChrome } from '../../contexts/CompactPatientChromeContext.js'
import { usePatientChromeScrollSync } from '../../hooks/usePatientChromeScrollSync.js'
import { DESIGN_PATIENT_CHROME_PATH } from '../../lib/design-preview-env.js'
import { DesignPatientChromePreviewContent } from './patient-chrome-preview-content.js'
import '../../components/patient/patient-detail-nav.css'
import './design-preview-frame.css'

const CHROME_COLLAPSED = 0.85
const CHROME_EXPANDED = 0

type ChromePreset = 'expanded' | 'collapsed' | 'auto'

function parseChromePreset(raw: string | null): ChromePreset {
  if (raw === 'expanded' || raw === 'collapsed' || raw === 'auto') return raw
  return 'auto'
}

export function DesignPatientChromePreview() {
  const [searchParams] = useSearchParams()
  const preset = useMemo(() => parseChromePreset(searchParams.get('chrome')), [searchParams])
  const { setChrome } = useCompactPatientChrome()

  useEffect(() => {
    setChrome({ patientFocus: true })
  }, [setChrome])

  usePatientChromeScrollSync(preset === 'auto')

  useEffect(() => {
    if (preset === 'expanded') {
      setChrome({ progress: CHROME_EXPANDED, macroProgress: 0, patientFocus: true })
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
      return
    }
    if (preset === 'collapsed') {
      setChrome({
        progress: CHROME_COLLAPSED,
        macroProgress: 1,
        patientFocus: true,
      })
    }
  }, [preset, setChrome])

  return (
    <div className="design-patient-chrome-route" data-design-path={DESIGN_PATIENT_CHROME_PATH}>
      <DesignPatientChromePreviewContent showScrollSpacer={preset === 'auto'} />
    </div>
  )
}