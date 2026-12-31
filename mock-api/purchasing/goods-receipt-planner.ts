import { DomainError } from '#kernel/domain-error.ts'
import { toOptionalText } from '#kernel/optional-text.ts'
import type { UpdateGoodsReceiptRequest } from '#mock-api/generated/types.gen.ts'
import type { GoodsReceiptContent } from '#mock-api/purchasing/goods-receipt.ts'
import type { PurchaseOrder } from '#mock-api/purchasing/purchase-order.ts'
import { openQty } from '#mock-api/purchasing/purchase-order-lines.ts'

export function planReceipt(
  order: PurchaseOrder,
  request: Omit<UpdateGoodsReceiptRequest, 'version'>,
): GoodsReceiptContent {
  const content = {
    deliveryNote: toOptionalText(request.delivery_note),
    note: toOptionalText(request.note),
    lines: request.lines.map(({ product_id, accepted, rejected }) => ({
      productId: product_id,
      acceptedQty: accepted,
      rejectedQty: rejected,
    })),
  }
  requireOpen(order, content.lines)
  return content
}

export function requireOpen(order: PurchaseOrder, lines: GoodsReceiptContent['lines']): void {
  const { status, lines: orderLines } = order.toProps()
  if (status !== 'approved') throw new DomainError('invalid_state', { from: status })
  const open = new Map(orderLines.map((line) => [line.productId, openQty(line)]))
  for (const { productId, acceptedQty, rejectedQty } of lines) {
    const openQuantity = open.get(productId)
    if (openQuantity === undefined) throw new DomainError('line_not_found', { product_id: productId })
    if (acceptedQty + rejectedQty > openQuantity) {
      throw new DomainError('over_receipt', { product_id: productId, open: openQuantity })
    }
  }
}
