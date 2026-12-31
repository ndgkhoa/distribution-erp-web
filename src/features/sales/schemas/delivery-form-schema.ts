import { z } from 'zod'

import type { Delivery, SalesOrder, UpdateDeliveryRequest } from '@/shared/api/generated/types.gen'
import { zStockProduct } from '@/shared/api/generated/zod.gen'
import { isBlank, isQuantity, toQuantity } from '@/shared/lib/quantity-text'

const zLine = z
  .object({
    product: zStockProduct,
    open: z.number(),
    quantity: z.string().refine((text) => isBlank(text) || isQuantity(text), 'invalid'),
  })
  .refine((line) => toQuantity(line.quantity) <= line.open, { error: 'over_open' })

export const zDeliveryForm = z.object({
  recipient: z.string().max(100),
  note: z.string().max(500),
  lines: z.array(zLine).refine((lines) => lines.some(({ quantity }) => toQuantity(quantity) > 0), {
    error: 'goods_required',
  }),
})

export type DeliveryFormValues = z.input<typeof zDeliveryForm>
export type DeliveryFormLine = DeliveryFormValues['lines'][number]

export function toDeliveryFormValues(order: SalesOrder, delivery: Delivery | undefined): DeliveryFormValues {
  const written = new Map(delivery?.lines.map((line) => [line.product.id, line.quantity]))
  return {
    recipient: delivery?.recipient ?? '',
    note: delivery?.note ?? '',
    lines: order.lines
      .filter(({ open }) => open > 0)
      .map(({ product, open }) => ({
        product,
        open,
        quantity: String(delivery ? (written.get(product.id) ?? 0) : open),
      })),
  }
}

export function toDeliveryContent({
  recipient,
  note,
  lines,
}: DeliveryFormValues): Omit<UpdateDeliveryRequest, 'version'> {
  return {
    recipient: isBlank(recipient) ? null : recipient.trim(),
    note: isBlank(note) ? null : note.trim(),
    lines: lines
      .filter(({ quantity }) => toQuantity(quantity) > 0)
      .map(({ product, quantity }) => ({ product_id: product.id, quantity: toQuantity(quantity) })),
  }
}
