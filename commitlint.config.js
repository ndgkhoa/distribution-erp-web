import { AREAS } from './tools/areas.ts'

const SCOPES = [...AREAS.filter((area) => area !== 'system'), 'kernel', 'data-table', 'deps', 'release']

export default {
  extends: ['@commitlint/config-conventional'],
  rules: {
    'header-max-length': [2, 'always', 72],
    'scope-enum': [2, 'always', SCOPES],
    'subject-full-stop': [2, 'never', '.'],
  },
}
