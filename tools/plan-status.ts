import { globSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, dirname, join } from 'node:path'

const PHASE_FILES = 'plans/*/phase-*.md'
const STATUS_LINE = /^\*\*Status:\*\*.*$/m
const isFixing = process.argv.includes('--fix')

function describeProgress(text: string): string {
  const done = text.match(/^- \[x\] /gm)?.length ?? 0
  const total = done + (text.match(/^- \[ \] /gm)?.length ?? 0)
  if (done === total) return `Done (${done}/${total})`
  return done === 0 ? `Not started (0/${total})` : `In progress (${done}/${total})`
}

function replaceTableStatus(plan: string, phaseFile: string, status: string): string {
  return plan
    .split('\n')
    .map((line) => (line.includes(`](${phaseFile})`) ? line.replace(/\|[^|]*\|$/, `| ${status} |`) : line))
    .join('\n')
}

function expectText(path: string, expected: string): boolean {
  if (readFileSync(path, 'utf8') === expected) return true
  if (isFixing) writeFileSync(path, expected)
  else console.error(`${path}: the status does not match the ticked items`)
  return isFixing
}

const results = globSync(PHASE_FILES).map((path) => {
  const text = readFileSync(path, 'utf8')
  const status = describeProgress(text)
  const planPath = join(dirname(path), 'plan.md')
  const plan = replaceTableStatus(readFileSync(planPath, 'utf8'), basename(path), status)
  return [expectText(path, text.replace(STATUS_LINE, `**Status:** ${status}`)), expectText(planPath, plan)]
})

if (results.flat().includes(false)) {
  console.error('\nRun "bun run plan" to write the status from the ticked items.')
  process.exitCode = 1
}
