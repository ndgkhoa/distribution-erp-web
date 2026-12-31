# Design guidelines

Staff keep this open all day and read numbers from it. So: dense, calm, the same everywhere. Decoration never competes with data.

## Colour
Tokens live in `src/shared/styles/theme.css`, each with a light and a dark value. Components use tokens, never a hex value or a Tailwind palette colour such as `blue-600`.

| Token | Use |
|---|---|
| `primary` | The one main action of a screen, links, focus |
| `sidebar` | Menu and sign-in introduction: pale blue in light, navy in dark. Both follow the theme; text on them uses the `sidebar-*` tokens, never `text-white` |
| `background`, `card` | Page, and what lies on it |
| `muted-foreground` | Secondary text; still at least 4.5:1 |
| `chart-1` | Bars of a chart. Checked against the card in both themes; text never takes it |
| `success`, `warning`, `destructive` | State only. Green is never decoration, because it means posted or healthy |

State is never shown by colour alone: add an icon or a word.

## Logo
`public/logo.svg`, drawn for this project: a carton whose right side is the lines of a stock ledger. It is also the favicon; `apple-touch-icon.png` is rendered from it. Change the SVG, never a copy of it.

## Type
- Be Vietnam Pro, served from our own bundle, because its Vietnamese marks stay clear at small sizes. Weights 400, 500, 600.
- Page title `text-2xl`, section `text-base` or `text-lg`, body and tables `text-sm`, captions `text-xs`. Nothing smaller.
- Money and quantities: `tabular-nums`, right-aligned. In a `DataTable`, name the column in `numericColumns`.

## Space
- Steps of 4 px. Page padding 16 px on phones, 24 px from `md`; 16 px between cards.
- Header 56 px, menu entry 36 px, form field 40 px, table row 36 to 40 px.
- Cards have a border and no shadow. Shadows belong to what floats: menus, dialogs.

## Behaviour
- One primary button per screen; the others are `outline` or `ghost`.
- Lucide icons only, 16 px beside text. An icon without text needs an `aria-label`.
- A long form is a page of its own, in one `FormSection` per subject; a short one is a dialog.
- A form page uses the full width: what defines the record in two thirds on the left, what supports it (image, prices, terms) in one third on the right, one below the other under `xl` ([Shopify](https://polaris.shopify.com/patterns/resource-details-layout)). `FormSection` is a container: its fields go side by side with `@lg:`, by its own width.
- The main button of a page header is always the last on the right, so it keeps its place from one page to the next; the menu with the other actions, outlined, stands before it.
- Entering a number field selects its content, so typing replaces it.
- A label above every field; the error below it, with an icon. An error of the whole form goes above the fields.
- A button that is working shows a spinner and is disabled.
- The breadcrumb in the header reads group, menu entry, record. The group is plain text, because it has no page. On phones only the current page shows.
- Success is a toast at the bottom right, where it covers no control. An error in a form stays on the page until it is solved; an action from a row menu has no form, so its error is a toast.
- A toast keeps the neutral surface; only its icon is coloured, green or red, and the text says what happened.
- Ask for confirmation only before something that cannot be undone, and name the action on the button, never "OK".
- Lists all use `DataTable`: search and filters on the left, columns on the right, actions of a row in a menu at its end, range and pages below. On phones the table scrolls inside its own box.
- A list shows grey bars while it first loads, keeps the old rows dimmed while it changes, offers to clear the filters when nothing matches, and offers a retry when it fails.
- A status is a `StatusBadge`: a coloured dot and always a word.
- Motion lasts 150 to 300 ms and explains a change. `prefers-reduced-motion` turns it off.
- The menu becomes a drawer below 768 px. Nothing scrolls sideways at 375 px except a table inside its own box.

## Charts
- One measure per chart, one axis, bars at most 24 px wide from zero, thin grid lines, no legend for a single series.
- The heading names the measure and a sentence beside it says the main point; the same words describe the chart to a screen reader. A button shows the figures as a table.
- Pointing at a day shows every figure of that day. Changing the period keeps the old chart dimmed until the new one is there.
- Reference: `src/features/dashboard/components/revenue-panel.vue`.

## Before calling a screen done
Look at it in light and dark, at 375 and 1280 px, in both languages. Playwright runs axe on it.
