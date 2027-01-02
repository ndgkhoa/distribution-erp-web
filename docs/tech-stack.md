# Tech stack

Installed together, generated, type-checked and built in a scratch project on 2026-12-31. Libraries are added when first used, so some are not in `package.json` yet. The lockfile decides exact versions; the traps below are what memory gets wrong.

| Concern | Library | Version |
|---|---|---|
| Framework | vue, vite, @vitejs/plugin-vue | 3.5, 8.4, 6.1 |
| Language | typescript, vue-tsc | **6.0**, 3.4 |
| Routing | vue-router | 5.7 |
| Server state | @tanstack/vue-query | 5.109 |
| Client state | pinia | 4.1 |
| UI | shadcn-vue on reka-ui, tailwindcss, @lucide/vue, vue-sonner | 2.13, 4.3, 1.97, 2.1 |
| Table | @tanstack/vue-table | 9.3 |
| Form, validation | @tanstack/vue-form, zod | 1.33, 4.6 |
| Charts | echarts, vue-echarts | 6.1, 8.4 |
| i18n | vue-i18n, texts in typed `.ts` files | 11.7 |
| API client | @hey-api/openapi-ts | 0.99, pinned exactly: it is before 1.0 |
| Mock API | msw, @msw/serve, dexie, fake-indexeddb, @faker-js/faker | 3.0, 0.11, 4.4, 6.2, 10.6 |
| Decimals | big.js | 7.0 |
| Tests | vitest, @vue/test-utils, @playwright/test, @axe-core/playwright, @usebruno/cli | 5.1, 2.6, 1.66, 4.14, 4.4 |
| Quality | eslint, @vue/eslint-config-typescript, eslint-plugin-vue, eslint-plugin-boundaries, prettier, knip, lefthook, commitlint | 10.17, 14.9, 10.14, 7.4, 3.10, 6.59, 2.3, 21.3 |
| Monitoring | @sentry/vue | 11.30 |
| Package manager; runtime of the mock API | bun; node | 1.3; 26 LTS |

## Traps, by library

**TypeScript.** Stay on 6.0: `typescript-eslint` 8.79 declares support for `<6.1.0`. Move to 7 when that and `vue-tsc` support it.

**Vue Router 5.** File-based routing is built in: import the plugin from `vue-router/vite` and put it before `vue()`. Do not install `unplugin-vue-router`.
- `definePage({ meta: { permission: 'purchase.read' } })` is read at build time: literals only, no variables, no guards. Guards go in `router.beforeEach`.
- Type `meta` by extending `RouteMeta`. `useRoute('/products/[id]')` types the params.
- The plugin sets `caseSensitive: true`, the default of the next major version.

**Sentry 11.** It sends IP addresses, headers, bodies and query strings unless `dataCollection` turns them off. Console output is its own `Console` integration, no longer part of `Breadcrumbs`, and Vue warnings print props there.

**TanStack Table 9.** Much of what is written online is for v8.
- `useTable({ features, … })`, not `useVueTable`. There are no `get*RowModel` options.
- Declare features with `tableFeatures()`. `row.getVisibleCells()` exists only with `columnVisibilityFeature`.
- `createColumnHelper<typeof features, Row>()`; `<FlexRender :cell="cell" />`.
- Server data: `manualPagination`, `manualSorting`, `rowCount`, and `state` given as getters. Pass `data` as a getter too. `DataTable` shows the pages itself, so the paging feature is not used.

**TanStack Query.** Pass options as a `computed` so the key follows its refs; `placeholderData: keepPreviousData` when paging. Use the generated `…Options()` and `…QueryKey()`; never write a key by hand.

**TanStack Form.** Take the field component out with `const { Field } = form`; `<form.Field>` in a template is rewritten by the casing rule and breaks. Zod 4 schemas go straight into `validators`. A form whose field holds a list passes `validateForm(schema)` instead: a schema puts the error on `lines[0]`, a field the form never mounted, and the stale error then blocks every later save. No adapter is needed; `@tanstack/zod-form-adapter` is obsolete. Lines use `mode="array"` with `pushValue` and `removeValue`. API field errors return from `onSubmitAsync` as `{ fields: { 'lines[0].quantity': '…' } }`. Do not use VeeValidate: its Zod adapter needs Zod 3.

