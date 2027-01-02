# Distribution ERP

Purchasing, stock and sales for a small Vietnamese distribution company, built with Vue 3 and TypeScript.

**[Open the demo](https://distribution-erp.ndgkhoa.workers.dev)**. The app is called *ERP phân phối* and opens in Vietnamese; the button next to the theme switch changes it to English.

![Dashboard with revenue, gross profit, stock value and best sellers](docs/images/dashboard.png)

| A purchase order with its receipt and history | Stock in the dark theme |
|---|---|
| ![Purchase order](docs/images/purchase-order.png) | ![Stock](docs/images/stock-dark.png) |

## What it does
- **Purchasing:** orders that someone else must approve, goods received in parts, rejected goods kept in quarantine.
- **Stock:** quantities per warehouse, moving average cost, transfers, counts, and a ledger that explains every figure.
- **Sales:** confirming an order reserves its goods, deliveries can be partial, nobody can promise the same goods twice.
- **Permissions:** six roles. The API says what each person may do to each document, and the screens only follow.
- **Everyday work:** dashboard, search with Ctrl K, CSV export, printed vouchers, VAT rates with effective dates, Vietnamese and English, light and dark, phone to desktop.

A posted document is never edited or deleted. Cancelling it writes the opposite movements. The full rules are in [business rules](docs/business-rules.md).

## The demo only simulates security
There is no server yet. The API runs inside your browser with [MSW](https://mswjs.io) and keeps its data in IndexedDB. Sign-in, permissions and approvals behave as they would against a real server, but anyone who can open the developer tools can get around them. Do not type real company data.

Your changes stay in your browser and nobody else sees them. *Reset sample data*, in the menu under your name and on the sign-in page, starts over.

## Sample accounts
Every password is `demo-password-2027`.

| Email | Role | Can |
|---|---|---|
| `admin@erp.example` | Administrator | Everything, including users and settings |
| `manager@erp.example` | Manager | Approve purchases and counts, give customers credit, see cost and profit |
| `manager2@erp.example` | Manager | Approve what the first manager entered |
| `buyer@erp.example` | Buyer | Write purchase orders, keep suppliers |
| `warehouse.hcm@erp.example` | Warehouse staff, Kho Bình Tân | Receive, deliver, transfer, count |
| `warehouse.hn@erp.example` | Warehouse staff, Kho Long Biên | The same in the other warehouse |
| `sales@erp.example` | Sales | Write sales orders, keep customers |
| `accountant@erp.example` | Accountant | Record what customers pay, see what they owe |

## Follow an order from start to finish
It takes about five minutes. Stay in one browser, because the data lives there, and sign out between steps from the menu under your name. Switch to English first if you like; the labels below are the English ones.

1. **`sales@`** Sales orders → *New sales order*. Customer `Gia Đình Vui`, warehouse Kho Bình Tân, product `GV-004`, 30 cartons, *Save order*. *Confirm order* stays disabled, because the warehouse does not have that much.
2. **`buyer@`** Purchase orders → *New purchase order*. Supplier `Làng Chài`, the same warehouse and product, 30 cartons. *Save order*, then *Submit*.
3. **`manager@`** Purchase orders → open the order → *Approve*. Its goods now count as incoming.
4. **`warehouse.hcm@`** Open the purchase order → *Receive goods* → *Save receipt* → *Post*. The goods are in stock and the purchase order is completed.
5. **`sales@`** Open the sales order → *Confirm order*. Its goods are reserved.
6. **`warehouse.hcm@`** Open the sales order → *Deliver goods* → *Save delivery* → *Post*. The sales order is completed.
7. **`accountant@`** Payments → *Record payment*. Customer `Gia Đình Vui`, any amount: it pays the delivery that falls due first, and what is left over stays as a prepayment. *Receivables* lists every customer by age of debt; a name opens the ledger.
8. **`manager@`** The dashboard includes the sale, and the stock ledger shows both movements.

Worth trying as well: deliver only part of an order, or cancel a posted delivery as the manager and watch the order reopen. Or sell to `Bến Đò`, who pays in advance: the order waits until the accountant records the money, or the manager allows the debt. The dashboard of the manager already has such an order, held back by overdue debts.

## Run it
You need [Node 26](https://nodejs.org) and [Bun 1.3](https://bun.sh).

```sh
bun install
bun run dev
```

| Command | Does |
|---|---|
| `bun run dev` | The app, with the API in the browser |
| `bun run mock-api` and `bun run dev:http` | The same API as a server on port 9090, and the app using it |
| `bun run check` | Format, lint, structure, types, unused code and unit tests |
| `bun run e2e` | Browser tests on a production build |
| `bun run bruno --env local` | API requests against a running `bun run mock-api` |

## How it is built

```mermaid
flowchart LR
  contract[api/openapi.yaml] -->|generates| client[API client]
  pages --> features --> shared --> client
  client -->|HTTP| handlers
  subgraph mock-api
    handlers --> services --> domain[domain classes] & repositories
    repositories --> db[(IndexedDB)]
  end
```

- The [OpenAPI contract](api/openapi.yaml) comes first. The client and its validation are generated from it, and a real backend will implement the same file.
- Business rules live in plain TypeScript classes in `mock-api/` and `kernel/`, never in a component. Money is never calculated with floats.
- `pages → features → shared → kernel` is the only direction of imports, and the linter refuses any other.
- Every change goes through a pull request. CI runs all checks, then deploys `main` to Cloudflare Workers.

Vue 3.5, Vite 8, Vue Router, TanStack Query, Form and Table, Zod, Tailwind CSS 4, shadcn-vue, ECharts, MSW, Dexie, Vitest, Playwright and axe, Bruno.

| Read | For |
|---|---|
| [Architecture and patterns](docs/architecture-and-patterns.md) | Layers, where classes are used and where not |
| [Business rules](docs/business-rules.md) | Documents, stock, cost, VAT, permissions |
| [Code standards](docs/code-standards.md) | How code is written here |
| [Design guidelines](docs/design-guidelines.md) | Colours, type, density, states |
| [Testing and tooling](docs/testing-and-tooling.md) | Tests, sample data, deployment |

## Licence
[MIT](LICENSE)
