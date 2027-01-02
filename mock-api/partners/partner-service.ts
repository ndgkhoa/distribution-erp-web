import { DomainError } from '#kernel/domain-error.ts'
import { isTaxCode } from '#kernel/tax-code.ts'
import type { Database } from '#mock-api/database.ts'
import { isPartnerUsed } from '#mock-api/documents/order-usage.ts'
import type {
  CreatePartnerRequest,
  Partner,
  PartnerPage,
  UpdatePartnerRequest,
} from '#mock-api/generated/types.gen.ts'
import { ValidationError } from '#mock-api/http/problem.ts'
import type { Actor } from '#mock-api/identity/actor.ts'
import {
  canChangePartner,
  canSeePartner,
  requireAnyPartnerPermission,
  requireChangeOfPartner,
  requireChangeOfTerms,
} from '#mock-api/partners/partner-access.ts'
import type { PartnerRecord } from '#mock-api/partners/partner-record.ts'
import type { PartnerQuery } from '#mock-api/partners/partner-search.ts'
import { searchPartners } from '#mock-api/partners/partner-search.ts'

export class PartnerService {
  private readonly database: Database

  constructor(database: Database) {
    this.database = database
  }

  async list(actor: Actor, query: PartnerQuery): Promise<PartnerPage> {
    requireAnyPartnerPermission(actor)
    const partners = await this.database.partners.toArray()
    const matches = searchPartners(
      partners.filter((partner) => canSeePartner(actor, partner)),
      query,
    )
    const start = (query.page - 1) * query.page_size

    return {
      items: matches.slice(start, start + query.page_size).map((partner) => toPartner(actor, partner)),
      total: matches.length,
    }
  }

  async get(actor: Actor, id: string): Promise<Partner> {
    return toPartner(actor, await this.load(actor, id))
  }

  async create(actor: Actor, request: CreatePartnerRequest): Promise<Partner> {
    const partner = applyRequest({ id: crypto.randomUUID(), isActive: true }, request)
    requireChangeOfPartner(actor, partner)
    requireChangeOfTerms(actor, undefined, partner)
    return this.database.transact(() => this.save(actor, partner))
  }

  async update(actor: Actor, id: string, changes: UpdatePartnerRequest): Promise<Partner> {
    return this.database.transact(async () => {
      const partner = await this.load(actor, id)
      requireChangeOfPartner(actor, partner)
      const { status, ...fields } = changes
      const isActive = status ? status === 'active' : partner.isActive
      const changed = applyRequest({ id, isActive }, { ...toRequest(partner), ...fields })
      requireChangeOfPartner(actor, changed)
      requireChangeOfTerms(actor, partner, changed)
      return this.save(actor, changed)
    })
  }

  async delete(actor: Actor, id: string): Promise<void> {
    await this.database.transact(async () => {
      requireChangeOfPartner(actor, await this.load(actor, id))
      if (await isPartnerUsed(this.database, id)) throw new DomainError('record_in_use')
      await this.database.partners.delete(id)
    })
  }

  private async load(actor: Actor, id: string): Promise<PartnerRecord> {
    requireAnyPartnerPermission(actor)
    const partner = await this.database.partners.get(id)
    if (!partner || !canSeePartner(actor, partner)) throw new DomainError('not_found')
    return partner
  }

  private async save(actor: Actor, partner: PartnerRecord): Promise<Partner> {
    const code = findTaxCodeProblem(partner, await this.database.partners.toArray())
    if (code) throw new ValidationError([{ field: 'tax_code', code }])

    await this.database.partners.put(partner)
    return toPartner(actor, partner)
  }
}

function findTaxCodeProblem(
  { id, kind, taxCode }: PartnerRecord,
  partners: readonly PartnerRecord[],
): string | undefined {
  if (taxCode === null) return kind === 'individual' ? undefined : 'required'
  if (!isTaxCode(kind, taxCode)) return 'tax_code_invalid'
  return partners.some((other) => other.id !== id && other.taxCode === taxCode) ? 'already_used' : undefined
}

function applyRequest(
  { id, isActive }: Pick<PartnerRecord, 'id' | 'isActive'>,
  request: CreatePartnerRequest,
): PartnerRecord {
  return {
    id,
    isActive,
    name: request.name.trim(),
    kind: request.kind,
    roles: [...new Set(request.roles)],
    taxCode: request.tax_code,
    phone: request.phone,
    email: request.email,
    billingAddress: request.billing_address.trim(),
    deliveryAddresses: request.delivery_addresses.map(({ name, address }) => ({
      name: name.trim(),
      address: address.trim(),
    })),
    paymentTermsDays: request.payment_terms_days,
    creditLimit: request.roles.includes('customer') ? request.credit_limit : null,
  }
}

function toRequest(partner: PartnerRecord): CreatePartnerRequest {
  return {
    name: partner.name,
    kind: partner.kind,
    roles: [...partner.roles],
    tax_code: partner.taxCode,
    phone: partner.phone,
    email: partner.email,
    billing_address: partner.billingAddress,
    delivery_addresses: [...partner.deliveryAddresses],
    payment_terms_days: partner.paymentTermsDays,
    credit_limit: partner.creditLimit,
  }
}

function toPartner(actor: Actor, partner: PartnerRecord): Partner {
  return {
    id: partner.id,
    ...toRequest(partner),
    status: partner.isActive ? 'active' : 'inactive',
    is_editable: canChangePartner(actor, partner),
  }
}
