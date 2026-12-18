import { ApiResponseError } from './api-response-error.js'

/** POST/PUT/PATCH/DELETE allowed in galeria (ex.: telemetria). */
const MUTATION_ALLOWLIST_PREFIXES = ['/telemetry/']

export function isDesignGalleryPath(pathname?: string): boolean {
  const path =
    pathname ??
    (typeof window !== 'undefined' ? window.location.pathname : '')
  return path === '/design' || path.startsWith('/design/')
}

export function shouldBlockDesignGalleryMutation(
  method: string,
  apiPath: string,
  pathname?: string,
): boolean {
  if (!isDesignGalleryPath(pathname)) return false
  const m = method.toUpperCase()
  if (m === 'GET' || m === 'HEAD' || m === 'OPTIONS') return false
  if (MUTATION_ALLOWLIST_PREFIXES.some((p) => apiPath.startsWith(p))) return false
  return true
}

export function throwIfDesignGalleryMutationBlocked(method: string, apiPath: string): void {
  if (!shouldBlockDesignGalleryMutation(method, apiPath, undefined)) return
  throw new ApiResponseError(
    'Galeria de design: alterações na API estão desativadas neste preview.',
    403,
    'DESIGN_PREVIEW_READONLY',
  )
}