# Architecture and patterns

## Layers

```
api/openapi.yaml          contract, the source of truth
kernel/                   pure TypeScript used by both sides: Money, pricing, state machine, DomainError
mock-api/                 the API implementation behind MSW
  <area>/                 purchasing, sales, inventory, catalog, partners, identity
    *.ts                  domain classes and policies
    *-service.ts          application service: one method per use case, one transaction
    *-repository.ts       Dexie access
    *-handlers.ts         MSW handlers: decode, call the service, encode
  seed/                   sample data
src/
  app/                    creates the app: router, guards, query client
  pages/                  route files; thin, compose features
  features/<area>/        components, composables, columns, schemas of one business area
  shared/
    api/                  generated client, error mapping, auth refresh
    components/           DataTable, form fields, page states
    ui/                   shadcn-vue components
    i18n/                 vue-i18n and the vi and en texts
    lib/                  formatting and similar functions with a precise name
bruno/                    API requests with tests
e2e/                      Playwright
```

Dependencies point one way, and `eslint-plugin-boundaries` enforces it:

- `pages → features → shared → kernel`
- A feature never imports another feature; a page composes them ([Bulletproof React](https://github.com/alan2207/bulletproof-react/blob/master/docs/project-structure.md), same reasoning in Vue).
- `src` never imports `mock-api`, except the one dynamic import that starts it.
- Tests may import the mock API and any layer.
- `mock-api` never imports `src`. Domain classes import only `kernel`.
- No barrel files, except what the generator writes: they slow Vite and hide cycles.

## Where OOP goes, and where it does not

| Place | Style | Why |
|---|---|---|
| Domain and services in `kernel/`, `mock-api/` | Classes | State and the rules guarding it live together |
| Vue components, composables, stores | Functions | Vue [no longer recommends the Class API](https://vuejs.org/guide/extras/composition-api-faq.html#relationship-with-class-api) |
| Formatting, mapping, column definitions | Functions and data | There is no state to protect; Google's guide forbids [classes used as containers of static methods](https://google.github.io/styleguide/tsguide.html) |

**Aggregates are for documents only:** purchase order, receipt, sales order, delivery, transfer, count. They have states and rules to protect. Products, partners, users and settings are plain records: a service validates and saves them, with no class of their own.

A normal frontend repository has no domain classes; the backend owns them. `mock-api/` has them because there is no backend yet, and stock and approval must really work. It is the draft of `distribution-erp-api`.

Class rules:
- Private constructor plus named factories (`Money.vnd`, `PurchaseOrder.restore`). An object that exists is valid.
- No setters. A method is a business verb: `approve`, not `setStatus`.
- Composition first. Inheritance at most one level, and only for `Error` types today.
- Dependencies come through the constructor. Nothing reads a global.
- An interface appears with its second implementation, not before.

## Patterns in use

| Pattern | Where | Problem it solves | Seen in |
|---|---|---|---|
| Value object | `Money` | Float errors, rounding in one place | Vendure keeps [money as integers](https://github.com/vendurehq/vendure/blob/master/packages/core/src/config/entity/money-strategy.ts) |
| State machine as a table | Every document | Illegal status changes; the table reads like the business rule | Vendure's [order process](https://github.com/vendurehq/vendure/tree/master/packages/core/src/common/finite-state-machine) |
| Aggregate | `PurchaseOrder` with its lines | Lines cannot change behind the order's back | [Domain-Driven Hexagon](https://github.com/Sairyss/domain-driven-hexagon) |
| Policy | `purchaseOrderPolicy` returning `allowed_actions` | One place decides permission, status and self-approval | Directus asks its API for [permissions per item](https://github.com/directus/directus/tree/main/app/src/composables/use-permissions/item) |
| Repository | One per aggregate | Domain does not know Dexie | Domain-Driven Hexagon |
| Application service, unit of work | `PostReceipt` | Receipt, order, stock and history change together or not at all | Domain-Driven Hexagon |
| Polymorphism | `StockDocument.movements()` | The ledger posts any document without knowing its type | |
| Adapter | `toFormErrors(problem)` | API errors become field errors in one place | |
| Composable as facade | `usePurchaseOrder(id)` | A component sees data and actions, not queries and cache keys | Vue docs |
| Container and presentation | `pages/` and `features/*/components` | Presentation components are testable with props only | |
| Headless component | `DataTable` | Table logic apart from markup | TanStack |
| Single flight | Token refresh | Ten 401s cause one refresh | |

Not used until a real need appears: event bus, dependency injection container, CQRS, generic base repository, strategy for costing (there is one method). Domain-Driven Hexagon itself warns that these are [overengineering for smaller systems](https://github.com/Sairyss/domain-driven-hexagon#recommendations-for-smaller-apis).

## Reference code
This code was type-checked, tested and run on Node before being copied here. New aggregates follow its shape; `purchase-order.ts` moves into the repository with purchasing.

`kernel/state-machine.ts`

```ts
import { DomainError } from '#kernel/domain-error.ts'

export type Transitions<S extends string> = Readonly<Record<S, readonly S[]>>

export function assertTransition<S extends string>(transitions: Transitions<S>, from: S, to: S): void {
  if (!transitions[from].includes(to)) throw new DomainError('invalid_state', { from, to })
}
```

`kernel/money.ts`

```ts
import Big from 'big.js'
import { DomainError } from '#kernel/domain-error.ts'

export class Money {
  static readonly zero = new Money(0)
  readonly amount: number

  private constructor(amount: number) {
    this.amount = amount
  }

  static vnd(amount: number): Money {
    if (!Number.isSafeInteger(amount)) throw new DomainError('invalid_amount', { amount })
    return new Money(amount)
  }

  plus(other: Money): Money {
    return Money.vnd(this.amount + other.amount)
  }

  times(factor: Big.BigSource): Money {
    return Money.vnd(new Big(this.amount).times(factor).round(0, Big.roundHalfUp).toNumber())
  }

  share(part: number, whole: number): Money {
    return Money.vnd(new Big(this.amount).times(part).div(whole).round(0, Big.roundHalfUp).toNumber())
  }
}
```

`mock-api/purchasing/purchase-order.ts`

```ts
import { DomainError } from '#kernel/domain-error.ts'
import { assertTransition } from '#kernel/state-machine.ts'
import type { Transitions } from '#kernel/state-machine.ts'

export type PurchaseOrderStatus = 'draft' | 'pending_approval' | 'approved' | 'completed' | 'closed' | 'cancelled'

const TRANSITIONS: Transitions<PurchaseOrderStatus> = {
  draft: ['pending_approval', 'cancelled'],
  pending_approval: ['approved', 'draft', 'cancelled'],
  approved: ['completed', 'closed', 'cancelled'],
  completed: ['approved'],
  closed: [],
  cancelled: [],
}

export interface PurchaseOrderLine {
  readonly productId: string
  readonly orderedQty: number
  readonly receivedQty: number
}

export interface PurchaseOrderProps {
  readonly id: string
  readonly createdBy: string
  readonly status: PurchaseOrderStatus
  readonly lines: readonly PurchaseOrderLine[]
}

export class PurchaseOrder {
  private props: PurchaseOrderProps

  private constructor(props: PurchaseOrderProps) {
    this.props = props
  }

  static restore(props: PurchaseOrderProps): PurchaseOrder {
    return new PurchaseOrder(props)
  }

  get status(): PurchaseOrderStatus {
    return this.props.status
  }

  submit(): void {
    if (this.props.lines.length === 0) throw new DomainError('order_has_no_lines')
    this.moveTo('pending_approval')
  }

  approve(approverId: string): void {
    if (approverId === this.props.createdBy) throw new DomainError('self_approval_forbidden')
    this.moveTo('approved')
  }

  receive(productId: string, quantity: number): void {
    if (this.status !== 'approved') throw new DomainError('invalid_state', { from: this.status })
    const line = this.props.lines.find((candidate) => candidate.productId === productId)
    if (!line) throw new DomainError('line_not_found', { productId })
    const remaining = line.orderedQty - line.receivedQty
    if (!Number.isInteger(quantity) || quantity <= 0) throw new DomainError('invalid_quantity', { quantity })
    if (quantity > remaining) throw new DomainError('over_receipt', { productId, remaining })
    const lines = this.props.lines.map((candidate) =>
      candidate === line ? { ...line, receivedQty: line.receivedQty + quantity } : candidate,
    )
    this.props = { ...this.props, lines }
    if (lines.every((candidate) => candidate.receivedQty === candidate.orderedQty)) this.moveTo('completed')
  }

  toProps(): PurchaseOrderProps {
    return this.props
  }

  private moveTo(next: PurchaseOrderStatus): void {
    assertTransition(TRANSITIONS, this.props.status, next)
    this.props = { ...this.props, status: next }
  }
}
```

## Posting a stock document
One Dexie read-write transaction covers all of it; an exception rolls everything back:

1. Return the stored result if the idempotency key is known.
2. Load the document and its order; check permission, scope and version.
3. Call the domain methods.
4. `StockLedger.post(document.movements())`: append movements, update balances and average cost, refuse negatives.
5. Save the aggregates, the history entry and the idempotency result.

## State in the browser

| State | Owner |
|---|---|
| Data from the API | TanStack Query, only |
| Filters, sorting, page | The URL |
| Form input | TanStack Form |
| Signed-in user and permissions | TanStack Query, through `useCurrentUser()` |
| Access token | A module variable in `src/shared/api/access-token.ts`, never in storage |
| Theme, language | Pinia, `usePreferencesStore()`, kept in local storage |
| Open dialog, hover | The component's `ref` |

Never copy API data into Pinia. After a mutation, invalidate what it changed: posting a receipt touches the order, receipts, stock and the dashboard. Sign-out clears the query cache and the stores.
