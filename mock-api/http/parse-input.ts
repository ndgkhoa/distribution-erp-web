import type { z } from 'zod'

import { ValidationError } from '#mock-api/http/problem.ts'

export function parseInput<Input>(input: unknown, schema: z.ZodType<Input>): Input {
  const result = schema.safeParse(input)
  if (result.success) return result.data
  throw new ValidationError(result.error.issues.map(({ path, code }) => ({ field: toFieldPath(path), code })))
}

function toFieldPath(path: readonly PropertyKey[]): string {
  return path.reduce<string>((field, key) => {
    if (typeof key === 'number') return `${field}[${key}]`
    return field ? `${field}.${String(key)}` : String(key)
  }, '')
}
