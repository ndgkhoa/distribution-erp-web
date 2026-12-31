export function useIdempotencyKey(): { keyFor: (request: unknown) => string } {
  let lastRequest = ''
  let lastKey = ''

  function keyFor(request: unknown): string {
    const text = JSON.stringify(request)
    if (text !== lastRequest) {
      lastRequest = text
      lastKey = crypto.randomUUID()
    }
    return lastKey
  }

  return { keyFor }
}
