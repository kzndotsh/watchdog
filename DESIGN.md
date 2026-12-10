---
version: alpha
name: Watchdog
description: Dense, quiet, exact operator UI for long OSINT investigation sessions. Dark-first, neutral surfaces, a neutral primary action, colour only for meaning.
# BEGIN GENERATED design tokens
# Written by `pnpm generate:design` from the CSS; do not edit by hand.
colors:
  # Dark theme (primary scene): apps/web/src/styles/wd-dark.css
  background: "oklch(0.185 0 0)"
  foreground: "oklch(0.95 0 0)"
  surface-raised: "oklch(0.245 0 0)"
  muted: "oklch(0.275 0 0)"
  muted-foreground: "oklch(0.77 0 0)"
  primary: "oklch(0.95 0 0)"
  on-primary: "oklch(0.185 0 0)"
  ring: "oklch(0.7 0.13 258)"
  signal: "oklch(0.8 0.13 78)"
  success: "oklch(0.76 0.14 155)"
  destructive: "oklch(0.72 0.17 22)"
  # Light theme: apps/web/src/styles/wd-tokens.css
  light-background: "oklch(1 0 0)"
  light-foreground: "oklch(0.2 0 0)"
  light-muted: "oklch(0.94 0 0)"
  light-muted-foreground: "oklch(0.4 0 0)"
  light-surface-raised: "oklch(1 0 0)"
  light-primary: "oklch(0.2 0 0)"
  light-on-primary: "oklch(0.985 0 0)"
  light-ring: "oklch(0.58 0.16 258)"
  light-signal: "oklch(0.48 0.098 78)"
  light-success: "oklch(0.52 0.125 155)"
  light-destructive: "oklch(0.55 0.2 22)"
typography:
  # Tailwind's text-*, font-*, leading-* and tracking-* scale (tailwindcss/theme.css); text-2xs and the families (--font-sans / --font-mono) from wd-theme.css. Sizes are rem, so they scale with --wd-display-scale.
  dossier-heading:
    fontFamily: Geist Variable
    fontSize: 1.5rem
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: -0.025em
  page-heading:
    fontFamily: Geist Variable
    fontSize: 1.25rem
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: -0.025em
  section-heading:
    fontFamily: Geist Variable
    fontSize: 1rem
    fontWeight: 500
    lineHeight: 1.375
  body-md:
    fontFamily: Geist Variable
    fontSize: 1rem
    fontWeight: 400
    lineHeight: 1.5
  body-sm:
    fontFamily: Geist Variable
    fontSize: 0.875rem
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: Geist Variable
    fontSize: 0.875rem
    fontWeight: 400
    lineHeight: 1.25
  meta-label:
    fontFamily: Geist Variable
    fontSize: 0.8125rem
    fontWeight: 400
    lineHeight: 1.25
  meta-label-sm:
    fontFamily: Geist Variable
    fontSize: 0.75rem
    fontWeight: 400
    lineHeight: 1.25
  mono-value:
    fontFamily: Geist Mono Variable
    fontSize: 0.875rem
    fontWeight: 400
    lineHeight: 1.25
  mono-value-sm:
    fontFamily: Geist Mono Variable
    fontSize: 0.8125rem
    fontWeight: 400
    lineHeight: 1.25
  chip:
    fontFamily: Geist Variable
    fontSize: 0.8125rem
    fontWeight: 400
    lineHeight: 1
rounded:
  # --radius-* in wd-theme.css: calc() of --radius (0.375rem) in wd-tokens.css. full is Tailwind's rounded-full.
  sm: 0.1875rem
  md: 0.375rem
  lg: 0.5625rem
  full: 9999px
# END GENERATED design tokens
omitted:
  - section: spacing
    reason: "Tailwind's 0.25rem spacing scale, scaled by --wd-display-scale. The two named steps in wd-theme.css (inset, tabs-inset) are layout lines described under Layout, not a scale to mirror"
