---
paths:
  - "e2e/**"
  - "playwright.config.*"
---

# VaneUI E2E Testing Conventions

## Setup
- Framework: Playwright (`@playwright/test`)
- Config: `playwright.config.ts`
- Test harness: `e2e/fixtures/test-harness.tsx` (served at `/test.html` via Vite from `e2e/fixtures/`)
- Run headless: `npm run test:e2e`
- Run interactive: `npm run test:e2e:ui`
- Before a push: `npm run check:push` runs the Firefox and Safari projects (CLAUDE.md, "Before a Push")

## Architecture

E2e tests validate **computed CSS styles in a real browser**. They complement Jest unit tests:

| Concern | Unit tests (Jest) | E2e tests (Playwright) |
|---------|-------------------|------------------------|
| CSS class generation | Yes | No |
| Prop behavior / DOM attributes | Yes | No |
| Computed CSS values (color, font-size, border) | No | Yes |
| CSS variable resolution | No | Yes |
| Color inheritance across components | No | Yes |
| Size scaling (xs→xl) | No | Yes |

## Pattern: Adding Tests for a New Component

1. **Add fixtures to `e2e/fixtures/test-fixtures.tsx`**
   - Import the component from `../../src`
   - Add a `<section data-testid="{component}-section">` with test elements, or a `{Component}Fixtures` function, as a **direct child of `TestHarness`** (see "Fixture sections" below)
   - Tag each element with `data-testid="{component}-{variant}"` (e.g., `blockquote-default`, `kbd-xs`)
   - Include: default rendering, size variants (xs through xl), key appearance variants

2. **Write spec in `e2e/{name}.spec.ts`**
   - Reuse the standard helper pattern (see below)
   - Name the sections it reads with `test.use({ sections: [...] })` under the imports
   - Navigate to `testPage` (from the `test` fixtures), wait for `[data-testid]`
   - Test: correct HTML tag, key CSS properties, size scaling, appearance differences

## Fonts

The harness pages load their own fonts (`e2e/fixtures/fonts.ts`: Inter for `--font-sans`, JetBrains Mono
for `--font-mono`, every weight), so a text is as wide and as bold in CI as on your machine. Two places
still draw in a font of the machine, so no test may count on the width of a text there: the serif body
font of the page, for text outside a component, and characters Inter lacks (Arabic, CJK).

CI's image also smooths letters in color, so a letter that starts at the edge of a box tints the pixel
beside it. When a test that counts pixels fails in CI and passes on your Linux machine, run it in CI's
image (the version of the installed Playwright, as in `.github/workflows/test.yml`), against the pages
`npm run e2e:serve` serves:

```bash
version=$(node -p "require('@playwright/test/package.json').version")
docker run --rm --network host -v "$PWD:$PWD" -w "$PWD" "mcr.microsoft.com/playwright:v$version-noble" \
  npx playwright test e2e/focus-ring-clip.spec.ts --project=prebuilt --output=/tmp/results
```

A page with web fonts is slow to take pictures of in WebKit: it lays all text out again for each
screenshot and for each stylesheet a test adds or removes (0.1s on a full page). A test that compares
many pictures adds its rules once and switches them with an attribute (`unclip` in `phone-widths.spec.ts`).

## Shares in CI

CI runs the browser tests in twelve jobs, `npm run test:e2e:shard -- <share>/12` each. The script
(`scripts/e2e-shard.mjs`) deals the tests out one by one, those with the longest timeout first, because
long tests are written next to each other. So give a long test the time it needs with
`test.describe.configure({ timeout })`, where the list of tests shows it, not with `test.setTimeout`
inside the test.

## Fixture sections

Every test loads the harness page, and the whole harness (thousands of elements, a hundred
animations) costs about 3s of render, style and layout per test. So a spec renders only the
top-level sections it reads:

```ts
import { test, expect } from './base';

// The fixture sections this spec reads (see `sections` in ./base).
test.use({ sections: ['kbd-section', 'ColorAndFieldFixtures'] });

test.beforeEach(async ({ page, testPage }) => {
  await page.goto(testPage);
});
```

