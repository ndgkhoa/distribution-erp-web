import { describe, expect, it } from 'vitest'
import { z } from 'zod'

import { validateForm } from '@/shared/lib/validate-form'

const validate = validateForm(
  z.object({ name: z.string().min(1, 'required'), lines: z.array(z.object({ quantity: z.number() })) }),
)

describe('validateForm', () => {
  it('puts the problems of a line on the list the form knows', () => {
    const result = validate({ value: { name: '', lines: [{ quantity: 1 }, { quantity: Number.NaN }] } })

    expect(Object.keys(result?.fields ?? {})).toEqual(['name', 'lines'])
    expect(result?.fields.lines?.[0]?.path).toEqual(['lines', 1, 'quantity'])
  })

  it('has nothing to say about valid input', () => {
    expect(validate({ value: { name: 'A', lines: [] } })).toBeUndefined()
  })
})
