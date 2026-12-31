# Phase 8: Dashboard and search

**Status:** In progress (5/6)

**Screens:** 3 dashboard, `Ctrl+K`, CSV export

## Scope
- Revenue, gross profit, stock value, orders to approve, low stock, revenue by day, top products.
- Work list for roles without `dashboard.finance`.
- Search over products, documents and partners, limited by permission.
- CSV of the filtered list, produced by the API.

## Decided
- Revenue counts posted deliveries, before VAT, on the posting date: written in the business rules, to be confirmed by the owner.

## Done when
- [x] Each figure equals the total of the list it opens
- [x] A cancelled delivery leaves revenue and profit
- [x] Charts have a text alternative and work in dark mode
- [x] Search never shows what the user may not open
- [ ] CSV opens in Excel with Vietnamese text intact, and cells starting with `=`, `+`, `-` or `@` are neutralised
- [x] ECharts loads only on the dashboard
