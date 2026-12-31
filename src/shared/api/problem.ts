import type { Problem } from '@/shared/api/generated/types.gen'
import { zProblem } from '@/shared/api/generated/zod.gen'

export function readProblem(error: unknown): Problem | undefined {
  return zProblem.safeParse(error).data
}
