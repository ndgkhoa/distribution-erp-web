import type { Database } from '#mock-api/database.ts'
import { hashPassword } from '#mock-api/identity/password.ts'
import { SAMPLE_PASSWORD, SAMPLE_USERS } from '#mock-api/seed/sample-users.ts'
import { SAMPLE_WAREHOUSES } from '#mock-api/seed/sample-warehouses.ts'

export async function seedDatabase(database: Database): Promise<void> {
  if ((await database.users.count()) > 0) return
  const passwordHash = await hashPassword(SAMPLE_PASSWORD)

  await database.transact(async () => {
    await database.warehouses.bulkPut(SAMPLE_WAREHOUSES)
    await database.users.bulkPut(
      SAMPLE_USERS.map((user) => ({ ...user, passwordHash, isPasswordTemporary: false, isLocked: false })),
    )
  })
}
