import { createServer } from '@msw/serve'

import { handlers } from '#mock-api/handlers.ts'

const port = Number(process.env.PORT ?? 9090)

const server = createServer(...handlers).listen(port, () => {
  console.log(`Mock API listening on http://localhost:${port}`)
})

process.once('SIGTERM', () => server.close())
process.once('SIGINT', () => server.close())
