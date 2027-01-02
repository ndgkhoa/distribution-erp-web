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
  SalesOrder as SalesOrderResponse,
  SalesOrderAction,
  SalesOrderPage,
  SalesOrderRequest,
  SalesOrderSummary,
} from '#mock-api/generated/types.gen.ts'
import type { zListSalesOrdersQuery } from '#mock-api/generated/zod.gen.ts'
import type { Actor } from '#mock-api/identity/actor.ts'
import { loadAvailable } from '#mock-api/inventory/available-stock.ts'
import { CreditStanding } from '#mock-api/receivables/credit-standing.ts'
import { findOrdersHeldByCredit } from '#mock-api/sales/held-orders.ts'
import type { SalesOrder } from '#mock-api/sales/sales-order.ts'
import { planSalesOrder } from '#mock-api/sales/sales-order-planner.ts'
import { canSeeSalesOrder, requireSalesOrderAction } from '#mock-api/sales/sales-order-policy.ts'
import { SalesOrderRepository } from '#mock-api/sales/sales-order-repository.ts'
import { SalesOrderView } from '#mock-api/sales/sales-order-view.ts'

type OrderQuery = z.output<typeof zListSalesOrdersQuery>

interface OrderStep {
  readonly action: SalesOrderAction
  readonly perform: (order: SalesOrder) => HistoryChange[] | Promise<HistoryChange[]>
}

export class SalesOrderService {
  private readonly database: Database
  private readonly orders: SalesOrderRepository
  private readonly history: DocumentHistory
  private readonly clock: Clock

  constructor(database: Database, clock: Clock) {
    this.database = database
    this.clock = clock
    this.orders = new SalesOrderRepository(database)
    this.history = new DocumentHistory(database, clock)
  }

  async list(actor: Actor, query: OrderQuery): Promise<SalesOrderPage> {
    actor.requirePermission('sale.read')
    if (query.hold) actor.requirePermission('receivable.read')
    const view = await SalesOrderView.load(this.database, actor)
    const orders = await this.orders.listLatestFirst()
    const candidates = query.hold
      ? await findOrdersHeldByCredit(this.database, orders, toLocalDate(this.clock()))
      : orders
    const matches = candidates.filter(
      (order) =>
        canSeeSalesOrder(actor, order) &&
        isMatch(view.toSummary(order), query) &&
        names(order, query.product_id),
    )
    const start = (query.page - 1) * query.page_size
    return {
      items: matches.slice(start, start + query.page_size).map((order) => view.toSummary(order)),
      total: matches.length,
    }
  }

  async get(actor: Actor, id: string): Promise<SalesOrderResponse> {
    const order = await this.load(actor, id)
    const view = await SalesOrderView.load(this.database, actor)
    return view.toDetails(order, {
      history: await this.history.list(id),
      credit: order.toProps().status === 'draft' ? await this.loadCredit(order) : undefined,
    })
  }

  async edit(actor: Actor, command: DocumentCommand, body: SalesOrderRequest): Promise<SalesOrderResponse> {
    return this.take(actor, command, {
      action: 'edit',
      perform: async (order) =>
        order.edit(
          await planSalesOrder(this.database, body, {
            actor,
            day: toLocalDate(this.clock()),
            current: order,
          }),
        ),
    })
  }

  async confirm(actor: Actor, command: DocumentCommand): Promise<SalesOrderResponse> {
    return this.take(actor, command, {
      action: 'confirm',
      perform: async (order) => {
        const changes = await this.reserve(order)
        const problem = (await this.loadCredit(order)).findProblem(order.totals.total.amount)
        if (problem) throw new DomainError(problem)
        return changes
      },
    })
  }

  async approveCredit(actor: Actor, command: DocumentCommand): Promise<SalesOrderResponse> {
    return this.take(actor, command, {
      action: 'approve_credit',
      perform: (order) => this.reserve(order),
    })
  }

  async close(actor: Actor, command: DocumentCommand): Promise<SalesOrderResponse> {
    return this.take(actor, command, {
      action: 'close',
      perform: (order) => {
        order.close()
        return []
      },
    })
  }

  async cancel(actor: Actor, command: DocumentCommand): Promise<SalesOrderResponse> {
    return this.take(actor, command, {
      action: 'cancel',
      perform: (order) => {
        order.cancel()
        return []
      },
    })
  }

  private async reserve(order: SalesOrder): Promise<HistoryChange[]> {
    const { customerId, lines } = order.toProps()
    const customer = await this.database.partners.get(customerId)
    if (!customer?.isActive) throw new DomainError('customer_inactive')
    const changes = order.renewVat(await loadVatPercents(this.database, lines, toLocalDate(this.clock())))
    order.confirm(await loadAvailable(this.database))
    return changes
  }

  private loadCredit(order: SalesOrder): Promise<CreditStanding> {
    return CreditStanding.load(this.database, order.toProps().customerId, toLocalDate(this.clock()))
  }

  private async take(actor: Actor, command: DocumentCommand, step: OrderStep): Promise<SalesOrderResponse> {
    await this.database.transact(() => this.apply(actor, command, step))
    return this.get(actor, command.id)
  }

  private async apply(
    actor: Actor,
    { id, version, reason }: DocumentCommand,
    { action, perform }: OrderStep,
  ): Promise<void> {
    const order = await this.load(actor, id)
    requireSalesOrderAction(actor, action)
    assertCurrentVersion(order.toProps().version, version)
    const changes = await perform(order)
    await this.orders.save(order)
    await this.history.record({
      documentId: id,
      actorId: actor.userId,
      action,
      ...(reason && { reason }),
      ...(changes.length > 0 && { changes }),
    })
  }

  private async load(actor: Actor, id: string): Promise<SalesOrder> {
    actor.requirePermission('sale.read')
    const order = await this.orders.find(id)
    if (!order || !canSeeSalesOrder(actor, order)) throw new DomainError('not_found')
    return order
  }
}

function isMatch(order: SalesOrderSummary, query: OrderQuery): boolean {
  const { number, customer, warehouse, status } = order
  const isEqual = [
    [query.customer_id, customer.id],
    [query.warehouse_id, warehouse.id],
    [query.status, status],
  ].every(([wanted, actual]) => !wanted || wanted === actual)
  return isEqual && toSearchText(`${number} ${customer.name}`).includes(toSearchText(query.q ?? ''))
}

function names(order: SalesOrder, productId: string | undefined): boolean {
  return !productId || order.toProps().lines.some((line) => line.productId === productId)
}
