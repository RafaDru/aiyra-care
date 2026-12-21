import { Alert, Typography } from 'antd'
import { useTranslation } from 'react-i18next'

/** Aviso fixo na galeria — fixtures locais, sem API/sessão real. */
export function DesignPreviewScopeNotice() {
  const { t } = useTranslation()

  return (
    <Alert
      type="info"
      showIcon
      className="design-preview-scope-notice"
      message={t('designPreview.scope.title')}
      description={
        <Typography.Paragraph style={{ marginBottom: 0 }} type="secondary">
          {t('designPreview.scope.body')}
        </Typography.Paragraph>
      }
      style={{ marginBottom: 16 }}
    />
  )
}