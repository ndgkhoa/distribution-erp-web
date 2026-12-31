import type { z } from 'zod'

import { parseInput } from '#mock-api/http/parse-input.ts'
import { ValidationError } from '#mock-api/http/problem.ts'

export async function readBody<Body>(request: Request, schema: z.ZodType<Body>): Promise<Body> {
  return parseInput(await readJson(request), schema)
}

async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json()
  } catch {
    throw new ValidationError([{ field: '', code: 'invalid_json' }])
  }
}
