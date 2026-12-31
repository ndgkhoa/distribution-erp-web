import 'fake-indexeddb/auto'

import { createServer } from '@msw/serve'

import { systemClock } from '#kernel/clock.ts'
import { Database } from '#mock-api/database.ts'
import { createHandlers } from '#mock-api/handlers.ts'
import { FIXED_SAMPLE, seedDatabase } from '#mock-api/seed/seed-database.ts'

const port = Number(process.env.PORT ?? 9090)

const database = new Database('distribution-erp')
await seedDatabase(database, FIXED_SAMPLE)

const server = createServer(...createHandlers(database, systemClock)).listen(port, () => {
  console.log(`Mock API listening on http://localhost:${port}`)
})

process.once('SIGTERM', () => server.close())
process.once('SIGINT', () => server.close())
