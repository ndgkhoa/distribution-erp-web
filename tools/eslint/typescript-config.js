export const typescriptConfig = [
  {
    name: 'format/typescript',
    files: ['**/*.ts', '**/*.vue'],
    rules: {
      '@typescript-eslint/array-type': ['error', { default: 'array' }],
      '@typescript-eslint/consistent-type-assertions': ['error', { assertionStyle: 'never' }],
      '@typescript-eslint/consistent-type-definitions': ['error', 'interface'],
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/explicit-member-accessibility': ['error', { accessibility: 'no-public' }],
      '@typescript-eslint/explicit-module-boundary-types': 'error',
      '@typescript-eslint/member-ordering': [
        'error',
        {
          default: [
            'public-static-field',
            'private-static-field',
            'public-instance-field',
            'private-instance-field',
            'constructor',
            'public-static-method',
            'get',
            'public-instance-method',
            'private-instance-method',
          ],
        },
      ],
      '@typescript-eslint/naming-convention': [
        'error',
        { selector: 'typeLike', format: ['PascalCase'] },
        { selector: 'function', format: ['camelCase'] },
        { selector: 'variable', modifiers: ['destructured'], format: null },
        { selector: 'variable', modifiers: ['global', 'const', 'destructured'], format: null },
        { selector: 'variable', modifiers: ['global', 'const'], format: ['camelCase', 'UPPER_CASE'] },
        { selector: 'variable', format: ['camelCase'] },
        { selector: 'classMethod', format: ['camelCase'] },
      ],
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
      'no-restricted-syntax': [
        'error',
        { selector: 'TSEnumDeclaration', message: 'Use a union of string literals.' },
        { selector: 'PropertyDefinition[accessibility="protected"]', message: 'Prefer composition.' },
        {
          selector: 'MethodDefinition[kind="set"]',
          message: 'Use a method named after the business action.',
        },
        {
          selector: 'ClassDeclaration[superClass]:not([superClass.name="Error"])',
          message: 'Prefer composition; only Error may be extended.',
        },
      ],
    },
  },
  {
    name: 'format/named-exports',
    files: ['src/**/*.ts', 'kernel/**/*.ts', 'mock-api/**/*.ts', 'e2e/**/*.ts'],
    rules: {
      'no-restricted-exports': ['error', { restrictDefaultExports: { direct: true, named: true } }],
    },
  },
]
