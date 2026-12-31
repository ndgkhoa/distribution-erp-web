import { setupWorker } from 'msw/browser'

import { systemClock } from '#kernel/clock.ts'
import { Database } from '#mock-api/database.ts'
import { createHandlers } from '#mock-api/handlers.ts'
import { seedDatabase } from '#mock-api/seed/seed-database.ts'

const database = new Database('distribution-erp')

export async function startMockApi(): Promise<void> {
  await seedDatabase(database)
  const worker = setupWorker(...createHandlers(database, systemClock))
  await worker.start({ onUnhandledFrame: 'bypass', quiet: true })
}

export async function resetSampleData(): Promise<void> {
  await database.clear()
  await seedDatabase(database)
}
