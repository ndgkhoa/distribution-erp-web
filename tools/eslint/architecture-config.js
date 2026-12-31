import boundaries from 'eslint-plugin-boundaries'

export const architectureConfig = [
  {
    name: 'architecture/layers',
    files: ['src/**/*.{ts,vue}', 'kernel/**/*.ts', 'mock-api/**/*.ts'],
    plugins: { boundaries },
    settings: {
      'boundaries/include': ['src/**/*', 'kernel/**/*', 'mock-api/**/*'],
      'boundaries/elements': [
        { type: 'kernel', pattern: 'kernel' },
        { type: 'mock-api', pattern: 'mock-api' },
        { type: 'shared', pattern: 'src/shared' },
        { type: 'feature', pattern: 'src/features/*', capture: ['area'] },
        { type: 'page', pattern: 'src/pages' },
        { type: 'app', pattern: 'src/app' },
      ],
      'import/resolver': { typescript: { project: './tsconfig.app.json' } },
    },
    rules: {
      'boundaries/dependencies': [
        'error',
        {
          default: 'disallow',
          policies: [
            { from: { element: { type: 'kernel' } }, allow: { to: { element: { type: 'kernel' } } } },
            {
              from: { element: { type: 'mock-api' } },
              allow: { to: { element: { type: ['kernel', 'mock-api'] } } },
            },
            {
              from: { element: { type: 'shared' } },
              allow: { to: { element: { type: ['kernel', 'shared'] } } },
            },
            {
              from: { element: { type: 'feature' } },
              allow: {
                to: [
                  { element: { type: ['kernel', 'shared'] } },
                  { element: { type: 'feature', captured: { area: '{{ from.element.captured.area }}' } } },
                ],
              },
            },
            {
              from: { element: { type: 'page' } },
              allow: { to: { element: { type: ['feature', 'shared', 'kernel'] } } },
            },
            {
              from: { element: { type: 'app' } },
              allow: {
                to: { element: { type: ['app', 'page', 'feature', 'shared', 'kernel', 'mock-api'] } },
              },
            },
          ],
        },
      ],
    },
  },
  {
    name: 'architecture/libraries',
    files: ['src/**/*.{ts,vue}', 'kernel/**/*.ts', 'mock-api/**/*.ts'],
    rules: {
      'no-restricted-globals': ['error', { name: 'fetch', message: 'Use the generated API client.' }],
      'no-restricted-imports': [
        'error',
        {
          paths: [
            { name: 'axios', message: 'Use the generated API client.' },
            {
              name: 'msw',
              allowImportNames: ['getResponse'],
              message: "Import from 'msw/http', 'msw/browser' or 'msw/node'.",
            },
          ],
          patterns: [{ group: ['./*', '../*'], message: "Use '@/', '#kernel/' or '#mock-api/'." }],
        },
      ],
    },
  },
]
