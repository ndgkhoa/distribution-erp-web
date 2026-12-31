import { describe, expect, it } from 'vitest'

import { toFormValues, toProductRequest, zProductForm } from '@/features/catalog/schemas/product-form-schema'

const VALID = {
  ...toFormValues(undefined),
  sku: 'DU-100',
  name: 'Nước dừa',
  category_id: 'drinks',
  base_unit_id: 'can',
  vat_category_id: 'standard',
  sale_price: 12_000,
  purchase_price: 9000,
}

function issuesOf(changes: object): { path: PropertyKey[]; message: string }[] {
  const { error } = zProductForm.safeParse({ ...VALID, ...changes })
  return error?.issues.map(({ path, message }) => ({ path, message })) ?? []
}

describe('product form', () => {
  it('accepts a product without barcode, larger units or image', () => {
    expect(issuesOf({})).toEqual([])
    expect(toProductRequest(VALID)).toMatchObject({ barcode: null, image_id: null, conversions: [] })
  })

  it.each([
    { conversions: [{ unit_id: '', factor: 24 }], message: 'conversion_incomplete' },
    { conversions: [{ unit_id: 'carton', factor: Number.NaN }], message: 'conversion_incomplete' },
    { conversions: [{ unit_id: 'carton', factor: 1 }], message: 'conversion_incomplete' },
    { conversions: [{ unit_id: 'can', factor: 24 }], message: 'unit_repeated' },
  ])('refuses $conversions', ({ conversions, message }) => {
    expect(issuesOf({ conversions })).toEqual([{ path: ['conversions'], message }])
  })

  it('refuses prices that were left empty', () => {
    expect(issuesOf({ sale_price: Number.NaN }).map(({ path }) => path)).toEqual([['sale_price']])
  })
})
