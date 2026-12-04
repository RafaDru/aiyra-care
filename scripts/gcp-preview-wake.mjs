/**
 * Wake (subir) Preview GCP após park.
 *
 * Ordem:
 *   1. Cloud SQL — activation-policy ALWAYS + start
 *   2. (opcional) Redeploy Cloud Run — delegado ao workflow promote / deploy-only
 *   3. Retomar Cloud Scheduler
 *
 * Uso:
 *   npm run wake:preview:gcp -- --dry-run
 *   npm run wake:preview:gcp -- --resume-schedulers-only
 *
 * Para recriar serviços Cloud Run após delete no park, use promote-preview com deploy_gcp=true
 * ou: npm run deploy:preview:gcp -- --deploy-only --tag=<sha>
 *
 * Flags:
 *   --dry-run
 *   --resume-schedulers-only   só SQL + schedulers (serviços já no ar)
 */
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
const schedulersOnly = args.includes('--resume-schedulers-only')

const ctx = previewContext()
const { projectId, region } = ctx

ensureGcloud(dryRun)

console.log('gcp-preview-wake')
console.log(`  project=${projectId} region=${region}`)

const before = await collectInventory(ctx, dryRun)

function wakeCloudSql() {
  const instance = sqlInstanceFromEnv() || before.sqlInstanceTarget
  if (!instance) {
    console.warn('  Cloud SQL: defina GCP_CLOUDSQL_INSTANCE')
    return
  }
  runGcloud(['sql', 'instances', 'patch', instance, '--activation-policy=ALWAYS', '--quiet'], {
    dryRun,
    projectId,
  })
  runGcloud(['sql', 'instances', 'start', instance, '--quiet'], {
    dryRun,
    projectId,
  })
}

function resumeSchedulers() {
  const schedulers =
    gcloudJson(['scheduler', 'jobs', 'list', '--location', region], ctx, dryRun) ?? []
  for (const job of schedulers) {
    const short = job.name?.split('/').pop() || ''
    if (!matchesSchedulerPrefix(short)) continue
    if (job.state === 'ENABLED') {
      console.log(`  scheduler ${short}: já ativo`)
      continue
    }
    runGcloud(['scheduler', 'jobs', 'resume', short, '--location', region], {
      dryRun,
      projectId,
    })
  }
}

wakeCloudSql()

if (!schedulersOnly) {
  console.log(`
  Próximo passo manual/CI (serviços Cloud Run):
    GitHub → gcp-preview-wake.yml com redeploy=true
    ou Promote to Preview com deploy_gcp=true
    ou: npm run deploy:preview:gcp -- --deploy-only --tag=<última imagem>
`)
}

resumeSchedulers()

const after = await collectInventory(ctx, dryRun)
console.log('\n--- Inventário (depois) ---')
console.log(formatInventoryMarkdown(after, 'Depois do wake'))

console.log('\ngcp-preview-wake OK')