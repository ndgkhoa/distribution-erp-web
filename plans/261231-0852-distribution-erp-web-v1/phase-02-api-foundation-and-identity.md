# Phase 2: API foundation and identity

**Goal:** everything each later endpoint relies on, proven with sign-in.
**Rules:** [permissions](../../docs/business-rules.md#permissions), [documents](../../docs/business-rules.md#documents)

## Scope
- Database: Dexie schema, one transaction per use case, reset to sample data.
- Requests: JSON decoding checked by the generated Zod schemas, problem responses, request ID.
- Identity: sign in, refresh, sign out, `GET /v1/me` with permissions and warehouses, change password.
- Authorisation: five roles as permission sets, warehouse and own-order scope.
- Idempotency keys, version check, history entries, document numbers: shared pieces the documents will use.
- Seed: company, two warehouses with quarantine and transit locations, one account per role plus a second manager.

## Steps
1. Contract: sessions, me, problem codes, security scheme, shared parameters (paging, sorting, `Idempotency-Key`).
2. `mock-api/database.ts`; `node` imports `fake-indexeddb/auto` first.
3. Error mapping: `DomainError` → problem; unknown errors → 500 without details.
4. Identity: role table, session service, handlers.
5. Guard used by every handler: `requirePermission(request, 'purchase.approve')`.
6. Idempotency, version, numbering, history, each with tests.
7. Seed, and Bruno requests with 401, 403 and validation cases.

## Decide first
- Refresh token storage. Preferred: an `HttpOnly` cookie, as a real API would. Test that MSW handles it both in the Service Worker and in `@msw/serve`; if it cannot, write down the fallback and why.

## Done when
- [ ] Each role signs in and gets exactly its permissions
- [ ] A failed use case leaves no trace in any table
- [ ] The same key twice creates one record; the same key with another body is refused
- [ ] Two numbers requested together differ
- [ ] Bruno passes on Node and through Docker

## Risks
- Awaiting anything but Dexie inside a transaction ends it early: hash and parse before opening it.
