# Phase 7: Sales

**Status:** Not started (0/6)

**Screens:** 14–17, 23–24
**Rules:** [sales order](../../docs/business-rules.md#sales-order), [delivery](../../docs/business-rules.md#delivery)

## Scope
- Order: draft, confirm with reservation, cancel, close; discount limit.
- Delivery: partial, cost at posting, cancel.
- Print: order, and delivery on form 02-VT.

## Steps
1. Reservation in inventory: reserve, consume, release.
2. `SalesOrder` and its policy.
3. Delivery aggregate; `PostDelivery` in one transaction.
4. Screens, following purchasing file by file.

## Done when
- [ ] A transfer cannot take goods reserved for a sales order
- [ ] Two orders for the last units: one is confirmed, the other is refused naming the short line
- [ ] Reserved equals the open quantity of confirmed orders after any sequence
- [ ] A discount above the limit is refused without `sale.override`
- [ ] Sales staff cannot open a colleague's order, even by URL
- [ ] Playwright: the full flow from buying to delivering

## Risks
- Copying purchasing and diverging. Extract what is truly the same only now, with two real cases.
