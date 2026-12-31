const GROUPED_DIGITS = /^\d{1,3}(?:[.,\s]\d{3})*$|^\d+$/
const MAX_QUANTITY = 10_000_000

export function isBlank(text: string): boolean {
  return text.trim() === ''
}

export function isQuantity(text: string): boolean {
  return GROUPED_DIGITS.test(text.trim()) && toQuantity(text) <= MAX_QUANTITY
}

export function toQuantity(text: string): number {
  return Number(text.replaceAll(/\D/g, ''))
}
