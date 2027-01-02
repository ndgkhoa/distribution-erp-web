import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'

import { AREAS } from './areas.ts'

const NAME = '[a-z0-9]+(?:-[a-z0-9]+)*'
const COMPOUND = '[a-z0-9]+(?:-[a-z0-9]+)+'
const AREA = `(?:${AREAS.join('|')})`
const TEST = '(?:\\.test)?'
const ROUTE_SEGMENT = `(?:${NAME}|\\[${NAME}\\])`

const GOVERNED = /^(src|kernel|mock-api|bruno|e2e|tools)\//
const VAGUE_NAME = /(^|[-/])(utils?|helpers?|common|misc|manager|stuff)([-./]|$)/

const ALLOWED_PATHS = [
  'src/env\\.d\\.ts',
  'src/route-map\\.d\\.ts',
  `src/app/${NAME}${TEST}\\.(?:ts|vue)`,
  'src/shared/i18n/i18n\\.ts',
  'src/shared/i18n/locales/(?:vi|en)\\.ts',
  `src/shared/i18n/locales/(?:vi|en)/${NAME}\\.ts`,
  `src/pages/(?:${ROUTE_SEGMENT}/)*(?:${ROUTE_SEGMENT}|\\[\\.\\.\\.path\\])\\.vue`,
  `src/features/${AREA}/components/${COMPOUND}(?:\\.vue|\\.test\\.ts)`,
  `src/features/${AREA}/composables/use-${NAME}${TEST}\\.ts`,
  `src/features/${AREA}/columns/${NAME}-columns\\.ts`,
  `src/features/${AREA}/schemas/${NAME}-schema${TEST}\\.ts`,
  'src/shared/api/generated/.+',
  `src/shared/api/${NAME}${TEST}\\.ts`,
  `src/shared/components/${COMPOUND}(?:\\.vue|\\.test\\.ts)`,
  `src/shared/components/(${COMPOUND})/\\1(?:-${NAME})?(?:\\.vue|\\.test\\.ts)`,
  `src/shared/composables/use-${NAME}${TEST}\\.ts`,
  `src/shared/lib/${NAME}${TEST}\\.ts`,
  'src/shared/styles/theme\\.css',
  'src/shared/ui/.+',
  `kernel/${NAME}${TEST}\\.ts`,
  'mock-api/(?:browser|server|handlers|database)\\.ts',
  'mock-api/generated/.+',
  `mock-api/(?:http|documents|testing)/${NAME}${TEST}\\.ts`,
  `mock-api/seed/${NAME}\\.(?:ts|json)`,
  `mock-api/${AREA}/${NAME}${TEST}\\.ts`,
  'bruno/opencollection\\.yml',
  `bruno/environments/${NAME}\\.yml`,
  `bruno/${AREA}/(?:folder|[a-z]+(?: [a-z0-9]+)+)\\.yml`,
  `e2e/${NAME}\\.spec\\.ts`,
  'tools/(?:areas|check-structure|plan-status|read-security-headers)\\.ts',
  'tools/eslint/(?:local-rules(?:\\.test)?|(?:typescript|vue|architecture)-config)\\.js',
].map((pattern) => new RegExp(`^${pattern}$`))

function listFiles(): string[] {
  const output = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', '-z'], {
    encoding: 'utf8',
  })
  return output.split('\0').filter((path) => GOVERNED.test(path) && existsSync(path))
}

function isVendored(path: string): boolean {
  return path.startsWith('src/shared/ui/') || path.includes('/generated/')
}

function findProblem(path: string): string | undefined {
  if (!ALLOWED_PATHS.some((pattern) => pattern.test(path))) {
    return 'does not match any allowed location or name'
  }
  if (!isVendored(path) && VAGUE_NAME.test(path)) return 'has a vague name; say what it is'
  return undefined
}

const files = listFiles()
const problems = files.flatMap((path) => {
  const problem = findProblem(path)
  return problem ? [`${path}: ${problem}`] : []
})

if (problems.length > 0) {
  console.error(problems.join('\n'))
  console.error('\nSee "Where a file goes" in docs/code-standards.md.')
  process.exitCode = 1
} else {
  console.log(`${files.length} files are where they belong.`)
}
