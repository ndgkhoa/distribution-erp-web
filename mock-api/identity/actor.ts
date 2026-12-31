import { DomainError } from '#kernel/domain-error.ts'
import type { Permission } from '#mock-api/generated/types.gen.ts'
import type { UserRecord } from '#mock-api/identity/identity-records.ts'
import {
  OWN_ORDER_ROLES,
  ROLE_PERMISSIONS,
  WAREHOUSE_SCOPED_ROLES,
} from '#mock-api/identity/role-permissions.ts'

export class Actor {
  readonly userId: string
  readonly sessionId: string
  private readonly user: UserRecord

  constructor(user: UserRecord, sessionId: string) {
    this.user = user
    this.userId = user.id
    this.sessionId = sessionId
  }

  get permissions(): readonly Permission[] {
    return ROLE_PERMISSIONS[this.user.role]
  }

  get mustChangePassword(): boolean {
    return this.user.isPasswordTemporary
  }

  can(permission: Permission): boolean {
    return this.permissions.includes(permission)
  }

  requirePermission(permission: Permission): void {
    if (!this.can(permission)) throw new DomainError('forbidden', { permission })
  }

  worksIn(warehouseId: string): boolean {
    return !WAREHOUSE_SCOPED_ROLES.includes(this.user.role) || this.user.warehouseIds.includes(warehouseId)
  }

  maySeeOrderOf(userId: string): boolean {
    return !OWN_ORDER_ROLES.includes(this.user.role) || this.user.id === userId
  }
}
