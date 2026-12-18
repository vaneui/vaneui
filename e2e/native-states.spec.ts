import { test, expect, type Locator, type Page } from './base';

// The fixture sections this spec reads (see `sections` in ./base).
test.use({ sections: ['NativeStateFixtures', 'InvalidWidthFixtures'] });

// States a page sets from outside a component. A <fieldset disabled> disables every control in
// it natively, without the controls' `disabled` prop: they stayed at full strength with a pointer
// cursor and a hover tint, so a form that was off looked on. And an error that turned a field
// invalid moved the field's width from the <input> to nothing: the error icon sat at the far end
// of a full-width box, hundreds of pixels from a 200px field, and the Button next to it moved.

/** What every element of a twin shows: its strength (the product of its own and its ancestors'
 *  opacity up to the twin), its cursor and its colors. */
type Look = { path: string; opacity: number; cursor: string; pointerEvents: string; bg: string; color: string; border: string };

async function looksOf(twin: Locator): Promise<Look[]> {
  return twin.evaluate((root) => Array.from(root.querySelectorAll('*')).map((el, index) => {
    let opacity = 1;
    for (let node: Element | null = el; node && node !== root; node = node.parentElement) {
      opacity *= parseFloat(getComputedStyle(node).opacity);
    }
    const style = getComputedStyle(el);
    const vane = Array.from(el.classList).find(c => c.startsWith('vane-'));
    return {
      path: `${index}:${el.tagName.toLowerCase()}${vane ? '.' + vane : ''}`,
      opacity: Math.round(opacity * 100) / 100,
      cursor: style.cursor,
      pointerEvents: style.pointerEvents,
      bg: style.backgroundColor,
      color: style.color,
      border: style.borderColor,
    };
  }));
}

/** Moves the pointer over the twin's control, as a person would (no hit-target checks): the
 *  segment that is not selected, else the first control. */
async function hover(page: Page, twin: Locator) {
  const segment = twin.locator('.vane-segmented-control-item').last();
  const control = (await segment.count())
    ? segment
    : twin.locator('button, input:not([type="radio"], [type="checkbox"]), select, textarea, .vane-checkbox, .vane-radio, .vane-switch, label').first();
  const box = await control.boundingBox();
  if (!box) throw new Error('control has no box');
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
}

const CASES = [
  'button', 'button-filled', 'button-ghost', 'icon-button', 'nav-link',
  'input', 'input-section', 'input-invalid', 'select', 'textarea',
  'checkbox', 'radio', 'switch',
  'label-input', 'label-section', 'label-select', 'label-checkbox', 'label-switch',
  'segmented', 'radio-group',
  'field-input', 'field-select', 'field-textarea', 'field-checkbox', 'field-switch',
];

test.beforeEach(async ({ page, testPage }) => {
  await page.goto(testPage);
  await page.waitForSelector('[data-testid="native-state-section"]');
});

test.describe('A <fieldset disabled> disables a control the way its disabled prop does', () => {
  for (const id of CASES) {
    test(`${id}: looks and points like the disabled prop, at rest and under the pointer`, async ({ page }) => {
      const row = page.locator(`[data-ns-case="${id}"]`);
      const prop = row.locator('[data-ns="prop"]');
      const enabled = row.locator('[data-ns="enabled"]');
      await page.mouse.move(0, 0);
      const propLooks = await looksOf(prop);

      // the fixture shows a disabled control: something in it is dimmed, and a field or toggle
      // under the pointer says it takes no input
      const enabledLooks = await looksOf(enabled);
      expect(propLooks.some((look, i) => look.opacity < enabledLooks[i].opacity), 'the prop twin is dimmed').toBe(true);
      for (const look of propLooks.filter(l => /:(input|select|textarea)\b/.test(l.path))) {
        expect(look.cursor, look.path).toBe('not-allowed');
      }

      for (const name of ['native', 'both'] as const) {
        const twin = row.locator(`[data-ns="${name}"]`);
        // same strength (once, never twice), same cursor and colors as the prop
        expect(await looksOf(twin), `${name} at rest`).toEqual(propLooks);
      }

      await hover(page, prop);
      const propHovered = await looksOf(prop);
      expect(propHovered, 'the prop twin does not light up under the pointer').toEqual(propLooks);
      for (const name of ['native', 'both'] as const) {
        const twin = row.locator(`[data-ns="${name}"]`);
        await hover(page, twin);
        expect(await looksOf(twin), `${name} under the pointer`).toEqual(propLooks);
      }
    });
  }
});

