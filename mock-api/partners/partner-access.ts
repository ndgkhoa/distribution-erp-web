import { DomainError } from '#kernel/domain-error.ts'
import type { PartnerRole, Permission } from '#mock-api/generated/types.gen.ts'
import type { Actor } from '#mock-api/identity/actor.ts'
import type { PartnerRecord } from '#mock-api/partners/partner-record.ts'

type Roles = Pick<PartnerRecord, 'roles'>
type Terms = Pick<PartnerRecord, 'roles' | 'paymentTermsDays' | 'creditLimit'>

const FIRST_TERMS = { paymentTermsDays: 0, creditLimit: 0 }

const PERMISSION_BY_ROLE = {
  customer: 'partner.customer',
  supplier: 'partner.supplier',
} as const satisfies Record<PartnerRole, Permission>

export function requireAnyPartnerPermission(actor: Actor): void {
  if (!actor.can(PERMISSION_BY_ROLE.customer)) actor.requirePermission(PERMISSION_BY_ROLE.supplier)
}

export function canSeePartner(actor: Actor, { roles }: Roles): boolean {
  return roles.some((role) => actor.can(PERMISSION_BY_ROLE[role]))
}

export function canChangePartner(actor: Actor, { roles }: Roles): boolean {
  return roles.every((role) => actor.can(PERMISSION_BY_ROLE[role]))
}

export function requireChangeOfPartner(actor: Actor, partner: Roles): void {
  if (!canChangePartner(actor, partner)) throw new DomainError('forbidden')
}

export function requireChangeOfTerms(actor: Actor, before: Terms | undefined, after: Terms): void {
  if (!after.roles.includes('customer') || actor.can('partner.credit')) return
  const { paymentTermsDays, creditLimit } = before ?? FIRST_TERMS
  if (after.paymentTermsDays !== paymentTermsDays || after.creditLimit !== creditLimit) {
    throw new DomainError('forbidden')
  }
}
