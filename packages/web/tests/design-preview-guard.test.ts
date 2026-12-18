import { describe, expect, it } from 'vitest'
import {
  isDesignGalleryPath,
  shouldBlockDesignGalleryMutation,
} from '../src/lib/design-preview-guard.js'

describe('design-preview-guard', () => {
  it('detects design gallery paths', () => {
    expect(isDesignGalleryPath('/design/home')).toBe(true)
    expect(isDesignGalleryPath('/design')).toBe(true)
    expect(isDesignGalleryPath('/')).toBe(false)
    expect(isDesignGalleryPath('/patients/x')).toBe(false)
  })

  it('blocks mutations on gallery routes', () => {
    expect(shouldBlockDesignGalleryMutation('POST', '/patients', '/design/family')).toBe(true)
    expect(shouldBlockDesignGalleryMutation('GET', '/patients', '/design/family')).toBe(false)
    expect(shouldBlockDesignGalleryMutation('POST', '/telemetry/events', '/design/home')).toBe(false)
    expect(shouldBlockDesignGalleryMutation('POST', '/patients', '/')).toBe(false)
  })
})