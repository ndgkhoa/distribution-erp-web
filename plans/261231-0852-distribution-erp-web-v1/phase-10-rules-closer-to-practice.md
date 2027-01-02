# Phase 10: Rules closer to practice

**Status:** In progress (4/6)

**Screens:** stock counts, purchase and sales orders, deliveries, dashboard, goods in quarantine

## Scope
On 2027-01-02 every rule was compared with the code and with how distributors work. The code followed the rules; some rules did not hold. The owner agreed to change them.

## Decided by the owner
- A count compares with the stock on hand when the quantity is entered.
- Who created, edited or submitted a purchase order never approves it.
- Cancelling a delivery lowers the revenue of the day it is cancelled.
- Rejected goods can go back to the supplier or be destroyed.
- Submitting or confirming takes the VAT rate of that day and refuses a stopped product.
- The history keeps every change.

## Later
Receivables and credit limits first; then batches and expiry dates, partial customer returns, transport in the cost of goods, e-invoices, promotions and price lists.

## Done when
- [x] Goods that leave before they are counted are not taken out twice
- [x] A manager who changed or sent an order cannot approve it
- [x] An order takes the VAT rate of the day it is submitted or confirmed, and no stopped product
- [x] The history of each document shows every field that changed
- [ ] Cancelling a delivery leaves the revenue of earlier periods as it was
- [ ] Rejected goods can leave quarantine, so its warehouse can be taken out of use
