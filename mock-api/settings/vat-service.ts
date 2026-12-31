import type { Clock } from '#kernel/clock.ts'
import { DomainError } from '#kernel/domain-error.ts'
import { toLocalDate } from '#kernel/local-date.ts'
import type { Database } from '#mock-api/database.ts'
import type { AddVatRateRequest, VatCategory, VatRate } from '#mock-api/generated/types.gen.ts'
import { ValidationError } from '#mock-api/http/problem.ts'
import type { Actor } from '#mock-api/identity/actor.ts'
import type { VatRateRecord } from '#mock-api/settings/vat-record.ts'

const NO_END = '9999-12-31'

export class VatService {
  private readonly database: Database
  private readonly clock: Clock

  constructor(database: Database, clock: Clock) {
    this.database = database
    this.clock = clock
  }

  async list(): Promise<VatCategory[]> {
    const categories = await this.database.vatCategories.toArray()
    const rates = await this.database.vatRates.orderBy('validFrom').reverse().toArray()

    return categories.map(({ id, name }) => ({
      id,
      name,
      rates: rates.filter(({ categoryId }) => categoryId === id).map((rate) => this.toVatRate(rate)),
    }))
  }

  async add(actor: Actor, categoryId: string, request: AddVatRateRequest): Promise<VatRate> {
    actor.requirePermission('settings.manage')
    if (request.valid_from < this.today()) throw invalid('valid_from', 'in_the_past')
    const rate: VatRateRecord = {
      id: crypto.randomUUID(),
      categoryId,
      percent: request.percent,
      validFrom: request.valid_from,
      validTo: request.valid_to,
    }

    await this.database.transact(async () => {
      if (!(await this.database.vatCategories.get(categoryId))) throw new DomainError('not_found')
      await this.save(rate, 'valid_from')
    })
    return this.toVatRate(rate)
  }

  async changeEnd(actor: Actor, id: string, validTo: string | null): Promise<VatRate> {
    actor.requirePermission('settings.manage')

    return this.database.transact(async () => {
      const rate = await this.load(id)
      if (this.statusOf(rate) === 'ended') throw new DomainError('rate_ended')
      if ((validTo ?? NO_END) < this.today()) throw invalid('valid_to', 'in_the_past')
      const changed = { ...rate, validTo }
      await this.save(changed, 'valid_to')
      return this.toVatRate(changed)
    })
  }

  async delete(actor: Actor, id: string): Promise<void> {
    actor.requirePermission('settings.manage')

    await this.database.transact(async () => {
      if (this.statusOf(await this.load(id)) !== 'upcoming') throw new DomainError('rate_started')
      await this.database.vatRates.delete(id)
    })
  }

  private async load(id: string): Promise<VatRateRecord> {
    const rate = await this.database.vatRates.get(id)
    if (!rate) throw new DomainError('not_found')
    return rate
  }

  private async save(rate: VatRateRecord, changedField: 'valid_from' | 'valid_to'): Promise<void> {
    if ((rate.validTo ?? NO_END) < rate.validFrom) throw invalid('valid_to', 'before_start')
    const others = await this.database.vatRates.where({ categoryId: rate.categoryId }).toArray()
    if (others.some((other) => other.id !== rate.id && isOverlapping(other, rate))) {
      throw invalid(changedField, 'period_overlaps')
    }
    await this.database.vatRates.put(rate)
  }

  private toVatRate(rate: VatRateRecord): VatRate {
    return {
      id: rate.id,
      percent: rate.percent,
      valid_from: rate.validFrom,
      valid_to: rate.validTo,
      status: this.statusOf(rate),
    }
  }

  private statusOf({ validFrom, validTo }: VatRateRecord): VatRate['status'] {
    if (validFrom > this.today()) return 'upcoming'
    return (validTo ?? NO_END) < this.today() ? 'ended' : 'current'
  }

  private today(): string {
    return toLocalDate(this.clock())
  }
}

function isOverlapping(a: VatRateRecord, b: VatRateRecord): boolean {
  return a.validFrom <= (b.validTo ?? NO_END) && b.validFrom <= (a.validTo ?? NO_END)
}

function invalid(field: string, code: string): ValidationError {
  return new ValidationError([{ field, code }])
}
