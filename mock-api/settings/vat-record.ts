export interface VatCategoryRecord {
  readonly id: string
  readonly name: string
}

export interface VatRateRecord {
  readonly id: string
  readonly categoryId: string
  readonly percent: number
  readonly validFrom: string
  readonly validTo: string | null
}
