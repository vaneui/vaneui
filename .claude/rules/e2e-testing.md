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
