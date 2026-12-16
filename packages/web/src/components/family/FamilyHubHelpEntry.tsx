import { useState, type ReactNode } from 'react'
import { Button, Typography } from 'antd'
import { QuestionCircleOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'

const { Paragraph, Text } = Typography

interface Props {
  title: string
  teaser: string
  body: ReactNode
  testId?: string
}

/** Entrada ? / ajuda recolhida (padrão glossário). */
export function FamilyHubHelpEntry({ title, teaser, body, testId }: Props) {
  const { t } = useTranslation()
  const [expanded, setExpanded] = useState(false)

  return (
    <div className="family-hub-help-entry" data-testid={testId}>
      <div className="family-glossary-card__entry">
        <QuestionCircleOutlined className="family-glossary-card__entry-icon" aria-hidden />
        <div className="family-glossary-card__entry-text">
          <Text strong>{title}</Text>
          <Text type="secondary">{teaser}</Text>
        </div>
        <Button
          type="link"
          size="small"
          className="family-glossary-card__toggle"
          aria-expanded={expanded}
          onClick={() => setExpanded((v) => !v)}
        >
          {expanded ? t('common.close') : t('family.glossary.openHelp')}
        </Button>
      </div>
      {expanded && (
        <div className="family-glossary-card__body">
          {typeof body === 'string' ? (
            <Paragraph type="secondary" style={{ marginBottom: 0, fontSize: 13 }}>
              {body}
            </Paragraph>
          ) : (
            body
          )}
        </div>
      )}
    </div>
  )
}