import type { z } from 'zod'

import type { Clock } from '#kernel/clock.ts'
import { DomainError } from '#kernel/domain-error.ts'
import { toLocalDate } from '#kernel/local-date.ts'
import { toSearchText } from '#kernel/search-text.ts'
import type { Database } from '#mock-api/database.ts'
import type { HistoryChange } from '#mock-api/documents/document-history.ts'
import { DocumentHistory } from '#mock-api/documents/document-history.ts'
import type { DocumentCommand } from '#mock-api/documents/document-version.ts'
import { assertCurrentVersion } from '#mock-api/documents/document-version.ts'
import { loadVatPercents } from '#mock-api/documents/order-line-planner.ts'
import type {
  PurchaseOrder as PurchaseOrderResponse,
  PurchaseOrderAction,
  PurchaseOrderPage,
  PurchaseOrderRequest,
} from '#mock-api/generated/types.gen.ts'
import type { zListPurchaseOrdersQuery } from '#mock-api/generated/zod.gen.ts'
import type { Actor } from '#mock-api/identity/actor.ts'
import type { PurchaseOrder } from '#mock-api/purchasing/purchase-order.ts'
import { planOrder } from '#mock-api/purchasing/purchase-order-planner.ts'
import { canSeeOrder, requireOrderAction } from '#mock-api/purchasing/purchase-order-policy.ts'
import { PurchaseOrderRepository } from '#mock-api/purchasing/purchase-order-repository.ts'
import { PurchaseOrderView } from '#mock-api/purchasing/purchase-order-view.ts'
import { CompanySettingsService } from '#mock-api/settings/company-settings-service.ts'

type OrderQuery = z.output<typeof zListPurchaseOrdersQuery>

interface OrderStep {
  readonly action: PurchaseOrderAction
  readonly perform: (order: PurchaseOrder) => HistoryChange[] | Promise<HistoryChange[]>
}

export class PurchaseOrderService {
  private readonly database: Database
  private readonly orders: PurchaseOrderRepository
  private readonly history: DocumentHistory
  private readonly clock: Clock

  constructor(database: Database, clock: Clock) {
    this.database = database
    this.clock = clock
    this.orders = new PurchaseOrderRepository(database)
    this.history = new DocumentHistory(database, clock)
  }

  async list(actor: Actor, query: OrderQuery): Promise<PurchaseOrderPage> {
    actor.requirePermission('purchase.read')
    const view = await PurchaseOrderView.load(this.database, actor)
    const matches = (await this.orders.listLatestFirst()).filter(
      (order) => canSeeOrder(actor, order) && isMatch(order, query, view.nameOf(order.toProps().supplierId)),
    )
    const start = (query.page - 1) * query.page_size
    return {
      items: matches.slice(start, start + query.page_size).map((order) => view.toSummary(order)),
      total: matches.length,
    }
  }

  async get(actor: Actor, id: string): Promise<PurchaseOrderResponse> {
    const order = await this.load(actor, id)
    const view = await PurchaseOrderView.load(this.database, actor)
    return view.toDetails(order, await this.history.list(id))
  }

  async edit(
    actor: Actor,
    command: DocumentCommand,
    body: PurchaseOrderRequest,
  ): Promise<PurchaseOrderResponse> {
    return this.take(actor, command, {
      action: 'edit',
      perform: async (order) =>
        order.edit(await planOrder(this.database, body, toLocalDate(this.clock())), actor.userId),
    })
  }

  async submit(actor: Actor, command: DocumentCommand): Promise<PurchaseOrderResponse> {
    return this.take(actor, command, {
      action: 'submit',
      perform: async (order) => {
        const { supplierId, lines } = order.toProps()
        const supplier = await this.database.partners.get(supplierId)
        if (!supplier?.isActive) throw new DomainError('supplier_inactive')
        const changes = order.renewVat(await loadVatPercents(this.database, lines, toLocalDate(this.clock())))
        const { approval_threshold: threshold } = await new CompanySettingsService(this.database).get()
        order.submit(actor.userId, threshold)
        return changes
      },
    })
  }

  async approve(actor: Actor, command: DocumentCommand): Promise<PurchaseOrderResponse> {
    return this.take(actor, command, {
      action: 'approve',
      perform: (order) => {
        order.approve(actor.userId)
        return []
      },
    })
  }

  async reject(actor: Actor, command: DocumentCommand): Promise<PurchaseOrderResponse> {
    return this.take(actor, command, {
      action: 'reject',
      perform: (order) => {
        order.reject()
        return []
      },
    })
  }

  async close(actor: Actor, command: DocumentCommand): Promise<PurchaseOrderResponse> {
    return this.take(actor, command, {
      action: 'close',
      perform: (order) => {
        order.close()
        return []
      },
    })
  }

  async cancel(actor: Actor, command: DocumentCommand): Promise<PurchaseOrderResponse> {
    return this.take(actor, command, {
      action: 'cancel',
      perform: (order) => {
        order.cancel()
        return []
      },
    })
  }

  private async take(
    actor: Actor,
    command: DocumentCommand,
    step: OrderStep,
  ): Promise<PurchaseOrderResponse> {
    await this.database.transact(() => this.apply(actor, command, step))
    return this.get(actor, command.id)
  }

  private async apply(
    actor: Actor,
    { id, version, reason }: DocumentCommand,
    { action, perform }: OrderStep,
  ): Promise<void> {
    const order = await this.load(actor, id)
    requireOrderAction(actor, action)
    assertCurrentVersion(order.toProps().version, version)
    const changes = await perform(order)
    await this.orders.save(order)
    const entry = { documentId: id, actorId: actor.userId }
    await this.history.record({
      ...entry,
      action,
      ...(reason && { reason }),
      ...(changes.length > 0 && { changes }),
    })
    if (action === 'submit' && order.toProps().status === 'approved') {
      await this.history.record({ ...entry, action: 'auto_approve' })
    }
  }

  private async load(actor: Actor, id: string): Promise<PurchaseOrder> {
    actor.requirePermission('purchase.read')
    const order = await this.orders.find(id)
    if (!order || !canSeeOrder(actor, order)) throw new DomainError('not_found')
    return order
  }
}

function isMatch(order: PurchaseOrder, query: OrderQuery, supplierName: string): boolean {
  const { number, status, supplierId, warehouseId, lines } = order.toProps()
  const { q = '', product_id } = query
  const isEqual = [
    [query.supplier_id, supplierId],
    [query.warehouse_id, warehouseId],
    [query.status, status],
  ].every(([wanted, actual]) => !wanted || wanted === actual)
  return (
    isEqual &&
    toSearchText(`${number} ${supplierName}`).includes(toSearchText(q)) &&
    (!product_id || lines.some(({ productId }) => productId === product_id))
  )
}
