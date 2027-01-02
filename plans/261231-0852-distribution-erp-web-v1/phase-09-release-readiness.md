# Phase 9: Release readiness

**Status:** Done (7/7)

## Scope
- Demo on Cloudflare with the mock API in the browser; reset sample data.
- semantic-release, Sentry without personal data, security headers and CSP.
- README: purpose, screenshots, sample accounts, architecture, and that the demo only simulates security. LICENSE.

## Steps
1. Playwright for each role and for errors: lost connection, expired session, stale version.
2. Accessibility and performance of every screen; bundle size limit in CI.
3. Deployment, release, monitoring.
4. Full review against the business rules, then README and screenshots.

## Done when
- [x] Browser tests cover every role, a lost connection, an expired session and two people editing one order
- [x] All thirty screens pass axe in both languages and themes
- [x] CI fails when the sign-in page or the dashboard downloads too much
- [x] The demo sends a content security policy, and the browser tests run under it
- [x] A new visitor can complete the full flow from the README alone
- [x] CI is green and the release is tagged by the bot
- [x] No open question left in the plan

## Decided
- CI deploys each push to `main` to Cloudflare once every other job passes.
- Sentry gets errors only: no tracing, no replay, no business or personal data.
- The app keeps the name "ERP phân phối".
- The refresh token stays the same for the whole session, so several tabs stay signed in. MSW reads cookies once per tab; `distribution-erp-api` may renew it on each use.
- semantic-release was switched on last, so that version 1.0.0 is the reviewed state. It tags after each deployment and writes no comments or labels on pull requests.
