import { describe, expect, it } from 'vitest'

import type { Role } from '#mock-api/generated/types.gen.ts'
import { Actor } from '#mock-api/identity/actor.ts'

function actorWith(role: Role): Actor {
  const user = {
    id: 'u1',
    email: 'a@erp.example',
    fullName: 'A',
    role,
    passwordHash: '',
    isPasswordTemporary: false,
    isLocked: false,
  }
  return new Actor({ ...user, warehouseIds: ['wh-hcm'] }, 's1')
}

describe('Actor', () => {
  it('refuses a permission its role lacks', () => {
    expect(() => {
      actorWith('buyer').requirePermission('purchase.approve')
    }).toThrow('forbidden')
  })

  it('accepts a permission its role has', () => {
    expect(() => {
      actorWith('manager').requirePermission('purchase.approve')
    }).not.toThrow()
  })

  it('limits warehouse staff to their warehouses', () => {
    expect(actorWith('warehouse').worksIn('wh-hn')).toBe(false)
    expect(actorWith('warehouse').worksIn('wh-hcm')).toBe(true)
    expect(actorWith('manager').worksIn('wh-hn')).toBe(true)
  })
})
