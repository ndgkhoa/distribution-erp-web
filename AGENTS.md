# Agent instructions

`distribution-erp-web` is a Vue 3 ERP for a small Vietnamese distribution company: purchasing, stock and sales. Stock correctness and separation of duties come before everything else.

v1 has no real backend. `mock-api/` implements the API contract and runs inside MSW; a later repository, `distribution-erp-api`, will implement the same contract.

## Where we are
Read [the plan](plans/261231-0852-distribution-erp-web-v1/plan.md) first: it holds the current phase, open questions and decisions. Update it in the same commit as the work: tick the item the moment it is done, then `bun run plan` writes each status from the ticks. Never write a status by hand.

## Before writing code
These docs are the rules. When code and a doc disagree, one of them is a bug: fix both together.

| Change | Read |
|---|---|
| Any code | [code standards](docs/code-standards.md), [architecture and patterns](docs/architecture-and-patterns.md) |
| Stock, orders, approval, tax, permissions | [business rules](docs/business-rules.md) |
| A new file of any kind | [file recipes](docs/file-recipes.md): its place, name and inner order |
| A screen | [screens and features](docs/screens-and-features.md) |
| Anything visible | [design guidelines](docs/design-guidelines.md): colours, type, density, states |
| Using a library | [tech stack](docs/tech-stack.md): verified usage and traps. Then check the library's current docs; do not write its API from memory |
| Tests, Bruno, Docker, CI | [testing and tooling](docs/testing-and-tooling.md) |

## Workflow for one feature
1. Find the rule in `docs/business-rules.md`. If it is missing or ambiguous, ask the owner; never invent a business rule.
2. Change `api/openapi.yaml`, then regenerate the client.
3. Write the domain class and its tests in `mock-api/`, then the application service and the handler.
4. Add or update the Bruno request.
5. Build the screen in `src/features/`, then its page in `src/pages/`.
6. Run every check, review the diff, update the plan.
7. Open a pull request from a branch such as `feat/csv-export`. `main` is locked: rebase-merge once CI is green. Each merge deploys the demo.

## Commands

| Command | Does |
|---|---|
| `bun run dev` | The app with the mock API in the browser |
| `bun run mock-api`, `bun run dev:http` | The mock API on port 9090, and the app using it |
| `bun run check` | Format, lint, structure, types, Knip and tests, in parallel; the pre-push hook runs the same |
| `bun run lint:fix`, `bun run format` | Fix what can be fixed |
| `bun run generate` | The API client, after editing `api/openapi.yaml` |
| `bun run e2e` | Playwright on a production build |
| `docker compose up --build --wait`, then `bun run bruno --env docker` | The containers, checked over HTTP |

## Never
- Invent a new shape for a kind of file that already has a reference, or disable a lint rule to get through.
- Change a stock figure except by posting a document that writes stock movements.
- Delete or edit a posted document; cancel it, which writes reversing movements.
- Decide in the UI what a user may do to a document. Use `allowed_actions` from the API.
- Check a role name in code. Check a permission.
- Use `float` arithmetic on money; use `Money`.
- Hardcode a tax rate; rates are data with effective dates.
- Edit generated files: `src/shared/api/generated/`, `src/route-map.d.ts`.
- Write a class component, or put business rules in a `.vue` file or a Pinia store.
- Write comments in code. Names carry the meaning; reasons go in docs or the commit body. Tool directives are allowed.
- Mention a plan phase or review finding in code, file names or commit messages.
- Commit with a failing check, or commit secrets.
