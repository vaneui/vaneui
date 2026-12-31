import { test, expect, type Locator } from './base';
import { TOGGLE_SIZES } from './fixtures/placement-fixtures';

// The fixture sections this spec reads (see `sections` in ./base).
test.use({ sections: ['ControlPlacementFixtures'] });

// Checkbox, Radio, Switch, Select and an Input with a section are a box around a field: a placing prop moves them whole.

const TOGGLES = ['checkbox', 'radio', 'switch'];
const FIELDS = ['select', 'prefix', 'suffix', 'invalid'];
const CONTROLS = [...TOGGLES, ...FIELDS];

type Box = { left: number; top: number; right: number; bottom: number; width: number; height: number };
/** Boxes in px from the corner of the space the control is put in; `parts` is what it shows besides the field. */
type Placed = { space: Box; outer: Box; field: Box; parts: Box[] };

const measure = (space: Locator): Promise<Placed> => space.evaluate((el) => {
  const origin = el.getBoundingClientRect();
  const box = (node: Element) => {
    const r = node.getBoundingClientRect();
    return {
      left: r.left - origin.left, top: r.top - origin.top, right: r.right - origin.left, bottom: r.bottom - origin.top,
      width: r.width, height: r.height,
    };
  };
  const outer = el.firstElementChild!;
  const field = el.querySelector('input, select')!;
  const shown = (node: Element) => getComputedStyle(node).visibility === 'visible' && node.getClientRects().length > 0;
  const parts = [...outer.children].filter(node => node !== field && shown(node)).map(box);
  return { space: box(el), outer: box(outer), field: box(field), parts };
});

const expectNear = (actual: number, expected: number, what: string) =>
  expect(Math.abs(actual - expected), `${what}: ${actual} is not ${expected}`).toBeLessThanOrEqual(1);

const expectInside = (inner: Box, outer: Box, what: string, below = 0) => {
  for (const [side, gap] of Object.entries({
    left: inner.left - outer.left, top: inner.top - outer.top,
    right: outer.right - inner.right, bottom: outer.bottom - inner.bottom + below,
  })) {
    expect(gap, `${what} runs out at the ${side}`).toBeGreaterThanOrEqual(-1);
  }
};

/** The mark, the thumb, the chevron, the "$" and the error icon lie on the field, which lies in its box. */
function expectWhole({ outer, field, parts }: Placed, plain: Placed) {
  expect(parts, 'parts that show').toHaveLength(plain.parts.length);
  expect(field.width, 'the width of the field').toBeGreaterThan(0);
  // the box is one line of text tall, which a switch is a little taller than
  expectInside(field, outer, 'the field', Math.max(0, plain.field.bottom - plain.outer.bottom));
  for (const part of parts) expectInside(part, field, 'a part of the control');
}

test.beforeEach(async ({ page, testPage }) => {
  await page.goto(testPage);
  await page.waitForSelector('[data-testid="cp-plain-checkbox"]');
});

for (const name of CONTROLS) {
  test.describe(name, () => {
    test('goes to the middle and the end of a row that is taller than it', async ({ page }) => {
      const plain = await measure(page.getByTestId(`cp-plain-${name}`));
      const middle = await measure(page.getByTestId(`cp-center-${name}`));
      expectWhole(middle, plain);
      expectNear((middle.outer.top + middle.outer.bottom) / 2, 50, 'the middle');
      for (const placing of ['end', 'style-end']) {
        const placed = await measure(page.getByTestId(`cp-${placing}-${name}`));
        expectWhole(placed, plain);
        expectNear(placed.outer.bottom, 100, `the lower edge with ${placing}`);
      }
    });

    test('goes where top and left say, in one piece', async ({ page }) => {
      const plain = await measure(page.getByTestId(`cp-plain-${name}`));
      for (const placing of ['absolute', 'style-absolute', 'fixed']) {
        const placed = await measure(page.getByTestId(`cp-${placing}-${name}`));
        expectWhole(placed, plain);
        expectNear(placed.outer.top, 10, `top with ${placing}`);
        expectNear(placed.outer.left, 20, `left with ${placing}`);
        // out of the flow the field keeps its place in the box
        expectNear(placed.field.top - placed.outer.top, plain.field.top - plain.outer.top, `the field with ${placing}`);
      }
    });

    test('stays in one piece with every other position', async ({ page }) => {
      const plain = await measure(page.getByTestId(`cp-plain-${name}`));
      for (const placing of ['relative', 'sticky', 'static', 'style-static']) {
        const placed = await measure(page.getByTestId(`cp-${placing}-${name}`));
        expectWhole(placed, plain);
        expect(placed.parts, `the parts with ${placing}`).toEqual(plain.parts);
      }
    });

    test('leaves nothing behind when it is hidden', async ({ page }) => {
      const showing = (placing: string) => page.getByTestId(`cp-${placing}-${name}`).evaluate((space) => ({
        height: space.getBoundingClientRect().height,
        parts: [...space.querySelectorAll('*')].filter(node => node.getClientRects().length > 0).length,
      }));
      const nothing = { height: 0, parts: 0 };
      expect(await showing('hidden')).toEqual(nothing);
      expect(await showing('style-hidden')).toEqual(nothing);

      expect((await showing('phone-hide')).height).toBeGreaterThan(0);
      const plain = await measure(page.getByTestId(`cp-plain-${name}`));
      expectWhole(await measure(page.getByTestId(`cp-phone-hide-${name}`)), plain);
      expect(await showing('phone-show')).toEqual(nothing);

      await page.setViewportSize({ width: 375, height: 800 });
      expect(await showing('phone-hide')).toEqual(nothing);
      expectWhole(await measure(page.getByTestId(`cp-phone-show-${name}`)), plain);
    });
  });
}

