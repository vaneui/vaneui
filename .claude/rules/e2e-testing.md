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
- Leave `sections` out only for a spec that checks the whole page (`accessibility.spec.ts` scans
  every fixture). Keep a heavy fixture in a section of its own, so specs that do not read it do
  not pay for it.
- `testPage` adds `?sections=` to the project's page (`/test.html`, or `/test-tailwind.html` for
  the Tailwind pipeline project); open `/test.html` without it in a browser to see everything.

## Done means four fixtures

The bugs that reached users came from four places that tests at the default 1280px viewport, on a
light page, with the component alone, never look at. A new component, a new prop or a fix that
changes layout or color is done when all four have a fixture and a check:

| Where | Fixture | Check |
|-------|---------|-------|
| **Phone** | Its everyday use, with content as long as real data gets (a long name, a token, a label of several words), in `PhoneFixtures` (`e2e/fixtures/phone-fixtures.tsx`). Follow the docs: where they say how a pattern fits a phone (`minW0` with `truncate`, `flexWrap`, `mobileStack`), do that. | `phone-widths.spec.ts` checks that nothing runs out of its box and the page does not scroll sideways at 320 and 375px. It also checks every fixture on the page for text or parts that run out of their own component. |
| **Dark** | Every appearance and variant that shows text in `Swatches` (`e2e/fixtures/contrast-fixtures.tsx`); a component that holds other components on a fill goes in `OnFill`. | `contrast-sweep.spec.ts` runs the axe contrast rule at 4.5:1 on the light page, the dark page, a dark Card and inside filled Cards, and checks field edges. |
| **Nested** | The same assertion with the component one wrapper deeper: in a `Col`, `Row` or a Card part, inside the parent whose styles it should take (an `Alert`, a `Card`, a `Field`, a `Label`). | In the component's own spec, next to the direct case. |
| **Edge** | For anything that floats or follows the pointer (Popup, Menu, Tooltip, a chart tooltip): its trigger at each screen edge and corner, and on a phone. | In the component's own spec: the floating box stays inside the viewport. |

A check that reads a color, a size or a position asserts the value a user needs (4.5:1, inside the
box), never the value the code has today: a test that pins today's output passes on the bug.
A known gap is pinned at its measured value with a comment that says why it is still open (see
`KNOWN_LOW_FIELD_EDGE` in `contrast-sweep.spec.ts`), so it cannot get worse unnoticed.

Anything that adds ARIA to an element it did not render (a `Menu`, `PopupTrigger` or `Tooltip`
cloning its trigger, a new overlay) is checked against every kind of element a consumer may pass,
not only a `Button`: a text field, a `role="combobox"` field, a `Badge`, an `Avatar`, a `Card`, a
link, and the component wrapped in a `Tooltip`. Add the case to `TriggerAriaFixtures`
(`e2e/fixtures/trigger-fixtures.tsx`), where `trigger-aria.spec.ts` opens it and runs axe closed and
open, and to the matrix in `src/components/tests/trigger-aria.test.tsx`.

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
| `isVisibleColor(color)` | `boolean` | Whether a color string is non-transparent (not `transparent` / zero-alpha) |
| `TRANSPARENT` | `string` | `'rgba(0, 0, 0, 0)'` — fully-transparent background serialization |

Rules:
- New specs import these from `./base` rather than redefining them.
- A helper needed by only ONE spec stays local to that spec; promote it to `e2e/base.ts` (exported, with a doc comment) as soon as a second spec needs it.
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
