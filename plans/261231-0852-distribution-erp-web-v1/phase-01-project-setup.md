# Phase 1: Project setup

**Status:** done, except that CI has not run on GitHub.

## Delivered
- [x] Vue 3, Vite, TypeScript 6, Tailwind 4, shadcn-vue, i18n (vi, en), Vue Router, Pinia, TanStack Query
- [x] Contract → generated client → mock API → screen → test, with `GET /v1/health`
- [x] Rules enforced by tools: Prettier, ESLint, local rules, file structure, Knip, commitlint, Git hooks
- [x] Vitest, Playwright with axe, Bruno, Docker images, CI workflow
- [ ] First green CI run, once the repository is on GitHub

## Learned
- `@msw/serve` fails on Bun, so the mock API runs on Node.
- The mock API image is large (524 MB) because it installs the web dependencies too. Reduce in phase 9.
