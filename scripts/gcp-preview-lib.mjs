/**
 * Utilitários compartilhados — park / wake / status do Preview GCP.
 */
import { readFileSync } from 'fs'
import { spawnSync } from 'child_process'
import { resolve, dirname } from 'path'
import { fileURLToPath } from 'url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')

export function loadPreviewDefaults() {
  return JSON.parse(
    readFileSync(resolve(root, 'infra/gcp/preview.defaults.json'), 'utf8'),
  )
}

export function previewContext() {
  const defaults = loadPreviewDefaults()
  return {
    root,
    defaults,
    projectId: process.env.GCP_PROJECT_ID?.trim() || defaults.projectId,
    region: process.env.GCP_REGION?.trim() || defaults.region,
    registry: process.env.GCP_ARTIFACT_REGISTRY?.trim() || defaults.artifactRegistry,
  }
}

export const SCHEDULER_PREFIXES = ['ananeri-preview-', 'aiyracare-preview-']

export function sqlInstanceFromEnv() {
  const conn =
    process.env.GCP_CLOUDSQL_INSTANCE?.trim()
    || process.env.CLOUDSQL_CONNECTION_NAME?.trim()
    || ''
  if (!conn) return ''
  const parts = conn.split(':')
  return parts.length >= 3 ? parts[parts.length - 1] : conn
}

export function ensureGcloud(dryRun) {
  if (dryRun) return
  const r = spawnSync('gcloud', ['--version'], { encoding: 'utf8', shell: true })
  if (r.status !== 0) {
    console.error('gcloud CLI não encontrado — instale Google Cloud SDK')
    process.exit(1)
  }
}

export function runGcloud(args, { dryRun = false, projectId, region } = {}) {
  const full = ['--project', projectId, ...args]
  const line = `gcloud ${full.join(' ')}`
  if (dryRun) {
    console.log(`[dry-run] ${line}`)
    return { status: 0, stdout: '', stderr: '' }
  }
  console.log(`\n> ${line}`)
  return spawnSync('gcloud', full, {
    encoding: 'utf8',
    shell: false,
  })
}

export function gcloudJson(args, ctx, dryRun = false) {
  if (dryRun) return []
  const r = runGcloud([...args, '--format=json'], { dryRun: false, projectId: ctx.projectId })
  if (r.status !== 0) return null
  const text = (r.stdout || '').trim()
  if (!text) return []
  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}

export function matchesSchedulerPrefix(name) {
  return SCHEDULER_PREFIXES.some((p) => name.startsWith(p))
}

