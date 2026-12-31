import type { OrderTotals } from '#kernel/pricing.ts'
import type { Database } from '#mock-api/database.ts'
import type { HistoryRecord } from '#mock-api/documents/document-history.ts'
import type {
  NamedReference,
  OrderTotals as OrderTotalsResponse,
  PartnerContact,
  StockProduct,
} from '#mock-api/generated/types.gen.ts'
import { loadStockProducts } from '#mock-api/inventory/stock-view.ts'

interface UnitFactor {
  readonly unitId: string
  readonly factor: number
}

interface LookupMaps {
  readonly products: ReadonlyMap<string, StockProduct>
  readonly names: ReadonlyMap<string, string>
  readonly units: ReadonlyMap<string, readonly UnitFactor[]>
  readonly contacts: ReadonlyMap<string, PartnerContact>
}

export class OrderLookups {
  readonly products: ReadonlyMap<string, StockProduct>
  readonly names: ReadonlyMap<string, string>
  private readonly maps: LookupMaps

  private constructor(maps: LookupMaps) {
    this.maps = maps
    this.products = maps.products
    this.names = maps.names
  }

  static async load(database: Database): Promise<OrderLookups> {
    const partners = await database.partners.toArray()
    const users = await database.users.toArray()
    const records = [
      ...partners,
      ...(await database.warehouses.toArray()),
      ...(await database.units.toArray()),
    ]
    return new OrderLookups({
      products: await loadStockProducts(database),
      names: new Map([
        ...records.map(({ id, name }) => [id, name] as const),
        ...users.map(({ id, fullName }) => [id, fullName] as const),
      ]),
      units: new Map(
        (await database.products.toArray()).map(({ id, baseUnitId, conversions }) => [
          id,
          [{ unitId: baseUnitId, factor: 1 }, ...conversions],
        ]),
      ),
      contacts: new Map(
        partners.map(({ id, taxCode, phone, billingAddress }) => [
          id,
          { tax_code: taxCode, phone, address: billingAddress },
        ]),
      ),
    })
  }

  nameOf(id: string): string {
    return this.names.get(id) ?? ''
  }

  toReference(id: string): NamedReference {
    return { id, name: this.nameOf(id) }
  }

  unitsOf(productId: string): { unit: NamedReference; factor: number }[] {
    return (this.maps.units.get(productId) ?? []).map(({ unitId, factor }) => ({
      unit: this.toReference(unitId),
      factor,
    }))
  }

  contactOf(partnerId: string): PartnerContact {
    return this.maps.contacts.get(partnerId) ?? { tax_code: null, phone: null, address: '' }
  }

  readHistory(history: readonly HistoryRecord[]): HistoryRecord[] {
    return history.map((entry) => ({
      ...entry,
      changes: (entry.changes ?? []).map(({ field, from, to }) => ({
        field,
        from: this.toName(from),
        to: this.toName(to),
      })),
    }))
  }

  private toName(value: string | number | null): string | number | null {
    return typeof value === 'string' ? (this.names.get(value) ?? value) : value
  }
}

export function toTotalsResponse({ net, vat, total, vatByRate }: OrderTotals): OrderTotalsResponse {
  return {
    net: net.amount,
    vat: vat.amount,
    total: total.amount,
    vat_by_rate: vatByRate.map((rate) => ({
      percent: rate.percent,
      base: rate.base.amount,
      vat: rate.vat.amount,
    })),
  }
}
