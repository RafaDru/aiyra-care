import { useAvaPatientLens } from '../ava/useAvaPatientLens.js'
import { WalletTodayPanel } from '../patient/WalletTodayPanel.js'
import { useDesignPreviewMode } from '../../contexts/DesignPreviewModeContext.js'
import './dashboard-day-to-day-section.css'

/** Bloco «Hoje» no dashboard — oculto na galeria (FAB + lista); em prod só se houver itens hoje. */
export function DashboardDayToDaySection() {
  const designPreview = useDesignPreviewMode()
  const { patients, patientId, routePatientId, loading, setPatientId } = useAvaPatientLens()

  if (designPreview) return null
  if (loading || !patientId || patients.length === 0) return null

  return (
    <div className="dashboard-day-to-day-section dashboard-day-to-day-section--today-only">
      <div className="dashboard-day-to-day-section__cell dashboard-day-to-day-section__cell--today">
        <WalletTodayPanel
          patientId={patientId}
          patients={patients}
          routePatientId={routePatientId}
          onPatientChange={setPatientId}
          showPatientPicker={false}
          hideWhenEmpty
        />
      </div>
    </div>
  )
}