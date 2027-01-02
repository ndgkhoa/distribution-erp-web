# Phase 11: Receivables and credit limits

**Status:** In progress (4/7)

**Screens:** payments, payment form, payment detail and print; customer debts, customer ledger

## Scope
What a customer owes, the money they pay, and a limit on how much they may owe. Three pull requests, each useful by itself: payments; credit limit; overdue debts.

## Decided by the owner
Agreed on 2027-01-02; the rules are in [business rules](../../docs/business-rules.md#receivables).
- A debt arises with a posted delivery, VAT included, and is due after the payment terms.
- An accountant role records payments. Managers cancel them. Sales staff only see what a customer owes.
- Money pays the earliest debt first unless the accountant chooses; the rest is a prepayment.
- Credit limit: debts + confirmed orders not delivered yet + this order − prepayments. Empty means no limit, 0 means payment in advance.
- Confirming an order is refused above the limit or with overdue debts; a manager may let it through with a reason.
- Only managers change the credit limit and the payment terms.
- Overdue debts are grouped by 1–30, 31–60, 61–90 and over 90 days.

## Not now
Debts to suppliers, opening balances of older books, e-invoices, late interest.

## Done when
- [x] A posted delivery makes a debt with its due date, and the parts of an order add up to its total
- [x] The accountant records, splits and prints a payment; a manager cancels it and the debt comes back
- [x] A cancelled delivery leaves a prepayment, and a prepayment pays the next delivery
- [x] A customer shows what is owed, to sales staff as well
- [ ] An order above the credit limit or of a customer with overdue debts is refused, unless a manager lets it through
- [ ] Only managers change the credit limit and the payment terms
- [ ] Debts by age, a ledger per customer, and overdue debts on the dashboard
