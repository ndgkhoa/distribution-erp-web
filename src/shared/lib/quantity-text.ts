const GROUPED_DIGITS = /^\d{1,3}(?:[.,\s]\d{3})*$|^\d+$/
const DISCOUNT = /^\d{1,3}(?:[.,]\d{1,2})?$/
const MAX_QUANTITY = 10_000_000
const MAX_PRICE = 1_000_000_000
const MAX_DISCOUNT = 100

export function isBlank(text: string): boolean {
  return text.trim() === ''
}

export function isQuantity(text: string): boolean {
  return GROUPED_DIGITS.test(text.trim()) && toQuantity(text) <= MAX_QUANTITY
}

export function isPrice(text: string): boolean {
  return GROUPED_DIGITS.test(text.trim()) && toQuantity(text) <= MAX_PRICE
}

export function isAmount(text: string): boolean {
  return GROUPED_DIGITS.test(text.trim())
}

export function isDiscount(text: string): boolean {
  return isBlank(text) || (DISCOUNT.test(text.trim()) && toDiscount(text) <= MAX_DISCOUNT)
}

export function toDiscount(text: string): number {
  return Number(text.trim().replace(',', '.'))
}

export function toQuantity(text: string): number {
  return Number(text.replaceAll(/\D/g, ''))
}
