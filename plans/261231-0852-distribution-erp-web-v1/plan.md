# distribution-erp-web v1

**Now:** receivables. Payments of customers are recorded; the credit limit comes next, then debts by age.

**Next:** `distribution-erp-api`, a real server for the same contract, in its own repository.

The status of a phase is counted from its ticked items by `bun run plan`; a commit where they differ is refused.

| # | Phase | Status |
|---|---|---|
| 1 | [Project setup](phase-01-project-setup.md): Vite, TypeScript, lint and boundaries, Tailwind, shadcn-vue, i18n, test runners, Docker, CI | Done (5/5) |
| 2 | [Contract, kernel, and mock API base](phase-02-api-foundation-and-identity.md): errors, idempotency, transactions, sessions, permissions, seed, HTTP server, Bruno | Done (7/7) |
| 3 | [App shell](phase-03-app-shell-and-shared-components.md): sign in, refresh, guards, layout, DataTable, form fields, page states | Done (22/22) |
| 4 | [Catalogue, partners, users, settings](phase-04-settings-catalog-partners-users.md) | Done (14/14) |
| 5 | [Stock](phase-05-inventory.md): ledger, balances, average cost, counts, transfers | Done (12/12) |
| 6 | [Purchasing](phase-06-purchasing.md): orders, approval, receipts, print | Done (13/13) |
| 7 | [Sales](phase-07-sales.md): orders, reservation, deliveries, print | Done (9/9) |
| 8 | [Dashboard, `Ctrl+K`, CSV export](phase-08-dashboard-and-search.md) | Done (6/6) |
| 9 | [End-to-end, accessibility, performance, deployment, README](phase-09-release-readiness.md) | Done (7/7) |
| 10 | [Rules closer to practice](phase-10-rules-closer-to-practice.md) | Done (6/6) |
| 11 | [Receivables and credit limits](phase-11-receivables.md) | In progress (4/7) |

Each phase ends with working screens, tests, Bruno requests and updated docs. Phase files list scope, steps and done criteria; refine a file when its phase starts, from what the earlier ones taught.

Order: 2 → 3 → 4 → 5 → 6 → 7 → 8 → 9 → 10 → 11. Sales needs stock to sell, so purchasing comes first; the dashboard reads what all of them produce.

## Decided by the owner
- ERP for purchasing, stock and sales; built like a real product, no role switcher; sample accounts go in the README.
- MSW in v1, a real `distribution-erp-api` in v2.
- The library list, plus Bruno. Docker was dropped on 2026-12-31: the web app is static files on Cloudflare, and `distribution-erp-api` can bring its own image.
- Clean code, OOP and design patterns, following how experienced teams work rather than earlier repositories.
- Thirty screens, and the payments added on 2027-01-02; a buyer role, so warehouse staff do not create purchase orders; a sales order short of stock is refused.
- One format from start to finish, enforced by tools rather than by review.
