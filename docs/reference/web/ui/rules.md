# UI: rules and what enforces them

Every web UI rule worth stating, with the thing that fails when it is broken. **Enforced by** names a lint rule, gate, or test; `guidance` means nothing fails and it is checked in review. The design intent behind the taste rules is [`/DESIGN.md`](../../../../DESIGN.md), which owns the wording.

Enforcers: `oxlint` (incl. `@shadcn/lint`, config in `oxlint.config.ts`) (incl. the local `watchdog/*` rules in `scripts/oxlint-plugin/`) · `check:vendor` · `check:size` · a named test · `typecheck` · `guidance`.

## Correctness

| Rule | Where | Enforced by |
| --- | --- | --- |
| Web never imports `@watchdog/server/db` (auth's db access lives in `@watchdog/server/auth`) | [`domains.md`](../domains.md) | `oxlint` `no-restricted-imports` |
| One exported component per `.tsx` file under `apps/web/src`; a family of parts is a folder of single-component files re-exported from an `index.ts` barrel (`shared/ui/skeletons/`). Private helper components are not counted. Exempt: tests, the `/ui` gallery routes, `shared/ui/primitives/` wrappers | [`atoms.md`](atoms.md) | `oxlint` `watchdog/one-component-per-file` (no baseline: the 23 files that once exported more were split) |
| A component with more than two props takes a named `type XProps = { ... }` (declared directly above it, named after the component); one or two props may stay inline. Any named, imported or derived type (`ComponentProps<...>`, an intersection) passes: only an inline object literal of three or more members is a finding, and the name is not checked. Tests exempt | [`atoms.md`](atoms.md) | `oxlint` `watchdog/component-props-type` (no baseline: the 151 inline sites were extracted) |
| A boolean prop, parameter or variable is prefixed `is` / `has` / `can` / `should` (`isBusy`, `hasEvidence`, `canSubmit`, `shouldFocus`). Checked only where the boolean is certain from syntax: a `boolean` / `boolean` with `undefined` annotation, a `true` / `false` / `!x` / comparison initializer, `useState<boolean>` / `useState(true)` and `useRef<boolean>` / `useRef(false)` (the state variable, not the setter). Props forwarded to a native element or Radix primitive keep their contract name: `disabled`, `checked`, `defaultChecked`, `open`, `defaultOpen`, `required`, `readOnly`, `hidden`, `multiple`, `autoFocus` (props only; `selected`, `loading`, `pending`, `active` are in-house names and are renamed). Vendored primitives, `auth/ui` and tests exempt | [`atoms.md`](atoms.md) | `oxlint` `watchdog/boolean-prefix` (shrink-only baseline) |
| Props are `onX` and their implementations inside the component are `handleX`: no `handleX` member in a component's props type (inline literal or local `type` / `interface`, followed through intersections and unions to four levels; imported and generic props types are not inspected), no `handleX` attribute on a component tag, and a local function (declaration, `const` arrow or function expression, `const x = useCallback(<function>)` bound in the component body; `let` and `var` bindings pass) passed to an `onX` prop is named `handleX`. Names are resolved lexically, so shadowed names pass. Inline arrows, `props.onX`, `form.handleChange`, hook results and setters, and module-level or imported functions pass. `.tsx` only; tests and `auth/ui` exempt | [`atoms.md`](atoms.md) | `oxlint` `watchdog/handler-naming` (no baseline: the 55 local-function sites were renamed) |
| A private helper component lives in the file of its only user; one shared by two or more goes in a `parts/` folder beside them | [`atoms.md`](atoms.md) | `guidance` (the rule above does not count private helpers) |
| No `RoutePending` and no raw `Skeleton` in `domains/` or `routes/` (one pending surface per region) | [`loading.md`](loading.md) | `oxlint` `no-restricted-imports` |
| Client code must not import the `@watchdog/domain/policy` barrel or `@watchdog/server/core` domain subpaths at runtime (use `@watchdog/domain/policy/patch-needs-confidence`, `@watchdog/server/core/job-display`) | [`domains.md`](../domains.md) | `guidance` (only type imports of `@watchdog/server/core` subpaths exist today) |
| Button height comes from `size` (`xs` h-5, `sm` h-6, default h-7, `lg` h-8, `icon*`, `inline`); no `h-*` / `min-h-*` / `max-h-*` / `size-*` on a `<Button>` | [`atoms.md`](atoms.md#variants-not-overrides) | `oxlint` `watchdog/no-button-height-class` (all of `apps/web/src` except `shared/ui/primitives/` and tests; no baseline) |
| Opaque ids render via `IdChip` / `formatOpaqueId`, never `.slice(0, N)` | [`atoms.md`](atoms.md) | `oxlint` `watchdog/no-opaque-id-slice` (`domains/` only; `id`, `x.id`, `sha256`, `jobId`, `proposalId`, `entityId` with `.slice(0, N)`) |
| No fictional vocab (`probable`, `dormant`, `merged`); badges take schema unions | [`atoms.md`](atoms.md) | `typecheck` |
| Status is never color-only (one glyph shape per status via `STATUS_GLYPH`) | [`DESIGN.md`](../../../../DESIGN.md#colors) | test `shared/ui/vocab/__tests__/status.component.test.tsx` |
| Router keeps `scrollRestoration: false`, `defaultPendingMs` 400, `defaultPendingMinMs` 500, `defaultPreloadStaleTime` 0 | [`page-shell.md`](page-shell.md), [`loading.md`](loading.md) | test `apps/web/src/__tests__/router.test.ts` |
| No effect that syncs a prop into state or resets state when a prop changes; no effect that copies a loader or query result into state (`guidance`); reset a form by `key`, not `form.reset` in an effect | [`effects.md`](effects.md) | `oxlint` `react-doctor/no-adjust-state-on-prop-change`, `react-doctor/no-mirror-prop-effect`, `react-doctor/no-reset-all-state-on-prop-change`, `react-doctor/no-derived-state-effect` (no baseline); the query-sourced half and the `key` reset are `guidance` |
| No server read in an effect: a `useQuery` keyed by all its inputs (debounce only what needs it) | [`effects.md`](effects.md) | `oxlint` `react-doctor/no-fetch-in-effect` (`fetch` only); the rest is `guidance` |
| One QueryClient per router via `createAppQueryClient()` in `getRouter()`; no module singleton | [`data.md`](../data.md) | `guidance` |
| Loaders await identity only; lists via `void prefetchQuery` in `warm*Queries` | [`loading.md`](loading.md) | `guidance` |
| `<Navigate>` is a sibling in the returned JSX, never an early return | [`loading.md`](loading.md) | `guidance` |
| `animate-pulse` and `aria-busy` only inside `shared/ui` | [`loading.md`](loading.md) | `guidance` |
| Base UI `Button` + `render={<Link/>}` sets `nativeButton={false}`; no `<button>` in `<button>` | [`atoms.md`](atoms.md) | `guidance` (breaks as a hydration error) |
| `DataTable`: every column sets `size`; tables use `isPending`, never `PendingRegion` | [`tables.md`](tables.md) | `guidance` |
| `shared/ui` never fetches, mutates, or routes | [`atoms.md`](atoms.md) | `guidance` |
| Uppercase tracked label is `Eyebrow` (`EYEBROW_CLASS` for a `className`-only slot); timeline marker is `TimelineDot` inside a `TimelineSpine` with `ml-2 pl-4`; a repeated arbitrary width is a named width token | [`atoms.md`](atoms.md#variants-not-overrides) | `guidance` |

## Consistency

| Rule | Where | Enforced by |
| --- | --- | --- |
| `apps/web/ui/src/components` is never hand-edited (change via `pnpm ui:add` / `ui:sync`) | [`vendor.md`](vendor.md) | `check:vendor` (sha256 lock; `pnpm verify` and CI) |
| A component with a Watchdog wrapper (Button, Dialog, AlertDialog, Combobox) is imported from `@/shared/ui/primitives/*`, not `#ui` | [`vendor.md`](vendor.md) | `oxlint` `no-restricted-imports` (list follows the folder) + test `scripts/__tests__/oxlint-wrapper-lint-coverage.gate.test.ts` |
| No raw palette hues, undeclared `--color-*`, or hex in SVG attributes | [`DESIGN.md`](../../../../DESIGN.md#colors) | `oxlint` `shadcn/no-raw-colors` |
| No `text-[Npx]` or other off-scale arbitrary values (layout values allowed) | [`DESIGN.md`](../../../../DESIGN.md#typography) | `oxlint` `shadcn/no-arbitrary-values` |
| Every Tailwind class must generate CSS |  | `oxlint` `shadcn/no-unknown-classes` |
| Callers don't restyle components in `domains/` and `routes/`; pick a size or variant | [`atoms.md`](atoms.md#variants-not-overrides) | `oxlint` `shadcn/no-restyle` |
| Source files at most 600 lines (baseline may only shrink) |  | `check:size` |
| TanStack Form only, no react-hook-form; field errors via `fieldInvalid` / `fieldErrorList` | [`forms.md`](forms.md) | absence from `package.json` (an import fails `typecheck`); the rest `guidance` |
| Mutations and SSE use the named contracts in `app/lib/query-invalidation.ts`; `useMutation` and cache writes only in hooks (cache writes also in `app/lib/query-invalidation.ts`), query keys only in queries modules | [`data.md`](../data.md#mutations-and-cache-writes) | `oxlint` `watchdog/mutation-only-in-hooks`, `watchdog/cache-writes-only-in-hooks`, `watchdog/query-keys-in-queries-modules` (only the cache-writes rule has a baseline); the named-contract choice is `guidance` |
| No manual Refresh buttons on live paths | [`data.md`](../data.md) | `guidance` |
| Screens are named by layout kind; Console / Workbench / Tape banned; never a screen named `*Panel` | [`README.md`](README.md#chrome-lexicon-ui-parts) | `oxlint` `watchdog/no-banned-surface-name` (export names only); `*Panel` is `guidance` |
| Copy: `Couldn't` / `Can't` / `Failed to`; Title Case labels; `Verb + Noun` primaries | [`ux.md`](../../../explanation/ux.md) | `guidance` |
| No hand-written `<Verb> failed` or `Could not ...` failure string; a failure fallback is `couldnt(verb, noun)` into `errMessage` (`Failed to ...` for system load failures and a few verb-only fallbacks stay) | [`ux.md`](../../../explanation/ux.md) | `apps/web/src/lib/__tests__/source-conventions.test.ts` bans the two string shapes; using the helper at call sites is `guidance` |
| Typed-input debounce uses `useDebouncedValue` (`shared/hooks`, TanStack Pacer) with a delay named in `shared/lib/debounce.ts` | [`effects.md`](effects.md) | `apps/web/src/lib/__tests__/source-conventions.test.ts` bans a `*DEBOUNCE*` constant outside `debounce.ts`; avoiding a local typing timer is `guidance` |
| An icon-only control has an accessible name: `aria-label` or sr-only text; `title` alone is a tooltip, not a name | [`atoms.md`](atoms.md#accessibility) | `oxlint` `react-doctor/shadcn-icon-button-requires-label` (the `Button` primitive only); an icon-only raw `<button>` is `guidance` |
| No `role="button"` literal; a clickable card is a real `<button>` (an overlay when it holds other controls) | [`atoms.md`](atoms.md#accessibility) | `apps/web/src/lib/__tests__/source-conventions.test.ts` bans the literal; real-button cards are `guidance` |

## Taste

| Rule | Enforced by |
| --- | --- |
| Gradients, gradient text, glass or backdrop blur (`// ds:allow-decorative - reason` for functional blur) | `oxlint` `watchdog/no-decorative-class` (all of `apps/web/src` except `shared/ui/primitives/` and `auth/ui/`) |
| Radius ladder sm / md / lg | `--radius-xl..4xl` capped in `styles/wd-theme.css` (by construction) |
| Writing fields tint the border on focus, no outer ring | `styles/wd-overrides.css` (CSS) |
| Nested cards, glow, icon-tile grids, bounce easing, mono-as-decoration, decorative side borders | `guidance` |
| Depth is a surface step (`canvas`, `surface`, `raised`), never a shadow or an opacity tint; hover is a neutral overlay | `guidance` |
| Selection is the neutral `bg-selected` overlay; amber (`signal`) means "needs you" only | `guidance` |
| Motion budgets (100ms rows, 180ms dialogs; no page-mount fades or stagger) | `guidance` |

## `@shadcn/lint`

Pinned at `0.2.1` (pre-1.0, single maintainer: bump deliberately). Web only; tests and the vendored package are exempt, and `no-restyle` also skips `shared/` because atoms own their style.

| Rule | State | Why |
| --- | --- | --- |
| `no-raw-colors` (`scanAllStrings`) | On | Class strings live in constants (`STATUS_TONES`), not just `className`. |
| `no-arbitrary-values` (layout allowed, `scanAllStrings`) | On | Layout one-offs (`max-w-[12rem]`) are fine; type, color, and tracking are not. |
| `no-unknown-classes` | On | Reads our Tailwind theme. A prop named `claimClass` looks like a class prop (disable with a reason). |
| `no-restyle` (`allow: ["layout", "truncate"]`) | On in `domains/` + `routes/` | The linter follows `shared/ui/primitives` wrappers to the vanilla primitive; `oxlint-wrapper-lint-coverage.gate.test.ts` runs oxlint in a throwaway repo and fails if a wrapper stops being checked. |
| `no-inline-styles` | Off | Mostly legitimate dynamic values (drag transforms, measured heights). |
| `require-static-classes` | Off | Flags imported class constants and helpers, our normal pattern. |

`json-view.tsx` opts out of `no-arbitrary-values` with a file-level disable because it carries a syntax palette; moving it to `--syntax-*` tokens is open debt.

## Adding a rule

Write the reason first (which bug, drift, or design line it protects), add a row here with its enforcer, and enforce it only if it is clean today or can ratchet. If it is taste, [`DESIGN.md`](../../../../DESIGN.md) must already say it.
