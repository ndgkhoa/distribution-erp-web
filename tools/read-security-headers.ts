import { readFileSync } from 'node:fs'

const HEADERS_FILE = new URL('../public/_headers', import.meta.url)
const EVERY_PATH = '/*\n'

export function readSecurityHeaders(): Record<string, string> {
  const [block = ''] = readFileSync(HEADERS_FILE, 'utf8').split(EVERY_PATH).slice(1)
  const [lines = ''] = block.split('\n\n')
  return Object.fromEntries(
    lines
      .trim()
      .split('\n')
      .map((line) => {
        const [name = '', ...value] = line.trim().split(': ')
        return [name, value.join(': ')]
      }),
  )
}
