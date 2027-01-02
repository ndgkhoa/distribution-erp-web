import { beforeEach, describe, expect, it } from 'vitest'

import { zMe, zProblem, zSession } from '#mock-api/generated/zod.gen.ts'
import { SAMPLE_PASSWORD } from '#mock-api/seed/sample-users.ts'
import { TestApi } from '#mock-api/testing/test-api.ts'

const NEW_PASSWORD = 'a-much-better-password'

let api: TestApi

beforeEach(async () => {
  api = await TestApi.start()
})

async function signIn(email: string): Promise<string> {
  return zSession.parse(await (await api.signIn(email)).json()).access_token
}

describe('GET /v1/me', () => {
  it.each([
    { email: 'admin@erp.example', permissionCount: 25, warehouses: ['HCM', 'HN'] },
    { email: 'manager@erp.example', permissionCount: 18, warehouses: ['HCM', 'HN'] },
    { email: 'accountant@erp.example', permissionCount: 8, warehouses: ['HCM', 'HN'] },
    { email: 'buyer@erp.example', permissionCount: 6, warehouses: ['HCM', 'HN'] },
    { email: 'warehouse.hcm@erp.example', permissionCount: 8, warehouses: ['HCM'] },
    { email: 'sales@erp.example', permissionCount: 6, warehouses: ['HCM', 'HN'] },
  ])('gives $email its permissions and warehouses', async ({ email, permissionCount, warehouses }) => {
    const response = await api.send('GET', '/v1/me', { token: await signIn(email) })

    const me = zMe.parse(await response.json())
    expect(me.permissions).toHaveLength(permissionCount)
    expect(me.warehouses.map(({ code }) => code)).toEqual(warehouses)
  })

  it('refuses a request without a token', async () => {
    expect((await api.send('GET', '/v1/me')).status).toBe(401)
  })
})

describe('PUT /v1/me/password', () => {
  it('changes the password and ends the other sessions', async () => {
    const token = await signIn('sales@erp.example')
    const otherToken = await signIn('sales@erp.example')
    const body = { current_password: SAMPLE_PASSWORD, new_password: NEW_PASSWORD }

    const response = await api.send('PUT', '/v1/me/password', { token, body })

    expect(response.status).toBe(204)
    expect((await api.send('GET', '/v1/me', { token })).status).toBe(200)
    expect((await api.send('GET', '/v1/me', { token: otherToken })).status).toBe(401)
    expect((await api.signIn('sales@erp.example')).status).toBe(401)
    expect((await api.signIn('sales@erp.example', NEW_PASSWORD)).status).toBe(201)
  })

  it('refuses a wrong current password', async () => {
    const token = await signIn('sales@erp.example')
    const body = { current_password: 'wrong', new_password: NEW_PASSWORD }

    const response = await api.send('PUT', '/v1/me/password', { token, body })

    expect(response.status).toBe(422)
    expect(zProblem.parse(await response.json()).code).toBe('password_incorrect')
  })
})
