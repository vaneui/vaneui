import { test, expect, getStyle, type Locator, type Page } from './base';
import { DIRECTIONS, SCREENS, SECTION_FIELDS } from './fixtures/prop-name-fixtures';

// The fixture sections this spec reads (see `sections` in ./base).
test.use({ sections: ['PropNameFixtures'] });

// The renamed props where the browser decides the result, each with its new and its deprecated name
// under the same checks (fixtures/prop-name-fixtures.tsx).

async function open(page: Page, testPage: string, width: number) {
  await page.setViewportSize({ width, height: 900 });
  await page.goto(testPage);
  await page.waitForSelector('[data-testid="prop-name-section"]');
  await page.evaluate(() => document.fonts.ready);
}

/** The box of an element, in page pixels. */
const box = (locator: Locator) => locator.evaluate((el) => {
  const { left, right, top, bottom, width } = el.getBoundingClientRect();
  return { left, right, top, bottom, width };
});

/** The sides of an element that draw a line. */
const lines = (locator: Locator) => locator.evaluate(el =>
  ['Top', 'Right', 'Bottom', 'Left'].filter(side => parseFloat(getComputedStyle(el).getPropertyValue(`border-${side.toLowerCase()}-width`)) > 0));

for (const name of SCREENS) {
  test.describe(`${name}* props apply below 1280px`, () => {
    for (const { width, below } of [{ width: 1279, below: true }, { width: 1280, below: false }]) {
      test(`${name}Hide, ${name}Show, ${name}WFull and ${name}Stack at ${width}px`, async ({ page, testPage }) => {
        await open(page, testPage, width);
        const at = (prop: string) => page.getByTestId(`pn-${name}-${prop}`);

        await expect(at('Hide')).toBeVisible({ visible: !below });
        await expect(at('Show')).toBeVisible({ visible: below });

        const button = await box(at('WFull'));
        const column = await box(at('WFull').locator('xpath=..'));
        if (below) expect(Math.abs(button.width - column.width)).toBeLessThan(0.5);
        else expect(button.width).toBeLessThan(column.width / 2);

        // the two items of a Row side by side, or one under the other, with the divider between them
        for (const [row, facing] of [['Stack', 'Left'], ['reversed', 'Right']]) {
          const [first, second] = [at(row).locator('> *').nth(0), at(row).locator('> *').nth(1)];
          const [a, b] = [await box(first), await box(second)];
          if (below) expect(b.top).toBeGreaterThanOrEqual(a.bottom - 0.5);
          else expect(Math.abs(a.top - b.top)).toBeLessThan(0.5);
          expect(await lines(first)).toEqual([]);
          expect(await lines(second)).toEqual([below ? 'Top' : facing]);
        }
      });
    }
  });
}

/** What a person sees of a field with sections: its box, the room its value has, and the sections. */
async function fieldLayout(field: Locator) {
  const control = field.locator('input, select');
  const { left, right, top, bottom } = await box(control);
  const inset = async (side: string) =>
    parseFloat(await getStyle(control, `padding-${side}`)) + parseFloat(await getStyle(control, `border-${side}-width`));
  return {
    field: { left, right, top, bottom },
    value: { left: left + await inset('left'), right: right - await inset('right') },
    card: await box(field),
  };
}

for (const [names, label] of [['new', 'prefix and suffix'], ['old', 'startSection and endSection']]) {
  test.describe(`${label} sit in the field`, () => {
    for (const dir of DIRECTIONS) {
      for (const width of [1280, 320]) {
        test(`${dir} at ${width}px: at their own end, inside the field and clear of its value`, async ({ page, testPage }) => {
          await open(page, testPage, width);
          for (const { id, prefix, suffix } of SECTION_FIELDS) {
            const field = page.getByTestId(`pn-${dir}-${names}-${id}`);
            for (const [section, drawn] of [['prefix', prefix], ['suffix', suffix]] as const) {
              const content = field.locator(`[data-section="${section}"]`);
              if (!drawn) {
                await expect(content, `${id} has no ${section}`).toHaveCount(0);
                continue;
              }
              await expect(content, `${id} shows its ${section}`).toBeVisible();
              const layout = await fieldLayout(field);
              const at = await box(content);
              const where = `${section} of ${id}`;
              expect(at.width, `${where} has a width`).toBeGreaterThan(0);
              // inside the field, which is inside its container
              expect(at.left, where).toBeGreaterThan(layout.field.left);
              expect(at.right, where).toBeLessThan(layout.field.right);
              expect(at.top, where).toBeGreaterThanOrEqual(layout.field.top - 0.5);
              expect(at.bottom, where).toBeLessThanOrEqual(layout.field.bottom + 0.5);
              expect(layout.field.left, id).toBeGreaterThanOrEqual(layout.card.left - 0.5);
              expect(layout.field.right, id).toBeLessThanOrEqual(layout.card.right + 0.5);
              // where the reading starts for a prefix, where it ends for a suffix, and not over the value
              const onTheLeft = (section === 'prefix') === (dir === 'ltr');
              if (onTheLeft) expect(at.right, where).toBeLessThanOrEqual(layout.value.left);
              else expect(at.left, where).toBeGreaterThanOrEqual(layout.value.right);
            }
          }
          const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
          expect(scrollWidth).toBeLessThanOrEqual(width);
        });
      }
    }
  });
}
