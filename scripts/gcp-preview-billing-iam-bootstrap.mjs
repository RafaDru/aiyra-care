/**
 * One-time IAM + API enablement for GitHub preview SA to run billing budget provision
 * (`scripts/gcp-billing-budget-setup.mjs` + workflow deploy billingAutoPark).
 *
 * Must run with a **human/owner** gcloud principal (Project Owner or equivalent) —
 * NOT `github-preview-deploy@…` / `GCP_SA_KEY`.
 *
 *   node scripts/gcp-preview-billing-iam-bootstrap.mjs --dry-run
 *   node scripts/gcp-preview-billing-iam-bootstrap.mjs --apply
 *
 * Env overrides:
 *   GCP_PROJECT_ID, GCP_BILLING_ACCOUNT_ID, GCP_PREVIEW_DEPLOY_SA_EMAIL
 */
import { spawnSync } from 'child_process'
import { readFileSync } from 'fs'
import { resolve, dirname } from 'path'
import { fileURLToPath } from 'url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const defaults = JSON.parse(
  readFileSync(resolve(root, 'infra/gcp/preview.defaults.json'), 'utf8'),
)

const dryRun = !process.argv.includes('--apply')
const projectId = process.env.GCP_PROJECT_ID?.trim() || defaults.projectId
const billingAccount =
  process.env.GCP_BILLING_ACCOUNT_ID?.trim() || '01D669-5010DA-C81EE4'
const deploySaEmail =
  process.env.GCP_PREVIEW_DEPLOY_SA_EMAIL?.trim() ||
  `github-preview-deploy@${projectId}.iam.gserviceaccount.com`
const member = `serviceAccount:${deploySaEmail}`

const apis = [
  'cloudresourcemanager.googleapis.com',
  'cloudbilling.googleapis.com',
  'pubsub.googleapis.com',
  'cloudfunctions.googleapis.com',
  'cloudbuild.googleapis.com',
  'eventarc.googleapis.com',
  'run.googleapis.com',
]

/** Project roles for budget + Pub/Sub + Gen2 function deploy via Actions */
const projectRoles = [
  'roles/pubsub.admin',
  'roles/cloudfunctions.admin',
  'roles/run.admin',
  'roles/eventarc.admin',
  'roles/iam.serviceAccountUser',
  'roles/storage.objectAdmin',
  'roles/serviceusage.serviceUsageConsumer',
  'roles/resourcemanager.projectViewer',
]

/** Billing account roles */
const billingRoles = ['roles/billing.costsManager', 'roles/billing.viewer']

const gcloudSpawnOpts = { encoding: 'utf8', shell: process.platform === 'win32' }

function run(cmd, argv) {
  const line = `${cmd} ${argv.join(' ')}`
  if (dryRun) {
    console.log(`[dry-run] ${line}`)
    return { status: 0 }
  }
  console.log(`\n> ${line}`)
  const r = spawnSync(cmd, argv, gcloudSpawnOpts)
  if (r.stdout) process.stdout.write(r.stdout)
  if (r.status !== 0) {
    if (r.stderr) process.stderr.write(r.stderr)
    console.error(`  FAILED (exit ${r.status ?? 1})`)
  }
  return r
}

function ensureGcloud() {
  const r = spawnSync('gcloud', ['auth', 'list', '--filter=status:ACTIVE', '--format=value(account)'], gcloudSpawnOpts)
  const account = (r.stdout || '').trim().split('\n')[0]
  if (!account) {
    console.error('Nenhuma conta gcloud ativa. Use: gcloud auth login')
    process.exit(1)
  }
  if (account.includes('github-preview-deploy@') || account.endsWith('.iam.gserviceaccount.com')) {
    console.error(
      `Conta ativa é SA de deploy (${account}). Rode com credencial de owner (gcloud auth login).`,
    )
    process.exit(1)
  }
  console.log(`gcloud active account: ${account}`)
}

if (!dryRun) ensureGcloud()

console.log('gcp-preview-billing-iam-bootstrap')
console.log(`  mode=${dryRun ? 'dry-run' : 'apply'}`)
console.log(`  project=${projectId}`)
console.log(`  billingAccount=${billingAccount}`)
console.log(`  previewDeploySa=${deploySaEmail}`)

run('gcloud', ['services', 'enable', ...apis, '--project', projectId])

for (const role of projectRoles) {
  run('gcloud', [
    'projects',
    'add-iam-policy-binding',
    projectId,
    '--member',
    member,
    '--role',
    role,
    '--condition=None',
  ])
}

for (const role of billingRoles) {
  run('gcloud', [
    'billing',
    'accounts',
    'add-iam-policy-binding',
    billingAccount,
    '--member',
    member,
    '--role',
    role,
  ])
}

console.log('\ngcp-preview-billing-iam-bootstrap OK')
if (dryRun) {
  console.log('  Reexecute com --apply após gcloud auth login (owner).')
  console.log('  Depois: bump requestedAt em docs/infra/gcp-billing-provision-trigger.json')
}