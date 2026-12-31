import { describe, expect, it } from 'vitest'

import { toSearchText } from '#kernel/search-text.ts'

describe('toSearchText', () => {
  it.each([
    { text: 'Đỗ Văn Nam', expected: 'do van nam' },
    { text: '  Nước MẮM ', expected: 'nuoc mam' },
    { text: 'SKU-001', expected: 'sku-001' },
  ])('turns "$text" into "$expected"', ({ text, expected }) => {
    expect(toSearchText(text)).toBe(expected)
  })
})
