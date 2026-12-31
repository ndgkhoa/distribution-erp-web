# Phase 2: API foundation and identity

**Goal:** everything each later endpoint relies on, proven with sign-in.
**Rules:** [permissions](../../docs/business-rules.md#permissions), [documents](../../docs/business-rules.md#documents)

**Status:** done, except what is unticked below.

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

## Decided
- The refresh token is an `HttpOnly`, `SameSite=Strict` cookie and works once. Tested in Chromium through the Service Worker and in `@msw/serve`.
- Tokens are stored as SHA-256 hashes, passwords with PBKDF2.
- `Actor` carries the permissions: handlers call `actor.requirePermission('purchase.approve')`.

## Done when
- [x] Each role signs in and gets exactly its permissions
- [x] A failed use case leaves no trace in any table
- [x] The same key twice creates one record; the same key with another body is refused
- [x] Two numbers requested together differ
- [x] Bruno passes on Node and through Docker
- [ ] A 403 over HTTP: no endpoint needs a permission yet, so it comes with the first one, users
- [ ] Reset to sample data from the app: comes with the app shell

## Risks
- Awaiting anything but Dexie inside a transaction ends it early: hash and parse before opening it.
