import { z } from 'zod'

import { zDeliveryAddress, zPartnerKind, zPartnerRole } from '#mock-api/generated/zod.gen.ts'
import type { PartnerRecord } from '#mock-api/partners/partner-record.ts'
import rows from '#mock-api/seed/sample-partners.json' with { type: 'json' }

const zSamplePartner = z.object({
  name: z.string(),
  kind: zPartnerKind,
  roles: z.array(zPartnerRole),
  taxCode: z.string().nullable(),
  phone: z.string(),
  email: z.string(),
  billingAddress: z.string(),
  deliveryAddresses: z.array(zDeliveryAddress),
  paymentTermsDays: z.int(),
  creditLimit: z.int().nullable(),
  isActive: z.boolean(),
})

export const SAMPLE_PARTNERS: readonly PartnerRecord[] = z
  .array(zSamplePartner)
  .parse(rows)
  .map((partner, index) => ({ id: `partner-${index + 1}`, ...partner }))
