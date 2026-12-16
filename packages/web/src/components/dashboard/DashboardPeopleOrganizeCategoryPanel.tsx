import { Radio, Segmented, Select, Space } from 'antd'
import { AppstoreOutlined, UnorderedListOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import type { DashboardGroupMode } from '../../lib/dashboard/group-patients-for-dashboard.js'
import type {
  DashboardOrganizeChip,
  DashboardPeopleAgeFilter,
  DashboardPeopleLayout,
  DashboardPeopleSortDirection,
  DashboardPeopleSortField,
  DashboardPeopleViewPrefs,
} from '../../lib/dashboard/dashboard-people-view.js'
import {
  DASHBOARD_ORGANIZE_GROUP_MODES,
  normalizeDashboardGroupMode,
} from '../../lib/dashboard/dashboard-people-view.js'
import { DESIGN_DASHBOARD_FILTER_PRESETS } from '../../fixtures/design-l0-fixtures.js'

interface CircleFilterOption {
  value: string
  label: string
}

export interface DashboardPeopleOrganizeCategoryPanelProps {
  category: DashboardOrganizeChip
  mode: DashboardGroupMode
  onModeChange: (mode: DashboardGroupMode) => void
  viewPrefs: DashboardPeopleViewPrefs
  onViewPrefsChange: (patch: Partial<DashboardPeopleViewPrefs>) => void
  circleFilterOptions: CircleFilterOption[]
  designPreview: boolean
}

export function DashboardPeopleOrganizeCategoryPanel({
  category,
  mode,
  onModeChange,
  viewPrefs,
  onViewPrefsChange,
  circleFilterOptions,
  designPreview,
}: DashboardPeopleOrganizeCategoryPanelProps) {
  const { t } = useTranslation()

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

  const sortValue = `${viewPrefs.sortField}:${viewPrefs.sortDirection}`
  const groupModeForUi = normalizeDashboardGroupMode(mode)

  if (category === 'view') {
    return (
      <Segmented
        block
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
        data-testid="dashboard-organize-view-panel"
      />
    )
  }

  if (category === 'group') {
    return (
      <Segmented
        block
        data-testid="dashboard-organize-group"
        value={groupModeForUi}
        onChange={(value) => onModeChange(value as DashboardGroupMode)}
        options={DASHBOARD_ORGANIZE_GROUP_MODES.map((value) => ({
          value,
          label: t(`dashboard.groupMode.${value}`),
        }))}
      />
    )
  }

  if (category === 'filter') {
    return (
      <Space direction="vertical" size={12} style={{ width: '100%' }}>
        <Select
          style={{ width: '100%' }}
          value={viewPrefs.ageFilter}
          onChange={(ageFilter) => onViewPrefsChange({ ageFilter })}
          options={ageFilterOptions}
          aria-label={t('dashboard.peopleFilter.label')}
          data-testid="dashboard-people-age-filter"
        />
        {circleFilterOptions.length > 1 && (
          <Select
            allowClear
            style={{ width: '100%' }}
            placeholder={t('dashboard.peopleFilter.allFamilies')}
            value={viewPrefs.circleFilterId ?? undefined}
            onChange={(circleFilterId) =>
              onViewPrefsChange({ circleFilterId: circleFilterId ?? null })
            }
            options={circleFilterOptions}
            aria-label={t('dashboard.peopleFilter.familyLabel')}
            data-testid="dashboard-people-circle-filter"
          />
        )}
      </Space>
    )
  }

  return (
    <Radio.Group
      style={{ width: '100%' }}
      value={sortValue}
      onChange={(e) => {
        const [field, direction] = String(e.target.value).split(':') as [
          DashboardPeopleSortField,
          DashboardPeopleSortDirection,
        ]
        onViewPrefsChange({ sortField: field, sortDirection: direction })
      }}
      data-testid="dashboard-people-sort"
    >
      <Space direction="vertical" style={{ width: '100%' }}>
        {(
          [
            ['name:asc', 'dashboard.peopleSort.nameAsc'],
            ['name:desc', 'dashboard.peopleSort.nameDesc'],
            ['age:asc', 'dashboard.peopleSort.ageAsc'],
            ['age:desc', 'dashboard.peopleSort.ageDesc'],
          ] as const
        ).map(([value, labelKey]) => (
          <Radio key={value} value={value} style={{ width: '100%' }}>
            {t(labelKey)}
          </Radio>
        ))}
      </Space>
    </Radio.Group>
  )
}