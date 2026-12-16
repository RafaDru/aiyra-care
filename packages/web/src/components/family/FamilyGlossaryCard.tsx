import { useState } from 'react'
import { Button, Card, Collapse, Typography } from 'antd'
import { QuestionCircleOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import './family-hub.css'

const { Paragraph, Text } = Typography

export function FamilyGlossaryCard() {
  const { t } = useTranslation()
  const [expanded, setExpanded] = useState(false)

  const terms = [
    { key: 'account', title: t('family.glossary.accountTitle'), body: t('family.glossary.accountBody') },
    { key: 'familyCircle', title: t('family.glossary.familyCircleTitle'), body: t('family.glossary.familyCircleBody') },
    { key: 'healthProfile', title: t('family.glossary.healthProfileTitle'), body: t('family.glossary.healthProfileBody') },
    { key: 'caregiver', title: t('family.glossary.caregiverTitle'), body: t('family.glossary.caregiverBody') },
  ]

  return (
    <Card
      size="small"
      className="family-glossary-card"
      data-testid="family-glossary-card"
      bordered
    >
      <div className="family-glossary-card__entry">
        <QuestionCircleOutlined className="family-glossary-card__entry-icon" aria-hidden />
        <div className="family-glossary-card__entry-text">
          <Text strong>{t('family.glossary.panelTitle')}</Text>
          <Text type="secondary">{t('family.glossary.helpTeaser')}</Text>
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
          <Paragraph type="secondary" style={{ marginBottom: 12, fontSize: 13 }}>
            {t('family.glossary.panelIntro')}
          </Paragraph>
          <Collapse
            bordered={false}
            size="small"
            defaultActiveKey={[]}
            items={terms.map((term) => ({
              key: term.key,
              label: <Text strong>{term.title}</Text>,
              children: <Paragraph style={{ marginBottom: 0, fontSize: 13 }}>{term.body}</Paragraph>,
            }))}
          />
        </div>
      )}
    </Card>
  )
}