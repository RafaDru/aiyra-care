import { useEffect } from 'react'
import { Segmented, Typography } from 'antd'
import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router-dom'
import { CareCirclesPanel } from './CareCirclesPanel.js'
import { FamilyGlossaryCard } from './FamilyGlossaryCard.js'
import { FamilyInviteCard } from './FamilyInviteCard.js'
import { ProfileShareCard } from './ProfileShareCard.js'
import { useActiveCareCircle } from '../../contexts/ActiveCareCircleContext.js'
import { useDesignPreviewMode } from '../../contexts/DesignPreviewModeContext.js'
import './family-hub.css'

/** Conteúdo compartilhado do hub «Sua família». */
export function FamilyHubContent() {
  const { t } = useTranslation()
  const [searchParams, setSearchParams] = useSearchParams()
  const designPreview = useDesignPreviewMode()
  const { hasMultipleCircles, circles, activeCircleId, setActiveCircleId } = useActiveCareCircle()

  const circleFromUrl = searchParams.get('circle')

  useEffect(() => {
    if (!circleFromUrl || circles.length === 0) return
    if (!circles.some((c) => c.id === circleFromUrl)) return
    setActiveCircleId(circleFromUrl)
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        next.delete('circle')
        return next
      },
      { replace: true },
    )
  }, [circleFromUrl, circles, setActiveCircleId, setSearchParams])

  return (
    <div className="family-hub-content" data-testid="family-hub-content">
      {hasMultipleCircles && !designPreview && (
        <div className="family-hub-content__circle-switch">
          <Typography.Text type="secondary" style={{ display: 'block', marginBottom: 8 }}>
            {t('family.hub.activeCircleLabel')}
          </Typography.Text>
          <Segmented
            data-testid="care-circle-hub-segmented"
            options={circles.map((c) => ({ label: c.name, value: c.id }))}
            value={activeCircleId}
            onChange={(value) => setActiveCircleId(String(value))}
          />
        </div>
      )}
      <FamilyGlossaryCard />
      <CareCirclesPanel />
      <ProfileShareCard />
      <FamilyInviteCard />
    </div>
  )
}