- A section's name is the `data-testid` of a `<section>` (or other element) written directly in
  `TestHarness`, or the function name of a fixture component rendered there (`TooltipFixtures`).
  Only direct children of `TestHarness` are sections: an element nested deeper comes with the
  section around it.
- An unknown name throws in the page, so a typo fails at once. A missing element times out
  instead; a failed test that uses `sections` carries an annotation that lists them.
- The page puts an empty block one viewport tall before, between and after the sections, so
  scroll checks and off-screen elements behave as they do on the whole harness.
- Leave `sections` out only for a spec that checks the whole page: the phone-width pass in
  `phone-widths.spec.ts` and the page-wide axe scan in `accessibility.spec.ts`. The whole page is
  every section but the ones drawn on demand (below) and the catalogue, which draws only with
  `?catalogue=`.
- Keep a heavy fixture in a section of its own, so specs that do not read it do not pay for it.
- A large section that only its own spec reads (over about 5,000 elements: `FocusRingFixtures`,
  `InvalidFieldFocusFixtures`, `FillToggleFixtures`) draws its content only when `?sections=` names
  it. Wrap the content in `namedInUrl('<the section's name>')` from `e2e/fixtures/sections.ts` and
  keep the `<section data-testid>` around it on every page; its spec names it in `sections` as
  usual. The whole page then holds only the empty section and stays small (at 45,000 elements
  Firefox in CI did not load it within the phone-width pass's 90s), but the phone-width pass and
  the axe scan no longer see that content.
  A control kind, state or ARIA pattern that appears only there gets one plain copy in a small
  section of the whole page: the clickable Chip of the focus sweep is in `icon-sizing-badge-chip`.
  Count a section's elements in the browser with
  `document.querySelectorAll('[data-testid="<section>"] *').length` on `/test.html`.
- `testPage` adds `?sections=` to the project's page (`/test.html`, or `/test-tailwind.html` for
  the Tailwind pipeline project). Open `/test.html` without it in a browser to see the whole page,
  and with `?sections=FillToggleFixtures` to see a section drawn on demand.

## Done means four fixtures

The bugs that reached users came from four places that tests at the default 1280px viewport, on a
light page, with the component alone, never look at. A new component, a new prop or a fix that
changes layout or color is done when all four have a fixture and a check:

| Where | Fixture | Check |
|-------|---------|-------|
| **Phone** | Its everyday use, with content as long as real data gets (a long name, a token, a label of several words), in `PhoneFixtures` (`e2e/fixtures/phone-fixtures.tsx`). Follow the docs: where they say how a pattern fits a phone (`minW0` with `truncate`, `flexWrap`, `mobileStack`), do that. | `phone-widths.spec.ts` checks that nothing runs out of its box and the page does not scroll sideways at 320 and 375px. It also checks every fixture on the whole page (not the sections drawn on demand) for text or parts that run out of their own component. |
| **Dark** | Every appearance and variant that shows text in `Swatches` (`e2e/fixtures/contrast-fixtures.tsx`); a component that holds other components on a fill goes in `OnFill`. | `contrast-sweep.spec.ts` runs the axe contrast rule at 4.5:1 on the light page, the dark page, a dark Card and inside filled Cards, and checks field edges. |
| **Nested** | The same assertion with the component one wrapper deeper: in a `Col`, `Row` or a Card part, inside the parent whose styles it should take (an `Alert`, a `Card`, a `Field`, a `Label`). | In the component's own spec, next to the direct case. |
| **Edge** | For anything that floats or follows the pointer (Popup, Menu, Tooltip, a chart tooltip): its trigger at each screen edge and corner, and on a phone. | In the component's own spec: the floating box stays inside the viewport. |

A check that reads a color, a size or a position asserts the value a user needs (4.5:1, inside the
box), never the value the code has today: a test that pins today's output passes on the bug.
A known gap is pinned at its measured value with a one-line comment that says why it is still open (see
`KNOWN_DEEP_FILL` in `catalogue.spec.ts`), so it cannot get worse unnoticed.

