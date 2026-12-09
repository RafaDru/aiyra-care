import { Link } from 'react-router-dom'
import { Typography, List } from 'antd'
import {
  DESIGN_EMERGENCY_PATH,
  DESIGN_FAMILY_PATH,
  DESIGN_HOME_PATH,
  DESIGN_INTEGRATIONS_PATH,
  DESIGN_NERI_CHAT_PATH,
  DESIGN_SERVICES_PATH,
} from '../../lib/design-preview-nav.js'
import {
  DESIGN_PATIENT_CHROME_COMPARE_PATH,
  DESIGN_PATIENT_CHROME_PATH,
} from '../../lib/design-preview-env.js'
import './design-preview-frame.css'

const LINKS: { path: string; label: string; note?: string }[] = [
  { path: DESIGN_HOME_PATH, label: 'Início (L0)', note: 'Bottom nav: Início' },
  { path: DESIGN_FAMILY_PATH, label: 'Família (L0)', note: 'Bottom nav: Sua família' },
  { path: DESIGN_EMERGENCY_PATH, label: 'Emergência (L0)', note: 'Bottom nav: Emergência' },
  { path: DESIGN_INTEGRATIONS_PATH, label: 'Integrações (L0)', note: 'Sem item ativo no rail' },
  { path: DESIGN_SERVICES_PATH, label: 'Serviços (L0)', note: 'Bottom nav: Serviços + sheet' },
  { path: DESIGN_PATIENT_CHROME_PATH, label: 'PAT chrome', note: '?chrome=expanded|collapsed|auto' },
  {
    path: `${DESIGN_PATIENT_CHROME_PATH}?chrome=expanded`,
    label: 'PAT — expandido (preset)',
  },
  {
    path: `${DESIGN_PATIENT_CHROME_PATH}?chrome=collapsed`,
    label: 'PAT — recolhido (preset)',
  },
  { path: DESIGN_PATIENT_CHROME_COMPARE_PATH, label: 'PAT compare (dual frame)' },
  { path: DESIGN_NERI_CHAT_PATH, label: 'Neri chat', note: 'Sem AppLayout / bottom nav' },
]

export function DesignGalleryIndex() {
  return (
    <div className="design-gallery-index">
      <Typography.Title level={4} style={{ marginTop: 0 }}>
        Galeria design — L0 + PAT
      </Typography.Title>
      <Typography.Paragraph type="secondary" style={{ marginBottom: 16 }}>
        Frame 390px · fixtures estáveis · sem API/auth. Env:{' '}
        <code>VITE_DESIGN_ROUTES=1</code> (ou dev local).
      </Typography.Paragraph>
      <List
        size="small"
        dataSource={LINKS}
        renderItem={(item) => (
          <List.Item>
            <Link to={item.path}>{item.label}</Link>
            {item.note ? (
              <Typography.Text type="secondary" style={{ marginLeft: 8, fontSize: 12 }}>
                {item.note}
              </Typography.Text>
            ) : null}
          </List.Item>
        )}
      />
    </div>
  )
}