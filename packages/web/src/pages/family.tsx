import { useTranslation } from 'react-i18next'
import { PageHeader } from '../components/ui/PageHeader.js'
import { FamilyHubContent } from '../components/family/FamilyHubContent.js'
import { useDesignPreviewMode } from '../contexts/DesignPreviewModeContext.js'
import { DesignPreviewBottomScrollPad } from '../components/design/DesignPreviewBottomScrollPad.js'

export function FamilyPage() {
  const { t } = useTranslation()
  const designPreview = useDesignPreviewMode()

  return (
    <div className="family-page" style={{ maxWidth: 720, width: '100%', minWidth: 0 }}>
      <PageHeader title={t('nav.yourFamily')} subtitle={t('family.hub.subtitle')} />
      <FamilyHubContent />
      {designPreview ? <DesignPreviewBottomScrollPad /> : null}
    </div>
  )
}
