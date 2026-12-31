# Phase 7: Sales

**Status:** In progress (5/9)

**Screens:** 14–17, 23–24
**Rules:** [sales order](../../docs/business-rules.md#sales-order), [delivery](../../docs/business-rules.md#delivery)

## Scope
- Order: draft, confirm with reservation, cancel, close; discount limit.
- Delivery: partial, cost at posting, cancel.
- Print: order, and delivery on form 02-VT.

## Steps
1. Reservation in inventory: computed from the open orders; every posting that takes goods out is checked against it.
2. `SalesOrder` and its policy.
3. Delivery aggregate; `PostDelivery` in one transaction.
4. Screens, following purchasing file by file.

## Done when
- [x] A transfer cannot take goods reserved for a sales order
- [x] Two orders for the last units: one is confirmed, the other is refused naming the short line
- [ ] Reserved equals the open quantity of confirmed orders after any sequence
- [x] A discount above the limit is refused without `sale.override`
- [x] Sales staff cannot open a colleague's order, even by URL
- [x] Sales orders can be written, confirmed, closed, cancelled and printed on screen
- [ ] Goods are delivered in parts and taken back at the same cost
- [ ] A delivery prints on form 02-VT
- [ ] Playwright: the full flow from buying to delivering

## Risks
- Copying purchasing and diverging. Extract what is truly the same only now, with two real cases.
