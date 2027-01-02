import type { DeliveryAddress, PartnerKind, PartnerRole } from '#mock-api/generated/types.gen.ts'

export interface PartnerRecord {
  readonly id: string
  readonly name: string
  readonly kind: PartnerKind
  readonly roles: readonly PartnerRole[]
  readonly taxCode: string | null
  readonly phone: string | null
  readonly email: string | null
  readonly billingAddress: string
  readonly deliveryAddresses: readonly DeliveryAddress[]
  readonly paymentTermsDays: number
  readonly creditLimit: number | null
  readonly isActive: boolean
}
