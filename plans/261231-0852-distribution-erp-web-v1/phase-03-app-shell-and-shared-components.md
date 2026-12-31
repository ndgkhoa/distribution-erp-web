# Phase 3: App shell and shared components

**Goal:** the frame and parts every later screen reuses, so that all lists and forms look and behave alike.
**Screens:** 1 sign in, 2 my account, 403, 404

**Status:** In progress (21/24)

## Todo
- [x] Session renewal, sign in, sign out, return to the requested page
- [x] Layout with header and menu, connection error with retry
- [x] Design: colours, type, sign-in and layout, light and dark, written in `docs/design-guidelines.md`
- [x] Menu on small screens, language and theme switch
- [x] Menu and sign-in introduction follow the light and dark theme
- [x] Own logo, favicon, and a tab title that follows the page and the language
- [x] Menu built from permissions; screens not built yet are marked and cannot be opened
- [x] My account, change password, reset sample data
- [x] 403 page and `meta.permission`
- [x] Breadcrumb built from the menu; a page adds its document number when documents exist
- [x] Confirm dialog, toasts
- [ ] Confirm dialog with a reason: waits for rejecting and cancelling a purchase order
- [x] Select and checkbox group fields
- [x] Number, money, percent and date fields
- [ ] Search-as-you-type field: waits for order lines, the first form that picks from a long list
- [x] Page states: loading, empty, no results, error; status badge
- [x] `DataTable`: API paging and sorting, filters in the URL, column visibility
- [x] Reset sample data from the sign-in page, for whoever cannot sign in

## Scope
- Session store, one refresh for many 401s, return to the page asked for, cleared caches on sign-out.
- Router guard on `meta.permission`; menu built from permissions; `can()`.
- Layout: sidebar, header, breadcrumb, language, theme, small screens.
- `DataTable`: API paging, sorting, filters in the URL, column visibility, loading, empty, no results, error.
- Form fields: text, number, money, date, select, search-as-you-type; API errors on the field; warning for unsaved changes.
- Page states, confirm dialog with a reason, toasts, status badge.

## Steps
1. `src/shared/api/`: refresh wrapper around `fetch`, problem → message, problem → form errors.
2. Session store, guard, sign-in screen.
3. Layout and menu.
4. `DataTable` with a composable that owns the URL state.
5. Form fields and page states.
6. Put each reference file in `docs/file-recipes.md`.

## Done when
- [x] Every role sees only its menu
- [x] A typed URL without permission shows 403, tested in the browser
- [x] Ten parallel 401s cause one refresh
- [x] An expired session returns to the same page after sign-in, tested in the browser
- [x] Reload and Back keep filters, sorting and page
- [ ] Everything works by keyboard; axe finds nothing in light and dark: every screen has axe in light, dark and keyboard are still to do

## Risks
- Building parts nobody needs. Users (phase 4) is the first real list: finish `DataTable` against it.
