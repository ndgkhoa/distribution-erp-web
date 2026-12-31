# Phase 5: Inventory

**Status:** Not started (0/7)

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

## Done when
- [ ] A product with stock movements can be stopped, not deleted; its used conversion factors cannot change
- [ ] A warehouse that still holds stock or has open documents cannot be taken out of use
- [ ] On hand equals the sum of movements after any sequence, cancellations included
- [ ] 10 at 100 then 10 at 120 averages 110, and an issue leaves it unchanged
- [ ] A movement during a count is not lost by posting it
- [ ] A transfer never changes the company total; the destination warehouse cannot dispatch
- [ ] Cancelling at a later average restores quantity and value

## Risks
- Rounding: value = quantity × average can drift. Store value and quantity, derive the average, and write the rule down.
