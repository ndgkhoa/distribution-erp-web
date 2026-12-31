import { setupWorker } from 'msw/browser'

import { systemClock } from '#kernel/clock.ts'
import { toLocalDate } from '#kernel/local-date.ts'
import { Database } from '#mock-api/database.ts'
import { createHandlers } from '#mock-api/handlers.ts'
import { SampleCalendar } from '#mock-api/seed/sample-calendar.ts'
import { FIXED_SAMPLE, seedDatabase } from '#mock-api/seed/seed-database.ts'

const database = new Database('distribution-erp')

export async function startMockApi(isSampleFixed: boolean): Promise<() => Promise<void>> {
  await seed()
  const worker = setupWorker(...createHandlers(database, systemClock))
  await worker.start({ onUnhandledFrame: 'bypass', quiet: true })

  return async () => {
    await database.clear()
    await seed()
  }

  async function seed(): Promise<void> {
    const calendar = new SampleCalendar(toLocalDate(systemClock()))
    await seedDatabase(database, isSampleFixed ? FIXED_SAMPLE : { calendar, hasPastTrade: true })
  }
}
