import { describe, expect, it } from 'vitest'

import {
  DESIGN_FAMILY_PATH,
  DESIGN_HOME_PATH,
  DESIGN_SERVICES_PATH,
  designNavSelectedKey,
  designRouteForMainNav,
  isDesignL0GalleryPath,
} from '../src/lib/design-preview-nav.js'

describe('design-preview-nav', () => {
  it('maps main nav keys to design routes', () => {
    expect(designRouteForMainNav('/')).toBe(DESIGN_HOME_PATH)
    expect(designRouteForMainNav('/family')).toBe(DESIGN_FAMILY_PATH)
    expect(designRouteForMainNav('/settings')).toBe(DESIGN_SERVICES_PATH)
  })

  it('selects bottom nav key from pathname', () => {
    expect(designNavSelectedKey(DESIGN_HOME_PATH)).toBe('/')
    expect(designNavSelectedKey(DESIGN_FAMILY_PATH)).toBe('/family')
    expect(designNavSelectedKey(DESIGN_SERVICES_PATH)).toBe('services')
    expect(designNavSelectedKey('/design/integrations')).toBe('')
  })

  it('detects L0 gallery paths', () => {
    expect(isDesignL0GalleryPath(DESIGN_HOME_PATH)).toBe(true)
    expect(isDesignL0GalleryPath('/design/patient-chrome')).toBe(false)
  })
})