test('a disabled placeholder option leaves the Label and the Field around its Select on', async ({ page }) => {
  for (const id of ['ns-placeholder-label', 'ns-placeholder-field']) {
    const opacities = await page.getByTestId(id).evaluate((root) =>
      [root, ...Array.from(root.querySelectorAll('*'))].map(el => getComputedStyle(el).opacity));
    expect(opacities.every(o => o === '1'), id).toBe(true);
    const cursor = await page.getByTestId(id).evaluate(root =>
      getComputedStyle(root.matches('label') ? root : root.querySelector('label')!).cursor);
    expect(cursor, id).not.toBe('not-allowed');
  }
});

const WIDTH_CASES = [
  'style-width', 'style-max-width', 'class-width', 'w-fit', 'flex-1', 'no-shrink', 'mobile-hide', 'autosize',
  'field-style-width', 'field-class-width',
];

// fields as wide as their text
const FIT_WIDTH = new Set(['w-fit', 'autosize']);

type Box = { x: number; y: number; width: number; height: number };

async function boxOf(locator: Locator): Promise<Box | null> {
  return (await locator.count()) ? locator.boundingBox() : null;
}

for (const width of [1280, 375]) {
  test.describe(`An invalid field keeps its size and its error icon at ${width}px`, () => {
    test.use({ viewport: { width, height: 800 } });

    for (const id of WIDTH_CASES) {
      test(`${id}: the icon sits inside the field and nothing beside it moves`, async ({ page }) => {
        const row = page.locator(`[data-iw-case="${id}"]`);
        const valid = row.locator('[data-iw="valid"]');
        const invalid = row.locator('[data-iw="invalid"]');
        const field = await boxOf(invalid.locator('input'));
        const validField = await boxOf(valid.locator('input'));
        const icon = await boxOf(invalid.locator('.vane-input-error-icon svg'));
        const next = await boxOf(invalid.locator('button'));
        const validNext = await boxOf(valid.locator('button'));

        if (!validField) {
          // hidden at this width (mobileHide): the error hides with the field
          expect(field, 'the field hides while invalid too').toBeNull();
          expect(icon, 'no icon is left on the page').toBeNull();
          return;
        }
        expect(field && icon && next && validNext).toBeTruthy();
        // the icon overlays the field's end, inside its box
        expect(icon!.x).toBeGreaterThanOrEqual(field!.x);
        expect(icon!.x + icon!.width).toBeLessThanOrEqual(field!.x + field!.width + 0.5);
        expect(icon!.y).toBeGreaterThanOrEqual(field!.y);
        expect(icon!.y + icon!.height).toBeLessThanOrEqual(field!.y + field!.height + 0.5);
        const grew = field!.width - validField.width;
        if (FIT_WIDTH.has(id)) {
          // a field as wide as its text makes room for the icon, and only that much
          expect(grew).toBeGreaterThanOrEqual(-1);
          expect(grew).toBeLessThanOrEqual(icon!.width * 2 + 1);
        } else {
          // the width the page gave the field holds
          expect(Math.abs(grew)).toBeLessThanOrEqual(1);
        }
        // the Button after it moves by no more than the field grew
        expect(Math.abs(next!.x - validNext!.x - grew)).toBeLessThanOrEqual(1);
      });
    }
  });
}
