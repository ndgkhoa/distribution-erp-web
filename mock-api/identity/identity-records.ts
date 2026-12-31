import type { Role } from '#mock-api/generated/types.gen.ts'

export interface UserRecord {
  readonly id: string
  readonly email: string
  readonly fullName: string
  readonly role: Role
  readonly warehouseIds: readonly string[]
  readonly passwordHash: string
  readonly isPasswordTemporary: boolean
  readonly isLocked: boolean
}

export interface SessionRecord {
  readonly id: string
  readonly userId: string
  readonly accessTokenHash: string
  readonly accessExpiresAt: number
  readonly refreshTokenHash: string
  readonly refreshExpiresAt: number
}
