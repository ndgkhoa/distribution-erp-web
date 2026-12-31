# Phase 9: Release readiness

**Status:** Not started (0/4)

## Scope
- Demo on Cloudflare with the mock API in the browser; reset sample data.
- semantic-release, Sentry without personal data, security headers and CSP.
- README: purpose, screenshots, sample accounts, architecture, and that the demo only simulates security. LICENSE.
- Smaller mock API image.

## Steps
1. Playwright for each role and for errors: lost connection, expired session, stale version.
2. Accessibility and performance of every screen; bundle size limit in CI.
3. Deployment, release, monitoring.
4. Full review against the business rules, then README and screenshots.

## Done when
- [ ] All thirty screens pass axe in both languages and themes
- [ ] A new visitor can complete the full flow from the README alone
- [ ] CI is green and the release is tagged by the bot
- [ ] No open question left in the plan

## Decided
- CI deploys each push to `main` to Cloudflare once every other job passes.
- Sentry gets errors only: no tracing, no replay, no business or personal data.
- The app keeps the name "ERP phân phối".

