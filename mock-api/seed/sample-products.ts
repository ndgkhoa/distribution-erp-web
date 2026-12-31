import { z } from 'zod'

import type { ProductImageRecord, ProductRecord } from '#mock-api/catalog/product-record.ts'
import { drawProduct, PRODUCT_SHAPES } from '#mock-api/seed/sample-product-images.ts'
import rows from '#mock-api/seed/sample-products.json' with { type: 'json' }

const zSampleProduct = z.object({
  sku: z.string(),
  barcode: z.string(),
  name: z.string(),
  category: z.string(),
  baseUnit: z.string(),
  conversions: z.array(z.object({ unit: z.string(), factor: z.int() })),
  vatCategory: z.string(),
  purchasePrice: z.int(),
  salePrice: z.int(),
  reorderPoint: z.int(),
  drawing: z.object({ shape: z.enum(PRODUCT_SHAPES), color: z.string() }).nullable(),
  isSelling: z.boolean(),
})

const PRODUCTS = z.array(zSampleProduct).parse(rows)

export const SAMPLE_PRODUCTS: readonly ProductRecord[] = PRODUCTS.map((product) => ({
  id: toProductId(product.sku),
  sku: product.sku,
  barcode: product.barcode,
  name: product.name,
  categoryId: product.category,
  baseUnitId: product.baseUnit,
  conversions: product.conversions.map(({ unit, factor }) => ({ unitId: unit, factor })),
  vatCategoryId: product.vatCategory,
  salePrice: product.salePrice,
  purchasePrice: product.purchasePrice,
  reorderPoint: product.reorderPoint,
  imageId: product.drawing ? toImageId(product.sku) : null,
  isSelling: product.isSelling,
}))

export const SAMPLE_PRODUCT_IMAGES: readonly ProductImageRecord[] = PRODUCTS.flatMap(({ sku, drawing }) =>
  drawing ? [drawProduct(toImageId(sku), drawing.shape, drawing.color)] : [],
)

function toProductId(sku: string): string {
  return `product-${sku.toLowerCase()}`
}

function toImageId(sku: string): string {
  return `image-${sku.toLowerCase()}`
}
