/**
 * Provisiona budget GCP filtrado ao projeto Preview + tópico Pub/Sub para auto-park.
 *
 * Uso:
 *   node scripts/gcp-billing-budget-setup.mjs --dry-run
 *   GCP_MONTHLY_CAP_BRL=110 node scripts/gcp-billing-budget-setup.mjs
 *
 * Env:
 *   GCP_BILLING_ACCOUNT_ID  (default 01D669-5010DA-C81EE4)
 *   GCP_PROJECT_ID          (default openhealth-503119)
 *   GCP_MONTHLY_CAP_BRL     (default 110)
 *   GCP_BUDGET_PUBSUB_TOPIC (default gcp-billing-auto-park)
 */
import { readFileSync } from 'fs'
import { resolve, dirname } from 'path'
import { fileURLToPath } from 'url'
import { spawnSync } from 'child_process'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const previewDefaults = JSON.parse(
  readFileSync(resolve(root, 'infra/gcp/preview.defaults.json'), 'utf8'),
)

const args = process.argv.slice(2)
const dryRun = args.includes('--dry-run')

const billingAccount = process.env.GCP_BILLING_ACCOUNT_ID?.trim() || '01D669-5010DA-C81EE4'
const projectId = process.env.GCP_PROJECT_ID?.trim() || 'openhealth-503119'
const capBrl = Number(process.env.GCP_MONTHLY_CAP_BRL?.trim() || '110')
const topicId = process.env.GCP_BUDGET_PUBSUB_TOPIC?.trim() || 'gcp-billing-auto-park'
const budgetDisplayName =
  process.env.GCP_BUDGET_DISPLAY_NAME?.trim() || 'Ananeri preview — teto mensal (auto-park)'
const topicFqn = `projects/${projectId}/topics/${topicId}`

if (!Number.isFinite(capBrl) || capBrl <= 0) {
  console.error('GCP_MONTHLY_CAP_BRL inválido')
  process.exit(1)
}

function run(cmd, argv, { allowFail = false } = {}) {
  const line = `${cmd} ${argv.join(' ')}`
  if (dryRun) {
    console.log(`[dry-run] ${line}`)
    return { status: 0, stdout: '', stderr: '' }
  }
  console.log(`\n> ${line}`)
  const r = spawnSync(cmd, argv, { encoding: 'utf8', shell: false })
  if (r.status !== 0 && !allowFail) {
    console.error(r.stderr || r.stdout)
    process.exit(r.status ?? 1)
  }
  return r
}

function ensureGcloud() {
  if (dryRun) return
  const r = spawnSync('gcloud', ['--version'], { encoding: 'utf8' })
  if (r.status !== 0) {
    console.error('gcloud não encontrado')
    process.exit(1)
  }
}

ensureGcloud()

console.log('gcp-billing-budget-setup')
console.log(`  billingAccount=${billingAccount}`)
console.log(`  project=${projectId} cap=${capBrl} BRL topic=${topicFqn}`)

run('gcloud', [
  'pubsub', 'topics', 'create', topicId,
  '--project', projectId,
], { allowFail: true })

const projectNumberFromEnv = process.env.GCP_PROJECT_NUMBER?.trim()
const projectNumberFromDefaults = String(previewDefaults.projectNumber ?? '').trim()
let projectNumber =
  projectNumberFromEnv ||
  projectNumberFromDefaults ||
  '000000000000'

if (!dryRun && projectNumber === '000000000000') {
  const r = run('gcloud', ['projects', 'describe', projectId, '--format=value(projectNumber)'])
  projectNumber = (r.stdout || '').trim() || projectNumber
}

if (!dryRun && projectNumber === '000000000000') {
  console.error(
    'GCP_PROJECT_NUMBER ausente e projects describe falhou. Defina env ou infra/gcp/preview.defaults.json',
  )
  process.exit(1)
}

console.log(`  projectNumber=${projectNumber}`)

const billingSa = `service-${projectNumber}@gcp-sa-billing-budgets.iam.gserviceaccount.com`

run('gcloud', [
  'pubsub', 'topics', 'add-iam-policy-binding', topicId,
  '--project', projectId,
  '--member', `serviceAccount:${billingSa}`,
  '--role', 'roles/pubsub.publisher',
], { allowFail: true })

const budgetAmount = `${capBrl}BRL`
const thresholdRules = [
  'percent=0.5,basis=CURRENT_SPEND',
  'percent=0.9,basis=CURRENT_SPEND',
  'percent=1.0,basis=CURRENT_SPEND',
  'percent=1.0,basis=FORECASTED_SPEND',
]

const createArgs = [
  'billing', 'budgets', 'create',
  `--billing-account=${billingAccount}`,
  `--display-name=${budgetDisplayName}`,
  `--budget-amount=${budgetAmount}`,
  `--filter-projects=projects/${projectId}`,
  `--notifications-rule-pubsub-topic=${topicFqn}`,
  '--notifications-rule-schema-version=1.0',
  ...thresholdRules.flatMap((t) => ['--threshold-rule', t]),
]

console.log('\nNotas:')
console.log('  - 50% e 90%: destinatários de e-mail no budget (Console) ou monitoring channels.')
console.log('  - 100% atual/forecast: Pub/Sub → Cloud Function auto-park (GCP_BILLING_AUTO_PARK.md).')

run('gcloud', createArgs, { allowFail: true })

console.log('\ngcp-billing-budget-setup OK')
if (dryRun) {
  console.log('  Reexecute sem --dry-run com billing.budgetsAdmin + pubsub.admin.')
}