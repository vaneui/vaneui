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
  return twin.evaluate((root) => {
    // the colors a state settles on, not a step of its transition: read at once after the pointer
    // moved, a field's hover tint still showed the color it had at rest
    for (const animation of root.getAnimations({ subtree: true })) {
      try { animation.finish(); } catch { /* an endless animation has no end to jump to */ }
    }
    return Array.from(root.querySelectorAll('*')).map((el, index) => {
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
    });
  });
}

/** Moves the pointer over the twin's control, as a person would (no hit-target checks): the
 *  segment that is not selected, else the first control. The fixtures sit below the first
 *  viewport, and a pointer moved to a point past the viewport's edge hovers nothing (so every
 *  comparison under the pointer passed): the control is scrolled into view first. */
async function hover(page: Page, twin: Locator) {
  const segment = twin.locator('.vane-segmented-control-item').last();
  const control = (await segment.count())
    ? segment
    : twin.locator('button, input:not([type="radio"], [type="checkbox"]), select, textarea, .vane-checkbox, .vane-radio, .vane-switch, label').first();
  await control.scrollIntoViewIfNeeded();
  const box = await control.boundingBox();
  if (!box) throw new Error('control has no box');
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  const view = page.viewportSize()!;
  expect(x >= 0 && x < view.width && y >= 0 && y < view.height, 'the point under the pointer is on screen').toBe(true);
  await page.mouse.move(x, y);
}

const CASES = [
  'button', 'button-filled', 'button-ghost', 'icon-button', 'nav-link',
  'input', 'input-section', 'input-invalid', 'select', 'textarea',
  'input-ghost', 'input-filled', 'select-ghost', 'select-filled', 'textarea-ghost', 'textarea-filled',
  'input-ghost-on-fill', 'select-ghost-on-fill', 'textarea-ghost-on-fill',
  'checkbox', 'radio', 'switch',
  'label-input', 'label-section', 'label-select', 'label-checkbox', 'label-switch',
  'segmented', 'radio-group',
  'field-input', 'field-select', 'field-textarea', 'field-checkbox', 'field-switch',
];

/** Cases whose control paints a tint under the pointer while it is on: a ghost or filled field.
 *  Off, it keeps its surface; the enabled twin shows the pointer reaches it. */
const TINTS_WHEN_ON = new Set([
  'input-ghost', 'input-filled', 'select-ghost', 'select-filled', 'textarea-ghost', 'textarea-filled',
  'input-ghost-on-fill', 'select-ghost-on-fill', 'textarea-ghost-on-fill',
]);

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

      if (TINTS_WHEN_ON.has(id)) {
        // while it is on, the same field takes its hover step: the pointer does reach it
        await page.mouse.move(0, 0);
        const atRest = await looksOf(enabled);
        await hover(page, enabled);
        const field = (looks: Look[]) => looks.find(l => /:(input|select|textarea)\b/.test(l.path))!.bg;
        expect(field(await looksOf(enabled)), 'the enabled twin tints under the pointer').not.toBe(field(atRest));
      }
    });
  }
});

// A read-only field keeps its surface under the pointer too (its value can still be selected, so
// it takes the pointer): a ghost or filled one took its hover step there, like an editable field.
const READ_ONLY_HOVER_CASES = [
  'input-ghost', 'input-filled', 'select-ghost', 'select-filled', 'textarea-ghost', 'textarea-filled',
  'input-ghost-on-fill', 'select-ghost-on-fill', 'textarea-ghost-on-fill',
];

test.describe('A read-only field keeps its surface under the pointer', () => {
  for (const id of READ_ONLY_HOVER_CASES) {
    test(`${id}: looks the same at rest and under the pointer`, async ({ page }) => {
      const row = page.locator(`[data-ro-case="${id}"]`);
      const readOnly = row.locator('[data-ro="readonly"]');
      const editable = row.locator('[data-ro="editable"]');
      await page.mouse.move(0, 0);
      const atRest = await looksOf(readOnly);
      await hover(page, readOnly);
      expect(await looksOf(readOnly), 'the read-only field under the pointer').toEqual(atRest);

      // the editable twin takes its hover step: the pointer does reach the field
      await page.mouse.move(0, 0);
      const editableAtRest = await looksOf(editable);
      await hover(page, editable);
      const field = (looks: Look[]) => looks.find(l => /:(input|select|textarea)\b/.test(l.path))!.bg;
      expect(field(await looksOf(editable)), 'the editable twin tints under the pointer').not.toBe(field(editableAtRest));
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
