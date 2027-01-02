# Business rules

The source of truth for behaviour. Sources: the ERPNext manual (linked per section) and Vietnamese voucher forms. Lines marked **Decision** are ours, chosen for v1; changing one needs the owner's agreement. The owner confirmed the buyer role and the refusal of sales orders short of stock on 2026-12-31.

## Vocabulary

| Term | Vietnamese | Number |
|---|---|---|
| Purchase order | Đơn mua hàng | `PO-2026-00012` |
| Goods receipt | Phiếu nhập kho | `GR-2026-00012` |
| Sales order | Đơn bán hàng | `SO-2026-00012` |
| Delivery | Phiếu xuất kho | `DO-2026-00012` |
| Payment | Phiếu thu | `PM-2026-00012` |
| Stock transfer | Phiếu chuyển kho | `TF-2026-00012` |
| Stock count | Phiếu kiểm kê | `SC-2026-00012` |

One word per concept everywhere: never `import`, `inbound` or `GRN` for a receipt. Numbers are given on creation, per type and year, and never reused. A cancelled document keeps its number.

## Documents
- An order is a commitment. It never changes stock on hand; a receipt or delivery does ([purchase order](https://docs.frappe.io/erpnext/purchase-order)).
- Drafts are editable. Posted documents are not: correct them by cancelling and creating a new one ([immutable ledger](https://docs.frappe.io/erpnext/immutable-ledger-in-erpnext)).
- Cancelling, closing and rejecting need a reason.
- Every document keeps a history: who, when, action, old and new values. A line that stays tells its quantity, unit, price, discount and VAT rate; an added or removed line tells its quantity, and the total tells the rest.
- Every document has a `version`. Saving an old version is `409 version_conflict`; the user reloads, nothing is overwritten.
- Creating and posting take an `Idempotency-Key`; a repeat returns the first result.
- **Decision:** the posting date is always now. Backdating changes later costs, so v1 does not allow it.

## Purchase order

`draft → pending_approval → approved → completed`

| From | Action | To | Rule |
|---|---|---|---|
| draft | submit | pending_approval | At least one line; supplier active; every product still on sale |
| pending_approval | approve | approved | Needs `purchase.approve`; never someone who created, edited or submitted it, admins included |
| pending_approval | reject | draft | Reason |
| draft, pending_approval, approved | cancel | cancelled | Reason; nothing received yet |
| approved | close | closed | Reason; the rest will never arrive. Posted receipts stay |
| approved | last receipt posted | completed | Automatic |
| completed | receipt cancelled | approved | Automatic |

Progress is separate from status, as in ERPNext: `receipt_status` is `none`, `partial` or `full`, computed from the lines. Do not add a `partially_received` status.

**Decision:** an approval threshold setting exists and defaults to 0, so every order needs approval. Above 0, a smaller order is approved on submit and the history says so. The total with VAT is what counts.

- **Decision:** the order names the warehouse, and its receipts go there. Warehouse staff see the orders of their own warehouses.
- **Decision:** a product is on one line only, in the unit it is bought in. A unit used on an order keeps its factor.
- Nobody approves an order they created, edited or submitted, as with a stock count; an order below the threshold needs no approval. The owner agreed on 2027-01-02: before, a manager could raise a colleague's draft and approve it alone.

## Goods receipt

`draft → posted → cancelled` ([purchase receipt](https://docs.frappe.io/erpnext/purchase-receipt))

- Made from an approved purchase order. One order can have many receipts.
- Each line records accepted and rejected quantity. Accepted goods enter the warehouse of the order; rejected goods enter its quarantine location and cannot be sold.
- Accepted plus rejected cannot exceed the quantity still open. **Decision:** no over-receipt tolerance.
- Only accepted goods count as received on the order. Rejected goods stay expected, so the supplier can bring them again.
- **Decision:** quantities are in base units. Accepted goods cost the order price after discount, before VAT; uneven receipts of one line add up to exactly its amount.
- **Decision:** rejected goods have no value, because the company does not owe for them. They stay in the quarantine location until they go back to the supplier or are destroyed. The owner agreed on 2027-01-02.
- **Decision:** returning or destroying takes all rejected goods of one posted receipt at once, with a reason, and writes stock movements of that receipt. Warehouse staff return goods; destroying needs someone who may approve purchases, so nobody makes goods disappear alone. The order still expects replacements.
- **Decision:** warehouse staff write and post a receipt and may cancel their draft; a posted receipt is cancelled by someone who may approve purchases.
- Records the supplier's delivery note number.
- Cancelling is refused if stock would fall below zero or below what is reserved.

## Sales order

`draft → confirmed → completed`, plus `closed` and `cancelled`

- Confirming needs an active customer and products still on sale, and reserves stock in the order's warehouse. A reservation is not a stock movement ([sales order](https://docs.frappe.io/erpnext/sales-order)).
- **Decision:** confirming is refused with `insufficient_stock`, naming the short lines, when available stock does not cover the order. ERPNext can also reserve part of an order; v1 does not.
- A discount above the limit in settings needs `sale.override`. **Decision:** a manager gives it by editing the draft; the salesperson may then keep it, not raise it.
- **Decision:** the unit price is the sale price of the product on the day the line was written; the discount is the only way to sell for less, so the limit cannot be avoided. A line that stays on a draft keeps its price.
- Whoever may write an order may confirm it, within the [credit](#credit) of the customer. There is no other approval, because the discount limit and the stock already guard it.
- The order copies the delivery address, so a later change of the customer does not move goods already promised.
- Cancel only when nothing was delivered. Cancel and close release what is still reserved.
- `delivery_status` is `none`, `partial` or `full`.

## Delivery

`draft → posted → cancelled` ([delivery note](https://docs.frappe.io/erpnext/delivery-note))

- Made from a confirmed sales order; partial deliveries are allowed; never more than the quantity still open.
- Posting lowers stock on hand and the reservation together, and records the cost of goods at the average cost of that moment.
- Cancelling returns the goods at the same cost, and reserves them again if the order is open.
- **Decision:** warehouse staff write and post a delivery and may cancel their draft; a posted delivery is cancelled by someone with `sale.override`. Sales staff see the deliveries of their own orders and change none.
- **Decision:** quantities are in base units, as on a receipt. The delivery goes to the address on the order and may name who takes the goods.

## Receivables

The owner agreed to these rules on 2027-01-02, after a look at [ERPNext](https://docs.frappe.io/erpnext/payment-entry).

- A customer owes for a delivery from the moment it is posted, VAT included. It is due after the payment terms of the customer, counted from that day; changing the terms later moves no due date.
- **Decision:** the debt of a delivery is its revenue plus VAT, computed per rate as on an order. The delivery that completes the order takes what is left of the order total, so the parts add up to it exactly.
- Cancelling a delivery ends its debt. What was paid for it becomes a prepayment.
- What is open is always computed from the deliveries and the payments, never stored, so it cannot drift.

- Overdue debts are grouped by days after the due date: 1–30, 31–60, 61–90 and over 90.
- The ledger of a customer lists what raised the balance (a posted delivery, a cancelled payment) and what lowered it (a payment, a cancelled delivery), on the day it happened. It is the open debts less the prepayments, so a negative balance is money paid in advance.
- **Decision:** a prepayment has its own column and is not taken off the debts by age, because it was not assigned to one of them.
- **Decision:** the debts by age and the ledger need `payment.read`. Sales staff see what one customer owes, not the whole list.
- **Decision:** the accountant is reminded of customers with overdue debts; whoever has `sale.override` is reminded of draft orders that only the credit holds back. An order short of stock is not among them, because allowing the debt would not help.

## Credit

The owner agreed to these rules on 2027-01-02.

- Confirming an order is refused when the customer has overdue debts, or when open debts + confirmed orders not delivered yet + this order − prepayments is above the credit limit. VAT is included everywhere.
- No limit set means no limit; 0 means payment in advance. Overdue debts stop an order even without a limit.
- Someone with `sale.override` may let the order through with a reason, which confirms it. The stock must still cover it.
- Only someone with `partner.credit` changes the credit limit and the payment terms of a customer. Payment terms with a supplier stay with the buyer.
- **Decision:** a customer created by anyone else starts with payment in advance, until a manager sets the terms.
- **Decision:** a debt is overdue from the day after its due date. A prepayment does not make up for an overdue debt by itself: the accountant splits the payment again.
- **Decision:** only confirming is checked. Goods promised on a confirmed order are still delivered when a debt becomes overdue later.

## Payment

`posted → cancelled`

- Money a customer paid, in cash or by bank transfer. It has no draft: it is written when the money is there.
- It pays the debts that fall due first, unless the accountant chooses others. It never pays more than is owed for a delivery, nor more than was received. What is left stays as a prepayment.
- **Decision:** a prepayment pays the next delivery of the customer by itself, the oldest payment first. Older debts are paid with it by splitting the payment again, because someone chose to leave them open.
- **Decision:** the accountant may split a payment again at any time; the history says what changed. The customer, the amount and the method never change: cancel the payment and write a new one.
- Cancelling needs a manager and a reason, so whoever takes the money cannot make it disappear. The debts it paid are open again.
- **Decision:** the posting date is now, as with every document. Money that arrived yesterday is written today, with its bank reference or a note.
- **Decision:** a customer that is inactive can still pay.

## Stock transfer

`draft → in_transit → received`, or `cancelled` before receipt

- Dispatching moves goods from the source to a transit location; receiving moves them to the destination. Total stock never dips.
- The source warehouse dispatches and the destination warehouse receives. The cost travels with the goods.
- **Decision:** the source warehouse makes the transfer and may cancel it until it is received; goods on their way then go back at the cost they left with.
- **Decision:** everything that was sent is received. What is missing or broken is corrected by a stock count at the destination, so the difference has a reason and an approval.

## Stock count

`draft → pending_approval → posted`, or `cancelled` ([stock reconciliation](https://docs.frappe.io/erpnext/stock-reconciliation))

- Each line compares the counted quantity with the stock on hand when that quantity was entered. Posting writes the difference, so goods that moved before or after are never counted twice. Enter each quantity right after counting it; to count a line again with the same result, clear it and save first. The owner agreed on 2027-01-02: before, the stock on hand when the count was opened was used, and goods that left before they were counted were taken out twice.
- A manager approves; never the person who counted. Each difference needs a reason.
- This is the only way to correct a quantity.
- A count covers one warehouse: every product on sale or in stock there, or one category. Lines left without a count change nothing.
- **Decision:** a product is in at most one open count per warehouse; two would post the same difference twice.
- Who opened the count or entered a quantity has counted. The manager may send it back with a reason.
- Goods found are valued at the average cost, or at the purchase price when nothing is on hand.
- A posted count is cancelled by a manager, like any posted document.

## Stock figures
Per product and warehouse:

| Figure | Formula |
|---|---|
| On hand | Sum of stock movements |
| Reserved | Open quantity of confirmed sales orders |
| Available | On hand − reserved |
| Incoming | Open quantity of approved purchase orders |
| Projected | On hand + incoming − reserved |

- Never negative: on hand and available. Anything that takes goods out, a count or a cancelled receipt included, is refused with `stock_reserved` when it would touch goods promised to a customer.
- One reorder point per product, compared in each warehouse. A stopped product is never low.
- The list has a line for every product on sale in every active warehouse, zeros included.
- Stock enters the system for the first time with a stock count, valued at the purchase price of the product.
- A warehouse that holds stock, its quarantine location included, cannot be taken out of use. A product with stock movements can be stopped, not deleted, and keeps its base unit. An open document keeps its warehouse in use too.
- Low stock: projected ≤ reorder point. Projected is used so goods already ordered do not raise the alarm again.
- Quarantine and transit locations are excluded from available.
- `on_hand` is stored for speed and must equal the sum of the movements; a test proves it. `reserved` is always computed from the open orders, so it cannot drift.

## Cost
Moving average per product and warehouse ([ERPNext](https://docs.frappe.io/erpnext/fifo-and-moving-average)):

`new average = (on hand × average + received × unit cost) ÷ (on hand + received)`

- Goods leaving use the current average and do not change it. Receiving 10 at 100 and 10 at 120 gives 110.
- Unit cost is the purchase price after discount, before VAT.
- Quantity and value are what is stored; the average is derived, with 4 decimals. Values are whole dong, and the last piece takes the whole value left, so rounding never drifts.
- Cancelling puts goods back at the value they left with, or takes them out at the value they came in with. **Decision:** if part of those goods has already left at another average, no more value is taken out than there is, and nothing on hand means no value.

## Revenue and profit
- **Decision:** revenue counts what was delivered, before VAT, on the day of posting. Cancelling a delivery takes its revenue and cost off on the day it is cancelled, so a period that is over keeps its figures; revenue can be negative. Gross profit is revenue minus the cost recorded by the same deliveries. The owner agreed on 2027-01-02.
- The best selling products leave out one whose cancellations outweigh its sales.
- **Decision:** a delivery earns its share of the order line. The last part takes the remainder, so the parts add up to the line exactly.
- **Decision:** a period is compared with the same number of days just before it. With nothing earned before, no percentage is shown.
- **Decision:** the stock value is that of now, whatever the period, and leaves out goods on their way between warehouses.
- Each figure equals the total of the list it opens. The work list counts only what this user may do, with the filter of the list it opens.
- **Decision:** orders and counts waiting for approval include those the manager made, so the number equals the list. Another manager approves them; the button says so.

## Export
- A CSV has every row the filters leave, under the permission and the scope of the list, and only the columns this user may see.
- **Decision:** headers and states are in Vietnamese whatever the language of the screen, because the file goes to colleagues and accountants. Dates are `2026-12-31`, amounts plain numbers.
- **Decision:** more than 10,000 rows are refused with `export_too_large`; a file that silently misses rows is worse than none.
- Text that a spreadsheet would run as a formula gets a `'` in front ([OWASP](https://owasp.org/www-community/attacks/CSV_Injection)). Codes made only of digits are written as `="0312345678"`, or Excel drops the leading zero.

## Units
Stock is kept in the base unit, as whole numbers. A product may have a purchase or sales unit with a conversion factor: 1 thùng = 24 chai. Documents store the unit, the factor at that time and the base quantity.

## Products
- The SKU is unique, in capital letters, digits and hyphens. A barcode is optional and unique.
- Prices are for one base unit, whole dong, before VAT. The purchase price is only a starting value for a purchase order; costs come from receipts.
- A product that is no longer sold is stopped, and can be sold again. Deleting is for one that nothing uses.
- A category or unit taken out of use stays on the products that have it, and cannot be chosen for others.
- One optional image: JPEG, PNG or WebP, at most 2 MB. Image addresses are public and cannot be guessed; they carry nothing but the picture.

## Partners
- A partner is a customer, a supplier or both. Seeing one takes the permission of one of its roles; creating, changing or deleting it takes the permission of all of them. Without any, the API answers 404.
- Tax code, unique, by kind of partner:

| Kind | Tax code | Required |
|---|---|---|
| Company | 10 digits | yes |
| Branch | the 10 digits of its company, a hyphen, 3 digits | yes |
| Household business or individual | the 12 digits of the personal identity number | no |

- The tenth digit of a company or branch is a check digit: `10 − (Σ digit × weight mod 11)`, weights 31, 29, 23, 19, 17, 13, 7, 5, 3 ([python-stdnum](https://github.com/arthurdejong/python-stdnum/blob/master/stdnum/vn/mst.py)).
- The forms follow Circular 90/2026/TT-BTC, in force from 01/07/2026. Only secondary sources were read ([MISA](https://asp.misa.vn/tt/kien-thuc/thong-tu-90-2026-tt-btc/)).
- One billing address, up to 20 delivery addresses. Payment terms are days; 0 means payment at once. Who sets them for a customer is under [credit](#credit).
- A partner on an order is made inactive, never deleted. An inactive one cannot be chosen for new orders.

## Money and VAT
- VND, whole dong, rounded half up.
- Line amount = quantity × unit price × (1 − discount), then rounded.
- **Decision:** VAT is computed on the sum of line amounts per rate, then rounded, not per line.
- A VAT rate has `valid_from` and `valid_to`. A draft has the rate of the day it was last saved. Submitting a purchase order or confirming a sales order takes the rate of that day, and the history says when it changed; from then on the order keeps it.
- The reduced 8% rate (Resolution 204/2025/QH15, Decree 174/2025/NĐ-CP) ended on 31/12/2026. From 01/01/2027 the rates are 0%, 5% and 10% ([Ministry of Finance](https://dangcongsan.vn/botaichinh/tin-tuc-hoat-dong/tu-ngay-01-01-2027-thue-gia-tri-gia-tang-doi-voi-hang-hoa-dich-vu-dang-duoc-giam-2-tro-lai-muc-10-.html), checked on 31/12/2026).
- v1 issues no invoices, so VAT on an order is an estimate.

## Printed vouchers
Receipt and delivery prints follow forms 01-VT and 02-VT of Circular 99/2025/TT-BTC, in force from 01/01/2026. The layouts were read in the official text, [Official Gazette 1563 + 1564](https://congbao.chinhphu.vn/van-ban/thong-tu-so-99-2025-tt-btc-46529.htm) of 16/11/2025, pages 67 and 68.

Payments in cash print on form 01-TT of the same circular. Only a secondary source was read ([Kế toán Thiên Ưng](https://www.ketoanthienung.net/mau-phieu-thu-theo-thong-tu-99.htm)); compare it with the Official Gazette before real use.

- **Decision:** a bank transfer prints nothing, because its voucher is the credit note of the bank.
- Printed papers are in Vietnamese, whatever the language of the screen.
- **Decision:** "Theo chứng từ" is what the supplier brought, accepted plus rejected; "Thực nhập" is what was accepted.
- **Decision:** on a delivery "Yêu cầu" is what the order was still waiting for when it was posted, "Thực xuất" what left. The price is the cost of the goods, not the sale price, because the form records stock.
- Debit and credit accounts, the deliverer, the place of the warehouse and the attachments stay dotted: v1 does not record them.
- Without `product.cost` the price and amount stay blank, for the accountant to fill in.
- A paper that is not valid says so under its title: a draft, an order waiting for approval, a cancelled document.
- The name, address and tax code of the company come from the settings.

## Permissions

| Permission | Admin | Manager | Accountant | Buyer | Warehouse | Sales |
|---|:-:|:-:|:-:|:-:|:-:|:-:|
| `dashboard.finance` | ✓ | ✓ | | | | |
| `product.read` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| `product.write` | ✓ | ✓ | | | | |
| `product.cost` | ✓ | ✓ | ✓ | ✓ | | |
| `partner.supplier` | ✓ | ✓ | | ✓ | | |
| `partner.customer` | ✓ | ✓ | ✓ | | | ✓ |
| `partner.credit` | ✓ | ✓ | | | | |
| `purchase.read` | ✓ | ✓ | | ✓ | ✓ | |
| `purchase.create` | ✓ | ✓ | | ✓ | | |
| `purchase.approve` | ✓ | ✓ | | | | |
| `sale.read` | ✓ | ✓ | ✓ | | ✓ | ✓ |
| `sale.create` | ✓ | ✓ | | | | ✓ |
| `sale.override` | ✓ | ✓ | | | | |
| `receivable.read` | ✓ | ✓ | ✓ | | | ✓ |
| `payment.read` | ✓ | ✓ | ✓ | | | |
| `payment.record` | ✓ | | ✓ | | | |
| `payment.cancel` | ✓ | ✓ | | | | |
| `stock.read` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| `stock.receive`, `stock.ship`, `stock.transfer`, `stock.count` | ✓ | | | | ✓ | |
| `stock.count.approve` | ✓ | ✓ | | | | |
| `user.manage`, `settings.manage` | ✓ | | | | | |

- The buyer role keeps ordering apart from receiving: whoever orders goods does not also confirm they arrived.
- The accountant takes the money and neither sells nor ships; sales staff see what a customer owes and record nothing. The owner agreed on 2027-01-02.
- **Decision:** the accountant sees costs and may keep the records of customers, whose tax code and address go on their papers.
- Scope: warehouse staff see only their warehouses; sales staff see only their own orders. Outside the scope the API answers 404.
- Without `product.cost` the API leaves out costs and purchase prices altogether, receipts included.
- Each document carries `allowed_actions`: `{ action, allowed, reason }`. Without the permission the action is absent and the button hidden. With `allowed: false` the button is disabled and shows the reason.
- The API checks everything. The router and the UI only make it pleasant. In v1 the API runs in the browser, so this simulates security and does not provide it; the README must say so.

## Settings
- A warehouse, category or unit that something uses can only be taken out of use, because old documents still name it. One that nothing uses can be deleted. A warehouse given to a user counts as used.
- A warehouse code is printed on documents and never changes. Creating a warehouse also creates its location for rejected goods.
- A VAT rate that has started keeps its percentage and first day; only its last day may move, to today or later. An ended rate never changes. A rate that has not started may be deleted. Periods of one category never overlap.
- The sales discount limit starts at 10% in the sample data.

## Users
- An administrator changes the role, the warehouses and the lock of others, never their own role or lock. So at least one administrator always remains.
- Warehouse staff need at least one storage warehouse. For other roles the list is empty, because they are not limited.
- A new account and a password reset by an administrator get a temporary password, shown once to the administrator. Its owner can do nothing but replace it, and cannot keep it.
- Administrators change their own password on their account page, never by a reset.
- Locking or resetting ends every session at once. A changed role applies from the next request.

## Out of v1
Invoices, debts to suppliers, opening balances of older books, late interest, returns from customers, returns of accepted goods to suppliers, price lists, batches and expiry dates, HR, payroll, accounting.