Anything that adds ARIA to an element it did not render (a `Menu`, `PopupTrigger` or `Tooltip`
cloning its trigger, a new overlay) is checked against every kind of element a consumer may pass,
not only a `Button`: a text field, a `role="combobox"` field, a `Badge`, an `Avatar`, a `Card`, a
link, and the component wrapped in a `Tooltip`. Add the case to `TriggerAriaFixtures`
(`e2e/fixtures/trigger-fixtures.tsx`), where `trigger-aria.spec.ts` opens it and runs axe closed and
open, and to the matrix in `src/components/tests/trigger-aria.test.tsx`.

## The catalogue: every component through every sweep

The fixtures above were written by hand, one component at a time, so a component nobody listed was
never checked. `e2e/fixtures/catalogue/` is generated from the theme instead: `model.ts` reads every
theme node in `defaultTheme` and the appearances, variants and states its categories accept, and
`recipes.tsx` holds one recipe per component (how to draw it with a short or long label, its parts,
and the states the theme does not list: checked, active, open, loading). `CatalogueFixtures` draws
every recipe in every appearance, variant and state on the surface `?catalogue=<mode>` asks for, and
`e2e/catalogue.spec.ts` runs the same checks on all of it:

| Mode | Check |
|------|-------|
| `light`, `dark`, `raised` (a dark Card), `fill-<appearance>` (every entry in a filled Card of each appearance) | axe text contrast, 4.5:1 (a disabled component is exempt; a read-only one is not) |
| `forced` | every state changes the look on screen; in forced colors (light and dark system palettes) every state still shows, every button and field shows its edge, keyboard focus shows; and focus shows in normal colors |
| `print` | text 4.5:1 on paper; a state that shows on screen still shows on paper |
| `rtl` | every box, and the text in it, mirrors under `dir="rtl"` |
| `phone` | long content at 320px: nothing runs out of its box, no sideways scroll |

- A new component, part or state gets a recipe (or an `EXEMPT` entry with the reason):
  `src/components/tests/catalogue-coverage.test.tsx` fails until every exported component and every
  theme node is drawn or exempt, and every recipe draws without a console warning.
- A new appearance, variant or theme state needs nothing: the model picks it up from the theme.
- A gap that stays open goes in `KNOWN` in `catalogue.spec.ts` with its reason and measured value,
  never as a lower threshold.
- The spec is long (about 25 minutes in Chromium with four workers); run one sweep with `-g`, for
  example `-g "print"`.

## Eight more places to look

A later review found 87 bugs where none of the four fixtures looks: a user setting, a reading
direction, a key press, a parent's context. A change that touches one of these adds its row:

| Where | Fixture | Check |
|-------|---------|-------|
| **Forced colors** | A state, edge, focus or mark drawn with a tint, shadow, gradient or background image: `ForcedColorFixtures` (`e2e/fixtures/preference-fixtures.tsx`), kind `pair`, `edge`, `focus` (`data-fc-focus`) or `ink` | `forced-colors.spec.ts` reads pixels in the light and dark system palette, on the light and dark page |
| **Print** | A state or text on a background: `PrintFixtures`, in the light and the dark region | `print.spec.ts`: a background prints only with `print-color-adjust: exact`; text 4.5:1 and states 3:1 against what prints under them |
| **Right to left** | Default alignment of every text component, and every mark with a side (thumb, rail, fill, chevron, submenu): `RtlSweepFixtures` (`e2e/fixtures/rtl-fixtures.tsx`) | `rtl.spec.ts`, in an Arabic page, an LTR island in it, an RTL region of an English page, and through the consumer build (`next` project) |
| **Keyboard** | Anything that opens, moves or traps focus: `PopupKeyboardFixtures` (`e2e/fixtures/keyboard-fixtures.tsx`) | `popup-keyboard.spec.ts` presses Tab and Shift+Tab from the control before the trigger to the control after it and back, in every engine |
| **Rings and states on what they sit on** | `FocusRingFixtures`, `FillToggleFixtures`, `ProgressContrastFixtures` | `focus-ring-contrast.spec.ts`, `checked-toggle-contrast.spec.ts` (3:1 on every fill, in dark and on seeds); `focus-ring-clip.spec.ts` (no ring cut by a scroll box) |
| **Context** | A portaled overlay opened from a region with its own `dir`, `data-theme` or seed: `PortalContextFixtures`; a size from a prop, a provider and a parent; copy behind a `form` or `fieldset`: `PanelWrapperFixtures` | `portal-context.spec.ts`, `context-matrix.spec.ts` |
| **Native twins** | Each state with a native equivalent (`disabled` and `<fieldset disabled>`, `invalid` and `:user-invalid`): `NativeStateFixtures` | `native-states.spec.ts` compares the twins element by element |
| **Real content** | A URL, a key, a long compound word, CJK, Vietnamese capitals under `truncate`, a list past 999: `ContentStressFixtures` | `phone-widths.spec.ts` "content stress" at 320 and 375px |

