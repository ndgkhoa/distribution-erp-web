import { describe, expect, it } from 'vitest'

import { useIdempotencyKey } from '@/shared/composables/use-idempotency-key'

describe('useIdempotencyKey', () => {
  it('keeps the key while the same request is repeated', () => {
    const { keyFor } = useIdempotencyKey()
    const first = keyFor({ version: 1 })

    expect(keyFor({ version: 1 })).toBe(first)
    expect(keyFor({ version: 2 })).not.toBe(first)
  })
})
