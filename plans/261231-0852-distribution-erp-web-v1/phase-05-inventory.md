# Phase 5: Inventory

**Status:** In progress (10/12)

**Goal:** a ledger that is always right. Purchasing and sales only post to it.
**Screens:** 7–9, 25–29
**Rules:** [figures](../../docs/business-rules.md#stock-figures), [cost](../../docs/business-rules.md#cost), [transfer](../../docs/business-rules.md#stock-transfer), [count](../../docs/business-rules.md#stock-count)

## Scope
- `StockLedger.post(movements)`: append, update balance and average, refuse negatives.
- Balances and movements screens, low stock filter.
- Stock count with approval; stock transfer through transit.
- Opening stock in the seed, posted as documents.

## Steps
1. Ledger and moving average in the domain, with tests before anything else.
2. Balances and movements: contract, handlers, screens.
3. Count, then transfer: aggregate, service, handlers, screens.
4. Property tests over random sequences of documents.

## Todo
- [x] Ledger: post, reverse, moving average, refuse going below zero, opening stock in the sample data
- [x] Stock balances and ledger: API, both screens, stock on the product page
- [x] Stock counts: API, list, form, detail with approval
- [ ] Stock transfers: API, list, form, detail with dispatch and receipt

## Done when
- [x] A product with stock movements can be stopped, not deleted, and keeps its base unit; used conversion factors follow with the first order lines (phase 6)
- [x] A warehouse that still holds stock cannot be taken out of use
- [x] A warehouse that has open documents cannot be taken out of use (counts now; each new kind of document adds itself to `hasOpenDocuments`)
- [x] On hand equals the sum of movements after any sequence, cancellations included
- [x] 10 at 100 then 10 at 120 averages 110, and an issue leaves it unchanged
- [x] A movement during a count is not lost by posting it
- [ ] A transfer never changes the company total; the destination warehouse cannot dispatch
- [x] Cancelling at a later average restores quantity and value

## Risks
- Rounding: value = quantity × average can drift. Store value and quantity, derive the average, and write the rule down.
