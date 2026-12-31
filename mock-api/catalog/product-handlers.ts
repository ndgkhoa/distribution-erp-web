import type { HttpHandler } from 'msw/http'
import { http, HttpResponse } from 'msw/http'

import { PRODUCT_COLUMNS } from '#mock-api/catalog/product-export.ts'
import type { ProductService } from '#mock-api/catalog/product-service.ts'
import {
  zCreateProductRequest,
  zDeleteProductPath,
  zExportProductsQuery,
  zGetProductPath,
  zListProductsQuery,
  zUpdateProductPath,
  zUpdateProductRequest,
} from '#mock-api/generated/zod.gen.ts'
import { EXPORT_PAGE, toCsvResponse } from '#mock-api/http/csv-file.ts'
import { authenticatedEndpoint } from '#mock-api/http/endpoint.ts'
import { parseInput } from '#mock-api/http/parse-input.ts'
import { readBody } from '#mock-api/http/read-body.ts'
import { readQuery } from '#mock-api/http/read-query.ts'
import type { SessionService } from '#mock-api/identity/session-service.ts'

export function createProductHandlers(sessions: SessionService, products: ProductService): HttpHandler[] {
  return [
    http.get(
      '/v1/products',
      authenticatedEndpoint(sessions, async ({ request }, actor) =>
        HttpResponse.json(await products.list(actor, readQuery(request, zListProductsQuery))),
      ),
    ),

    http.get(
      '/v1/products/export',
      authenticatedEndpoint(sessions, async ({ request }, actor) => {
        const filters = readQuery(request, zExportProductsQuery)
        const page = await products.list(actor, { ...filters, ...EXPORT_PAGE })
        return toCsvResponse('products', PRODUCT_COLUMNS, page)
      }),
    ),

    http.post(
      '/v1/products',
      authenticatedEndpoint(sessions, async ({ request }, actor) => {
        const created = await products.create(actor, await readBody(request, zCreateProductRequest))
        return HttpResponse.json(created, { status: 201 })
      }),
    ),

    http.get(
      '/v1/products/:id',
      authenticatedEndpoint(sessions, async ({ params }, actor) =>
        HttpResponse.json(await products.get(actor, parseInput(params, zGetProductPath).id)),
      ),
    ),

    http.patch(
      '/v1/products/:id',
      authenticatedEndpoint(sessions, async ({ request, params }, actor) => {
        const { id } = parseInput(params, zUpdateProductPath)
        return HttpResponse.json(
          await products.update(actor, id, await readBody(request, zUpdateProductRequest)),
        )
      }),
    ),

    http.delete(
      '/v1/products/:id',
      authenticatedEndpoint(sessions, async ({ params }, actor) => {
        await products.delete(actor, parseInput(params, zDeleteProductPath).id)
        return new HttpResponse(null, { status: 204 })
      }),
    ),
  ]
}
