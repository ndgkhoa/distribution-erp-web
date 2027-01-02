# Code standards

Taken from published guides and from reading the code of large TypeScript and Vue projects, not from the owner's earlier repositories.

| Source | Used for |
|---|---|
| [Vue style guide](https://vuejs.org/style-guide/), [composables guide](https://vuejs.org/guide/reusability/composables.html) | Components, composables |
| [Google TypeScript guide](https://google.github.io/styleguide/tsguide.html) | Classes, exports, types |
| [Domain-Driven Hexagon](https://github.com/Sairyss/domain-driven-hexagon), [Vendure](https://github.com/vendurehq/vendure) | Domain code |
| [Directus](https://github.com/directus/directus), [n8n](https://github.com/n8n-io/n8n/blob/master/packages/frontend/AGENTS.md), [GitLab Vue guide](https://docs.gitlab.com/development/fe_guide/style/vue/) | Vue at scale |
| [JavaScript testing best practices](https://github.com/goldbergyoni/javascript-testing-best-practices) | Tests |

## What experienced teams have in common
1. **Make wrong states impossible** instead of checking for them everywhere: unions, value objects, valid-on-creation classes.
2. **Business words in code.** `order.approve(userId)`, not `updateStatus(order, 3)`.
3. **One reason to change per file.** Rules, storage, transport and display are apart.
4. **Let tools enforce rules.** A rule that a linter can check does not rely on review.
5. **Abstract on the second case**, not the first. Duplication is cheaper than the wrong abstraction.
6. **Fail early and by name:** a stable error code, never a swallowed exception.
7. **Small, complete changes** with their tests.

## Enforced by tools
Consistency does not depend on memory or review. These fail the commit hook and CI:

| Rule | Checked by |
|---|---|
| Layout of code | Prettier, `.editorconfig` |
| Location and name of every file | `tools/check-structure.ts` |
| Order inside `<script setup>`, no comments | `tools/eslint/local-rules.js` |
| Vue, TypeScript and layer rules | `tools/eslint/{vue,typescript,architecture}-config.js` |
| Texts in both languages | `en.ts` is typed by `vi.ts`; bare text in a template is an error |
| Unused code and dependencies | Knip |
| Plan status matches its ticked items | `tools/plan-status.ts` |
| Generated client matches the contract | `bun run generate:check` |
| Commit messages | commitlint |

- Never disable a rule to get a commit through. `eslint-disable` is only for a library's own requirement.
- A convention that drifts twice becomes a tool rule.
- shadcn-vue files in `src/shared/ui/` are vendored: formatted by Prettier, checked by TypeScript, skipped by ESLint.
- The shape of each kind of file is in [file recipes](file-recipes.md).

## TypeScript
- `strict`, `noUncheckedIndexedAccess`, `verbatimModuleSyntax`, `erasableSyntaxOnly`. No `any`; `unknown` at the edges, then parse with Zod.
- No `enum`, no parameter properties, no namespaces: Node runs `mock-api` by stripping types and cannot run them. Use string unions.
- Named exports only. `.vue` files and tool configs are the exception.
- `readonly` by default on properties and arrays.
- No non-null `!` and no `as`, except `as const`. Narrow with `instanceof` or parse with Zod.
- Return types on exported functions and public methods.
- `null` means "known to be empty" in API data; `undefined` means "not given".

## Naming

| Thing | Rule | Example |
|---|---|---|
| Files, `.vue` included | kebab-case | `purchase-order-form.vue` |
| Components in templates | PascalCase, at least two words | `<PurchaseOrderForm />` |
| Composables | `use` + noun | `usePurchaseOrder` |
| Booleans | `is`, `has`, `can` | `isPosting`, `canApprove` |
| Event handlers | verb of the intent | `approveOrder`, not `handleClick` |
| Domain methods | business verb | `submit`, `receive`, `close` |
| API fields, error codes | snake_case | `allowed_actions`, `over_receipt` |

No `utils`, `helpers`, `common`, `manager`, `data` or `info` as a name. Say what it is.

## Vue
- `<script setup lang="ts">`, then `<template>`. Styling is Tailwind; `<style>` only when Tailwind cannot do it.
- Order inside the script: see [file recipes](file-recipes.md#order-inside-a-file).
- Typed `defineProps<T>()`, `defineEmits<T>()` and `defineModel<T>()`. Props go down, events go up.
- `computed` for anything derived. `watch` only for side effects outside Vue; never to copy state.
- Composables take a ref, getter or value through `toValue()`, return a plain object of refs, are called synchronously, and clean up after themselves.
- No logic in templates beyond a simple expression. `v-for` always has a stable `:key`, never with `v-if` on the same element.
- Every visible text goes through i18n. No raw colour or pixel values; use design tokens.
- Icons alone need an accessible name. Everything works by keyboard.

## Functions and files
- One level of abstraction per function; guard clauses instead of nested `if`.
- Named functions use `function`; arrows are for callbacks.
- More than three parameters become an object. No boolean parameter that switches behaviour.
- Files stay under 200 lines. Split by responsibility, not by line count.
- No comments. If code needs explaining, rename or extract; put the reason in docs or the commit body.
- No dead code, commented-out code or `TODO`.

## Errors
- Domain code throws `DomainError(code, details)`. Handlers turn it into RFC 9457 `application/problem+json` with the same `code`.
- The UI branches on `code`, never on text, and translates it. Unknown codes show a general message with the request ID.
- Never catch an error only to log it. Handle it or let it go up.

## Commits
`type(scope): summary`, in English, imperative, lower case, no full stop, 72 characters at most. The body says why.

**The scope is the business area the change belongs to, or nothing.** It has the name of the folder in `src/features`, `mock-api` and `bruno`; `tools/areas.ts` holds the list for both the folder check and commitlint.

| Scope | For |
|---|---|
| `identity`, `settings`, `catalog`, `partners`, `inventory`, `purchasing`, `sales`, `receivables`, `dashboard`, `search` | That area, whichever layer changed |
| `kernel` | Money, pricing, state machine |
| `data-table` | The shared table |
| `deps` | Dependency updates, as `build(deps)` |
| `release` | The release bot |

- No scope when a change belongs to no single area: `build:`, `ci:`, `docs:`, most tooling. A missing scope is right; a vague one is not.
- Never `app`, `core`, `common`, `shared`, `ui`, `web`, `project`, `misc`, a file name or a plan phase.
- Two areas in one commit usually means two commits. If they cannot be separated, use the area whose rule changed.
- One complete change per commit, checks passing.

| Write | Not |
|---|---|
| `feat(purchasing): refuse approval by the order's creator` | `feat(app): update approval` |
| `fix(inventory): keep the average cost when a delivery is cancelled` | `fix(mock-api): fix bug` |
| `ci: deploy the demo to cloudflare once every job passes` | `ci(project): add workflow` |

Checked against 300 recent commits in each of ten projects. [Vue](https://github.com/vuejs/core/blob/main/.github/commit-convention.md) names the module (`runtime-core`, `suspense`), [Angular](https://github.com/angular/angular/blob/main/contributing-docs/commit-message-guidelines.md) and [Vendure](https://github.com/vendurehq/vendure/blob/master/CONTRIBUTING.md) the package, Frappe CRM, the closest to this project, the area (`inbox`, `sla`, `permissions`). [n8n](https://github.com/n8n-io/n8n/blob/master/.github/pull_request_title_conventions.md), Angular and Vendure say to leave the scope out when none fits.
