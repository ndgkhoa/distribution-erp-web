import { DomainError } from '#kernel/domain-error.ts'
import { recogniseImage } from '#mock-api/catalog/image-format.ts'
import type { ProductImageRecord } from '#mock-api/catalog/product-record.ts'
import type { Database } from '#mock-api/database.ts'
import type { ProductImage } from '#mock-api/generated/types.gen.ts'
import type { Actor } from '#mock-api/identity/actor.ts'

const MAX_BYTES = 2 * 1024 * 1024

export class ProductImageService {
  private readonly database: Database

  constructor(database: Database) {
    this.database = database
  }

  async upload(actor: Actor, content: ArrayBuffer): Promise<ProductImage> {
    actor.requirePermission('product.write')
    if (content.byteLength > MAX_BYTES) throw new DomainError('image_too_large', { max_bytes: MAX_BYTES })
    const mediaType = recogniseImage(content)
    if (!mediaType) throw new DomainError('image_format_unsupported')

    const id = crypto.randomUUID()
    await this.database.productImages.add({ id, mediaType, content })
    return { id, url: `/v1/product-images/${id}` }
  }

  async get(id: string): Promise<ProductImageRecord> {
    const image = await this.database.productImages.get(id)
    if (!image) throw new DomainError('not_found')
    return image
  }
}
