import { z } from 'zod'

import type { Role } from '@/shared/api/generated/types.gen'
import { zCreateUserRequest } from '@/shared/api/generated/zod.gen'

const ROLES_LIMITED_TO_WAREHOUSES: readonly Role[] = ['warehouse']

export function needsWarehouses(role: Role): boolean {
  return ROLES_LIMITED_TO_WAREHOUSES.includes(role)
}

export const zUserForm = zCreateUserRequest
  .extend({ warehouse_ids: z.array(z.string()) })
  .refine(({ role, warehouse_ids }) => !needsWarehouses(role) || warehouse_ids.length > 0, {
    path: ['warehouse_ids'],
    error: 'warehouseRequired',
  })
