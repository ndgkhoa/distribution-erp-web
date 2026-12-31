import type { HttpHandler } from 'msw/http'
import { http, HttpResponse } from 'msw/http'

import type { ProductImageService } from '#mock-api/catalog/product-image-service.ts'
import { zGetProductImagePath } from '#mock-api/generated/zod.gen.ts'
import { authenticatedEndpoint, publicEndpoint } from '#mock-api/http/endpoint.ts'
import { parseInput } from '#mock-api/http/parse-input.ts'
import type { SessionService } from '#mock-api/identity/session-service.ts'

export function createProductImageHandlers(
  sessions: SessionService,
  images: ProductImageService,
): HttpHandler[] {
  return [
    http.post(
      '/v1/product-images',
      authenticatedEndpoint(sessions, async ({ request }, actor) =>
        HttpResponse.json(await images.upload(actor, await request.arrayBuffer()), { status: 201 }),
      ),
    ),

    http.get(
      '/v1/product-images/:id',
      publicEndpoint(async ({ params }) => {
        const { mediaType, content } = await images.get(parseInput(params, zGetProductImagePath).id)
        return new HttpResponse(content, {
          headers: {
            'Content-Type': mediaType,
            'Cache-Control': 'public, max-age=31536000, immutable',
            'X-Content-Type-Options': 'nosniff',
          },
        })
      }),
    ),
  ]
}
