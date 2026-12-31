import type { StockDocumentType } from '#mock-api/generated/types.gen.ts'

export interface StockDocumentReference {
  readonly type: StockDocumentType
  readonly id: string
  readonly number: string
  readonly actorId: string
}

export interface StockMovementRecord {
  readonly id: number
  readonly at: string
  readonly warehouseId: string
  readonly productId: string
  readonly quantity: number
  readonly value: number
  readonly onHandAfter: number
  readonly documentType: StockDocumentType
  readonly documentId: string
  readonly documentNumber: string
  readonly actorId: string
  readonly isReversal: boolean
}