export async function collectInventory(ctx, dryRun) {
  const inv = {
    collectedAt: new Date().toISOString(),
    projectId: ctx.projectId,
    region: ctx.region,
    schedulers: [],
    cloudRunServices: [],
    cloudRunJobs: [],
    sqlInstances: [],
    vpcConnectors: [],
    sqlInstanceTarget: sqlInstanceFromEnv() || null,
  }

  if (dryRun) {
    inv.note = 'dry-run: inventário ao vivo não coletado'
    return inv
  }

  const schedulers =
    gcloudJson(['scheduler', 'jobs', 'list', '--location', ctx.region], ctx) ?? []
  inv.schedulers = schedulers
    .filter((j) => matchesSchedulerPrefix(j.name?.split('/').pop() || j.name || ''))
    .map((j) => ({
      name: j.name?.split('/').pop() || j.name,
      state: j.state,
      schedule: j.schedule,
      paused: j.state === 'PAUSED',
    }))

  const services =
    gcloudJson(['run', 'services', 'list', '--region', ctx.region], ctx) ?? []
  const serviceNames = new Set(Object.values(ctx.defaults.services))
  inv.cloudRunServices = services
    .filter((s) => {
      const id = s.metadata?.name || s.name?.split('/').pop()
      return serviceNames.has(id)
    })
    .map((s) => ({
      name: s.metadata?.name || s.name?.split('/').pop(),
      url: s.status?.url,
      ready: s.status?.conditions?.some((c) => c.type === 'Ready' && c.status === 'True'),
    }))

  const jobs =
    gcloudJson(['run', 'jobs', 'list', '--region', ctx.region], ctx) ?? []
  const jobNames = new Set(Object.values(ctx.defaults.jobs))
  inv.cloudRunJobs = jobs
    .filter((j) => {
      const id = j.metadata?.name || j.name?.split('/').pop()
      return jobNames.has(id)
    })
    .map((j) => ({
      name: j.metadata?.name || j.name?.split('/').pop(),
    }))

  const sqlList = gcloudJson(['sql', 'instances', 'list'], ctx) ?? []
  inv.sqlInstances = sqlList.map((i) => ({
    name: i.name,
    state: i.state,
    activationPolicy: i.settings?.activationPolicy,
    tier: i.settings?.tier,
  }))

  if (!inv.sqlInstanceTarget && inv.sqlInstances.length === 1) {
    inv.sqlInstanceTarget = inv.sqlInstances[0].name
  }
  if (!inv.sqlInstanceTarget && inv.sqlInstances.length > 1) {
    const hint = inv.sqlInstances.find(
      (i) => /preview|aiyracare/i.test(i.name),
    )
    if (hint) inv.sqlInstanceTarget = hint.name
  }

  const connectors =
    gcloudJson(
      ['compute', 'networks', 'vpc-access', 'connectors', 'list', '--region', ctx.region],
      ctx,
    ) ?? []
  inv.vpcConnectors = connectors.map((c) => ({
    name: c.name?.split('/').pop() || c.name,
    state: c.state,
    minInstances: c.minInstances,
    maxInstances: c.maxInstances,
  }))

  return inv
}

export function formatInventoryMarkdown(inv, title) {
  const lines = [
    `## ${title}`,
    '',
    `- **Projeto:** \`${inv.projectId}\``,
    `- **Região:** \`${inv.region}\``,
    `- **Coletado em:** ${inv.collectedAt}`,
    '',
  ]
  if (inv.sqlInstanceTarget) {
    lines.push(`- **Cloud SQL alvo (park/wake):** \`${inv.sqlInstanceTarget}\``)
    lines.push('')
  }

  lines.push('### Cloud Scheduler (preview)')
  if (inv.schedulers?.length) {
    for (const s of inv.schedulers) {
      lines.push(`- \`${s.name}\` — state=${s.state} schedule=\`${s.schedule}\``)
    }
  } else {
    lines.push('- _(nenhum ou sem permissão de listagem)_')
  }

  lines.push('', '### Cloud Run — serviços')
  if (inv.cloudRunServices?.length) {
    for (const s of inv.cloudRunServices) {
      lines.push(`- \`${s.name}\` — ${s.url || 'sem URL'} ready=${s.ready}`)
    }
  } else {
    lines.push('- _(nenhum serviço listado — provavelmente já removido)_')
  }

  lines.push('', '### Cloud Run — jobs')
  if (inv.cloudRunJobs?.length) {
    for (const j of inv.cloudRunJobs) {
      lines.push(`- \`${j.name}\``)
    }
  } else {
    lines.push('- _(nenhum)_')
  }

  lines.push('', '### Cloud SQL')
  if (inv.sqlInstances?.length) {
    for (const i of inv.sqlInstances) {
      lines.push(
        `- \`${i.name}\` — state=${i.state} activation=${i.activationPolicy || '?'} tier=${i.tier || '?'}`,
      )
    }
  } else {
    lines.push('- _(nenhuma instância listada)_')
  }

  lines.push('', '### VPC connectors')
  if (inv.vpcConnectors?.length) {
    for (const c of inv.vpcConnectors) {
      lines.push(`- \`${c.name}\` — state=${c.state} (não removido pelo park)`)
    }
  } else {
    lines.push('- _(nenhum na região)_')
  }

  lines.push('')
  return lines.join('\n')
}