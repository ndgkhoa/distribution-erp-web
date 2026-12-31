import { defineConfig } from '@hey-api/openapi-ts'

const input = './api/openapi.yaml'

export default defineConfig([
  {
    input,
    output: './src/shared/api/generated',
    plugins: ['@hey-api/client-fetch', '@tanstack/vue-query', 'zod'],
  },
  { input, output: './mock-api/generated', plugins: ['@hey-api/typescript', 'zod'] },
])
