import type { z } from 'zod'

type Issue = z.core.$ZodIssue
type FormValidator<Values> = (form: {
  value: Values
}) => { fields: Record<string, readonly Issue[]> } | undefined

export function validateForm<Values>(schema: z.ZodType<unknown, Values>): FormValidator<Values> {
  return ({ value }) => {
    const { error } = schema.safeParse(value)
    if (!error) return undefined
    const fields: Record<string, readonly Issue[]> = {}
    for (const issue of error.issues) {
      const name = String(issue.path[0])
      fields[name] = [...(fields[name] ?? []), issue]
    }
    return { fields }
  }
}