Notes that cost a day to learn:

- Forced colors: take element screenshots smaller than the viewport (a full-page capture drops
  Chromium's emulation; the `paints forced colors` guard fails then). A selected item drawn in
  Highlight needs `forced-color-adjust: none` with system colors only. New rules go in the FORCED
  COLORS block at the end of `rules.css`.
- Print: call `emulateMedia` before `goto` and turn transitions off, or a color read after the
  switch is a step of a transition.
- Keyboard: never call `.focus()` on the element you expect; press the keys. Where the browser and
  the library both provide a behaviour (popover `source` and the Tab-order fallback), walk it twice,
  once with the browser feature removed by an init script. Mix pointer and keys: hover and leave
  with focus elsewhere (focus must not move), keyboard focus and a pointer pass-over (the popup
  stays). Engines differ on where their own Tab goes from a popover with a `source` (Firefox
  wraps inside it) and from an element whose menu closes during the keydown, so a Tab the library
  depends on is moved by the library and the spec stays in `CROSS_ENGINE_SPECS`.
- Screenshots compared before and after a change stop short of the screen's edge: WebKit's overlay
  scrollbar fades in there after a scroll.
- A CSS feature behind `@supports` is checked with every property its rules lean on: Safari 27
  has the customizable select but not `overflow-clip-margin`, so a block that asked only for
  `appearance: base-select` drew a long value under the chevron there. Skip a spec on the same
  condition as the block it tests.
- Colors and boxes: end the animations (`endAnimations(page)`) before reading a color after a state
  change, and wait for `popupsSettled(page)` before measuring a popup. Read a moment earlier, they are a
  step on the way, and the test fails on a slow machine only.
- A menu, a dialog or the popup of a clicked `PopupTrigger` takes focus a frame later, and scrolls to it.
  On a slow machine that frame comes after `data-state="entered"`, so a test that scrolls, clicks an item or
  presses any key but Escape waits for `waitForFocusIn(menu)` first. Name the menu: the page can hold other
  open ones.
  A hover card, a Tooltip, a popup opened by focus or a plain `Popup` without `autoFocus` or `modal`
  takes none, and waiting for it hangs.
- Escape and a press outside need no wait once the popup or dialog is open. A popup closes on the first press
  outside that begins after it opened, and a dialog closed before it took the focus leaves it on what opened
  the dialog. A test that passes only with a wait there has found a bug. The one exception is a `mousedown` that
  a script dispatches without a `pointerdown` before it: it counts from the next task on. When a finger or pen
  opened the popup before it lifted, such a `mousedown` does not count from the lift to the next `pointerdown`.
  To test such a gap, hold back the page's timers or frames, so it is there on every run (`delayZeroTimers`
  and `holdFramesUntilClosing` in `overlay-behavior.spec.ts`).
- Selectors a consumer's build rewrites (`:dir()` lowered to `:lang()` by lightningcss with Next.js
  targets) fail only after that build: add the spec to `NEXT_PIPELINE_SPECS`.
- A floating element is checked at each edge in every engine (`CROSS_ENGINE_SPECS`): on screen,
  trigger uncovered, no word broken, scrolls when capped. When a test passes in Chromium before and
  after a fix, prove it in the engine that has the bug.
