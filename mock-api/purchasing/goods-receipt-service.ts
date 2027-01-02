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
  GoodsReceipt as GoodsReceiptResponse,
  GoodsReceiptAction,
  GoodsReceiptPage,
  GoodsReceiptSummary,
  RejectedOutcome,
  UpdateGoodsReceiptRequest,
} from '#mock-api/generated/types.gen.ts'
import type { zListGoodsReceiptsQuery } from '#mock-api/generated/zod.gen.ts'
import type { Actor } from '#mock-api/identity/actor.ts'
import type { GoodsReceipt } from '#mock-api/purchasing/goods-receipt.ts'
import { planReceipt } from '#mock-api/purchasing/goods-receipt-planner.ts'
import { requireReceiptAction } from '#mock-api/purchasing/goods-receipt-policy.ts'
import { GoodsReceiptPosting } from '#mock-api/purchasing/goods-receipt-posting.ts'
import { GoodsReceiptRepository } from '#mock-api/purchasing/goods-receipt-repository.ts'
import { GoodsReceiptView } from '#mock-api/purchasing/goods-receipt-view.ts'

type ReceiptQuery = z.output<typeof zListGoodsReceiptsQuery>

interface ReceiptStep {
  readonly action: GoodsReceiptAction
  readonly perform: (receipt: GoodsReceipt) => Promise<HistoryChange[]>
}

interface RejectedRemoval {
  readonly action: GoodsReceiptAction
  readonly outcome: RejectedOutcome
}

export class GoodsReceiptService {
  private readonly database: Database
  private readonly receipts: GoodsReceiptRepository
  private readonly history: DocumentHistory
  private readonly posting: GoodsReceiptPosting

  constructor(database: Database, clock: Clock) {
    this.database = database
    this.receipts = new GoodsReceiptRepository(database)
    this.history = new DocumentHistory(database, clock)
    this.posting = new GoodsReceiptPosting(database, clock)
  }

  async list(actor: Actor, query: ReceiptQuery): Promise<GoodsReceiptPage> {
    actor.requirePermission('purchase.read')
    const view = await GoodsReceiptView.load(this.database, actor)
    const matches = (await this.receipts.listLatestFirst())
      .filter((receipt) => actor.worksIn(receipt.toProps().warehouseId))
      .map((receipt) => view.toSummary(receipt))
      .filter((receipt) => isMatch(receipt, query))
    const start = (query.page - 1) * query.page_size
    return { items: matches.slice(start, start + query.page_size), total: matches.length }
  }

  async get(actor: Actor, id: string): Promise<GoodsReceiptResponse> {
    const receipt = await this.load(actor, id)
    const view = await GoodsReceiptView.load(this.database, actor)
    return view.toDetails(receipt, await this.history.list(id))
  }

  async edit(
    actor: Actor,
    command: DocumentCommand,
    body: Omit<UpdateGoodsReceiptRequest, 'version'>,
  ): Promise<GoodsReceiptResponse> {
    await this.database.transact(() =>
      this.apply(actor, command, {
        action: 'edit',
        perform: async (receipt) => receipt.edit(planReceipt(await this.posting.loadOrder(receipt), body)),
      }),
    )
    return this.get(actor, command.id)
  }

  async post(
    actor: Actor,
    command: DocumentCommand,
    request: IdempotentRequest,
  ): Promise<GoodsReceiptResponse> {
    await new Idempotency(this.database).createOnce(request, async () => {
      await this.apply(actor, command, {
        action: 'post',
        perform: async (receipt) => {
          await this.posting.post(receipt, actor.userId)
          return []
        },
      })
      return command.id
    })
    return this.get(actor, command.id)
  }

  async cancel(actor: Actor, command: DocumentCommand): Promise<GoodsReceiptResponse> {
    await this.database.transact(() =>
      this.apply(actor, command, {
        action: 'cancel',
        perform: async (receipt) => {
          await this.posting.cancel(receipt, actor.userId)
          return []
        },
      }),
    )
    return this.get(actor, command.id)
  }

  async returnRejected(actor: Actor, command: DocumentCommand): Promise<GoodsReceiptResponse> {
    return this.removeRejected(actor, command, { action: 'return_rejected', outcome: 'returned' })
  }

  async destroyRejected(actor: Actor, command: DocumentCommand): Promise<GoodsReceiptResponse> {
    return this.removeRejected(actor, command, { action: 'destroy_rejected', outcome: 'destroyed' })
  }

  private async removeRejected(
    actor: Actor,
    command: DocumentCommand,
    { action, outcome }: RejectedRemoval,
  ): Promise<GoodsReceiptResponse> {
    await this.database.transact(() =>
      this.apply(actor, command, {
        action,
        perform: async (receipt) => {
          await this.posting.removeRejected(receipt, outcome, actor.userId)
          return []
        },
      }),
    )
    return this.get(actor, command.id)
  }

  private async apply(
    actor: Actor,
    { id, version, reason }: DocumentCommand,
    { action, perform }: ReceiptStep,
  ): Promise<void> {
    const receipt = await this.load(actor, id)
    requireReceiptAction(actor, receipt, action)
    assertCurrentVersion(receipt.toProps().version, version)
    const changes = await perform(receipt)
    await this.receipts.save(receipt)
    await this.history.record({
      documentId: id,
      actorId: actor.userId,
      action,
      ...(reason && { reason }),
      ...(changes.length > 0 && { changes }),
    })
  }

  private async load(actor: Actor, id: string): Promise<GoodsReceipt> {
    actor.requirePermission('purchase.read')
    const receipt = await this.receipts.find(id)
    if (!receipt || !actor.worksIn(receipt.toProps().warehouseId)) throw new DomainError('not_found')
    return receipt
  }
}

function isMatch(receipt: GoodsReceiptSummary, query: ReceiptQuery): boolean {
  const { number, order, supplier, warehouse, delivery_note, status } = receipt
  const isEqual = [
    [query.order_id, order.id],
    [query.warehouse_id, warehouse.id],
    [query.status, status],
  ].every(([wanted, actual]) => !wanted || wanted === actual)
  const text = toSearchText([number, order.name, supplier.name, delivery_note ?? ''].join(' '))
  return isEqual && text.includes(toSearchText(query.q ?? ''))
}
