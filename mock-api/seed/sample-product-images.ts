import type { ProductImageRecord } from '#mock-api/catalog/product-record.ts'

const SHAPES = {
  bottle:
    '<rect x="86" y="28" width="28" height="16" rx="4" fill="#334155"/><path d="M88 46h24v22c0 12 16 16 16 36v58a12 12 0 0 1-12 12H84a12 12 0 0 1-12-12v-58c0-20 16-24 16-36z" fill="COLOR"/><rect x="72" y="112" width="56" height="36" fill="#fff" opacity=".85"/>',
  can: '<rect x="66" y="44" width="68" height="120" rx="12" fill="COLOR"/><path d="M72 44h56l-6-10H78zM72 164h56l-6 8H78z" fill="#94a3b8"/><circle cx="100" cy="104" r="20" fill="#fff" opacity=".85"/>',
  packet:
    '<path d="M58 40h84l-5 9 5 9v92l-5 9 5 9H58l5-9-5-9V58l5-9z" fill="COLOR"/><rect x="72" y="76" width="56" height="42" rx="8" fill="#fff" opacity=".85"/>',
  box: '<path d="M52 70l48-22 48 22v66l-48 24-48-24z" fill="COLOR"/><path d="M52 70l48 22 48-22M100 92v68" stroke="#fff" stroke-width="4" fill="none" opacity=".85"/>',
  carton:
    '<path d="M68 70l12-32h40l12 32z" fill="#cbd5e1"/><rect x="68" y="70" width="64" height="100" rx="4" fill="COLOR"/><rect x="78" y="96" width="44" height="40" rx="6" fill="#fff" opacity=".85"/>',
  tube: '<path d="M66 44h68l-10 104H76z" fill="COLOR"/><rect x="80" y="150" width="40" height="20" rx="4" fill="#334155"/><rect x="80" y="72" width="40" height="34" rx="6" fill="#fff" opacity=".85"/>',
} as const satisfies Record<ProductShape, string>

export const PRODUCT_SHAPES = ['bottle', 'can', 'packet', 'box', 'carton', 'tube'] as const

type ProductShape = (typeof PRODUCT_SHAPES)[number]

export function drawProduct(id: string, shape: ProductShape, color: string): ProductImageRecord {
  const drawing = SHAPES[shape].replace('COLOR', color)
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><rect width="200" height="200" fill="#f1f5f9"/>${drawing}</svg>`
  const { buffer } = new TextEncoder().encode(svg).slice()
  return { id, mediaType: 'image/svg+xml', content: buffer }
}
