import { defineConfigWithVueTs, vueTsConfigs } from '@vue/eslint-config-typescript'
import prettier from 'eslint-config-prettier'
import simpleImportSort from 'eslint-plugin-simple-import-sort'
import vue from 'eslint-plugin-vue'

import { architectureConfig } from './tools/eslint/architecture-config.js'
import { localRules } from './tools/eslint/local-rules.js'
import { typescriptConfig } from './tools/eslint/typescript-config.js'
import { vueConfig } from './tools/eslint/vue-config.js'

const VENDORED = ['src/shared/ui/**']
const GENERATED = ['**/generated/**', 'src/route-map.d.ts', 'public/mockServiceWorker.js']

export default defineConfigWithVueTs(
  { ignores: ['dist/**', 'coverage/**', 'playwright-report/**', 'test-results/**', ...GENERATED] },

  vue.configs['flat/recommended'],
  vueTsConfigs.strictTypeChecked,
  vueTsConfigs.stylisticTypeChecked,

  {
    name: 'format/all-code',
    plugins: { 'simple-import-sort': simpleImportSort, local: localRules },
    rules: {
      'local/no-comments': 'error',
      'simple-import-sort/imports': 'error',
      'simple-import-sort/exports': 'error',
      'arrow-body-style': ['error', 'as-needed'],
      curly: ['error', 'multi-line'],
      eqeqeq: 'error',
      'func-style': ['error', 'declaration'],
      'max-depth': ['error', 2],
      'max-lines': ['error', 200],
      'max-params': ['error', 3],
      complexity: ['error', 8],
      'no-console': 'error',
      'no-else-return': ['error', { allowElseIf: false }],
      'no-nested-ternary': 'error',
      'object-shorthand': 'error',
      'prefer-const': 'error',
      'prefer-template': 'error',
    },
  },

  ...typescriptConfig,

  ...vueConfig,

  ...architectureConfig,

  {
    name: 'exceptions/tests',
    files: ['**/*.test.ts', 'e2e/**/*.ts'],
    rules: { 'max-lines': 'off', 'boundaries/dependencies': 'off' },
  },

  {
    name: 'exceptions/command-line',
    files: ['tools/**', 'mock-api/server.ts', 'mock-api/http/problem.ts'],
    rules: { 'no-console': 'off' },
  },

  {
    name: 'exceptions/plain-javascript',
    files: ['**/*.js'],
    extends: [vueTsConfigs.disableTypeChecked],
  },

  {
    name: 'exceptions/vendored-shadcn',
    files: VENDORED,
    rules: {
      'local/no-comments': 'off',
      'local/script-setup-order': 'off',
      'no-restricted-imports': 'off',
      'simple-import-sort/imports': 'off',
      'simple-import-sort/exports': 'off',
      'vue/block-lang': 'off',
      'vue/define-emits-declaration': 'off',
      'vue/define-macros-order': 'off',
      'vue/multi-word-component-names': 'off',
      'vue/require-default-prop': 'off',
      '@typescript-eslint/consistent-type-definitions': 'off',
      '@typescript-eslint/naming-convention': 'off',
    },
  },

  prettier,

  {
    name: 'format/after-prettier',
    rules: { curly: ['error', 'multi-line'] },
  },
)
