/**
 * Fallback diário: compara custo faturado do mês (Monitoring) com o teto e dispara auto-park.
 *
 * Uso:
 *   node scripts/gcp-billing-check-spend.mjs --dry-run
 *   node scripts/gcp-billing-check-spend.mjs --dispatch-park
 *
 * Env:
 *   GCP_PROJECT_ID, GCP_MONTHLY_CAP_BRL (default 120)
 *   GITHUB_REPOSITORY, GITHUB_DISPATCH_TOKEN (para repository_dispatch)
 */
import { spawnSync } from 'child_process'

const args = process.argv.slice(2)
const dryRun = args.includes('--dry-run')
const dispatchPark = args.includes('--dispatch-park') || process.env.GCP_BILLING_AUTO_DISPATCH === '1'

const projectId = process.env.GCP_PROJECT_ID?.trim() || 'openhealth-503119'
const capBrl = Number(process.env.GCP_MONTHLY_CAP_BRL?.trim() || '120')
const repo = process.env.GITHUB_REPOSITORY?.trim()
const ghToken = process.env.GITHUB_DISPATCH_TOKEN?.trim()

function accessToken() {
  if (dryRun) return 'dry-run-token'
  const r = spawnSync('gcloud', ['auth', 'print-access-token'], { encoding: 'utf8' })
  if (r.status !== 0) {
    console.error('gcloud auth print-access-token falhou')
    process.exit(1)
  }
  return (r.stdout || '').trim()
}

/** Custo faturado acumulado no mês civil (BRL), via Cloud Monitoring. */
async function fetchMonthToDateBrl() {
  const token = accessToken()
  const now = new Date()
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1))
  const end = now
  const body = {
    query: {
      timeSeriesQuery: {
        timeSeriesFilter: {
          filter: `metric.type="billing.googleapis.com/billing/billed_cost" AND project="${projectId}"`,
          aggregation: {
            alignmentPeriod: '86400s',
            perSeriesAligner: 'ALIGN_SUM',
            crossSeriesReducer: 'REDUCE_SUM',
          },
        },
      },
    },
    interval: {
      startTime: start.toISOString(),
      endTime: end.toISOString(),
    },
  }
  if (dryRun) {
    console.log('[dry-run] monitoring timeSeries query', JSON.stringify(body, null, 2))
    return { amount: 0, currency: 'BRL', dryRun: true }
  }
  const url = `https://monitoring.googleapis.com/v3/projects/${projectId}/timeSeries:query`
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  })
  if (!res.ok) {
    const text = await res.text()
    console.warn(`Monitoring query falhou (${res.status}): ${text.slice(0, 500)}`)
    return null
  }
  const data = await res.json()
  let total = 0
  let currency = 'BRL'
  for (const slice of data.timeSeriesData || []) {
    for (const p of slice.pointData || []) {
      const v = p.values?.[0]
      const dv = v?.doubleValue ?? Number(v?.int64Value ?? 0)
      total += Number.isFinite(dv) ? dv : 0
      if (v?.stringValue) currency = v.stringValue
    }
  }
  return { amount: total, currency }
}

async function dispatchGithubPark() {
  if (!repo || !ghToken) {
    console.warn('GITHUB_REPOSITORY ou GITHUB_DISPATCH_TOKEN ausente — skip repository_dispatch')
    return false
  }
  const [owner, name] = repo.split('/')
  if (!owner || !name) return false
  const url = `https://api.github.com/repos/${owner}/${name}/dispatches`
  const payload = {
    event_type: 'gcp-billing-cap-exceeded',
    client_payload: { source: 'gcp-billing-check-spend', projectId },
  }
  if (dryRun) {
    console.log('[dry-run] POST', url, payload)
    return true
  }
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${ghToken}`,
      Accept: 'application/vnd.github+json',
      'Content-Type': 'application/json',
      'User-Agent': 'ananeri-gcp-billing-check',
    },
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    console.error('repository_dispatch falhou', res.status, await res.text())
    return false
  }
  console.log('repository_dispatch gcp-billing-cap-exceeded OK')
  return true
}

const spend = await fetchMonthToDateBrl()
console.log('gcp-billing-check-spend')
console.log(`  project=${projectId} cap=${capBrl} BRL`)
if (spend?.dryRun) {
  console.log('  spend=(dry-run, assumindo abaixo do teto)')
  process.exit(0)
}
if (spend == null) {
  console.warn('  Não foi possível ler custo — configure export/métricas ou confie no budget Pub/Sub.')
  process.exit(0)
}
console.log(`  spend_mtd≈${spend.amount.toFixed(2)} ${spend.currency}`)

if (spend.amount >= capBrl) {
  console.warn(`  TETO ATINGIDO (>= ${capBrl} BRL)`)
  console.warn('  Ações: GCP_PREVIEW_SPEND_HOLD=true no Environment preview; executar park.')
  if (dispatchPark) {
    const ok = await dispatchGithubPark()
    process.exit(ok ? 0 : 1)
  }
  process.exit(2)
}

console.log('  OK — abaixo do teto')
process.exit(0)