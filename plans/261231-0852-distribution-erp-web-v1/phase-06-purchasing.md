# Phase 6: Purchasing

**Status:** In progress (11/13)

**Screens:** 10–13, 21–22
**Rules:** [purchase order](../../docs/business-rules.md#purchase-order), [goods receipt](../../docs/business-rules.md#goods-receipt)

## Scope
- Order: draft, submit, approve, reject, cancel, close; lines with units, discount, VAT.
- Receipt: accepted and rejected quantities, partial, cancel.
- `allowed_actions`, history, linked documents.
- Print: order, and receipt on form 01-VT.

## Steps
1. `kernel/pricing.ts`: line and order totals, used by the form and the API.
2. `PurchaseOrder` and its policy, from the reference code.
3. Receipt aggregate; `PostReceipt` changes receipt, order, stock and history in one transaction.
4. Order list, form, detail; then receipts.
5. Print layouts, after comparing with the official annex.

## Shared parts this phase builds
- [x] Confirm dialog that asks for a reason, for rejecting and cancelling an order
- [x] Search-as-you-type field, for choosing a supplier and the product of a line

## Done when
- [x] A conversion factor used on an order cannot change
- [x] Rejected goods are visible in the quarantine location
- [x] A partner on an order can be made inactive, not deleted
- [x] Every row of the transition table is tested, allowed and refused
- [x] The creator cannot approve, admins included; the button says why
- [x] The form total equals the API total for the same lines
- [x] Posting twice with one key adds stock once
- [x] Rejected goods are not available for sale
- [x] Playwright: buyer orders, manager approves, warehouse receives in two parts
- [ ] A purchase order prints on A4
- [ ] A goods receipt prints on form 01-VT, compared with the official annex
