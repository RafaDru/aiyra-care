import { useEffect, useState } from 'react'
import { Button, Space, Typography } from 'antd'
import { useTranslation } from 'react-i18next'
import { api } from '../../lib/api.js'
import type { AvaContextSuggestion } from '../../lib/api.types.js'

interface Props {
  patientId: string
  onSelect: (message: string) => void
  disabled?: boolean
  designFixture?: boolean
}

const DESIGN_ACCELERATORS: AvaContextSuggestion[] = [
  {
    id: 'design-vacinas',
    label: 'Vacinas em dia?',
    message: 'Como está o calendário de vacinas da criança?',
    kind: 'patient',
  },
  {
    id: 'design-febre',
    label: 'Febre recente',
    message: 'Teve febre nas últimas 48 h — o que observar?',
    kind: 'patient',
  },
  {
    id: 'design-exame',
    label: 'Último hemograma',
    message: 'Resume o hemograma mais recente no perfil.',
    kind: 'recent_exams',
  },
]

export function AvaContextAccelerators({ patientId, onSelect, disabled, designFixture }: Props) {
  const { t } = useTranslation()
  const [items, setItems] = useState<AvaContextSuggestion[]>([])

  useEffect(() => {
    if (designFixture) {
      setItems(DESIGN_ACCELERATORS)
      return
    }
    api.ava.contextSuggestions(patientId)
      .then((r) => setItems(r.items))
      .catch(() => setItems([]))
  }, [patientId, designFixture])

  if (items.length === 0) return null

  return (
    <div className="ava-context-accelerators" data-testid="ava-context-accelerators">
      <Typography.Text type="secondary" className="ava-context-accelerators__label">
        {t('ava.contextAcceleratorsLabel')}
      </Typography.Text>
      <Space wrap size={[8, 8]}>
        {items.map((item) => (
          <Button
            key={item.id}
            size="small"
            disabled={disabled}
            onClick={() => onSelect(item.message)}
          >
            {item.label}
          </Button>
        ))}
      </Space>
    </div>
  )
}
