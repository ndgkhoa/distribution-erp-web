import type { z } from 'zod'

import { DomainError } from '#kernel/domain-error.ts'
import { toSearchText } from '#kernel/search-text.ts'
import type { Database } from '#mock-api/database.ts'
import type {
  CreatedUser,
  CreateUserRequest,
  UpdateUserRequest,
  User,
  UserPage,
  WarehouseSummary,
} from '#mock-api/generated/types.gen.ts'
import type { zListUsersQuery } from '#mock-api/generated/zod.gen.ts'
import { ValidationError } from '#mock-api/http/problem.ts'
import type { Actor } from '#mock-api/identity/actor.ts'
import type { UserRecord } from '#mock-api/identity/identity-records.ts'
import { createTemporaryPassword, hashPassword } from '#mock-api/identity/password.ts'
import { WAREHOUSE_SCOPED_ROLES } from '#mock-api/identity/role-permissions.ts'

type UserQuery = z.output<typeof zListUsersQuery>

const COLLATOR = new Intl.Collator('vi')

export class UserService {
  private readonly database: Database

  constructor(database: Database) {
    this.database = database
  }

  async list(actor: Actor, query: UserQuery): Promise<UserPage> {
    actor.requirePermission('user.manage')
    const warehouses = await this.loadStorageWarehouses()
    const users = (await this.database.users.toArray()).map((user) => toUser(user, warehouses))
    const matches = users.filter((user) => isMatch(user, query)).toSorted(comparing(query.sort))
    const start = (query.page - 1) * query.page_size

    return { items: matches.slice(start, start + query.page_size), total: matches.length }
  }

  async create(actor: Actor, request: CreateUserRequest): Promise<CreatedUser> {
    actor.requirePermission('user.manage')
    const temporaryPassword = createTemporaryPassword()
    const user: UserRecord = {
      id: crypto.randomUUID(),
      email: request.email.toLowerCase(),
      fullName: request.full_name.trim(),
      role: request.role,
      warehouseIds: toWarehouseIds(request.role, request.warehouse_ids ?? []),
      passwordHash: await hashPassword(temporaryPassword),
      isPasswordTemporary: true,
      isLocked: false,
    }

    return this.database.transact(async () => {
      const warehouses = await this.loadStorageWarehouses()
      requireValidWarehouses(user, warehouses)
      if (await this.database.users.get({ email: user.email })) {
        throw new ValidationError([{ field: 'email', code: 'already_used' }])
      }
      await this.database.users.add(user)
      return { user: toUser(user, warehouses), temporary_password: temporaryPassword }
    })
  }

  async resetPassword(actor: Actor, id: string): Promise<string> {
    actor.requirePermission('user.manage')
    if (id === actor.userId) throw new DomainError('self_change_forbidden')
    const temporaryPassword = createTemporaryPassword()
    const passwordHash = await hashPassword(temporaryPassword)

    await this.database.transact(async () => {
      const count = await this.database.users.update(id, { passwordHash, isPasswordTemporary: true })
      if (count === 0) throw new DomainError('not_found')
      await this.database.sessions.where({ userId: id }).delete()
    })
    return temporaryPassword
  }

  async update(actor: Actor, id: string, changes: UpdateUserRequest): Promise<User> {
    actor.requirePermission('user.manage')

    return this.database.transact(async () => {
      const user = await this.database.users.get(id)
      if (!user) throw new DomainError('not_found')
      const warehouses = await this.loadStorageWarehouses()
      const changed = applyChanges(user, changes)
      if (id === actor.userId && (changed.isLocked || changed.role !== user.role)) {
        throw new DomainError('self_change_forbidden')
      }
      requireValidWarehouses(changed, warehouses)

      await this.database.users.put(changed)
      if (changed.isLocked) await this.database.sessions.where({ userId: id }).delete()
      return toUser(changed, warehouses)
    })
  }

  private async loadStorageWarehouses(): Promise<WarehouseSummary[]> {
    const warehouses = await this.database.warehouses.orderBy('code').toArray()
    return warehouses
      .filter(({ kind }) => kind === 'storage')
      .map(({ id, code, name }) => ({ id, code, name }))
  }
}

function applyChanges(user: UserRecord, changes: UpdateUserRequest): UserRecord {
  const role = changes.role ?? user.role
  return {
    ...user,
    role,
    warehouseIds: toWarehouseIds(role, changes.warehouse_ids ?? user.warehouseIds),
    isLocked: changes.status ? changes.status === 'locked' : user.isLocked,
  }
}

function toWarehouseIds(role: UserRecord['role'], ids: readonly string[]): string[] {
  return isLimitedToWarehouses(role) ? [...new Set(ids)] : []
}

function requireValidWarehouses(user: UserRecord, warehouses: readonly WarehouseSummary[]): void {
  if (isLimitedToWarehouses(user.role) && user.warehouseIds.length === 0) {
    throw new DomainError('warehouse_required')
  }
  const unknownId = user.warehouseIds.find((id) => !warehouses.some((warehouse) => warehouse.id === id))
  if (unknownId) throw new DomainError('unknown_warehouse', { warehouse_id: unknownId })
}

function isLimitedToWarehouses(role: UserRecord['role']): boolean {
  return WAREHOUSE_SCOPED_ROLES.includes(role)
}

function toUser(user: UserRecord, warehouses: readonly WarehouseSummary[]): User {
  return {
    id: user.id,
    email: user.email,
    full_name: user.fullName,
    role: user.role,
    status: user.isLocked ? 'locked' : 'active',
    warehouses: warehouses.filter(({ id }) => user.warehouseIds.includes(id)),
  }
}

function isMatch(user: User, { q = '', role, status }: UserQuery): boolean {
  return (
    toSearchText(`${user.full_name} ${user.email}`).includes(toSearchText(q)) &&
    (!role || user.role === role) &&
    (!status || user.status === status)
  )
}

function comparing(sort: UserQuery['sort']): (a: User, b: User) => number {
  const compare = {
    full_name: (a: User, b: User) => COLLATOR.compare(a.full_name, b.full_name),
    email: (a: User, b: User) => COLLATOR.compare(a.email, b.email),
    role: (a: User, b: User) => COLLATOR.compare(a.role, b.role),
  }
  switch (sort) {
    case '-full_name':
      return (a, b) => compare.full_name(b, a)
    case '-email':
      return (a, b) => compare.email(b, a)
    case '-role':
      return (a, b) => compare.role(b, a)
    default:
      return compare[sort]
  }
}
