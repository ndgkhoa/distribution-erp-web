# Phase 4: Settings, catalogue, partners, users

**Status:** In progress (2/10)

**Goal:** the records that documents refer to.
**Screens:** 4–6 products, 18–19 partners, 20 users, 30 settings
**Rules:** [units](../../docs/business-rules.md#units), [money and VAT](../../docs/business-rules.md#money-and-vat), [permissions](../../docs/business-rules.md#permissions)

## Scope
- Settings: warehouses, categories, units, VAT rates with dates, approval threshold, discount limit.
- Products: SKU, barcode, base unit and conversions, prices, reorder point, VAT category, stop selling.
- Partners: customer, supplier or both; tax code, addresses, payment terms.
- Users: role, warehouses, lock.

## Steps
For each area: contract → service → handlers → Bruno → screens. Plain records, no aggregate. Order: settings, users, products, partners.

## Decide first
- Check VAT law from 01/01/2027 before seeding rates.
- Tax code format: 10 or 13 digits, and individuals' identity numbers. Confirm the current rule.

## Todo
- [x] Users: list, role, warehouses, lock
- [ ] Users: create an account; decide first how the person gets the first password
- [ ] Settings
- [ ] Products
- [ ] Partners

## Done when
- [ ] Without `product.cost`, no response contains a cost
- [ ] Unique SKU, barcode and tax code, refused by the API with the error on the field
- [ ] A record in use can be deactivated, not deleted; a used conversion factor cannot change
- [ ] VAT periods of one category cannot overlap
- [x] Nobody can lock or demote themselves; a changed role applies on the next request
