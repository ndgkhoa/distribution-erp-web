import { beforeEach, describe, expect, it } from 'vitest'

import { zProblem, zSession } from '#mock-api/generated/zod.gen.ts'
import { ACCESS_TOKEN_SECONDS, REFRESH_TOKEN_SECONDS } from '#mock-api/identity/session-service.ts'
import { TestApi } from '#mock-api/testing/test-api.ts'

const EMAIL = 'buyer@erp.example'

let api: TestApi

beforeEach(async () => {
  api = await TestApi.start()
})

async function tokenOf(response: Response): Promise<string> {
  return zSession.parse(await response.json()).access_token
}

function cookieOf(response: Response): string {
  return response.headers.get('Set-Cookie')?.split(';')[0] ?? ''
}

async function codeOf(response: Response): Promise<string> {
  return zProblem.parse(await response.json()).code
}

describe('sign in', () => {
  it('returns an access token and hides the refresh token in an HttpOnly cookie', async () => {
    const response = await api.signIn(EMAIL)

    expect(response.status).toBe(201)
    expect(response.headers.get('Set-Cookie')).toMatch(
      /^refresh_token=.+; Path=\/v1\/sessions; HttpOnly; SameSite=Strict/,
    )
    expect((await api.send('GET', '/v1/me', { token: await tokenOf(response) })).status).toBe(200)
  })

  it('gives the same answer for a wrong password and an unknown email', async () => {
    const wrongPassword = await api.signIn(EMAIL, 'wrong')
    const unknownEmail = await api.signIn('nobody@erp.example')

    expect([wrongPassword.status, await codeOf(wrongPassword)]).toEqual([401, 'invalid_credentials'])
    expect([unknownEmail.status, await codeOf(unknownEmail)]).toEqual([401, 'invalid_credentials'])
  })

  it('names the field that is wrong', async () => {
    const response = await api.signIn('not-an-email')

    expect(response.status).toBe(400)
    expect(zProblem.parse(await response.json()).errors).toEqual([{ field: 'email', code: 'invalid_format' }])
  })

  it('refuses a locked account', async () => {
    await api.database.users.update('user-buyer', { isLocked: true })

    const response = await api.signIn(EMAIL)

    expect([response.status, await codeOf(response)]).toEqual([403, 'account_locked'])
  })
})

describe('refresh', () => {
  it('replaces the access token and keeps the refresh token for other tabs', async () => {
    const first = await api.signIn(EMAIL)

    const second = await api.send('POST', '/v1/sessions/refresh', { cookie: cookieOf(first) })
    const third = await api.send('POST', '/v1/sessions/refresh', { cookie: cookieOf(first) })

    expect([second.status, third.status]).toEqual([200, 200])
    expect(cookieOf(third)).toBe(cookieOf(first))
    expect((await api.send('GET', '/v1/me', { token: await tokenOf(second) })).status).toBe(401)
    expect((await api.send('GET', '/v1/me', { token: await tokenOf(third) })).status).toBe(200)
  })

  it('outlives the access token but not its own lifetime', async () => {
    const first = await api.signIn(EMAIL)
    const token = await tokenOf(first)

    api.advanceSeconds(ACCESS_TOKEN_SECONDS)
    const expiredAccess = await api.send('GET', '/v1/me', { token })
    const second = await api.send('POST', '/v1/sessions/refresh', { cookie: cookieOf(first) })
    api.advanceSeconds(REFRESH_TOKEN_SECONDS)
    const expiredRefresh = await api.send('POST', '/v1/sessions/refresh', { cookie: cookieOf(second) })

    expect([expiredAccess.status, second.status, expiredRefresh.status]).toEqual([401, 200, 401])
  })
})

describe('sign out', () => {
  it('ends the session and clears the cookie', async () => {
    const session = await api.signIn(EMAIL)
    const token = await tokenOf(session)

    const response = await api.send('DELETE', '/v1/sessions/current', { token })

    expect(response.status).toBe(204)
    expect(response.headers.get('Set-Cookie')).toContain('Max-Age=0')
    expect((await api.send('GET', '/v1/me', { token })).status).toBe(401)
    expect((await api.send('POST', '/v1/sessions/refresh', { cookie: cookieOf(session) })).status).toBe(401)
  })
})
