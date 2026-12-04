/**
 * Park (baixar) Preview GCP — preserva dados (SQL stop, sem apagar GCS/SQL).
 *
 * Ordem segura:
 *   1. Pausar Cloud Scheduler (ananeri-preview-* / aiyracare-preview-*)
 *   2. Remover Cloud Run services (defaults) — imagens permanecem no Artifact Registry
 *   3. Cloud SQL: stop + activation-policy NEVER
 *
 * Uso:
 *   npm run park:preview:gcp -- --dry-run
 *   GCP_CLOUDSQL_INSTANCE=project:region:instance npm run park:preview:gcp
 *
 * Flags:
 *   --dry-run
 *   --keep-services   não deleta serviços Cloud Run (só garante min-instances=0)
 *   --report <path>   grava inventário antes/depois em markdown
 */
import { writeFileSync } from 'fs'
import {
  previewContext,
  ensureGcloud,
  runGcloud,
  collectInventory,
  formatInventoryMarkdown,
  matchesSchedulerPrefix,
  gcloudJson,
  sqlInstanceFromEnv,
} from './gcp-preview-lib.mjs'

const args = process.argv.slice(2)
const dryRun = args.includes('--dry-run')
const keepServices = args.includes('--keep-services')
const reportArg = args.find((a) => a.startsWith('--report='))?.slice('--report='.length)
  ?? (args.includes('--report') ? args[args.indexOf('--report') + 1] : null)

const ctx = previewContext()
const { defaults, projectId, region } = ctx

ensureGcloud(dryRun)

console.log('gcp-preview-park')
console.log(`  project=${projectId} region=${region} keepServices=${keepServices}`)

const before = await collectInventory(ctx, dryRun)
console.log('\n--- Inventário (antes) ---')
console.log(formatInventoryMarkdown(before, 'Antes do park'))

function pauseSchedulers() {
  const schedulers =
    gcloudJson(['scheduler', 'jobs', 'list', '--location', region], ctx, dryRun) ?? []
  for (const job of schedulers) {
    const short = job.name?.split('/').pop() || ''
    if (!matchesSchedulerPrefix(short)) continue
    if (job.state === 'PAUSED') {
      console.log(`  scheduler ${short}: já pausado`)
      continue
    }
    runGcloud(['scheduler', 'jobs', 'pause', short, '--location', region], {
      dryRun,
      projectId,
    })
  }
}

function parkCloudRunServices() {
  const names = Object.values(defaults.services)
  for (const name of names) {
    if (keepServices) {
      runGcloud([
        'run', 'services', 'update', name,
        '--region', region,
        '--min-instances', '0',
        '--quiet',
      ], { dryRun, projectId })
      continue
    }
    const describe = dryRun
      ? { status: 0, stdout: name }
      : runGcloud(
        ['run', 'services', 'describe', name, '--region', region, '--format=value(metadata.name)'],
        { dryRun: false, projectId },
      )
    if (describe.status === 0 && describe.stdout?.trim()) {
      runGcloud(['run', 'services', 'delete', name, '--region', region, '--quiet'], {
        dryRun,
        projectId,
      })
    } else {
      console.log(`  service ${name}: não encontrado — skip`)
    }
  }
}

function parkCloudSql() {
  let instance = sqlInstanceFromEnv() || before.sqlInstanceTarget
  if (!instance) {
    console.warn(
      '  Cloud SQL: defina GCP_CLOUDSQL_INSTANCE (project:region:instance) ou garanta uma instância listável',
    )
    return
  }
  runGcloud(['sql', 'instances', 'patch', instance, '--activation-policy=NEVER', '--quiet'], {
    dryRun,
    projectId,
  })
  runGcloud(['sql', 'instances', 'stop', instance, '--quiet'], {
    dryRun,
    projectId,
  })
}

pauseSchedulers()
parkCloudRunServices()
parkCloudSql()

const after = await collectInventory(ctx, dryRun)
console.log('\n--- Inventário (depois) ---')
console.log(formatInventoryMarkdown(after, 'Depois do park'))

if (after.vpcConnectors?.length) {
  console.log('\nVPC connectors mantidos (custo baixo vs SQL; necessários se Run usa private IP):')
  for (const c of after.vpcConnectors) {
    console.log(`  - ${c.name} (${c.state})`)
  }
}

if (reportArg) {
  const body = [
    '# GCP Preview — relatório de park',
    '',
    formatInventoryMarkdown(before, 'Antes'),
    formatInventoryMarkdown(after, 'Depois'),
  ].join('\n')
  writeFileSync(reportArg, body, 'utf8')
  console.log(`\nRelatório: ${reportArg}`)
}

console.log('\ngcp-preview-park OK')
console.log('  URLs Cloud Run ficam indisponíveis até wake + redeploy.')
console.log('  Dados: Cloud SQL parada (não deletada); buckets GCS não tocados.')