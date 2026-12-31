import type { Database } from '#mock-api/database.ts'

export async function isCategoryUsed(database: Database, id: string): Promise<boolean> {
  return (await database.products.where({ categoryId: id }).count()) > 0
}

export async function isUnitUsed(database: Database, id: string): Promise<boolean> {
  const products = await database.products.toArray()
  return products.some(
    ({ baseUnitId, conversions }) => baseUnitId === id || conversions.some(({ unitId }) => unitId === id),
  )
}
