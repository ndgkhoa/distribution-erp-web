import { beforeEach, describe, expect, it } from 'vitest'
import { z } from 'zod'

import {
  zExportDeliveriesQuery,
  zExportGoodsReceiptsQuery,
  zExportPartnersQuery,
  zExportProductsQuery,
  zExportPurchaseOrdersQuery,
  zExportSalesOrdersQuery,
  zExportStockMovementsQuery,
  zExportStockQuery,
  zListDeliveriesQuery,
  zListGoodsReceiptsQuery,
  zListPartnersQuery,
  zListProductsQuery,
  zListPurchaseOrdersQuery,
  zListSalesOrdersQuery,
  zListStockMovementsQuery,
  zListStockQuery,
  zProblem,
  zSession,
} from '#mock-api/generated/zod.gen.ts'
import { TestApi } from '#mock-api/testing/test-api.ts'

const LISTS = [
  {
    path: '/v1/products',
    filter: 'q=nuoc',
    listQuery: zListProductsQuery,
    exportQuery: zExportProductsQuery,
  },
  {
    path: '/v1/partners',
    filter: 'role=customer',
    listQuery: zListPartnersQuery,
    exportQuery: zExportPartnersQuery,
  },
  { path: '/v1/stock', filter: 'level=low', listQuery: zListStockQuery, exportQuery: zExportStockQuery },
  {
    path: '/v1/stock-movements',
    filter: 'document_type=goods_receipt',
    listQuery: zListStockMovementsQuery,
    exportQuery: zExportStockMovementsQuery,
  },
  {
    path: '/v1/purchase-orders',
    filter: 'status=approved',
    listQuery: zListPurchaseOrdersQuery,
    exportQuery: zExportPurchaseOrdersQuery,
  },
  {
    path: '/v1/goods-receipts',
    filter: 'status=posted',
    listQuery: zListGoodsReceiptsQuery,
    exportQuery: zExportGoodsReceiptsQuery,
  },
  {
    path: '/v1/sales-orders',
    filter: 'status=draft',
    listQuery: zListSalesOrdersQuery,
    exportQuery: zExportSalesOrdersQuery,
  },
  {
    path: '/v1/deliveries',
    filter: 'status=posted',
    listQuery: zListDeliveriesQuery,
    exportQuery: zExportDeliveriesQuery,
  },
] as const
const zPage = z.object({ total: z.number() })

let api: TestApi

async function sendAs(user: string, path: string): Promise<Response> {
  const { access_token: token } = zSession.parse(await (await api.signIn(`${user}@erp.example`)).json())
  return api.send('GET', path, { token })
}

async function readLines(user: string, path: string): Promise<string[]> {
  return (await (await sendAs(user, path)).text()).split('\r\n').slice(0, -1)
}

beforeEach(async () => {
  api = await TestApi.start()
})

describe('GET a list as CSV', () => {
  it.each(LISTS)('$path exports every row the filters leave', async ({ path, filter }) => {
    const { total } = zPage.parse(await (await sendAs('admin', `${path}?${filter}`)).json())
    const response = await sendAs('admin', `${path}/export?${filter}`)

    expect(response.headers.get('Content-Type')).toBe('text/csv; charset=utf-8')
    expect((await response.text()).split('\r\n')).toHaveLength(total + 2)
    expect(total).toBeGreaterThan(0)
  })

  it.each(LISTS)('$path takes the same filters as the list', ({ listQuery, exportQuery }) => {
    const filters = Object.keys(listQuery.shape).filter((name) => !name.startsWith('page'))

    expect(Object.keys(exportQuery.shape)).toEqual(filters)
  })

  it('leaves the cost out for who may not see it', async () => {
    const [salesHeader] = await readLines('sales', '/v1/stock/export')
    const [managerHeader] = await readLines('manager', '/v1/stock/export')

    expect(salesHeader).not.toContain('Giá vốn')
    expect(managerHeader).toContain('Giá vốn')
  })

  it('has only the documents this user may open', async () => {
    const all = await readLines('admin', '/v1/stock-movements/export')
    const own = await readLines('warehouse.hn', '/v1/stock-movements/export')

    expect(own.length).toBeLessThan(all.length)
    expect(own.slice(1).every((line) => line.includes('Kho Long Biên'))).toBe(true)
  })

  it('is refused without the permission of the list', async () => {
    const response = await sendAs('sales', '/v1/purchase-orders/export')

    expect(response.status).toBe(403)
    expect(zProblem.parse(await response.json()).code).toBe('forbidden')
  })
})
