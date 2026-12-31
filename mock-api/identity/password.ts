import { toHex } from '#kernel/hex.ts'

const ITERATIONS = 100_000
const HASH_BITS = 256
const SALT_BYTES = 16

export async function hashPassword(password: string): Promise<string> {
  const salt = toHex(crypto.getRandomValues(new Uint8Array(SALT_BYTES)))
  return `${salt}:${await derive(password, salt)}`
}

export async function isPasswordCorrect(password: string, storedHash: string): Promise<boolean> {
  const [salt = '', expected] = storedHash.split(':')
  return (await derive(password, salt)) === expected
}

async function derive(password: string, salt: string): Promise<string> {
  const encoder = new TextEncoder()
  const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits'])
  const algorithm = { name: 'PBKDF2', hash: 'SHA-256', salt: encoder.encode(salt), iterations: ITERATIONS }
  return toHex(new Uint8Array(await crypto.subtle.deriveBits(algorithm, key, HASH_BITS)))
}
