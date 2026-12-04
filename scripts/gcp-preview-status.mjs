/**
 * Inventário ao vivo do Preview GCP (markdown no stdout).
 * Uso: npm run status:preview:gcp [-- --dry-run]
 */
import { writeFileSync } from 'fs'
import {
  previewContext,
  ensureGcloud,
  collectInventory,
  formatInventoryMarkdown,
} from './gcp-preview-lib.mjs'

const args = process.argv.slice(2)
const dryRun = args.includes('--dry-run')
const outArg = args.find((a) => a.startsWith('--out='))?.slice('--out='.length)
  ?? (args.includes('--out') ? args[args.indexOf('--out') + 1] : null)

const ctx = previewContext()
ensureGcloud(dryRun)

console.log('gcp-preview-status')
console.log(`  project=${ctx.projectId} region=${ctx.region}`)

const inv = await collectInventory(ctx, dryRun)
const md = [
  '# GCP Preview — inventário',
  '',
  formatInventoryMarkdown(inv, 'Estado atual'),
].join('\n')

console.log('\n' + md)

if (outArg) {
  writeFileSync(outArg, md, 'utf8')
  console.log(`\nGravado: ${outArg}`)
}