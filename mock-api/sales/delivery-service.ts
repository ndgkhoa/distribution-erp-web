import type { z } from 'zod'

import type { Clock } from '#kernel/clock.ts'
import { DomainError } from '#kernel/domain-error.ts'
import { isWithin, toLocalDate } from '#kernel/local-date.ts'
import { toSearchText } from '#kernel/search-text.ts'
import type { Database } from '#mock-api/database.ts'
import type { HistoryChange } from '#mock-api/documents/document-history.ts'
import { DocumentHistory } from '#mock-api/documents/document-history.ts'
import type { DocumentCommand } from '#mock-api/documents/document-version.ts'
import { assertCurrentVersion } from '#mock-api/documents/document-version.ts'
import type { IdempotentRequest } from '#mock-api/documents/idempotency.ts'
import { Idempotency } from '#mock-api/documents/idempotency.ts'
import type {
  Delivery as DeliveryResponse,
  DeliveryAction,
  DeliveryPage,
  DeliverySummary,
  UpdateDeliveryRequest,
} from '#mock-api/generated/types.gen.ts'
import type { zListDeliveriesQuery } from '#mock-api/generated/zod.gen.ts'
import type { Actor } from '#mock-api/identity/actor.ts'
import type { Delivery } from '#mock-api/sales/delivery.ts'
import { planDelivery } from '#mock-api/sales/delivery-planner.ts'
import { canSeeDelivery, requireDeliveryAction } from '#mock-api/sales/delivery-policy.ts'
import { DeliveryPosting } from '#mock-api/sales/delivery-posting.ts'
import { DeliveryRepository } from '#mock-api/sales/delivery-repository.ts'
import { DeliveryView } from '#mock-api/sales/delivery-view.ts'

type DeliveryQuery = z.output<typeof zListDeliveriesQuery>

interface DeliveryStep {
  readonly action: DeliveryAction
  readonly perform: (delivery: Delivery) => Promise<HistoryChange[]>
}

export class DeliveryService {
  private readonly database: Database
  private readonly deliveries: DeliveryRepository
  private readonly history: DocumentHistory
  private readonly posting: DeliveryPosting

  constructor(database: Database, clock: Clock) {
    this.database = database
    this.deliveries = new DeliveryRepository(database)
    this.history = new DocumentHistory(database, clock)
    this.posting = new DeliveryPosting(database, clock)
  }

  async list(actor: Actor, query: DeliveryQuery): Promise<DeliveryPage> {
    actor.requirePermission('sale.read')
    const view = await DeliveryView.load(this.database, actor)
    const matches = (await this.deliveries.listLatestFirst())
      .filter((delivery) => canSeeDelivery(actor, delivery))
      .map((delivery) => view.toSummary(delivery))
      .filter((delivery) => isMatch(delivery, query))
    const start = (query.page - 1) * query.page_size
    return {
      items: matches.slice(start, start + query.page_size),
      total: matches.length,
      revenue: matches.reduce((sum, { revenue = 0 }) => sum + revenue, 0),
      ...(actor.can('product.cost') && { cost: matches.reduce((sum, { cost = 0 }) => sum + cost, 0) }),
    }
  }

  async get(actor: Actor, id: string): Promise<DeliveryResponse> {
    const delivery = await this.load(actor, id)
    const view = await DeliveryView.load(this.database, actor)
    return view.toDetails(delivery, await this.history.list(id))
  }

  async edit(
    actor: Actor,
    command: DocumentCommand,
    body: Omit<UpdateDeliveryRequest, 'version'>,
  ): Promise<DeliveryResponse> {
    await this.database.transact(() =>
      this.apply(actor, command, {
        action: 'edit',
        perform: async (delivery) =>
          delivery.edit(planDelivery(await this.posting.loadOrder(delivery), body)),
      }),
    )
    return this.get(actor, command.id)
  }

  async post(actor: Actor, command: DocumentCommand, request: IdempotentRequest): Promise<DeliveryResponse> {
    await new Idempotency(this.database).createOnce(request, async () => {
      await this.apply(actor, command, {
        action: 'post',
        perform: async (delivery) => {
          await this.posting.post(delivery, actor.userId)
          return []
        },
      })
      return command.id
    })
    return this.get(actor, command.id)
  }

  async cancel(actor: Actor, command: DocumentCommand): Promise<DeliveryResponse> {
    await this.database.transact(() =>
      this.apply(actor, command, {
        action: 'cancel',
        perform: async (delivery) => {
          await this.posting.cancel(delivery, actor.userId)
          return []
        },
      }),
    )
    return this.get(actor, command.id)
  }

  private async apply(
    actor: Actor,
    { id, version, reason }: DocumentCommand,
    { action, perform }: DeliveryStep,
  ): Promise<void> {
    const delivery = await this.load(actor, id)
    requireDeliveryAction(actor, delivery)
    assertCurrentVersion(delivery.toProps().version, version)
    const changes = await perform(delivery)
    await this.deliveries.save(delivery)
    await this.history.record({
      documentId: id,
      actorId: actor.userId,
      action,
      ...(reason && { reason }),
      ...(changes.length > 0 && { changes }),
    })
  }

  private async load(actor: Actor, id: string): Promise<Delivery> {
    actor.requirePermission('sale.read')
    const delivery = await this.deliveries.find(id)
    if (!delivery || !canSeeDelivery(actor, delivery)) throw new DomainError('not_found')
    return delivery
  }
}

function isMatch(delivery: DeliverySummary, query: DeliveryQuery): boolean {
  const { number, order, customer, warehouse, status } = delivery
  const isEqual = [
    [query.order_id, order.id],
    [query.warehouse_id, warehouse.id],
    [query.status, status],
  ].every(([wanted, actual]) => !wanted || wanted === actual)
  const text = toSearchText(`${number} ${order.name} ${customer.name}`)
  return isEqual && isPostedWithin(delivery, query) && text.includes(toSearchText(query.q ?? ''))
}

function isPostedWithin({ posted_at }: DeliverySummary, { from, to }: DeliveryQuery): boolean {
  if (!from && !to) return true
  return posted_at !== null && isWithin(toLocalDate(new Date(posted_at)), { from, to })
}
