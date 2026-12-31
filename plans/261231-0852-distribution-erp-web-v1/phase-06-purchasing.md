# Phase 6: Purchasing

**Status:** Not started (0/10)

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
- [ ] Confirm dialog that asks for a reason, for rejecting and cancelling an order
- [ ] Search-as-you-type field, for choosing a supplier and the product of a line

## Done when
- [ ] A conversion factor used on an order cannot change; rejected goods are visible in the quarantine location
- [ ] A partner on an order can be made inactive, not deleted
- [ ] Every row of the transition table is tested, allowed and refused
- [ ] The creator cannot approve, admins included; the button says why
- [ ] The form total equals the API total for the same lines
- [ ] Posting twice with one key adds stock once
- [ ] Rejected goods are not available for sale
- [ ] Playwright: buyer orders, manager approves, warehouse receives in two parts
