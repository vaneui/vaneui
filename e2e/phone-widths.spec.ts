import { test, expect } from './base';
import { findSpills } from './spills';

// The phone pass. Most specs run at the default 1280px viewport, so a component that only breaks
// on a phone (a label that cannot wrap, a control that cannot shrink, a token wider than the
// column) passed every check until someone opened it on a phone. These tests render at the two
// common phone widths and report anything that runs out of its box.

const PHONES = [320, 375];

// Intentional cases the component check leaves alone, each with the reason. `match` is found in the
// owner or the part that runs out of it.
const ALLOWED: { match: string; reason: string }[] = [
  {
    match: 'button[data-testid="text-run-wrapped',
    reason: 'a Button set to 120px with a 40-character label: a Button label stays on one line, so it runs '
      + 'past a fixed width. The fixture checks the text trim of a long run.',
  },
  {
    match: 'code[data-testid="nc-code-nowrap"]',
    reason: 'whitespaceNowrap asks for one line, so a 35-character import runs past a 238px column; how far '
      + 'depends on the monospace font (Firefox: 11px). The fixture checks that it stays on one line.',
  },
];

const isAllowed = (s: { owner: string; content: string }) =>
  ALLOWED.some(a => s.owner.includes(a.match) || s.content.includes(a.match));

test.describe('every fixture at phone widths', () => {
  // the whole harness: every component the e2e suite renders, in every variant
  for (const width of PHONES) {
    test(`no component's own text or parts run out of it at ${width}px`, async ({ page, testPage }) => {
      test.slow();
      await page.setViewportSize({ width, height: 800 });
      await page.goto(testPage);
      await page.waitForSelector('[data-testid="variant-inherit"]', { state: 'attached' });
      await page.evaluate(() => document.fonts.ready);
      const spills = (await page.evaluate(findSpills, { selector: '#root', scope: 'components' as const }))
        .filter(s => !isAllowed(s));
      expect(spills).toEqual([]);
    });
  }
});

test.describe('phone layouts', () => {
  // blocks built the way a page lays out content on a phone (fixtures/phone-fixtures.tsx)
  test.use({ sections: ['PhoneFixtures'] });

  for (const width of PHONES) {
    test(`nothing is wider than its box at ${width}px`, async ({ page, testPage }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(testPage);
      await page.waitForSelector('[data-testid="phone-section"]');
      await page.evaluate(() => document.fonts.ready);
      const spills = await page.evaluate(findSpills, { selector: '[data-testid="phone-section"]', scope: 'all' as const });
      expect(spills).toEqual([]);
      // and the page does not scroll sideways
      const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(scrollWidth).toBeLessThanOrEqual(width);
    });
  }
});
