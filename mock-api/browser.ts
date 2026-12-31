import { setupWorker } from 'msw/browser'

import { systemClock } from '#kernel/clock.ts'
import { Database } from '#mock-api/database.ts'
import { createHandlers } from '#mock-api/handlers.ts'
import { seedDatabase } from '#mock-api/seed/seed-database.ts'

export async function startMockApi(): Promise<void> {
  const database = new Database('distribution-erp')
  await seedDatabase(database)
  const worker = setupWorker(...createHandlers(database, systemClock))
  await worker.start({ onUnhandledFrame: 'bypass', quiet: true })
}