**Hey API.** Plugins: `@hey-api/client-fetch`, `@tanstack/vue-query`, `zod`. Auth goes in `client.interceptors`. Do not use `openapi-typescript`: it declares support for TypeScript 5 only.

**Lost connection.** Queries and mutations run with `networkMode: 'always'`: by default TanStack Query waits silently until the browser is online again, and the user sees an endless skeleton. A background refresh that fails keeps what is on the screen. A page whose code cannot be loaded, because the connection is gone or a newer version was deployed, is handled in `src/app/page-load-failure.ts`.

**No axios.** The generated client uses the browser's `fetch` and already has a base URL, interceptors and typed errors. The token refresh wraps `fetch` once, in `src/shared/api/`, and is passed to the client. If a real need for axios appears, such as upload progress, switch the plugin to `@hey-api/client-axios`; never call either library from a feature.

**MSW 3.**
- Import `http` and `HttpResponse` from `msw/http`, `setupWorker` from `msw/browser`.
- `onUnhandledRequest` is now `onUnhandledFrame`.
- The `msw/vite` plugin does nothing in production builds. Our demo is a production build, so use `setupWorker` with a generated `mockServiceWorker.js`, behind `VITE_API_MODE=mock`.
- `@mswjs/http-middleware` is deprecated; use `createServer` from `@msw/serve`.

**Mock API on Node, not Bun.** `@msw/serve` 0.11 fails on Bun 1.3 with a `TypeError`. Under Node import `fake-indexeddb/auto` before Dexie. Imports inside `kernel/` and `mock-api/` use the `#kernel/*` and `#mock-api/*` maps in `package.json` with the `.ts` extension; the `@/` alias works only in `src/`.

**Session.** `src/shared/api/authorized-fetch.ts` is the only place that calls `fetch`. After a reload the page has no token, so `api-client.ts` asks for one before the first request that needs it. On a 401 it renews the token once for all waiting requests and repeats them; a browser lock keeps two tabs from renewing at once. The refresh token stays the same for the whole session: MSW copies the cookies once per tab, so a token that changed would sign the other tabs out. The API keeps one access token per session, so tabs used in turn renew more often.

**Dexie.** Raise `SCHEMA_VERSION` in `mock-api/database.ts` with every change to stored rows or sample data: a browser that holds older data then starts again from the sample data. Await only Dexie calls inside a transaction; awaiting anything else ends it early.

**Tailwind 4.** Configured in CSS with `@theme` through `@tailwindcss/vite`. No `tailwind.config.js`. Animations: `tw-animate-css`.

**MSW cookies.** `Set-Cookie` with `HttpOnly` works in the Service Worker, across a reload, and in `@msw/serve`. Read `cookies` from the resolver; in the browser the `Cookie` header itself is empty. Outside a browser, `getResponse` needs `{ baseUrl }` to match relative paths.

**Dexie.** Inside `Database.transact`, await only Dexie. Hash, parse and derive keys before it, or the transaction ends early. Dexie follows native `await` only when the function it is given is itself `async`, so `transact` wraps the work in one.

**shadcn-vue files.** ESLint skips `src/shared/ui/`; TypeScript still checks it. Wrap a component instead of editing it, so that it can be updated with `--overwrite`. `SidebarTrigger` has English text inside, so `app-header.vue` has its own button. Attributes on `Table` land on its scroll box, not on the `<table>`: name a table with `TableCaption`.

**shadcn-vue.** Add a component with `bunx shadcn-vue@latest add <name>`. Components import `cn` from the `cn` package; there is no `lib/utils.ts`. The CLI reads `paths` from the root `tsconfig.json`, so keep them there too.

**ESLint boundaries 7.** The rule is `boundaries/dependencies` with `policies`; `element-types` is from older versions. It needs `eslint-import-resolver-typescript` to resolve `@/`.

**ECharts.** Import from `echarts/core` with only the needed charts, in lazily loaded components, so only the dashboard downloads it. Give `textStyle.fontFamily` the real font name: labels are measured on a canvas, where `inherit` means nothing and they overlap. Read theme colours with `getComputedStyle`, never with `useCssVar`: it also writes the old value on `<html>`, which keeps that colour on the whole page after a theme change.

**Pinia 4.** Setup stores; destructure state with `storeToRefs`.
