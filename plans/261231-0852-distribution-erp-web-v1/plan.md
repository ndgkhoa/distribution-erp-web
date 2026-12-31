# distribution-erp-web v1

**Now:** phase 4, creating user accounts, then settings.
**Next:** products and partners. The items still open in phase 3 are form fields and checks that need a later screen; each names what it waits for.

The status of a phase is counted from its ticked items by `bun run plan`; a commit where they differ is refused.

| # | Phase | Status |
|---|---|---|
| 1 | [Project setup](phase-01-project-setup.md): Vite, TypeScript, lint and boundaries, Tailwind, shadcn-vue, i18n, test runners, Docker, CI | Done (5/5) |
| 2 | [Contract, kernel, and mock API base](phase-02-api-foundation-and-identity.md): errors, idempotency, transactions, sessions, permissions, seed, HTTP server, Bruno | Done (7/7) |
| 3 | [App shell](phase-03-app-shell-and-shared-components.md): sign in, refresh, guards, layout, DataTable, form fields, page states | In progress (20/23) |
| 4 | [Catalogue, partners, users, settings](phase-04-settings-catalog-partners-users.md) | In progress (2/10) |
| 5 | [Stock](phase-05-inventory.md): ledger, balances, average cost, counts, transfers | Not started (0/5) |
| 6 | [Purchasing](phase-06-purchasing.md): orders, approval, receipts, print | Not started (0/6) |
| 7 | [Sales](phase-07-sales.md): orders, reservation, deliveries, print | Not started (0/5) |
| 8 | [Dashboard, `Ctrl+K`, CSV export](phase-08-dashboard-and-search.md) | Not started (0/6) |
| 9 | [End-to-end, accessibility, performance, deployment, README](phase-09-release-readiness.md) | Not started (0/4) |

Each phase ends with working screens, tests, Bruno requests and updated docs. Phase files list scope, steps and done criteria; refine a file when its phase starts, from what the earlier ones taught.

Order: 2 → 3 → 4 → 5 → 6 → 7 → 8 → 9. Sales needs stock to sell, so purchasing comes first; the dashboard reads what all of them produce.

## Decided by the owner
- ERP for purchasing, stock and sales; built like a real product, no role switcher; sample accounts go in the README.
- MSW in v1, a real `distribution-erp-api` in v2.
- The library list, plus Docker and Bruno.
- Clean code, OOP and design patterns, following how experienced teams work rather than earlier repositories.
- Thirty screens; a buyer role, so warehouse staff do not create purchase orders; a sales order short of stock is refused.
- One format from start to finish, enforced by tools rather than by review.

## To verify
- VAT rates from 01/01/2027, before writing seed data.
- Forms 01-VT and 02-VT in the official annex, before building the prints.
