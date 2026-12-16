import { Segmented, Select, Space, Typography } from 'antd'
import { AppstoreOutlined, UnorderedListOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import type { DashboardGroupMode } from '../../lib/dashboard/group-patients-for-dashboard.js'
import type {
  DashboardPeopleAgeFilter,
  DashboardPeopleLayout,
  DashboardPeopleSortDirection,
  DashboardPeopleSortField,
  DashboardPeopleViewPrefs,
} from '../../lib/dashboard/dashboard-people-view.js'
import { DESIGN_DASHBOARD_FILTER_PRESETS } from '../../fixtures/design-l0-fixtures.js'

const { Text } = Typography

interface CircleFilterOption {
  value: string
  label: string
}

interface DashboardPeopleToolbarProps {
  mode: DashboardGroupMode
  onModeChange: (mode: DashboardGroupMode) => void
  viewPrefs: DashboardPeopleViewPrefs
  onViewPrefsChange: (patch: Partial<DashboardPeopleViewPrefs>) => void
  circleFilterOptions: CircleFilterOption[]
  designPreview: boolean
  visible: boolean
}

export function DashboardPeopleToolbar({
  mode,
  onModeChange,
  viewPrefs,
  onViewPrefsChange,
  circleFilterOptions,
  designPreview,
  visible,
}: DashboardPeopleToolbarProps) {
  const { t } = useTranslation()

  if (!visible) return null

  const ageFilterOptions: { value: DashboardPeopleAgeFilter; label: string }[] =
    designPreview
      ? DESIGN_DASHBOARD_FILTER_PRESETS.map((p) => ({
          value: p.id,
          label: t(p.labelKey),
        }))
      : [
          { value: 'all', label: t('dashboard.peopleFilter.all') },
          { value: 'children', label: t('dashboard.peopleFilter.children') },
          { value: 'adolescents', label: t('dashboard.peopleFilter.adolescents') },
          { value: 'adults', label: t('dashboard.peopleFilter.adults') },
          { value: 'elderly', label: t('dashboard.peopleFilter.elderly') },
        ]

  const sortValue = `${viewPrefs.sortField}:${viewPrefs.sortDirection}` as const

  return (
    <div
      className="dashboard-people-toolbar"
      style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 24 }}
      data-testid="dashboard-group-mode-toolbar"
    >
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12 }}>
        <Text type="secondary">{t('dashboard.peopleViewLabel')}</Text>
        <Segmented
          value={viewPrefs.layout}
          onChange={(value) => onViewPrefsChange({ layout: value as DashboardPeopleLayout })}
          options={[
            {
              label: t('dashboard.peopleLayout.cards'),
              value: 'cards',
              icon: <AppstoreOutlined />,
            },
            {
              label: t('dashboard.peopleLayout.list'),
              value: 'list',
              icon: <UnorderedListOutlined />,
            },
          ]}
        />
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12 }}>
        <Text type="secondary">{t('dashboard.groupByLabel')}</Text>
        <Segmented
          value={mode}
          onChange={(value) => onModeChange(value as DashboardGroupMode)}
          options={[
            { label: t('dashboard.groupMode.family'), value: 'family' },
            { label: t('dashboard.groupMode.age'), value: 'age' },
            { label: t('dashboard.groupMode.alpha'), value: 'alpha' },
          ]}
        />
      </div>

      <Space wrap size={[12, 8]}>
        <Select
          size="small"
          style={{ minWidth: 132 }}
          value={viewPrefs.ageFilter}
          onChange={(ageFilter) => onViewPrefsChange({ ageFilter })}
          options={ageFilterOptions}
          aria-label={t('dashboard.peopleFilter.label')}
          data-testid="dashboard-people-age-filter"
        />
        {circleFilterOptions.length > 1 && (
          <Select
            size="small"
            allowClear
            placeholder={t('dashboard.peopleFilter.allFamilies')}
            style={{ minWidth: 140 }}
            value={viewPrefs.circleFilterId ?? undefined}
            onChange={(circleFilterId) =>
              onViewPrefsChange({ circleFilterId: circleFilterId ?? null })
            }
            options={circleFilterOptions}
            aria-label={t('dashboard.peopleFilter.familyLabel')}
            data-testid="dashboard-people-circle-filter"
          />
        )}
        <Select
          size="small"
          style={{ minWidth: 148 }}
          value={sortValue}
          onChange={(raw) => {
            const [field, direction] = String(raw).split(':') as [
              DashboardPeopleSortField,
              DashboardPeopleSortDirection,
            ]
            onViewPrefsChange({ sortField: field, sortDirection: direction })
          }}
          options={[
            { value: 'name:asc', label: t('dashboard.peopleSort.nameAsc') },
            { value: 'name:desc', label: t('dashboard.peopleSort.nameDesc') },
            { value: 'age:asc', label: t('dashboard.peopleSort.ageAsc') },
            { value: 'age:desc', label: t('dashboard.peopleSort.ageDesc') },
          ]}
          aria-label={t('dashboard.peopleSort.label')}
          data-testid="dashboard-people-sort"
        />
      </Space>
    </div>
  )
}