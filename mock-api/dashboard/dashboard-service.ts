import type { z } from 'zod'

import type { Clock } from '#kernel/clock.ts'
import { addDays, daysBetween, isWithin } from '#kernel/local-date.ts'
import type { Database } from '#mock-api/database.ts'
import type { DailyFigures, Dashboard, PeriodFigures, ProductSales } from '#mock-api/generated/types.gen.ts'
import type { zGetDashboardQuery } from '#mock-api/generated/zod.gen.ts'
import { ValidationError } from '#mock-api/http/problem.ts'
import type { Actor } from '#mock-api/identity/actor.ts'
import { StockService } from '#mock-api/inventory/stock-service.ts'
import { loadStockProducts } from '#mock-api/inventory/stock-view.ts'
import { ReceivableService } from '#mock-api/receivables/receivable-service.ts'
import { DeliveryRepository } from '#mock-api/sales/delivery-repository.ts'

type Period = z.output<typeof zGetDashboardQuery>

interface Sale extends PeriodFigures {
  readonly date: string
  readonly productId: string
  readonly quantity: number
}

const MAX_DAYS = 366
const TOP_PRODUCTS = 5

export class DashboardService {
  private readonly database: Database
  private readonly stock: StockService
  private readonly receivables: ReceivableService

  constructor(database: Database, clock: Clock) {
    this.database = database
    this.receivables = new ReceivableService(database, clock)
    this.stock = new StockService(database)
  }

  async get(actor: Actor, { from, to }: Period): Promise<Dashboard> {
    actor.requirePermission('dashboard.finance')
    const length = daysBetween(from, to) + 1
    if (length < 1) throw new ValidationError([{ field: 'to', code: 'before_start' }])
    if (length > MAX_DAYS) throw new ValidationError([{ field: 'to', code: 'period_too_long' }])

    const allSales = await this.loadSales()
    const sales = allSales.filter(({ date }) => isWithin(date, { from, to }))
    const previous = { from: addDays(from, -length), to: addDays(from, -1) }
    const { value: stockValue = 0 } = await this.stock.list(actor, { page: 1, page_size: 1, sort: 'name' })
    const { totals: receivables } = await this.receivables.list(actor, { page: 1, page_size: 1 })
    return {
      period: sum(sales),
      previous: sum(allSales.filter(({ date }) => isWithin(date, previous))),
      stock_value: stockValue,
      receivables,
      days: Array.from({ length }, (_, index) => toDay(addDays(from, index), sales)),
      top_products: await this.rankProducts(sales),
    }
  }

  private async loadSales(): Promise<Sale[]> {
    const deliveries = await new DeliveryRepository(this.database).listLatestFirst()
    return deliveries.flatMap((delivery) =>
      delivery.listTurnovers().flatMap(({ date, sign }) =>
        delivery.toProps().lines.map(({ productId, quantity, revenue, value }) => ({
          date,
          productId,
          quantity: sign * quantity,
          revenue: sign * (revenue ?? 0),
          gross_profit: sign * ((revenue ?? 0) - (value ?? 0)),
        })),
      ),
    )
  }

  private async rankProducts(sales: readonly Sale[]): Promise<ProductSales[]> {
    const products = await loadStockProducts(this.database)
    return [...new Set(sales.map(({ productId }) => productId))]
      .flatMap((productId) => {
        const sold = sales.filter((sale) => sale.productId === productId)
        const product = products.get(productId)
        const quantity = sold.reduce((total, sale) => total + sale.quantity, 0)
        return product ? [{ product, quantity, revenue: sum(sold).revenue }] : []
      })
      .filter(({ revenue }) => revenue > 0)
      .toSorted((first, second) => second.revenue - first.revenue)
      .slice(0, TOP_PRODUCTS)
  }
}

function toDay(date: string, sales: readonly Sale[]): DailyFigures {
  return { date, ...sum(sales.filter((sale) => sale.date === date)) }
}

function sum(sales: readonly Sale[]): PeriodFigures {
  return {
    revenue: sales.reduce((total, { revenue }) => total + revenue, 0),
    gross_profit: sales.reduce((total, sale) => total + sale.gross_profit, 0),
  }
}
