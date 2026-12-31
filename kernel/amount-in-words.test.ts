import { describe, expect, it } from 'vitest'

import { toAmountInWords } from '#kernel/amount-in-words.ts'

describe('toAmountInWords', () => {
  it.each([
    [0, 'Không đồng'],
    [10, 'Mười đồng'],
    [15, 'Mười lăm đồng'],
    [105, 'Một trăm lẻ năm đồng'],
    [272_832, 'Hai trăm bảy mươi hai nghìn tám trăm ba mươi hai đồng'],
    [1_000_005, 'Một triệu không trăm lẻ năm đồng'],
    [21_015_111, 'Hai mươi mốt triệu không trăm mười lăm nghìn một trăm mười một đồng'],
    [5_000_000_000, 'Năm tỷ đồng'],
    [1_002_000_000_000, 'Một nghìn không trăm lẻ hai tỷ đồng'],
  ])('writes %d', (amount, words) => {
    expect(toAmountInWords(amount)).toBe(words)
  })

  it('refuses what is no amount in dong', () => {
    expect(() => toAmountInWords(1.5)).toThrow(RangeError)
    expect(() => toAmountInWords(-1)).toThrow(RangeError)
  })
})
