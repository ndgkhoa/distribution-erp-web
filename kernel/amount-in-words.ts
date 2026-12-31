const DIGITS = ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín'] as const
const GROUPS = [
  { size: 1_000_000_000, name: 'tỷ' },
  { size: 1_000_000, name: 'triệu' },
  { size: 1000, name: 'nghìn' },
] as const

export function toAmountInWords(amount: number): string {
  if (!Number.isSafeInteger(amount) || amount < 0) {
    throw new RangeError(`Cannot write ${amount} in words`)
  }
  const text = amount === 0 ? DIGITS[0] : readNumber(amount, false).join(' ')
  return `${text.charAt(0).toUpperCase()}${text.slice(1)} đồng`
}

function readNumber(value: number, follows: boolean): string[] {
  if (value === 0) return []
  for (const { size, name } of GROUPS) {
    if (value >= size) {
      return [...readNumber(Math.floor(value / size), follows), name, ...readNumber(value % size, true)]
    }
  }
  return readGroup(value, follows)
}

function readGroup(value: number, follows: boolean): string[] {
  const hundreds = Math.floor(value / 100)
  const rest = value % 100
  const saysHundreds = follows || hundreds > 0
  return [...(saysHundreds ? [digit(hundreds), 'trăm'] : []), ...readTens(rest, saysHundreds)]
}

function readTens(value: number, follows: boolean): string[] {
  const tens = Math.floor(value / 10)
  const units = value % 10
  if (value === 0) return []
  if (tens === 0) return follows ? ['lẻ', digit(units)] : [digit(units)]
  return [...(tens === 1 ? ['mười'] : [digit(tens), 'mươi']), ...readUnits(units, tens)]
}

function readUnits(units: number, tens: number): string[] {
  if (units === 0) return []
  if (units === 5) return ['lăm']
  if (units === 1 && tens > 1) return ['mốt']
  return [digit(units)]
}

function digit(value: number): string {
  return DIGITS[value] ?? ''
}
