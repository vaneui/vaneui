import { test, expect } from './base';
import { relativeColorOrigins, requiresLightDarkOrigin, requiresRelativeColor } from './relative-colors';

// The fixture sections this spec reads (see `sections` in ./base): fields in a light and a dark
// (data-theme) region, whose text color is a light-dark() pair there.
test.use({ sections: ['PlaceholderContrastFixtures'] });

// Relative colors sit behind @supports. In a data-theme subtree a field's --text-color is a
// light-dark() pair, and the placeholder clamp and the danger tone of an invalid filled field take
// it as their origin. caniuse lists relative colors as partial in Chrome 123 to 130, Firefox 128 to
// 132 and Safari 17.5 to 17.6 (iOS 17.5 to 17.7), the versions that have light-dark(); its note is
// about currentcolor and system colors, and a pair origin is not shown to work there. Such a browser
// passes a condition with a plain origin, and if it cannot read the pair the property falls back to
// `unset`, so the condition asks for a pair origin rather than assume it works. No such engine runs
// here, so this checks the built stylesheet (each
// project's own: dist/ui.css, the Tailwind-consumer build) from two sides, in Chromium on both
// pipelines and in Firefox and WebKit on the prebuilt page (CROSS_ENGINE_SPECS in
// playwright.config.ts): whether an engine passes a condition with a light-dark() origin is its
// own, and one that failed it would silently lose the colors the block guards:
// - a condition guarding a relative color whose origin holds a pair on this page tests a
//   light-dark() origin, so that browser skips the block (src/components/tests/
//   relativeColorSupports.css.test.ts checks the same in the sources; this checks what the build
//   ships);
// - every condition that needs relative colors still passes here, so a stricter condition does not
//   send current browsers to the fallback path, and none holds var(), with which CSS.supports()
//   passes in every browser and the condition guards nothing.

type Read = {
  /** Every @supports rule: its condition, whether this browser passes it. */
  conditions: { condition: string; supported: boolean }[];
  /** Every declaration that holds a relative color, with the @supports conditions around it. */
  uses: { where: string; value: string; conditions: string[] }[];
};

test.beforeEach(async ({ page, testPage }) => {
  await page.goto(testPage);
  await page.waitForSelector('[data-testid="placeholder-contrast-section"] [data-theme="dark"] input');
});

async function readStylesheets(page: import('@playwright/test').Page): Promise<Read> {
  return page.evaluate(() => {
    const relative = /\b(rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(\s*from\s/i;
    const out: Read = { conditions: [], uses: [] };
    // A declaration sits in a style rule, or (CSS nesting, as a Tailwind build writes the fallback
    // of a color-mix()) straight in an @supports inside one, which the CSSOM keeps as a
    // CSSNestedDeclarations rule with the selector of the rule around it. Any rule with a `style`
    // is read, whatever its class, so an engine that keeps such declarations in another kind of
    // rule (an implied `&` style rule) is read the same way.
    const walk = (rules: CSSRuleList, around: string[], selector: string) => {
      for (const rule of Array.from(rules)) {
        let inside = around;
        let within = selector;
        if (rule instanceof CSSSupportsRule) {
          out.conditions.push({ condition: rule.conditionText, supported: CSS.supports(rule.conditionText) });
          inside = [...around, rule.conditionText];
        }
        if (rule instanceof CSSStyleRule) within = rule.selectorText;
        const style = (rule as { style?: unknown }).style;
        if (style instanceof CSSStyleDeclaration) {
          const where = within.length > 120 ? `${within.slice(0, 117)}...` : within;
          for (let i = 0; i < style.length; i++) {
            const name = style[i];
            const value = style.getPropertyValue(name);
            if (relative.test(value)) out.uses.push({ where: `${where} { ${name} }`, value, conditions: inside });
          }
        }
        if (rule instanceof CSSImportRule && rule.styleSheet) walk(rule.styleSheet.cssRules, inside, within);
        if ('cssRules' in rule && (rule as CSSGroupingRule).cssRules) walk((rule as CSSGroupingRule).cssRules, inside, within);
      }
    };
    for (const sheet of Array.from(document.styleSheets)) {
      try { walk(sheet.cssRules, [], '(no selector)'); } catch { /* a sheet from another origin: not ours */ }
    }
    return out;
  });
}

/** The custom properties among `names` that hold a light-dark() pair on some element of the page.
 *  The computed value of an unregistered custom property is its tokens with var() substituted
 *  (CSS Variables), so a pair stays written as light-dark(...) in every engine; the function name
 *  is matched in any case, as CSS reads it. */
async function holdingPair(page: import('@playwright/test').Page, names: string[]): Promise<string[]> {
  return page.evaluate((names) => {
    const found = new Set<string>();
    const pair = /\blight-dark\(/i;
    for (const el of Array.from(document.querySelectorAll('*'))) {
      const style = getComputedStyle(el);
      for (const name of names) if (!found.has(name) && pair.test(style.getPropertyValue(name))) found.add(name);
      if (found.size === names.length) break;
    }
    return [...found].sort();
  }, names);
}

// Passes before the fix (the conditions test a plain origin, which Chromium reads). It keeps the
// fix from writing a condition this browser fails, or one with var() in it. In Firefox and WebKit
// (CI only) it answers whether current releases of those engines pass the light-dark() origin.
test('every @supports condition that needs relative colors passes in this browser, and none holds var()', async ({ page }) => {
  const { conditions } = await readStylesheets(page);
  const guards = conditions.filter(c => requiresRelativeColor([c.condition]));
  expect(guards.length).toBeGreaterThanOrEqual(5);
  expect(guards.filter(c => !c.supported).map(c => c.condition)).toEqual([]);
  expect(guards.filter(c => /var\(/i.test(c.condition)).map(c => c.condition)).toEqual([]);
});

// Fails before the fix: the placeholder clamp and the filled danger tone take --text-color, a
// light-dark() pair in the dark region here, under conditions that test only `red` as the origin.
test('a relative color whose origin holds a light-dark() pair here sits under a condition that tests a light-dark() origin', async ({ page }) => {
  const { uses } = await readStylesheets(page);
  const names = [...new Set(uses.flatMap(use => relativeColorOrigins(use.value).flatMap(o => o.kind === 'var' ? o.vars : [])))];
  const pairs = new Set(await holdingPair(page, names));
  // the field's text color is a pair in the dark region, the origin the check is about
  expect([...pairs]).toContain('--text-color');
  const open = uses
    .filter(use => relativeColorOrigins(use.value).some(o => o.kind === 'pair' || (o.kind === 'var' && o.vars.some(v => pairs.has(v)))))
    .filter(use => !requiresLightDarkOrigin(use.conditions))
    .map(use => `${use.where} under @supports ${use.conditions.join(' and ') || '(none)'}`);
  expect(open).toEqual([]);
});
