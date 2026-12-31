import type { z } from 'zod'

import { ValidationError } from '#mock-api/http/problem.ts'

export async function readBody<Body>(request: Request, schema: z.ZodType<Body>): Promise<Body> {
  const result = schema.safeParse(await readJson(request))
  if (result.success) return result.data
  throw new ValidationError(result.error.issues.map(({ path, code }) => ({ field: toFieldPath(path), code })))
}

async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json()
  } catch {
    throw new ValidationError([{ field: '', code: 'invalid_json' }])
  }
}

function toFieldPath(path: readonly PropertyKey[]): string {
  return path.reduce<string>((field, key) => {
    if (typeof key === 'number') return `${field}[${key}]`
    return field ? `${field}.${String(key)}` : String(key)
  }, '')
}
