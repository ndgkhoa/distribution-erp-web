import { describe, expect, it } from 'vitest'

import { toFormValues, toPartnerRequest, zPartnerForm } from '@/features/partners/schemas/partner-form-schema'

const VALID = {
  ...toFormValues(undefined),
  name: 'Tạp hóa Mới',
  kind: 'individual' as const,
  roles: ['customer' as const],
  billing_address: '1 đường Mới',
}

describe('partner form', () => {
  it('sends empty optional fields as null', () => {
    expect(zPartnerForm.safeParse(VALID).success).toBe(true)
    expect(toPartnerRequest(VALID)).toMatchObject({ tax_code: null, phone: null, email: null })
  })

  it('drops delivery addresses of a partner that is no customer', () => {
    const customer = { ...VALID, delivery_addresses: [{ name: 'Kho', address: '2 đường Mới' }] }

    expect(toPartnerRequest(customer).delivery_addresses).toHaveLength(1)
    expect(toPartnerRequest({ ...customer, roles: ['supplier'] }).delivery_addresses).toEqual([])
  })

  it('keeps a credit limit for a customer only', () => {
    expect(toPartnerRequest(VALID).credit_limit).toBe(0)
    expect(toPartnerRequest({ ...VALID, credit_limit: null }).credit_limit).toBeNull()
    expect(toPartnerRequest({ ...VALID, roles: ['supplier'] }).credit_limit).toBeNull()
  })

  it.each([
    { changes: { kind: 'company' }, field: 'tax_code', message: 'required' },
    { changes: { tax_code: '123' }, field: 'tax_code', message: 'tax_code_invalid' },
    { changes: { roles: [] }, field: 'roles', message: 'role_required' },
    {
      changes: { delivery_addresses: [{ name: 'Kho', address: ' ' }] },
      field: 'delivery_addresses',
      message: 'address_incomplete',
    },
  ])('refuses $changes', ({ changes, field, message }) => {
    const { error } = zPartnerForm.safeParse({ ...VALID, ...changes })

    expect(error?.issues.map((issue) => [issue.path[0], issue.message])).toEqual([[field, message]])
  })
})