components:
  # Colour pairs the UI renders, so the linter's contrast-ratio rule checks them (a *-mark has a fill and no text pair). Dark first, then the light-* equivalents. Light text on `muted` (`light-text-on-muted`), `text-signal` and `text-success` are included: their light tokens were darkened to pass AA (see Colors).
  surface:
    backgroundColor: "{colors.background}"
    textColor: "{colors.foreground}"
  text-muted:
    backgroundColor: "{colors.background}"
    textColor: "{colors.muted-foreground}"
  muted-surface:
    backgroundColor: "{colors.muted}"
    textColor: "{colors.foreground}"
  popover:
    backgroundColor: "{colors.surface-raised}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.lg}"
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.md}"
  text-primary:
    backgroundColor: "{colors.background}"
    textColor: "{colors.primary}"
  text-signal:
    backgroundColor: "{colors.background}"
    textColor: "{colors.signal}"
  text-success:
    backgroundColor: "{colors.background}"
    textColor: "{colors.success}"
  text-destructive:
    backgroundColor: "{colors.background}"
    textColor: "{colors.destructive}"
  signal-mark:
    backgroundColor: "{colors.signal}"
  success-mark:
    backgroundColor: "{colors.success}"
  focus-ring:
    backgroundColor: "{colors.ring}"
    size: 2px
  light-surface:
    backgroundColor: "{colors.light-background}"
    textColor: "{colors.light-foreground}"
  light-text-muted:
    backgroundColor: "{colors.light-background}"
    textColor: "{colors.light-muted-foreground}"
  light-muted-surface:
    backgroundColor: "{colors.light-muted}"
    textColor: "{colors.light-foreground}"
  light-popover:
    backgroundColor: "{colors.light-surface-raised}"
    textColor: "{colors.light-foreground}"
    rounded: "{rounded.lg}"
  light-button-primary:
    backgroundColor: "{colors.light-primary}"
    textColor: "{colors.light-on-primary}"
    rounded: "{rounded.md}"
  light-text-primary:
    backgroundColor: "{colors.light-background}"
    textColor: "{colors.light-primary}"
  light-signal-mark:
    backgroundColor: "{colors.light-signal}"
  light-success-mark:
    backgroundColor: "{colors.light-success}"
  light-text-on-muted:
    backgroundColor: "{colors.light-muted}"
    textColor: "{colors.light-muted-foreground}"
  light-text-signal:
    backgroundColor: "{colors.light-background}"
    textColor: "{colors.light-signal}"
  light-text-success:
    backgroundColor: "{colors.light-background}"
    textColor: "{colors.light-success}"
  light-text-destructive:
    backgroundColor: "{colors.light-background}"
    textColor: "{colors.light-destructive}"
  light-focus-ring:
    backgroundColor: "{colors.light-ring}"
    size: 2px
  chip:
    typography: "{typography.chip}"
    rounded: "{rounded.md}"
---

# Watchdog

