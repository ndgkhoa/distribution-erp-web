import { DomainError } from '#kernel/domain-error.ts'
import { toOptionalText } from '#kernel/optional-text.ts'
import { openQty } from '#mock-api/documents/order-lines.ts'
import type { UpdateDeliveryRequest } from '#mock-api/generated/types.gen.ts'
import type { DeliveryContent } from '#mock-api/sales/delivery.ts'
import type { SalesOrder } from '#mock-api/sales/sales-order.ts'

export function planDelivery(
  order: SalesOrder,
  request: Omit<UpdateDeliveryRequest, 'version'>,
): DeliveryContent {
  const content = {
    recipient: toOptionalText(request.recipient),
    note: toOptionalText(request.note),
    lines: request.lines.map(({ product_id, quantity }) => ({ productId: product_id, quantity })),
  }
  requireOpen(order, content.lines)
  return content
}

export function requireOpen(order: SalesOrder, lines: DeliveryContent['lines']): void {
  const { status, lines: orderLines } = order.toProps()
  if (status !== 'confirmed') throw new DomainError('invalid_state', { from: status })
  const open = new Map(orderLines.map((line) => [line.productId, openQty(line)]))
  for (const { productId, quantity } of lines) {
    const openQuantity = open.get(productId)
    if (openQuantity === undefined) throw new DomainError('line_not_found', { product_id: productId })
    if (quantity > openQuantity) {
      throw new DomainError('over_delivery', { product_id: productId, open: openQuantity })
    }
  }
}