for (const name of TOGGLES) {
  test(`${name}: a width prop widens the box around it, and what is drawn keeps its size`, async ({ page }) => {
    const plain = await measure(page.getByTestId(`cp-plain-${name}`));
    const expectSameField = (placed: Placed) => {
      expectWhole(placed, plain);
      expectNear(placed.field.width, plain.field.width, 'the width of the field');
      expectNear(placed.field.height, plain.field.height, 'the height of the field');
    };
    const full = await measure(page.getByTestId(`cp-full-${name}`));
    expectNear(full.outer.width, 240, 'the width of the box');
    expectSameField(full);

    expectNear((await measure(page.getByTestId(`cp-phone-full-${name}`))).outer.width, plain.outer.width, 'the width on a desktop');
    await page.setViewportSize({ width: 375, height: 800 });
    const phone = await measure(page.getByTestId(`cp-phone-full-${name}`));
    expectNear(phone.outer.width, 240, 'the width on a phone');
    expectSameField(phone);
  });

  test.describe(`${name}: a size in style`, () => {
    /** The check mark and the dot fill the drawn box; a switch's thumb keeps its own size. */
    const expectMarkOn = ({ field, parts }: Placed, what: string) => {
      expect(parts, what).toHaveLength(1);
      if (name === 'switch') return;
      for (const side of ['left', 'top', 'right', 'bottom'] as const) expectNear(parts[0][side], field[side], `the ${side} of the mark with ${what}`);
    };

    test('is the size of what is drawn', async ({ page }) => {
      const drawn: Record<string, { width: number; height: number }> = {};
      for (const size of Object.keys(TOGGLE_SIZES)) {
        const { field } = await measure(page.getByTestId(`cp-size-${size}-${name}`));
        drawn[size] = { width: field.width, height: field.height };
      }
      expect(drawn).toEqual(Object.fromEntries(Object.entries(TOGGLE_SIZES).map(([size, { width, height }]) => [size, { width, height }])));
    });

    test('takes the mark along', async ({ page }) => {
      for (const size of Object.keys(TOGGLE_SIZES)) {
        expectMarkOn(await measure(page.getByTestId(`cp-size-${size}-${name}`)), size);
      }
    });

    test('goes with a position or a margin, which move the whole control', async ({ page }) => {
      for (const placing of ['placed', 'margin']) {
        const control = await measure(page.getByTestId(`cp-size-${placing}-${name}`));
        expect([control.field.width, control.field.height], placing).toEqual([24, 24]);
        expectNear(control.outer.top, 10, `the top with ${placing}`);
        expectNear(control.outer.left, 20, `the left with ${placing}`);
        expectNear(control.field.top, 10, `the top of the field with ${placing}`);
        expectNear(control.field.left, 20, `the left of the field with ${placing}`);
        expectMarkOn(control, placing);
      }
    });
  });
}

for (const name of FIELDS) {
  test(`${name}: the field fills the width its box is given`, async ({ page }) => {
    for (const [placing, width] of [['full', 240], ['style-width', 120]] as const) {
      const placed = await measure(page.getByTestId(`cp-${placing}-${name}`));
      expectNear(placed.outer.width, width, `the box with ${placing}`);
      expectNear(placed.field.width, width, `the field with ${placing}`);
    }
  });
}

test('an Input with a position stays where it is when it turns invalid', async ({ page }) => {
  const space = page.getByTestId('cp-later');
  const fieldBox = () => space.locator('input').evaluate((field) => {
    const { left, top, width, height } = field.getBoundingClientRect();
    const origin = field.closest('[data-testid="cp-later"]')!.getBoundingClientRect();
    return { left: left - origin.left, top: top - origin.top, width, height };
  });
  const valid = await fieldBox();
  expect(valid).toMatchObject({ left: 20, top: 10, width: 160 });
  await page.getByTestId('cp-later-switch').click();
  await expect(space.locator('input')).toHaveAttribute('aria-invalid', 'true');
  expect(await fieldBox()).toEqual(valid);
  // the error icon came with it
  const { field, parts } = await measure(space);
  expect(parts).toHaveLength(1);
  expectInside(parts[0], field, 'the error icon');
});
