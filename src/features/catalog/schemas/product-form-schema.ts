import { z } from 'zod'

import type { CreateProductRequest, Product } from '@/shared/api/generated/types.gen'
import { zCreateProductRequest, zProductImage } from '@/shared/api/generated/zod.gen'

const SMALLEST_FACTOR = 2

interface UnitChoice {
  readonly base_unit_id: string
  readonly conversions: readonly { readonly unit_id: string }[]
}

const zConversion = z.object({ unit_id: z.string(), factor: z.number().or(z.nan()) })

export const zProductForm = zCreateProductRequest
  .omit({ image_id: true })
  .extend({
    barcode: z.string().regex(/^(?:\d{8,14})?$/),
    conversions: z.array(zConversion).refine((conversions) => conversions.every(isComplete), {
      error: 'conversion_incomplete',
    }),
    image: zProductImage.nullable(),
  })
  .refine(hasDistinctUnits, { error: 'unit_repeated', path: ['conversions'] })

export type ProductFormValues = z.input<typeof zProductForm>

const EMPTY_FORM: ProductFormValues = {
  sku: '',
  barcode: '',
  name: '',
  category_id: '',
  base_unit_id: '',
  conversions: [],
  vat_category_id: '',
  sale_price: Number.NaN,
  purchase_price: Number.NaN,
  reorder_point: 0,
  image: null,
}

export function toFormValues(product: Product | undefined): ProductFormValues {
  if (!product) return EMPTY_FORM
  return {
    sku: product.sku,
    barcode: product.barcode ?? '',
    name: product.name,
    category_id: product.category.id,
    base_unit_id: product.base_unit.id,
    conversions: product.conversions.map(({ unit, factor }) => ({ unit_id: unit.id, factor })),
    vat_category_id: product.vat_category.id,
    sale_price: product.sale_price,
    purchase_price: product.purchase_price ?? Number.NaN,
    reorder_point: product.reorder_point,
    image: product.image,
  }
}

export function toProductRequest({ image, barcode, ...values }: ProductFormValues): CreateProductRequest {
  return { ...values, barcode: barcode === '' ? null : barcode, image_id: image?.id ?? null }
}

function isComplete({ unit_id, factor }: z.input<typeof zConversion>): boolean {
  return unit_id !== '' && factor >= SMALLEST_FACTOR
}

function hasDistinctUnits({ base_unit_id, conversions }: UnitChoice): boolean {
  const unitIds = [base_unit_id, ...conversions.map(({ unit_id }) => unit_id)]
  return new Set(unitIds).size === unitIds.length
}
