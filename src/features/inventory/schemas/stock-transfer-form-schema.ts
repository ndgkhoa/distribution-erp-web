import { z } from 'zod'

import type { StockProduct, StockTransfer, StockTransferRequest } from '@/shared/api/generated/types.gen'
import { zStockProduct } from '@/shared/api/generated/zod.gen'
import { isBlank, isQuantity, toQuantity } from '@/shared/lib/quantity-text'

const zLine = z.object({
  product: zStockProduct,
  available: z.number(),
  quantity: z.string().refine((text) => isQuantity(text) && toQuantity(text) > 0, 'invalid'),
})

export const zStockTransferForm = z
  .object({
    from_warehouse_id: z.string().min(1),
    to_warehouse_id: z.string().min(1),
    note: z.string().max(500),
    lines: z.array(zLine).refine((lines) => lines.length > 0, { error: 'lines_required' }),
  })
  .refine(({ from_warehouse_id, to_warehouse_id }) => from_warehouse_id !== to_warehouse_id, {
    error: 'same_warehouse',
    path: ['to_warehouse_id'],
  })

export type StockTransferFormValues = z.input<typeof zStockTransferForm>
export type StockTransferFormLine = StockTransferFormValues['lines'][number]

export function toTransferFormValues(
  transfer: StockTransfer | undefined,
  ownWarehouseId: string,
): StockTransferFormValues {
  if (!transfer) return { from_warehouse_id: ownWarehouseId, to_warehouse_id: '', note: '', lines: [] }
  return {
    from_warehouse_id: transfer.from_warehouse.id,
    to_warehouse_id: transfer.to_warehouse.id,
    note: transfer.note ?? '',
    lines: transfer.lines.map(({ product, available = 0, quantity }) => ({
      product,
      available,
      quantity: String(quantity),
    })),
  }
}

export function toTransferRequest({
  note,
  lines,
  ...warehouses
}: StockTransferFormValues): StockTransferRequest {
  return {
    ...warehouses,
    note: isBlank(note) ? null : note.trim(),
    lines: lines.map(({ product, quantity }) => ({
      product_id: product.id,
      quantity: toQuantity(quantity),
    })),
  }
}

export function addLine(
  lines: readonly StockTransferFormLine[],
  product: StockProduct,
  available: number,
): StockTransferFormLine[] {
  const isListed = lines.some((line) => line.product.id === product.id)
  return isListed ? [...lines] : [...lines, { product, available, quantity: '' }]
}

export function isOverAvailable({ quantity, available }: StockTransferFormLine): boolean {
  return isQuantity(quantity) && toQuantity(quantity) > available
}
