import type { Clock } from '#kernel/clock.ts'
import { DomainError } from '#kernel/domain-error.ts'
import { sha256 } from '#kernel/sha256.ts'
import type { Database } from '#mock-api/database.ts'
import { Actor } from '#mock-api/identity/actor.ts'
import type { SessionRecord } from '#mock-api/identity/identity-records.ts'
import { isPasswordCorrect } from '#mock-api/identity/password.ts'

export const ACCESS_TOKEN_SECONDS = 15 * 60
export const REFRESH_TOKEN_SECONDS = 7 * 24 * 60 * 60

export interface SessionTokens {
  readonly accessToken: string
  readonly refreshToken: string
}

interface IssuedTokens {
  readonly tokens: SessionTokens
  readonly stored: Omit<SessionRecord, 'id' | 'userId'>
}

export class SessionService {
  private readonly database: Database
  private readonly clock: Clock

  constructor(database: Database, clock: Clock) {
    this.database = database
    this.clock = clock
  }

  async signIn(email: string, password: string): Promise<SessionTokens> {
    const user = await this.database.users.get({ email: email.toLowerCase() })
    if (!user || !(await isPasswordCorrect(password, user.passwordHash))) {
      throw new DomainError('invalid_credentials')
    }
    if (user.isLocked) throw new DomainError('account_locked')

    const { tokens, stored } = await this.issueTokens()
    await this.database.sessions.add({ id: crypto.randomUUID(), userId: user.id, ...stored })
    return tokens
  }

  async refresh(refreshToken: string | undefined): Promise<SessionTokens> {
    if (!refreshToken) throw new DomainError('unauthenticated')
    const refreshTokenHash = await sha256(refreshToken)
    const { tokens, stored } = await this.issueTokens(refreshToken)

    await this.database.transact(async () => {
      const session = await this.database.sessions.get({ refreshTokenHash })
      if (!session || session.refreshExpiresAt <= this.now()) throw new DomainError('unauthenticated')
      await this.loadActor(session)
      await this.database.sessions.put({ ...session, ...stored })
    })
    return tokens
  }

  async authenticate(accessToken: string | undefined): Promise<Actor> {
    if (!accessToken) throw new DomainError('unauthenticated')
    const session = await this.database.sessions.get({ accessTokenHash: await sha256(accessToken) })
    if (!session || session.accessExpiresAt <= this.now()) throw new DomainError('unauthenticated')
    return this.loadActor(session)
  }

  async signOut(actor: Actor): Promise<void> {
    await this.database.sessions.delete(actor.sessionId)
  }

  private async loadActor(session: SessionRecord): Promise<Actor> {
    const user = await this.database.users.get(session.userId)
    if (!user || user.isLocked) throw new DomainError('unauthenticated')
    return new Actor(user, session.id)
  }

  private async issueTokens(refreshToken: string = crypto.randomUUID()): Promise<IssuedTokens> {
    const tokens = { accessToken: crypto.randomUUID(), refreshToken }
    const stored = {
      accessTokenHash: await sha256(tokens.accessToken),
      accessExpiresAt: this.now() + ACCESS_TOKEN_SECONDS * 1000,
      refreshTokenHash: await sha256(tokens.refreshToken),
      refreshExpiresAt: this.now() + REFRESH_TOKEN_SECONDS * 1000,
    }
    return { tokens, stored }
  }

  private now(): number {
    return this.clock().getTime()
  }
}
