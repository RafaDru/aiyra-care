import { Typography } from 'antd'

/** Rota espelho do sheet Serviços — o sheet abre via AppLayout em `/design/services`. */
export function DesignServicesPreview() {
  return (
    <div data-testid="design-services-preview">
      <Typography.Paragraph type="secondary" style={{ marginBottom: 8 }}>
        Espelho da entrada <strong>Serviços</strong> no bottom nav. O sheet lateral abre automaticamente
        nesta rota; feche-o para revisar o estado «ativo» do ícone.
      </Typography.Paragraph>
    </div>
  )
}