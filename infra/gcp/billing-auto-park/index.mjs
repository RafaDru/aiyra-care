/**
 * Cloud Functions Gen2 (Pub/Sub): ao atingir 100% do budget, para preview GCP + hold Secret Manager.
 *
 * Env da função:
 *   GCP_PROJECT_ID, GCP_REGION, GCP_CLOUDSQL_INSTANCE
 *   GCP_PREVIEW_SERVICES (csv)
 *   GCP_HOLD_SECRET_ID (default gcp_preview_spend_hold)
 *   GITHUB_REPOSITORY, GITHUB_DISPATCH_TOKEN (opcional)
 */
import { SecretManagerServiceClient } from '@google-cloud/secret-manager'
import { GoogleAuth } from 'google-auth-library'
import functions from '@google-cloud/functions-framework'

const secretClient = new SecretManagerServiceClient()
const auth = new GoogleAuth({ scopes: ['https://www.googleapis.com/auth/cloud-platform'] })

const projectId = process.env.GCP_PROJECT_ID || 'openhealth-503119'
const region = process.env.GCP_REGION || 'us-central1'
const sqlConn = process.env.GCP_CLOUDSQL_INSTANCE || 'openhealth-503119:us-central1:ananeri-preview-pg'
const holdSecretId = process.env.GCP_HOLD_SECRET_ID || 'gcp_preview_spend_hold'
const services = (process.env.GCP_PREVIEW_SERVICES || 'ananeri-preview-api,ananeri-preview-web,ananeri-preview-ops')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean)
const schedulerPrefixes = ['ananeri-preview-', 'aiyracare-preview-']

function sqlInstanceShort(conn) {
  const p = conn.split(':')
  return p.length >= 3 ? p[p.length - 1] : conn
}

async function authHeaders() {
  const client = await auth.getClient()
  return { Authorization: `Bearer ${(await client.getAccessToken()).token}` }
}

async function runParkInline() {
  const headers = await authHeaders()

  const listSched = await fetch(
    `https://cloudscheduler.googleapis.com/v1/projects/${projectId}/locations/${region}/jobs`,
    { headers },
  )
  if (listSched.ok) {
    const { jobs = [] } = await listSched.json()
    for (const job of jobs) {
      const short = job.name?.split('/').pop() || ''
      if (!schedulerPrefixes.some((p) => short.startsWith(p))) continue
      if (job.state === 'PAUSED') continue
      await fetch(`${job.name}:pause`, { method: 'POST', headers })
      console.log('paused scheduler', short)
    }
  }

  for (const name of services) {
    const res = await fetch(
      `https://run.googleapis.com/v2/projects/${projectId}/locations/${region}/services/${name}`,
      { method: 'DELETE', headers },
    )
    console.log('cloud run', name, res.status === 404 ? 'missing' : res.ok ? 'deleted' : res.status)
  }

  const inst = sqlInstanceShort(sqlConn)
  await fetch(`https://sqladmin.googleapis.com/v1/projects/${projectId}/instances/${inst}`, {
    method: 'PATCH',
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify({ settings: { activationPolicy: 'NEVER' } }),
  })
  await fetch(
    `https://sqladmin.googleapis.com/v1/projects/${projectId}/instances/${inst}/stop`,
    { method: 'POST', headers },
  )
  console.log('cloud sql stop', inst)
}

async function setHoldSecret(value) {
  const parent = `projects/${projectId}`
  const name = `${parent}/secrets/${holdSecretId}`
  try {
    await secretClient.getSecret({ name })
  } catch {
    await secretClient.createSecret({
      parent,
      secretId: holdSecretId,
      secret: { replication: { automatic: {} } },
    })
  }
  await secretClient.addSecretVersion({
    parent: name,
    payload: { data: Buffer.from(value, 'utf8') },
  })
  console.log('secret', holdSecretId, '=', value)
}

async function maybeDispatchGithub() {
  const repo = process.env.GITHUB_REPOSITORY
  const token = process.env.GITHUB_DISPATCH_TOKEN
  if (!repo || !token) return
  const [owner, name] = repo.split('/')
  const res = await fetch(`https://api.github.com/repos/${owner}/${name}/dispatches`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      event_type: 'gcp-billing-cap-exceeded',
      client_payload: { source: 'billing-auto-park-function' },
    }),
  })
  console.log('github dispatch', res.status)
}

functions.cloudEvent('billingAutoPark', async (cloudEvent) => {
  const raw = cloudEvent.data?.message?.data
    ? Buffer.from(cloudEvent.data.message.data, 'base64').toString('utf8')
    : ''
  let payload = {}
  try {
    payload = raw ? JSON.parse(raw) : {}
  } catch {
    console.warn('payload JSON inválido', raw?.slice(0, 200))
  }

  const threshold = Number(payload.alertThresholdExceeded ?? payload.alert_threshold_exceeded ?? 0)
  console.log('budget notification', {
    threshold,
    budgetAmount: payload.budgetAmount ?? payload.budget_amount,
    costAmount: payload.costAmount ?? payload.cost_amount,
  })

  if (threshold < 1) {
    console.log('threshold < 100% — só alerta, sem auto-park')
    return
  }

  await setHoldSecret('1')
  await runParkInline()
  await maybeDispatchGithub()
  console.log('auto-park concluído')
})