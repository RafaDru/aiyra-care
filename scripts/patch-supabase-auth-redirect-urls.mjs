#!/usr/bin/env node
/**
 * Merge OAuth redirect patterns into Supabase Auth uri_allow_list (and optionally site_url).
 * Requires personal access token: https://supabase.com/dashboard/account/tokens
 *
 * LAN / mobile (notebook):
 *   SUPABASE_ACCESS_TOKEN=sbp_... npm run supabase:patch-lan
 *   AIYRA_LAN_IP=192.168.x.x npm run supabase:patch-lan
 *
 * Cloudflare quick tunnel (preview celular — merges allow list; site_url unchanged unless flagged):
 *   SUPABASE_ACCESS_TOKEN=sbp_... \
 *   ANANERI_PREVIEW_TUNNEL_ORIGIN=https://<subdomain>.trycloudflare.com \
 *   npm run supabase:patch-tunnel
 *
 * Login OAuth no celular via túnel (temporário — pode quebrar fallback LAN até repatch LAN):
 *   ANANERI_PREVIEW_SET_SITE_URL=1 ... npm run supabase:patch-tunnel
 */
const PROJECT_REF = process.env.SUPABASE_PROJECT_REF ?? 'lyljosprzmtapkocmxxa'
const token = process.env.SUPABASE_ACCESS_TOKEN?.trim()
if (!token) {
  console.error('Missing SUPABASE_ACCESS_TOKEN (Supabase dashboard → Account → Access Tokens)')
  process.exit(1)
}

const LAN_IP =
  process.env.ANANERI_LAN_IP?.trim() ||
  process.env.AIYRA_LAN_IP?.trim() ||
  '192.168.18.77'

/** @param {string | undefined} raw */
function normalizeOrigin(raw) {
  const s = raw?.trim()
  if (!s) return ''
  return s.replace(/\/+$/, '')
}

const TUNNEL_ORIGIN = normalizeOrigin(process.env.ANANERI_PREVIEW_TUNNEL_ORIGIN)

const LAN_ADD = [
  'exp://**',
  `exp://${LAN_IP}:8081/--/auth/callback`,
  `exp://${LAN_IP}:8081/**`,
  'aiyracare://**',
  'aiyracare://auth/callback',
  `http://${LAN_IP}:5173/**`,
  `http://${LAN_IP}:5173/mobile-oauth-return`,
]

const TUNNEL_ADD = TUNNEL_ORIGIN
  ? [
      `${TUNNEL_ORIGIN}/**`,
      'https://*.trycloudflare.com/**',
      'http://localhost:5175/**',
      'http://127.0.0.1:5175/**',
    ]
  : []

const ADD = [...LAN_ADD, ...TUNNEL_ADD]

const base = `https://api.supabase.com/v1/projects/${PROJECT_REF}/config/auth`
const headers = {
  Authorization: `Bearer ${token}`,
  'Content-Type': 'application/json',
}

const getRes = await fetch(base, { headers })
if (!getRes.ok) {
  console.error('GET auth config failed', getRes.status, await getRes.text())
  process.exit(1)
}
const cfg = await getRes.json()
const current = (cfg.uri_allow_list ?? '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean)

console.log('uri_allow_list (before):', current.length ? current.join(', ') : '(empty)')
console.log('site_url (before):', cfg.site_url ?? '(unset)')

const merged = [...current]
for (const entry of ADD) {
  if (!merged.includes(entry)) merged.push(entry)
}

/** @type {Record<string, string>} */
const patchBody = {
  uri_allow_list: merged.join(','),
}

const setTunnelSite = TUNNEL_ORIGIN && process.env.ANANERI_PREVIEW_SET_SITE_URL === '1'
if (setTunnelSite) {
  patchBody.site_url = TUNNEL_ORIGIN
} else if (!TUNNEL_ORIGIN) {
  patchBody.site_url = `http://${LAN_IP}:5173`
}

const patchRes = await fetch(base, {
  method: 'PATCH',
  headers,
  body: JSON.stringify(patchBody),
})
if (!patchRes.ok) {
  console.error('PATCH auth config failed', patchRes.status, await patchRes.text())
  process.exit(1)
}
const out = await patchRes.json()
if (patchBody.site_url) {
  console.log('site_url:', out.site_url ?? patchBody.site_url)
} else {
  console.log('site_url: (unchanged)', out.site_url ?? cfg.site_url ?? '(unset)')
}
console.log('uri_allow_list (after):')
console.log(out.uri_allow_list ?? merged.join(','))