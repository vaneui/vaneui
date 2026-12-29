import type { Browser } from '@playwright/test';
import { test, expect, type Page } from './base';

// The elements one small change restyles, from a DevTools trace, against the elements of the page.

/** The elements the browser restyles for `change`, which runs in the page. */
async function restyledBy(browser: Browser, page: Page, change: () => void): Promise<number> {
  await browser.startTracing(page, { categories: ['devtools.timeline'] });
  await page.evaluate(`(${change})(); document.body.offsetWidth`);
  const trace = JSON.parse((await browser.stopTracing()).toString()) as {
    traceEvents: { name: string; ph: string; args: { elementCount?: number } }[];
  };
  return trace.traceEvents
    .filter(event => event.name === 'UpdateLayoutTree' && event.ph === 'X')
    .reduce((sum, event) => sum + (event.args.elementCount ?? 0), 0);
}

/** Each looks its element up in the contrast section, which holds no skeleton on either page. */
const CHANGES: Record<string, () => void> = {
  'a class no rule names on one element': () => {
    document.querySelector('[data-testid="contrast-section"] .vane-text')!.classList.add('no-rule-names-this');
  },
  'one disabled button': () => {
    document.querySelector<HTMLButtonElement>('[data-testid="contrast-section"] button:not(:disabled)')!.disabled = true;
  },
  'an empty element appended to one Card': () => {
    document.querySelector('[data-testid="contrast-section"] .vane-card')!.append(document.createElement('div'));
  },
  'an empty element put before everything on the page': () => {
    document.body.prepend(document.createElement('div'));
  },
};

for (const [name, sections] of [
  ['a page without a skeleton', ['ContrastFixtures']],
  ['a page with open skeletons', ['ContrastFixtures', 'SkeletonFixtures']],
] as const) {
  test.describe(`a small change on ${name}`, () => {
    test.skip(({ browserName }) => browserName !== 'chromium', 'the trace is a Chromium one');
    test.use({ sections });

    test('restyles only a small part of the page', async ({ browser, page, testPage }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(testPage);
      await page.waitForSelector('[data-testid="contrast-section"]');
      expect(await page.locator('[data-skeleton]').count() > 0).toBe(sections.length > 1);
      await expect.poll(() => restyledBy(browser, page, () => {}), 'the page is idle').toBe(0);

      const total = await page.locator('*').count();
      expect(total).toBeGreaterThan(1000);
      for (const [change, run] of Object.entries(CHANGES)) {
        expect.soft(await restyledBy(browser, page, run), `${change}, of ${total} elements`).toBeLessThan(total / 4);
      }
      // the trace does count a restyle of the whole page
      const everything = await restyledBy(browser, page, () => {
        document.head.append(Object.assign(document.createElement('style'), { textContent: '* { outline-offset: 1px }' }));
      });
      expect(everything).toBeGreaterThan(total / 2);
    });
  });
}

test.describe('the marks and icons around a skeleton field', () => {
  test.use({ sections: ['SkeletonFixtures'] });

  const INPUT_PARTS = ['prefix', 'error icon', 'suffix'];
  const SELECT_PARTS = ['prefix', 'chevron'];

  for (const [place, visibility] of [['own', 'hidden'], ['inside', 'hidden'], ['plain', 'visible']] as const) {
    const where = { own: 'on the field itself', inside: 'on a container around it', plain: 'on the field beside it' }[place];
    test(`are ${visibility} with the skeleton ${where}`, async ({ page, testPage }) => {
      await page.goto(testPage);
      for (const [field, parts] of [['input', INPUT_PARTS], ['select', SELECT_PARTS]] as const) {
        const control = page.getByTestId(`skeleton-parts-${field}-${place}`);
        const read = await control.evaluate(el => Array.from(el.parentElement!.children).filter(part => part !== el).map(part => ({
          part: part.matches('.vane-input-section') ? (part.getAttribute('data-side') === 'start' ? 'prefix' : 'suffix')
            : part.matches('.vane-input-error-icon') ? 'error icon' : part.matches('.vane-select-chevron') ? 'chevron' : part.className,
          visibility: getComputedStyle(part).visibility,
        })));
        expect(read, field).toEqual(parts.map(part => ({ part, visibility })));
      }
    });
  }

  test('are hidden with the skeleton on the part, as a provider default sets it', async ({ page, testPage }) => {
    await page.goto(testPage);
    for (const [field, count] of [['input', INPUT_PARTS.length], ['select', SELECT_PARTS.length]] as const) {
      const read = await page.getByTestId(`skeleton-parts-${field}-plain`).evaluate(el =>
        Array.from(el.parentElement!.children).filter(part => part !== el).map(part => {
          part.setAttribute('data-skeleton', '');
          return getComputedStyle(part).visibility;
        }));
      expect(read, field).toEqual(Array(count).fill('hidden'));
    }
  });
});
