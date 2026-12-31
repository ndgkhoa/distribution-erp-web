import { z } from 'zod'

import type { GoodsReceipt, PurchaseOrder, UpdateGoodsReceiptRequest } from '@/shared/api/generated/types.gen'
import { zStockProduct } from '@/shared/api/generated/zod.gen'
import { isBlank, isQuantity, toQuantity } from '@/shared/lib/quantity-text'

interface CountTexts {
  readonly accepted: string
  readonly rejected: string
}

const zCount = z.string().refine((text) => isBlank(text) || isQuantity(text), 'invalid')

const zLine = z
  .object({ product: zStockProduct, open: z.number(), accepted: zCount, rejected: zCount })
  .refine((line) => arrivedOf(line) <= line.open, { error: 'over_open' })

export const zGoodsReceiptForm = z.object({
  delivery_note: z.string().max(50),
  note: z.string().max(500),
  lines: z.array(zLine).refine((lines) => lines.some((line) => arrivedOf(line) > 0), {
    error: 'goods_required',
  }),
})

export type GoodsReceiptFormValues = z.input<typeof zGoodsReceiptForm>
export type GoodsReceiptFormLine = GoodsReceiptFormValues['lines'][number]

export function toReceiptFormValues(
  order: PurchaseOrder,
  receipt: GoodsReceipt | undefined,
): GoodsReceiptFormValues {
  const counted = new Map(receipt?.lines.map((line) => [line.product.id, line]))
  return {
    delivery_note: receipt?.delivery_note ?? '',
    note: receipt?.note ?? '',
    lines: order.lines
      .filter(({ open }) => open > 0)
      .map(({ product, open }) => {
        const { accepted, rejected } = counted.get(product.id) ?? {
          accepted: receipt ? 0 : open,
          rejected: 0,
        }
        return { product, open, accepted: String(accepted), rejected: String(rejected) }
      }),
  }
}

export function toReceiptContent({
  delivery_note,
  note,
  lines,
}: GoodsReceiptFormValues): Omit<UpdateGoodsReceiptRequest, 'version'> {
  return {
    delivery_note: isBlank(delivery_note) ? null : delivery_note.trim(),
    note: isBlank(note) ? null : note.trim(),
    lines: lines
      .filter((line) => arrivedOf(line) > 0)
      .map(({ product, accepted, rejected }) => ({
        product_id: product.id,
        accepted: toQuantity(accepted),
        rejected: toQuantity(rejected),
      })),
  }
}

function arrivedOf({ accepted, rejected }: CountTexts): number {
  return toQuantity(accepted) + toQuantity(rejected)
}
