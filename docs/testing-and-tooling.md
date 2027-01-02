# Testing and tooling

Handler tests send real requests through `mock-api/testing/test-api.ts`: a fresh database per test, a clock that moves with `advanceSeconds`, no network. Reach for the database only to set up what the API cannot do yet.

## Tests

| Level | Tool | Covers |
|---|---|---|
| Domain | Vitest | Every transition allowed and refused, rounding, costing, reservations |
| API | Vitest calling the handlers | Permission, scope, rollback, idempotency, version conflict |
| Component | Vitest, `@vue/test-utils` | Behaviour a user sees; the network is MSW, never a mocked composable |
| Contract | Bruno | Every endpoint over HTTP, the same run against the future real API |
| End to end | Playwright | Buy → approve → receive → sell → deliver; each role; axe on every screen in both languages and themes; download budget of the first two pages |

- `@vue/test-utils` is what the [Vue docs](https://vuejs.org/guide/scaling-up/testing.html) recommend; they advise caution with Testing Library.
- A test name says the unit, the situation and the result. Arrange, act, assert.
- Test public behaviour. Each test creates its own data; realistic values, not `foo`.
- Properties worth proving: on hand equals the sum of movements; reserved equals the open quantity of confirmed orders; cancelling restores the quantities; nothing goes negative.
- A bug fix starts with a failing test.

## Sample data
In the browser the sample dates follow today, with eight weeks of trade behind them, so the dashboard always has something to show. Tests, `mock-api/server.ts` and Bruno use fixed dates around 2026-12-31 without that trade; Playwright gets the same with `VITE_SAMPLE_DATA=fixed`. New sample documents take their dates from `SampleCalendar`, never from a literal elsewhere.

## Bruno
Bruno sends real HTTP and cannot reach a Service Worker, so the same handlers also run as a server: `mock-api/server.ts`, using `@msw/serve`.

- YAML collection in `bruno/`, one folder per area, requests named `<verb> <noun>`.
- An id or a query value goes in `params`, not only in the address: `/v1/products/:id` with a `path` parameter, `?q=…` repeated as a `query` parameter. Reference: `bruno/identity/list users.yml`.
- Each area covers success, missing permission, wrong state and invalid input.
- The base URL is an environment variable, so `distribution-erp-api` is checked by the same collection.

## Deployment
- The demo is static files built with `VITE_API_MODE=mock`; its data lives in the visitor's browser. Without the variable the app calls a real API, so a forgotten setting can never ship the mock.
- The `deploy` job in CI puts every pull request merged into `main` on https://distribution-erp.ndgkhoa.workers.dev once all other jobs pass: `bun run build:demo`, then `bun run deploy`. Its tokens are GitHub secrets. `cloudflare.config.ts` sends unknown paths to the app; `public/_headers` sets caching and security headers. The preview server sends the same security headers, so every browser test runs under the security policy. Scripts come only from the site itself, without `eval`, so Zod runs `jitless`. Inline styles are allowed because Reka UI and VueUse insert them.
- Sentry reports errors only when `VITE_SENTRY_DSN` is set, so only on the demo. `src/app/error-monitoring.ts` leaves out whatever could hold business or personal data: component props, clicks, console output, headers, bodies, query strings, IP addresses. CI uploads the source maps to Sentry and deletes them before deploying.
- `index.html` and `mockServiceWorker.js` are never cached; hashed assets are cached for a year.

## Checks
Format, lint, `vue-tsc`, unit tests, build, Knip, generated code up to date, Bruno, Playwright. Hooks run the fast ones on staged files; CI runs all of them, independent jobs in parallel. A newer push cancels the running checks of a pull request, never a run on `main`, where it would stop a deployment.

## Releases
After each deployment the `release` job runs semantic-release (`release.config.js`). It reads the commits since the last tag: `fix` and `perf` raise the last number, `feat` the middle one, `BREAKING CHANGE` the first; other types release nothing. It then creates the tag and the GitHub release with its notes. Nothing goes to npm and no commit is pushed, so `version` in `package.json` stays `0.0.0`; the tag is the version.
