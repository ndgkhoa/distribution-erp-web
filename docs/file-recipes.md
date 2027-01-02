# File recipes

One kind of file, one shape, from the first to the last. Before writing a file, find its row, open the reference and copy its shape. If no row fits, add the row, and its path to `tools/check-structure.ts`, before the file.

## Where a file goes
`bun run structure` rejects any file in `src`, `kernel`, `mock-api`, `bruno`, `e2e` or `tools` that is not listed here.

| Kind | Path | Reference |
|---|---|---|
| Route | `src/pages/<route>.vue`, with `meta.title` for the browser tab | `src/pages/index.vue` |
| Component | `src/features/<area>/components/<two-words>.vue` | `src/features/system/components/api-status.vue` |
| Component test | next to it, `.test.ts` | `src/features/system/components/api-status.test.ts` |
| Composable that reads | `src/features/<area>/composables/use-<name>.ts` | `src/features/system/composables/use-api-status.ts` |
| Composable that changes data | same | `src/features/identity/composables/use-sign-in.ts` |
| Form | `src/features/<area>/components/<noun>-form.vue` | `src/features/identity/components/sign-in-form.vue` |
| Table columns | `src/features/<area>/columns/<name>-columns.ts` | `src/features/identity/columns/user-columns.ts` |
| Number, money or percent | `NumberField`: grouped digits, whole numbers only, `NaN` when it cannot be read | `src/features/settings/components/limit-form.vue` |
| Actions of a row | `RowActions` with one `DropdownMenuItem` each, deleting last; `afterClose` runs the action once the menu is closed, so focus returns to the button after a dialog; its column has a hidden heading | `src/features/settings/components/reference-actions.vue` |
| Form in a dialog | `FormDialog` around the form, `FormButtons` at its end | `src/features/identity/components/edit-user-dialog.vue` |
| Choosing from a long list | `SearchPicker`: the feature loads the options for what is typed | `src/features/inventory/components/stock-transfer-line-fields.vue` |
| Number typed in a table | `NumberCell`, which groups digits when left | `src/features/purchasing/components/purchase-order-line-row.vue` |
| Printed paper | `PrintButton` around a sheet; `PrintLine`, `PrintSignatures` | `src/features/purchasing/components/goods-receipt-voucher.vue` |
| Form that edits a document | the document goes through `useFirstLoaded`, so the form opens with the newest version, saves that version and never overwrites a later one | `src/features/purchasing/components/edit-purchase-order.vue` |
| Long form that must not be lost | `LeaveGuard` | `src/features/purchasing/components/purchase-order-form.vue` |
| Step of a document that needs a reason | `ReasonDialog` | `src/features/inventory/components/stock-transfer-actions.vue` |
| Page of a document | Header with the steps from `allowed_actions`, facts, lines, `DocumentHistory` | `src/features/inventory/components/stock-transfer-details.vue` |
| List screen | `src/features/<area>/components/<noun>-list.vue`, with `DataTable` and `useListQuery` | `src/features/identity/components/user-list.vue` |
| Form schema | `src/features/<area>/schemas/<name>-schema.ts`, extending the generated one | `src/features/identity/schemas/change-password-schema.ts` |
| Shared component | `src/shared/components/<two-words>.vue` | `src/shared/components/text-field.vue` |
| Shared component made of parts | a folder named after it; every part starts with that name: `data-table/data-table-pagination.vue` | `src/shared/components/data-table/data-table.vue` |
| Page that needs a permission | `definePage({ meta: { permission: '…' } })`, a list when any one of them is enough; `src/app/permission-gate.vue` shows the 403 message | same |
| Menu entry | `src/app/main-menu.ts`, with the permissions that show it | same |
| Texts | `src/shared/i18n/locales/vi.ts`, `en.ts`; an area with many has its own `vi/<area>.ts`, `en/<area>.ts` | `src/shared/i18n/locales/vi/settings.ts` |
| Pure domain code for both sides | `kernel/<name>.ts` | `kernel/money.ts` |
| Aggregate | `mock-api/<area>/<noun>.ts` | `mock-api/inventory/stock-count.ts` |
| Application service | `mock-api/<area>/<noun>-service.ts` | `mock-api/identity/session-service.ts` |
| Repository | `mock-api/<area>/<noun>-repository.ts` | `mock-api/inventory/stock-count-repository.ts` |
| Policy | `mock-api/<area>/<noun>-policy.ts` | `mock-api/inventory/stock-count-policy.ts` |
| Handlers | `mock-api/<area>/<noun>-handlers.ts` | `mock-api/identity/session-handlers.ts` |
| CSV of a list | `mock-api/<area>/<noun>-export.ts`, only its columns; a column that is `undefined` in every row is left out | `mock-api/sales/delivery-export.ts` |
| Handler test | next to it, `.test.ts`, through `TestApi` | `mock-api/identity/session-handlers.test.ts` |
| Stored row | `mock-api/<area>/<noun>-record.ts` | `mock-api/settings/warehouse-record.ts` |
| What all endpoints share | `mock-api/http/<name>.ts` | `mock-api/http/endpoint.ts` |
| What all documents share | `mock-api/documents/<name>.ts` | `mock-api/documents/idempotency.ts` |
| Sample data | `mock-api/seed/sample-<nouns>.ts` | `mock-api/seed/sample-users.ts` |
| Bruno request | `bruno/<area>/<verb> <noun>.yml` | `bruno/identity/get me.yml` |
| Browser test | `e2e/<flow>.spec.ts` | `e2e/app-shell.spec.ts` |

"First one written": whoever writes it puts its path here in the same commit. It then is the reference for the rest.

## Order inside a file

| Kind | Order |
|---|---|
| `.vue` script | imports, types, macros, state (composables, refs, computed), functions, effects (watchers, lifecycle), `defineExpose` |
| `.vue` file | script, template, style |
| Class | static fields, fields, constructor, factories, getters, public methods, private methods |
| Domain file | imports, types, transition table, props interface, class |
| Composable | imports, result type if named, one exported function: read inputs, queries, computed, functions, return |
| Handlers | imports, constants, one exported function `create<Noun>Handlers(services)`, response helpers |
| Test | imports, constants, builders, one `describe` per unit, `it` as "does this when that", with arrange, act and assert separated by blank lines |

## Names that repeat across areas

| Meaning | Name |
|---|---|
| List, detail, form component | `<noun>-list.vue`, `<noun>-details.vue`, `<noun>-form.vue` |
| Composable for a list, one record | `use-<noun>-list.ts`, `use-<noun>.ts` |
| Operations in OpenAPI | `list<Nouns>`, `get<Noun>`, `create<Noun>`, `update<Noun>`, then the business verb: `approvePurchaseOrder` |
| Endpoints of a business action | `POST /v1/<nouns>/{id}/<verb>` |
| Text keys | `<area>.<screen or concept>.<text>` in camelCase |
