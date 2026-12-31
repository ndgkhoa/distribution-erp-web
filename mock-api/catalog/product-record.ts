export interface ProductRecord {
  readonly id: string
  readonly sku: string
  readonly barcode: string | null
  readonly name: string
  readonly categoryId: string
  readonly baseUnitId: string
  readonly conversions: readonly { readonly unitId: string; readonly factor: number }[]
  readonly vatCategoryId: string
  readonly salePrice: number
  readonly purchasePrice: number
  readonly reorderPoint: number
  readonly imageId: string | null
  readonly isSelling: boolean
}

export interface ProductImageRecord {
  readonly id: string
  readonly mediaType: string
  readonly content: ArrayBuffer
}
