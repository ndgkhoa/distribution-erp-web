import type { z } from 'zod'

import type { Clock } from '#kernel/clock.ts'
import { DomainError } from '#kernel/domain-error.ts'
import { toSearchText } from '#kernel/search-text.ts'
import type { Database } from '#mock-api/database.ts'
import type { HistoryChange } from '#mock-api/documents/document-history.ts'
import { DocumentHistory } from '#mock-api/documents/document-history.ts'
import type { DocumentCommand } from '#mock-api/documents/document-version.ts'
import { assertCurrentVersion } from '#mock-api/documents/document-version.ts'
import type { IdempotentRequest } from '#mock-api/documents/idempotency.ts'
import { Idempotency } from '#mock-api/documents/idempotency.ts'
import type {
  EnterStockCountRequest,
  StockCount as StockCountResponse,
  StockCountAction,
  StockCountPage,
} from '#mock-api/generated/types.gen.ts'
import type { zListStockCountsQuery } from '#mock-api/generated/zod.gen.ts'
import type { Actor } from '#mock-api/identity/actor.ts'
import type { StockCount } from '#mock-api/inventory/stock-count.ts'
import { loadRecordedStock } from '#mock-api/inventory/stock-count-lines.ts'
import { requireAnyCountPermission, requireCountAction } from '#mock-api/inventory/stock-count-policy.ts'
import { StockCountRepository } from '#mock-api/inventory/stock-count-repository.ts'
import { StockCountView } from '#mock-api/inventory/stock-count-view.ts'
import { StockLedger } from '#mock-api/inventory/stock-ledger.ts'
import type { StockDocumentReference } from '#mock-api/inventory/stock-movement-record.ts'

type CountQuery = z.output<typeof zListStockCountsQuery>

interface CountStep {
  readonly action: StockCountAction
  readonly perform: (count: StockCount) => HistoryChange[] | undefined | Promise<HistoryChange[]>
  readonly settle?: (count: StockCount) => Promise<void>
}

export class StockCountService {
  private readonly database: Database
  private readonly counts: StockCountRepository
  private readonly history: DocumentHistory
  private readonly idempotency: Idempotency
  private readonly ledger: StockLedger

  constructor(database: Database, clock: Clock) {
    this.database = database
    this.counts = new StockCountRepository(database)
    this.history = new DocumentHistory(database, clock)
    this.idempotency = new Idempotency(database)
    this.ledger = new StockLedger(database, clock)
  }

  async list(actor: Actor, query: CountQuery): Promise<StockCountPage> {
    requireAnyCountPermission(actor)
    const counts = await this.counts.listLatestFirst()
    const matches = counts.filter(
      (count) => actor.worksIn(count.toProps().warehouseId) && isMatch(count, query),
    )
    const view = await StockCountView.load(this.database, actor)
    const start = (query.page - 1) * query.page_size
    return {
      items: matches.slice(start, start + query.page_size).map((count) => view.toSummary(count)),
      total: matches.length,
    }
  }

  async get(actor: Actor, id: string): Promise<StockCountResponse> {
    const count = await this.load(actor, id)
    const view = await StockCountView.load(this.database, actor)
    return view.toDetails(count, await this.history.list(id))
  }

  async enter(actor: Actor, id: string, request: EnterStockCountRequest): Promise<StockCountResponse> {
    const entries = request.lines.map(({ product_id, counted, reason }) => ({
      productId: product_id,
      countedQty: counted,
      reason,
    }))
    return this.take(
      actor,
      { id, version: request.version },
      {
        action: 'enter',
        perform: async (count) => {
          const stock = await loadRecordedStock(this.database, count.toProps().warehouseId)
          return count.enter(entries, { counterId: actor.userId, stock })
        },
      },
    )
  }

  async submit(actor: Actor, command: DocumentCommand): Promise<StockCountResponse> {
    return this.take(actor, command, {
      action: 'submit',
      perform: (count) => {
        count.submit()
        return undefined
      },
    })
  }

  async approve(
    actor: Actor,
    command: DocumentCommand,
    request: IdempotentRequest,
  ): Promise<StockCountResponse> {
    await this.idempotency.createOnce(request, async () => {
      await this.apply(actor, command, {
        action: 'approve',
        perform: (count) => {
          count.approve(actor.userId)
          return undefined
        },
        settle: async (count) => {
          await this.ledger.post(toReference(count, actor), count.movements())
        },
      })
      return command.id
    })
    return this.get(actor, command.id)
  }

  async reject(actor: Actor, command: DocumentCommand): Promise<StockCountResponse> {
    return this.take(actor, command, {
      action: 'reject',
      perform: (count) => {
        count.reject()
        return undefined
      },
    })
  }

  async cancel(actor: Actor, command: DocumentCommand): Promise<StockCountResponse> {
    return this.take(actor, command, {
      action: 'cancel',
      perform: (count) => {
        count.cancel()
        return undefined
      },
      settle: (count) => this.ledger.reverse(toReference(count, actor)),
    })
  }

  private async take(actor: Actor, command: DocumentCommand, step: CountStep): Promise<StockCountResponse> {
    await this.database.transact(() => this.apply(actor, command, step))
    return this.get(actor, command.id)
  }

  private async apply(
    actor: Actor,
    { id, version, reason }: DocumentCommand,
    { action, perform, settle }: CountStep,
  ): Promise<void> {
    const count = await this.load(actor, id)
    requireCountAction(actor, count, action)
    assertCurrentVersion(count.toProps().version, version)
    const changes = await perform(count)
    if (count.toProps().version === version) return

    if (settle) await settle(count)
    await this.counts.save(count)
    await this.history.record({
      documentId: id,
      actorId: actor.userId,
      action,
      ...(reason && { reason }),
      ...(changes && { changes }),
    })
  }

  private async load(actor: Actor, id: string): Promise<StockCount> {
    requireAnyCountPermission(actor)
    const count = await this.counts.find(id)
    if (!count || !actor.worksIn(count.toProps().warehouseId)) throw new DomainError('not_found')
    count.track(await loadRecordedStock(this.database, count.toProps().warehouseId))
    return count
  }
}

function isMatch(count: StockCount, { q = '', warehouse_id, status }: CountQuery): boolean {
  const props = count.toProps()
  return (
    toSearchText(props.number).includes(toSearchText(q)) &&
    (!warehouse_id || props.warehouseId === warehouse_id) &&
    (!status || props.status === status)
  )
}

function toReference(count: StockCount, actor: Actor): StockDocumentReference {
  const { id, number } = count.toProps()
  return { type: 'stock_count', id, number, actorId: actor.userId }
}