The single home for Watchdog's design direction and taste rules for `apps/web`. Edit a rule here first. [`rules.md`](docs/reference/web/ui/rules.md) lists what enforces each rule; the other docs under [`docs/reference/web/ui/`](docs/reference/web/ui/README.md) cover mechanics (loading, atoms, vendoring). **The CSS in `apps/web/src/styles/` is the source of truth for values.** The front-matter token region (`colors`, `typography`, `rounded`, between the `BEGIN` / `END GENERATED design tokens` comments) is written from it by `pnpm generate:design`: change the CSS (or, for a typography role's Tailwind steps, `scripts/generate-design-tokens.mjs`) and regenerate; CI fails when the committed region drifts. The rest of the front matter (`omitted`, the `components` colour pairs) and everything below it is hand-written. The front matter follows the [DESIGN.md format](https://github.com/google-labs-code/design.md) (version `alpha`) and `pnpm lint:design` runs the official linter over it, failing on any error or warning.

## Overview

Watchdog is an operator's tool for long investigation sessions: **dense, quiet, and exact**. An investigator keeps their place across Queue, Detail, Dossier, and Graph without the chrome competing with the evidence. Orientation first (which Case, which row, what state), then the one command that matters in that scope.

Anti-references: generic SaaS dashboards, decorative AI gradients and glow, terminal cosplay, card-per-row stacks.

## Colors

- OKLCH everywhere. The palette is **Carbon**: neutrals carry no hue, and dark mode is an off-black (`canvas` L 0.185), not pure black.
- **Three tiers** in `apps/web/src/styles/wd-tokens.css`. Primitives (`--wd-gray-1`..`10`, `--wd-overlay-*`, `--wd-solid`, and the `3` / `9` / `11` steps of `amber`, `green`, `red`, `cyan`, `blue`) hold values and are never used in a component; `wd-dark.css` only overrides them. Semantic roles hold one job each and are mapped once for both themes. The shadcn names (`background`, `muted`, `primary`, ...) point at roles and exist for the vendored primitives.
- **Roles.** Surfaces: `canvas` (page, reading pane), `chrome` (the sidebar: a step off the canvas in light, the canvas itself in dark), `surface` (lists, tables, cards), `raised` (menus, popovers, dialogs), `field` (inputs), `fill` (chips, key hints; `fill-hover` when hovered). Lines: `line-subtle` (dividers), `line` (control edges), `line-strong`. Text: `fg`, `fg-secondary`, `fg-tertiary` (meta, placeholders), `fg-disabled`. Interaction overlays: `hover`, `pressed`, `current` (the current nav item), `selected` (the selected row). New component code uses these (`text-fg-secondary`, `border-line`, `hover:bg-hover`), never an opacity tint of `muted`, `foreground` or `border`. A role is used only for its job; when a job has no role, add one. Tinted callouts use `attention-subtle` / `attention-line` and `negative-subtle` / `negative-line`; `scrim` veils content and `highlight` is selected text. Three opacity forms remain on purpose: the focus ring (`ring-ring/50`, the vendored convention), the `kind` chip tints (`bg-kind-*/15`) and `hover:bg-secondary/80`.
- **No accent hue.** The primary action is the neutral `solid` fill (`primary`), one per view. Colour appears only where it means something: amber `signal` is "needs you" and nothing else, green is done or confirmed, red is failed or destructive, cyan is running, and blue is links (`text-link`) and the focus ring. Selection is the neutral `selected` overlay, not amber; a selected row keeps the same fill on hover, and keyboard focus is always a ring, never a tint. A drop target takes the focus colour as a dashed edge.
- Status and domain meaning come from tokens (`--status-*`, `--confidence-*`, `--kind-*`), never raw palette classes. Each has a `-fg` and `-bg` variant.
- **Status is never color-only.** Every status has its own glyph shape; color reinforces it.
- Contrast fixes change OKLCH **L only**; keep the hue. Every primitive stays inside sRGB.
- Front-matter tokens. Dark: `background`, `foreground`, `surface-raised`, `muted`, `muted-foreground`, `primary` with `on-primary`, `ring`, `signal`, `success`, `destructive`. Light: the same roles as `light-*`. The `--wd-*` primitives, the other roles and the domain `-fg` / `-bg` tokens stay in CSS only.
- Contrast is linted for the pairs in `components`, and `apps/web/src/styles/__tests__/contrast.test.ts` asserts AA (4.5:1) from the CSS for both themes, including text on the backgrounds it renders on (tertiary text on a selected row and on a hovered menu item, tinted status chips). Light mode holds the same ratios but has not had a design pass.
- Bind to roles or shadcn names, not the `--wd-*` primitives. Modal dialog panels, menus and popovers use `popover` (`raised`); `card` is `surface`, for lists and cards.

## Typography

- Geist Variable for UI, Geist Mono Variable for ids, hashes, paths, timestamps, and counts. Mono carries data, never decoration. Opaque ids render through `IdChip` / `formatOpaqueId` and are never sliced. Self-hosted via Fontsource, not Vercel `geist` or `next/font`.
- Vanilla Tailwind scale (`text-xs`, `text-sm`, `text-base`, plus the theme's `text-2xs` = 0.8125rem). No `text-[Npx]`, no custom type-role classes. Counts use tabular numerals. Inputs stay `text-sm` (iOS zoom floor).
- Weights: 400 by default for names, labels, chips, metadata, and table text. 500 for `SectionLabel` headings, column headers, the active nav row, and the brand wordmark; 600 for page, dossier, and settings card headings; dates are 300.

Sizes are rem, so every size here scales with `--wd-display-scale` (the `typography` tokens hold the rem value at scale 1.0; at the default 1.1 the root is 17.6px). Line heights are the unitless value of the `leading-*` class in the recipe. Recipes the app repeats (the `/ui` specimen page lists them), with the `typography` token for each:

| Use | Classes | Token |
| --- | --- | --- |
| Dossier heading | `text-2xl font-semibold leading-tight tracking-tight` | `dossier-heading` |
| Page heading | `text-xl font-semibold leading-tight tracking-tight` | `page-heading` |
| Section heading | `text-base font-medium leading-snug` | `section-heading` |
| Body / secondary body | `text-base leading-normal` / `text-sm leading-normal` | `body-md` / `body-sm` |
| Label | `text-sm leading-tight` | `label` |
| Meta label / compact meta label | `text-2xs` / `text-xs leading-tight` | `meta-label` / `meta-label-sm` |
| Mono value / compact mono | `font-mono text-sm leading-tight` / `font-mono text-2xs` | `mono-value` / `mono-value-sm` |
| Chip | `text-2xs font-normal leading-none` (`CHIP_SIZE_CLASS`) | `chip` |

## Layout

- Panel-first: Queue + Detail splits, tables, stacks. Homogeneous work lists are `divide-y` Queue rows, not Card-per-row. No nested cards, no floating section cards. Cases are a small set of containers, so a card grid is fine there.
- One filled action per view: the screen's own command (Create, New task, Accept). A button group whose segments are modes of one command (Collect's File / Paste / URL) counts as one control and may be filled as a unit; everything beside it is outline or ghost.
- A Queue row is two lines: the title, then one meta line (time · summary). The summary truncates; a third line is never added. A row carries no id: the Detail header shows the open record's id, and on Collect and Triage the row's context menu has Copy ID and Copy link.
- Stable dimensions: headers, rows, and controls do not change size when labels, counts, or loading states change. (At the default display scale of 1.1 the page header is 45px and nav rows ~35px; those are outputs of the scale, not constants.)
- Spacing is Tailwind's 0.25rem scale, so the front matter omits `spacing` with a reason instead of copying it. The two named steps are layout lines, not extra sizes.
- **One inset per container** (`px-inset`, 0.75rem, in `wd-theme.css`). The page, its header and toolbar, Queue rows and headers, Detail headers, bodies and footers, and board column headers all start on it, so text and box edges share one line down each column. A boxed control or card sits on the line and its own label sits inside it. Text inside a box (a card, a boxed list, a table's first and last cells) pads by the same inset, so every box on a page shares one inner text line. A line-tab strip uses `px-tabs-inset` so the first tab's label, not its hit area, lands on the line. Never give a chrome container its own `px-2` / `px-3` / `px-4`; change the token if the line should move (set 2026-12-10).
- **A glyph sits on the line, not its button.** Where a ghost icon button or a ghost text button opens a row (a table's expander, "Add entity…", a Queue group's chevron), the drawn glyph starts on the container's text line and the button's box hangs outside it. A leading or trailing glyph in a Queue row centres on the title's line. Board cards sit on the column's inset line like any other box. (Guide-line pass, 2026-12-10.)
- Everything scales from `--wd-display-scale` (rem-based, presets 1.1 / 1.2 / 1.35 in Settings → Appearance); never hard-code px for type or spacing.
- Below 768px a split shows one column at a time (Queue, then Detail with a back control). Coarse pointers get larger targets; desktop density does not change for them.

## Elevation & Depth

Flat. Depth is one surface step: `canvas`, then `surface` for lists and cards, then `raised` for popovers, menus, and tooltips; separation comes from that step, borders, alignment, and whitespace, not shadow. Selection is the neutral overlay (`bg-selected`), never a pulse or a side bar; a thin left bar (`bg-status-running`) means state (a live job), not decoration.

## Shapes

A three-step radius ladder: `rounded-sm` (3px, checkbox/tiny inset), `rounded-md` (6px, controls, dialogs, sidebar nav, chips), `rounded-lg` (9px, cards, menus). The px figures are at display scale 1.0; the `rounded` tokens hold the rem values (`0.1875rem`, `0.375rem`, `0.5625rem`), which are `--radius-sm` = 0.5 x `--radius`, `--radius-md` = `--radius` and `--radius-lg` = 1.5 x `--radius`, with `--radius` = 0.375rem in `wd-tokens.css`. `rounded.full` is Tailwind's 9999px. Dots and avatars may be `rounded-full`; nothing else is pill-shaped. `--radius-xl..4xl` are capped to `--radius-lg` in `wd-theme.css`, so `rounded-xl` and up cannot render larger; arbitrary `rounded-[...]` is banned.

## Components

- Primitives are shadcn `base-mira` (Base UI) in `apps/web/ui`, generated and locked ([`vendor.md`](docs/reference/web/ui/vendor.md)). Watchdog behavior goes in a same-name wrapper under `apps/web/src/shared/ui/primitives/` or in tokens; never restyle a primitive at the call site.
- **Button height comes from `size`, never from `className`:** `xs` h-5, `sm` h-6, default h-7, `lg` h-8, square `icon-xs` / `icon-sm` / `icon` / `icon-lg`, and `inline` for a text link in running text. Same-role buttons are the same height across Triage, Collect and Dossier. If no size fits, add one to the wrapper; lint fails `h-*` on a Button.
- Repeated small pieces are primitives, not copied classes: `Eyebrow` (uppercase tracked label), `TimelineDot` (timeline marker with one offset on a `TimelineSpine` that is always `ml-2 pl-4`: `ml-2` is the layout margin every timeline uses, `pl-4` is the spine padding the dot offset assumes), and named widths (a `--container-<name>` theme variable in `wd-theme.css`, used as `w-<name>`).
- Hand-owned atoms live in `apps/web/src/shared/ui/` and never fetch, mutate, or route. Domains own I/O.
- Chrome is **Queue + Detail**. Do not introduce Console, Workbench, or Tape surfaces, and never name a screen `*Panel`. Never name a component `Entity` (that word means the graph subject).
- Keyboard first on work surfaces: `j`/`k` move through a Queue, single-key actions (`a` Accept, `r` Reject) sit on the buttons that own them and show their key, Enter confirms dialogs, Mod+K reaches every page and command.
- A standalone field (input, textarea, select, checkbox, radio, rich text) draws its resting edge in `field-edge`, 3:1 against every surface it sits on (WCAG 1.4.11): the edge is all that marks it as a field. Table-cell editors keep a quieter edge; their column and chevron identify them. Dividers and cards keep the quieter `line` steps.
- Writing fields (input, textarea, combobox, rich text) tint the border on focus and add no outer ring; select triggers add a soft 2px ring. Focus chrome lives in `styles/wd-overrides.css`; do not add `focus-visible:ring-*` to primitives.
- Scrollbars are owned by `wd-overrides.css` (6px rail, faint thumb); do not set scrollbar widths or colors per component.
- **Dialog vs AlertDialog:** Dialog for forms and anything the user may dismiss by backdrop or close; AlertDialog when the flow must stay focused until an explicit action. Enter confirms the default action in both (`shared/lib/dialog-default-action.ts`, wired into the `primitives` wrappers): it clicks `[data-dialog-default-action]`, else the AlertDialog action, else the single enabled primary or destructive footer button. Native Enter wins inside forms, on buttons, comboboxes, menus, and textareas (Mod+Enter confirms from a textarea); opt out with `enterConfirms={false}`.

## Motion

Short and functional, tokens `--duration-fast` (100ms) and `--duration-panel` (180ms).

- High-frequency paths (Queue select, Detail swap) are instant or at most 100ms and color-only. Dialogs and sheets are at most 180ms; menus and popovers keep the vendor ~75-100ms fade.
- No page-mount fades, staggered or blur entrances, or AnimatePresence on Queue/Detail. Button press is the vendor 1px `translate-y`; no scale, bounce, or elastic easing.
- The only continuous motion is the skeleton pulse and the running-status spin. Reduced motion stops both and loses no meaning.

## Do's and Don'ts

**Do**

- Use semantic tokens and the shadcn/Tailwind scale; add a theme token rather than an arbitrary value.
- Put loading, empty, and error states in the same footprint as the content they replace.
- Give every icon-only control an accessible name and every focusable thing a visible focus ring.
- Verify both themes. WCAG 2.2 AA in light and dark.

**Don't**

- Use raw palette colors, gradients, glows, or decorative blur.
- Rely on color alone to carry status.
- Use nested cards, glow or halo, gradient text, icon-tile feature grids, decorative colored side borders, decorative glass, mono as decoration, or cream/violet brand defaults.
- Nest buttons (`WithTooltip shouldWrapSpan` around a `Button`).
- Add a skeleton in a domain or route; one pending surface per region ([`loading.md`](docs/reference/web/ui/loading.md)).
- Restyle a vendored primitive in place.
