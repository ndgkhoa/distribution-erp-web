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
  StockTransfer as StockTransferResponse,
  StockTransferAction,
  StockTransferPage,
  StockTransferRequest,
} from '#mock-api/generated/types.gen.ts'
import type { zListStockTransfersQuery } from '#mock-api/generated/zod.gen.ts'
import type { Actor } from '#mock-api/identity/actor.ts'
import { StockLedger } from '#mock-api/inventory/stock-ledger.ts'
import type { StockDocumentReference } from '#mock-api/inventory/stock-movement-record.ts'
import type { StockTransfer } from '#mock-api/inventory/stock-transfer.ts'
import { planTransfer } from '#mock-api/inventory/stock-transfer-planner.ts'
import { canSeeTransfer, requireTransferAction } from '#mock-api/inventory/stock-transfer-policy.ts'
import { StockTransferRepository } from '#mock-api/inventory/stock-transfer-repository.ts'
import { StockTransferView } from '#mock-api/inventory/stock-transfer-view.ts'

type TransferQuery = z.output<typeof zListStockTransfersQuery>

interface TransferStep {
  readonly action: StockTransferAction
  readonly perform: (transfer: StockTransfer) => Promise<HistoryChange[]>
}

export class StockTransferService {
  private readonly database: Database
  private readonly transfers: StockTransferRepository
  private readonly history: DocumentHistory
  private readonly idempotency: Idempotency
  private readonly ledger: StockLedger

  constructor(database: Database, clock: Clock) {
    this.database = database
    this.transfers = new StockTransferRepository(database)
    this.history = new DocumentHistory(database, clock)
    this.idempotency = new Idempotency(database)
    this.ledger = new StockLedger(database, clock)
  }

  async list(actor: Actor, query: TransferQuery): Promise<StockTransferPage> {
    actor.requirePermission('stock.transfer')
    const matches = (await this.transfers.listLatestFirst()).filter(
      (transfer) => canSeeTransfer(actor, transfer) && isMatch(transfer, query),
    )
    const view = await StockTransferView.load(this.database, actor)
    const start = (query.page - 1) * query.page_size
    return {
      items: matches.slice(start, start + query.page_size).map((transfer) => view.toSummary(transfer)),
      total: matches.length,
    }
  }

  async get(actor: Actor, id: string): Promise<StockTransferResponse> {
    const transfer = await this.load(actor, id)
    const view = await StockTransferView.load(this.database, actor)
    return view.toDetails(transfer, await this.history.list(id))
  }

  async edit(
    actor: Actor,
    command: DocumentCommand,
    body: StockTransferRequest,
  ): Promise<StockTransferResponse> {
    await this.database.transact(() =>
      this.apply(actor, command, {
        action: 'edit',
        perform: async (transfer) => transfer.edit(await planTransfer(this.database, actor, body)),
      }),
    )
    return this.get(actor, command.id)
  }

  async dispatch(
    actor: Actor,
    command: DocumentCommand,
    request: IdempotentRequest,
  ): Promise<StockTransferResponse> {
    return this.applyOnce(actor, command, {
      request,
      action: 'dispatch',
      perform: async (transfer) => {
        transfer.carryValues(await this.ledger.post(toReference(transfer, actor), transfer.dispatch()))
        return []
      },
    })
  }

  async receive(
    actor: Actor,
    command: DocumentCommand,
    request: IdempotentRequest,
  ): Promise<StockTransferResponse> {
    return this.applyOnce(actor, command, {
      request,
      action: 'receive',
      perform: async (transfer) => {
        await this.ledger.post(toReference(transfer, actor), transfer.receive())
        return []
      },
    })
  }

  async cancel(actor: Actor, command: DocumentCommand): Promise<StockTransferResponse> {
    await this.database.transact(() =>
      this.apply(actor, command, {
        action: 'cancel',
        perform: async (transfer) => {
          transfer.cancel()
          await this.ledger.reverse(toReference(transfer, actor))
          return []
        },
      }),
    )
    return this.get(actor, command.id)
  }

  private async applyOnce(
    actor: Actor,
    command: DocumentCommand,
    { request, ...step }: TransferStep & { readonly request: IdempotentRequest },
  ): Promise<StockTransferResponse> {
    await this.idempotency.createOnce(request, async () => {
      await this.apply(actor, command, step)
      return command.id
    })
    return this.get(actor, command.id)
  }

  private async apply(actor: Actor, command: DocumentCommand, step: TransferStep): Promise<void> {
    const { id, version, reason } = command
    const transfer = await this.load(actor, id)
    requireTransferAction(actor, transfer, step.action)
    assertCurrentVersion(transfer.toProps().version, version)
    const changes = await step.perform(transfer)
    await this.transfers.save(transfer)
    await this.history.record({
      documentId: id,
      actorId: actor.userId,
      action: step.action,
      ...(reason && { reason }),
      ...(changes.length > 0 && { changes }),
    })
  }

  private async load(actor: Actor, id: string): Promise<StockTransfer> {
    actor.requirePermission('stock.transfer')
    const transfer = await this.transfers.find(id)
    if (!transfer || !canSeeTransfer(actor, transfer)) throw new DomainError('not_found')
    return transfer
  }
}

function isMatch(transfer: StockTransfer, { q = '', warehouse_id, status }: TransferQuery): boolean {
  const props = transfer.toProps()
  return (
    toSearchText(props.number).includes(toSearchText(q)) &&
    (!warehouse_id || [props.fromWarehouseId, props.toWarehouseId].includes(warehouse_id)) &&
    (!status || props.status === status)
  )
}

function toReference(transfer: StockTransfer, actor: Actor): StockDocumentReference {
  const { id, number } = transfer.toProps()
  return { type: 'stock_transfer', id, number, actorId: actor.userId }
}