- WebKit runs a popup's position options again from the first one on any style change inside it
  (a hover color, a scroll-driven fade), so a capped popup is checked after it scrolls and after the
  pointer crosses its items, not only when it opens.
- The fixture page sets a serif body font and emulates the system scheme opposite to the page's
  `data-theme`: a component that should use the UI font, or follow `data-theme`, fails there.
- A state never moves the layout: turning on `invalid`, `disabled` or `skeleton` keeps the
  element's box and its neighbours', for every way the element gets its width.

## Available Helpers

Shared helpers are exported from `e2e/base.ts`. **Import them — do NOT redefine them locally in spec files** (local copies drift apart):

```ts
import { test, expect, getStyle, getColor, getFontSize } from './base';
```

| Helper | Returns | Description |
|--------|---------|-------------|
| `getStyle(locator, property)` | `Promise<string>` | Resolved computed style property |
| `getColor(locator)` | `Promise<string>` | Computed `color` |
| `getBg(locator)` | `Promise<string>` | Computed `background-color` |
| `getBorderColor(locator)` | `Promise<string>` | Computed `border-color` (shorthand, all four sides) |
| `getBorderTopColor(locator)` | `Promise<string>` | Computed `border-top-color` (longhand — use when sides may differ) |
| `getFontSize(locator)` | `Promise<number>` | Computed font-size in px |
| `getSvgWidth(locator)` | `Promise<number>` | First descendant SVG's computed width in px |
| `endAnimations(page)` | `Promise<void>` | Ends the running transitions and animations; endless and scroll-driven ones go on |
| `popupsSettled(page)` | `Promise<void>` | Waits until an open popup is placed and drawn at its full size |
| `waitForFocusIn(surface)` | `Promise<void>` | Waits until a menu, a dialog or the popup of a clicked `PopupTrigger` has taken focus |
| `isVisibleColor(color)` | `boolean` | Whether a color string is non-transparent (not `transparent` / zero-alpha) |
| `TRANSPARENT` | `string` | `'rgba(0, 0, 0, 0)'` — fully-transparent background serialization |

Rules:
- New specs import these from `./base` rather than redefining them.
- A helper needed by only ONE spec stays local to that spec; promote it to `e2e/base.ts` (exported, with a one-line doc comment) as soon as a second spec needs it.
- Do not change a shared helper's contract (e.g. its return type or the CSS property it reads) — add a new clearly-named helper instead if a different contract is needed.

## Common Test Patterns

### Tag verification
```ts
test('renders as <blockquote> tag', async ({ page }) => {
  const el = page.locator('[data-testid="blockquote-default"]');
  const tagName = await el.evaluate(e => e.tagName.toLowerCase());
  expect(tagName).toBe('blockquote');
});
```

### Size scaling (strictly increasing)
```ts
test('sizes xs→xl produce strictly increasing font-sizes', async ({ page }) => {
  const sizes = ['xs', 'sm', 'md', 'lg', 'xl'] as const;
  const fontSizes: number[] = [];
  for (const size of sizes) {
    fontSizes.push(await getFontSize(page.locator(`[data-testid="component-${size}"]`)));
  }
  for (let i = 1; i < fontSizes.length; i++) {
    expect(fontSizes[i]).toBeGreaterThan(fontSizes[i - 1]);
  }
});
```

### Color inheritance
```ts
test('inherits parent color from Card', async ({ page }) => {
  const child = page.locator('[data-testid="component-inherit-info"]');
  const sibling = page.locator('[data-testid="component-inherit-info-text"]');
  expect(await getColor(child)).toBe(await getColor(sibling));
});
```

## Rules

- Every new component needs test harness fixtures + e2e spec coverage
- Use `data-testid` attributes for all test elements (never query by class or text content)
- Size variant tests must verify **strict ordering** (each size larger than previous)
- Appearance tests should compare different appearances to verify they produce different colors
- E2e tests run as part of `prepublishOnly` — they gate `npm publish`
