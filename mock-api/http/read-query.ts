import type { z } from 'zod'

import { parseInput } from '#mock-api/http/parse-input.ts'

const INTEGER_PARAMETERS: readonly string[] = ['page', 'page_size']

export function readQuery<Query>(request: Request, schema: z.ZodType<Query>): Query {
  const parameters = [...new URL(request.url).searchParams].map(([name, value]) => [
    name,
    INTEGER_PARAMETERS.includes(name) ? Number(value) : value,
  ])
  return parseInput(Object.fromEntries(parameters), schema)
}
