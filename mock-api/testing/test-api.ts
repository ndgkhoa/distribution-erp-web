import 'fake-indexeddb/auto'

import { getResponse } from 'msw'

import { Database } from '#mock-api/database.ts'
import { createHandlers } from '#mock-api/handlers.ts'
import { SAMPLE_PASSWORD } from '#mock-api/seed/sample-users.ts'
import { FIXED_SAMPLE, seedDatabase } from '#mock-api/seed/seed-database.ts'

const BASE_URL = 'http://localhost'
const START = new Date('2027-01-04T02:00:00Z')

interface RequestOptions {
  readonly token?: string
  readonly cookie?: string
  readonly idempotencyKey?: string
  readonly body?: unknown
}

export class TestApi {
  readonly database: Database
  private readonly handlers: ReturnType<typeof createHandlers>
  private now = START.getTime()

  private constructor(database: Database) {
    this.database = database
    this.handlers = createHandlers(database, () => new Date(this.now))
  }

  static async start(): Promise<TestApi> {
    const database = new Database(crypto.randomUUID())
    await seedDatabase(database, FIXED_SAMPLE)
    return new TestApi(database)
  }

  advanceSeconds(seconds: number): void {
    this.now += seconds * 1000
  }

  async send(method: string, path: string, options: RequestOptions = {}): Promise<Response> {
    const headers = new Headers({ 'Content-Type': 'application/json' })
    if (options.token) headers.set('Authorization', `Bearer ${options.token}`)
    if (options.cookie) headers.set('Cookie', options.cookie)
    if (options.idempotencyKey) headers.set('Idempotency-Key', options.idempotencyKey)
    const body = toRequestBody(options.body)

    const request = new Request(new URL(path, BASE_URL), { method, headers, body })
    const response = await getResponse(this.handlers, request, { baseUrl: BASE_URL })
    if (!response) throw new Error(`No handler for ${method} ${path}`)
    return response
  }

  async signIn(email: string, password = SAMPLE_PASSWORD): Promise<Response> {
    return this.send('POST', '/v1/sessions', { body: { email, password } })
  }
}

function toRequestBody(body: unknown): BodyInit | null {
  if (body === undefined) return null
  return body instanceof ArrayBuffer ? body : JSON.stringify(body)
}
