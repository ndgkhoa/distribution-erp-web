export type TaxpayerKind = 'company' | 'branch' | 'individual'

const FORMATS: Readonly<Record<TaxpayerKind, RegExp>> = {
  company: /^\d{10}$/,
  branch: /^\d{10}-(?!000)\d{3}$/,
  individual: /^\d{12}$/,
}
const WEIGHTS = [31, 29, 23, 19, 17, 13, 7, 5, 3]
const CHECK_DIGIT_INDEX = 9

export function isTaxCode(kind: TaxpayerKind, code: string): boolean {
  if (!FORMATS[kind].test(code)) return false
  return kind === 'individual' || Number(code[CHECK_DIGIT_INDEX]) === checkDigitOf(code)
}

function checkDigitOf(code: string): number {
  const sum = WEIGHTS.reduce((total, weight, index) => total + weight * Number(code[index]), 0)
  return 10 - (sum % 11)
}
