import { DomainError } from '#kernel/domain-error.ts'
import type { Database } from '#mock-api/database.ts'
import type { Me } from '#mock-api/generated/types.gen.ts'
import type { Actor } from '#mock-api/identity/actor.ts'
import type { UserRecord } from '#mock-api/identity/identity-records.ts'
import { hashPassword, isPasswordCorrect } from '#mock-api/identity/password.ts'

export class ProfileService {
  private readonly database: Database

  constructor(database: Database) {
    this.database = database
  }

  async getMe(actor: Actor): Promise<Me> {
    const user = await this.loadUser(actor)
    const warehouses = await this.database.warehouses.orderBy('code').toArray()

    return {
      id: user.id,
      email: user.email,
      full_name: user.fullName,
      role: user.role,
      must_change_password: actor.mustChangePassword,
      permissions: [...actor.permissions],
      warehouses: warehouses
        .filter(({ id, kind }) => kind === 'storage' && actor.worksIn(id))
        .map(({ id, code, name }) => ({ id, code, name })),
    }
  }

  async changePassword(actor: Actor, currentPassword: string, newPassword: string): Promise<void> {
    const user = await this.loadUser(actor)
    if (!(await isPasswordCorrect(currentPassword, user.passwordHash))) {
      throw new DomainError('password_incorrect')
    }
    if (newPassword === currentPassword) throw new DomainError('password_unchanged')
    const passwordHash = await hashPassword(newPassword)

    await this.database.transact(async () => {
      await this.database.users.update(user.id, { passwordHash, isPasswordTemporary: false })
      await this.database.sessions
        .where({ userId: user.id })
        .filter(({ id }) => id !== actor.sessionId)
        .delete()
    })
  }

  private async loadUser(actor: Actor): Promise<UserRecord> {
    const user = await this.database.users.get(actor.userId)
    if (!user) throw new DomainError('unauthenticated')
    return user
  }
}
