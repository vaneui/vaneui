import { test, expect } from './base';
import { relativeColorOrigins, requiresLightDarkOrigin, requiresRelativeColor } from './relative-colors';

// Fields in a light and a dark region, where their text color is a light-dark() pair.
test.use({ sections: ['PlaceholderContrastFixtures'] });

// A relative color from a light-dark() pair needs an @supports condition that tests such a pair.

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
    // Any rule with a `style` is read, whatever its class: engines keep nested declarations in different kinds.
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

/** The computed value of an unregistered property keeps light-dark() as written, in every engine. */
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

// A condition this browser fails drops the colors it guards; one with var() in it passes in every browser.
test('every @supports condition that needs relative colors passes in this browser, and none holds var()', async ({ page }) => {
  const { conditions } = await readStylesheets(page);
  const guards = conditions.filter(c => requiresRelativeColor([c.condition]));
  expect(guards.length).toBeGreaterThanOrEqual(5);
  expect(guards.filter(c => !c.supported).map(c => c.condition)).toEqual([]);
  expect(guards.filter(c => /var\(/i.test(c.condition)).map(c => c.condition)).toEqual([]);
});

// Such an origin needs a condition that tests a pair, not only a plain color.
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
