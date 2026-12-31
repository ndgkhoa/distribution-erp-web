# Phase 8: Dashboard and search

**Status:** Not started (0/6)

**Screens:** 3 dashboard, `Ctrl+K`, CSV export

## Scope
- Revenue, gross profit, stock value, orders to approve, low stock, revenue by day, top products.
- Work list for roles without `dashboard.finance`.
- Search over products, documents and partners, limited by permission.
- CSV of the filtered list, produced by the API.

## Decide first
- Revenue counts posted deliveries, before VAT, on the posting date. Confirm with the owner and add it to the business rules.

## Done when
- [ ] Each figure equals the total of the list it opens
- [ ] A cancelled delivery leaves revenue and profit
- [ ] Charts have a text alternative and work in dark mode
- [ ] Search never shows what the user may not open
- [ ] CSV opens in Excel with Vietnamese text intact, and cells starting with `=`, `+`, `-` or `@` are neutralised
- [ ] ECharts loads only on the dashboard
