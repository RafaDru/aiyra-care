import { useMemo, useState } from 'react'
import { Drawer, Dropdown } from 'antd'
import { useTranslation } from 'react-i18next'
import type { TFunction } from 'i18next'
import type { DashboardGroupMode } from '../../lib/dashboard/group-patients-for-dashboard.js'
import type {
  DashboardOrganizeChip,
  DashboardPeopleViewPrefs,
} from '../../lib/dashboard/dashboard-people-view.js'
import {
  isOrganizeFilterNonDefault,
  isOrganizeGroupNonDefault,
  isOrganizeSortNonDefault,
  isOrganizeViewNonDefault,
  normalizeDashboardGroupMode,
} from '../../lib/dashboard/dashboard-people-view.js'
import { useCompactAppShell } from '../../hooks/useCompactAppShell.js'
import { DashboardPeopleOrganizeCategoryPanel } from './DashboardPeopleOrganizeCategoryPanel.js'
import './dashboard-people-toolbar.css'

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

function chipSummary(
  category: DashboardOrganizeChip,
  mode: DashboardGroupMode,
  prefs: DashboardPeopleViewPrefs,
  circleFilterOptions: CircleFilterOption[],
  t: TFunction,
): string | null {
  switch (category) {
    case 'group': {
      if (!isOrganizeGroupNonDefault(mode)) return null
      const g = normalizeDashboardGroupMode(mode)
      return t(`dashboard.groupMode.${g}`)
    }
    case 'view':
      if (!isOrganizeViewNonDefault(prefs)) return null
      return t(`dashboard.peopleLayout.${prefs.layout}`)
    case 'filter': {
      if (!isOrganizeFilterNonDefault(prefs)) return null
      const parts: string[] = []
      if (prefs.ageFilter !== 'all') {
        parts.push(t(`dashboard.peopleFilter.${prefs.ageFilter}`))
      }
      if (prefs.circleFilterId) {
        const name = circleFilterOptions.find((c) => c.value === prefs.circleFilterId)?.label
        if (name) parts.push(name)
      }
      return parts.join(' · ') || null
    }
    case 'sort': {
      if (!isOrganizeSortNonDefault(prefs)) return null
      const key =
        prefs.sortField === 'name'
          ? prefs.sortDirection === 'asc'
            ? 'dashboard.peopleSort.nameAsc'
            : 'dashboard.peopleSort.nameDesc'
          : prefs.sortDirection === 'asc'
            ? 'dashboard.peopleSort.ageAsc'
            : 'dashboard.peopleSort.ageDesc'
      return t(key)
    }
    default:
      return null
  }
}

const CHIP_ORDER: DashboardOrganizeChip[] = ['group', 'view', 'filter', 'sort']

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
  const compactShell = useCompactAppShell()
  const [openCategory, setOpenCategory] = useState<DashboardOrganizeChip | null>(null)

  const chips = useMemo(
    () =>
      CHIP_ORDER.map((category) => ({
        category,
        label: t(`dashboard.organize.chip.${category}`),
        summary: chipSummary(category, mode, viewPrefs, circleFilterOptions, t),
        nonDefault:
          category === 'group'
            ? isOrganizeGroupNonDefault(mode)
            : category === 'view'
              ? isOrganizeViewNonDefault(viewPrefs)
              : category === 'filter'
                ? isOrganizeFilterNonDefault(viewPrefs)
                : isOrganizeSortNonDefault(viewPrefs),
      })),
    [mode, viewPrefs, circleFilterOptions, t],
  )

  if (!visible) return null

  const panelTitle = (category: DashboardOrganizeChip) =>
    t(`dashboard.organize.chip.${category}`)

  const renderPanel = (category: DashboardOrganizeChip) => (
    <div className="dashboard-organize-panel-single">
      <DashboardPeopleOrganizeCategoryPanel
        category={category}
        mode={mode}
        onModeChange={onModeChange}
        viewPrefs={viewPrefs}
        onViewPrefsChange={onViewPrefsChange}
        circleFilterOptions={circleFilterOptions}
        designPreview={designPreview}
      />
    </div>
  )

  const renderChipButton = (chip: (typeof chips)[number]) => (
    <button
      type="button"
      className={`dashboard-people-toolbar__chip${chip.nonDefault ? ' dashboard-people-toolbar__chip--active' : ''}${openCategory === chip.category ? ' dashboard-people-toolbar__chip--open' : ''}`}
      data-testid={`dashboard-organize-chip-${chip.category}`}
      aria-expanded={openCategory === chip.category}
      onClick={
        compactShell
          ? () => setOpenCategory(chip.category)
          : undefined
      }
    >
      <span className="dashboard-people-toolbar__chip-label">{chip.label}</span>
      {chip.summary ? (
        <span className="dashboard-people-toolbar__chip-summary">{chip.summary}</span>
      ) : null}
    </button>
  )

  return (
    <div className="dashboard-people-toolbar" data-testid="dashboard-group-mode-toolbar">
      <div
        className="dashboard-people-toolbar__chips"
        role="toolbar"
        aria-label={t('dashboard.organize.toolbarAria')}
      >
        {chips.map((chip) =>
          compactShell ? (
            <span key={chip.category} className="dashboard-people-toolbar__chip-wrap">
              {renderChipButton(chip)}
            </span>
          ) : (
            <Dropdown
              key={chip.category}
              trigger={['click']}
              open={openCategory === chip.category}
              onOpenChange={(open) => setOpenCategory(open ? chip.category : null)}
              dropdownRender={() => renderPanel(chip.category)}
              overlayClassName="dashboard-organize-dropdown"
            >
              <span className="dashboard-people-toolbar__chip-wrap">{renderChipButton(chip)}</span>
            </Dropdown>
          ),
        )}
      </div>

      {compactShell && (
        <Drawer
          className="dashboard-organize-sheet"
          placement="bottom"
          height="auto"
          open={openCategory !== null}
          onClose={() => setOpenCategory(null)}
          title={openCategory ? panelTitle(openCategory) : undefined}
          destroyOnClose
          data-testid="dashboard-organize-sheet"
        >
          {openCategory ? renderPanel(openCategory) : null}
        </Drawer>
      )}
    </div>
  )
}