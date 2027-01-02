import { z } from 'zod'

import type { CreatePartnerRequest, Partner } from '@/shared/api/generated/types.gen'
import { zCreatePartnerRequest, zPartnerRole } from '@/shared/api/generated/zod.gen'
import { isTaxCode } from '#kernel/tax-code.ts'

const zDeliveryRow = z.object({ name: z.string().max(100), address: z.string().max(300) })

export const zPartnerForm = zCreatePartnerRequest
  .extend({
    roles: z.array(zPartnerRole).refine((roles) => roles.length > 0, { error: 'role_required' }),
    tax_code: z.string(),
    phone: z.string().regex(/^(?:[0-9+ ().-]{8,20})?$/),
    email: z.email().max(150).or(z.literal('')),
    delivery_addresses: z.array(zDeliveryRow).refine((rows) => rows.every(isComplete), {
      error: 'address_incomplete',
    }),
  })
  .refine(({ kind, tax_code }) => kind === 'individual' || tax_code !== '', {
    error: 'required',
    path: ['tax_code'],
  })
  .refine(({ kind, tax_code }) => tax_code === '' || isTaxCode(kind, tax_code), {
    error: 'tax_code_invalid',
    path: ['tax_code'],
  })

export type PartnerFormValues = z.input<typeof zPartnerForm>

const EMPTY_FORM: PartnerFormValues = {
  name: '',
  kind: 'company',
  roles: [],
  tax_code: '',
  phone: '',
  email: '',
  billing_address: '',
  delivery_addresses: [],
  payment_terms_days: 0,
  credit_limit: 0,
}

export function toFormValues(partner: Partner | undefined): PartnerFormValues {
  if (!partner) return EMPTY_FORM
  return {
    name: partner.name,
    kind: partner.kind,
    roles: partner.roles,
    tax_code: partner.tax_code ?? '',
    phone: partner.phone ?? '',
    email: partner.email ?? '',
    billing_address: partner.billing_address,
    delivery_addresses: partner.delivery_addresses,
    payment_terms_days: partner.payment_terms_days,
    credit_limit: partner.roles.includes('customer') ? partner.credit_limit : 0,
  }
}

export function toPartnerRequest(values: PartnerFormValues): CreatePartnerRequest {
  const isCustomer = values.roles.includes('customer')
  return {
    ...values,
    tax_code: toOptional(values.tax_code),
    phone: toOptional(values.phone),
    email: toOptional(values.email),
    delivery_addresses: isCustomer ? values.delivery_addresses : [],
    credit_limit: isCustomer ? values.credit_limit : null,
  }
}

function toOptional(text: string): string | null {
  return text === '' ? null : text
}

function isComplete({ name, address }: z.input<typeof zDeliveryRow>): boolean {
  return name.trim() !== '' && address.trim() !== ''
}
