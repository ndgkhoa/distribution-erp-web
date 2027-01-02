# Screens and features

The owner agreed to the first thirty on 2026-12-31 and to the payments and receivables on 2027-01-02.

| # | Screen | Route |
|---|---|---|
| 1 | Sign in | `/login` |
| 2 | My account | `/account` |
| 3 | Dashboard | `/` |
| 4 | Products | `/products` |
| 5 | Product detail | `/products/[id]` |
| 6 | Product form | `/products/new`, `/products/[id]/edit` |
| 7 | Stock balances | `/stock` |
| 8 | Stock ledger | `/stock/movements` |
| 9 | Stock count form | `/stock/counts/new` |
| 10 | Purchase orders | `/purchase-orders` |
| 11 | Purchase order form | `/purchase-orders/new`, `/purchase-orders/[id]/edit` |
| 12 | Purchase order detail | `/purchase-orders/[id]` |
| 13 | Goods receipt form | `/receipts/new?order=` |
| 14 | Sales orders | `/sales-orders` |
| 15 | Sales order form | `/sales-orders/new`, `/sales-orders/[id]/edit` |
| 16 | Sales order detail | `/sales-orders/[id]` |
| 17 | Delivery form | `/deliveries/new?order=` |
| 18 | Partners | `/partners` |
| 19 | Partner detail | `/partners/[id]` |
| 20 | Users | `/users` |
| 21 | Goods receipts | `/receipts` |
| 22 | Goods receipt detail and print | `/receipts/[id]` |
| 23 | Deliveries | `/deliveries` |
| 24 | Delivery detail and print | `/deliveries/[id]` |
| 25 | Stock counts | `/stock/counts` |
| 26 | Stock count detail | `/stock/counts/[id]` |
| 27 | Stock transfers | `/stock/transfers` |
| 28 | Stock transfer form | `/stock/transfers/new` |
| 29 | Stock transfer detail | `/stock/transfers/[id]` |
| 30 | Settings | `/settings` |
| 31 | Payments | `/payments` |
| 32 | Payment form | `/payments/new`, `/payments/[id]/allocations` |
| 33 | Payment detail and print | `/payments/[id]` |
| 34 | Receivables by age | `/receivables` |
| 35 | Customer ledger | `/receivables/[id]` |

Why 21 to 30 exist: receipts and deliveries are legal vouchers that staff look up, print and cancel, so a form alone is not enough; a count needs approval; two warehouses need transfers; warehouses, categories, units, VAT rates and limits have to be maintained somewhere.

`403` and `404` pages come on top.

## What each screen does

- **Dashboard:** revenue, gross profit, stock value, overdue debts, orders to approve, low stock, revenue chart, period filter. Every figure opens the matching filtered list. Without `dashboard.finance`: only work waiting for that person.
- **Lists:** search, filters, sorting and paging by the API, all in the URL; column visibility; CSV export of the filtered result; row click opens the detail.
- **Product detail:** stock per warehouse, movements, open orders, units, cost if permitted.
- **Order forms:** keyboard entry of lines, product search by SKU, name or barcode, live totals, available stock per line, warning before leaving unsaved changes.
- **Order detail:** status, progress, lines with ordered, done and open quantities, linked documents, history, actions from `allowed_actions`, print.
- **Receipt and delivery forms:** prefilled with the open quantity of the order.
- **Partners:** customers and suppliers, tax code, addresses, payment terms, credit limit, order history. A partner with orders is deactivated, never deleted.
- **Receivables by age:** every customer that owes or paid in advance, the most overdue first; each name opens the ledger.
- **Customer ledger:** opening balance, deliveries, payments and cancellations of a period, closing balance; CSV export.
- **Payment form:** the open debts of the customer, the amount spread over them by due date; each line can be changed.
- **Draft of a sales order:** also what the customer owes, and how far the order goes above the credit limit. A manager may let it through with a reason.
- **Partner detail of a customer:** also the credit limit, what is owed, when it is due and the prepayment left.
- **Users:** role, warehouses, lock. Nobody can lock or demote themselves.
- **Search:** `Ctrl+K` or `⌘K` from any screen, over products, partners and documents; at most five of each kind, only what this user may open; `Enter` opens the first.
- **Everywhere:** vi and en, light and dark.

## States every screen handles
Loading, empty, no results for this filter, error with retry, no permission, stale version. Forms also: field errors from the API shown on the field, and a double click that creates one document.
