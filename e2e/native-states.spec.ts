import { test, expect, middleOnScreen, type Locator, type Page } from './base';

// The fixture sections this spec reads (see `sections` in ./base).
test.use({ sections: ['NativeStateFixtures', 'InvalidWidthFixtures'] });

// States a page sets from outside a component. A <fieldset disabled> disables every control in
// it natively, without the controls' `disabled` prop: they stayed at full strength with a pointer
// cursor and a hover tint, so a form that was off looked on. And an error that turned a field
// invalid moved the field's width from the <input> to nothing: the error icon sat at the far end
// of a full-width box, hundreds of pixels from a 200px field, and the Button next to it moved.

/** What every element of a twin shows: its strength (the product of its own and its ancestors'
 *  opacity up to the twin), its cursor, its colors and its text decoration (a link's underline
 *  darkens under the pointer). */
type Look = { path: string; opacity: number; cursor: string; pointerEvents: string; bg: string; color: string; border: string; decoration: string };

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
        decoration: `${style.textDecorationLine} ${style.textDecorationColor}`,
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
  'button', 'button-filled', 'button-ghost', 'icon-button', 'nav-link', 'menu-item',
  'input', 'input-section', 'input-invalid', 'select', 'textarea',
  'input-ghost', 'input-filled', 'select-ghost', 'select-filled', 'textarea-ghost', 'textarea-filled',
  'input-ghost-on-fill', 'select-ghost-on-fill', 'textarea-ghost-on-fill',
  'checkbox', 'radio', 'switch',
  'label-input', 'label-section', 'label-select', 'label-checkbox', 'label-switch',
  'segmented', 'radio-group',
  'field-input', 'field-select', 'field-textarea', 'field-checkbox', 'field-switch',
  // a Chip, Badge or Code rendered as a <button> and the Modal's close button (a <button>): a
  // <fieldset disabled> left them at full strength, and their disabled prop took the pointer away
  // (pointer-events: none, so the page under them showed its cursor)
  'chip-button', 'badge-button', 'code-button', 'modal-header-close', 'modal-footer-close', 'chip-button-in-row',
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

// ── One disabled look and feel ──
// The maintainer's decision of 2026-12-19: a control turned off by its prop or by a <fieldset
// disabled> looks and acts the same. Its text is dimmed once, to --disabled-opacity (50%, never 25%
// where a disabled parent dims it again), in the color it has while on; the pointer over it, and
// over the Label or Field label around it, shows not-allowed; and a click runs no handler, toggles
// nothing and goes nowhere. In 1.13.2 a disabled Button, IconButton, NavLink or MenuItem let the
// pointer through to the page (pointer-events: none), which showed its arrow; a Checkbox, Radio or
// Switch without a Label showed the arrow of its wrapper; a Field label kept the hand; and a
// disabled Select also turned its text gray under the dimming.

const DISABLED_STRENGTH = 0.5;

/** What to point at in a twin: its control (the last one, so the segment or radio that is not
 *  selected) and the label text that names it. A disabled link has no cursor of its own to show:
 *  it may keep the arrow, never the hand. */
type Target = { control: string; label?: string; link?: true };
const LABEL_TEXT = '.vane-label-text';
const FIELD_LABEL = '.vane-field label.vane-label';

const FIELDSET_TARGETS: Record<string, Target> = {
  'button': { control: 'button' },
  'button-filled': { control: 'button' },
  'button-ghost': { control: 'button' },
  'icon-button': { control: 'button' },
  'nav-link': { control: '.vane-nav-link' },
  'menu-item': { control: '.vane-menu-item' },
  ...Object.fromEntries(['input', 'input-section', 'input-invalid', 'input-ghost', 'input-filled', 'input-ghost-on-fill']
    .map(id => [id, { control: 'input' }])),
  ...Object.fromEntries(['select', 'select-ghost', 'select-filled', 'select-ghost-on-fill']
    .map(id => [id, { control: 'select' }])),
  ...Object.fromEntries(['textarea', 'textarea-ghost', 'textarea-filled', 'textarea-ghost-on-fill']
    .map(id => [id, { control: 'textarea' }])),
  'checkbox': { control: '.vane-checkbox' },
  'radio': { control: '.vane-radio' },
  'switch': { control: '.vane-switch' },
  'label-input': { control: 'input', label: LABEL_TEXT },
  'label-section': { control: 'input', label: LABEL_TEXT },
  'label-select': { control: 'select', label: LABEL_TEXT },
  'label-checkbox': { control: '.vane-checkbox', label: LABEL_TEXT },
  'label-switch': { control: '.vane-switch', label: LABEL_TEXT },
  'segmented': { control: '.vane-segmented-control-item' },
  'radio-group': { control: '.vane-radio', label: LABEL_TEXT },
  'field-input': { control: 'input', label: FIELD_LABEL },
  'field-select': { control: 'select', label: FIELD_LABEL },
  'field-textarea': { control: 'textarea', label: FIELD_LABEL },
  'field-checkbox': { control: '.vane-checkbox', label: FIELD_LABEL },
  'field-switch': { control: '.vane-switch', label: FIELD_LABEL },
  ...Object.fromEntries(['chip-button', 'badge-button', 'code-button', 'modal-header-close', 'modal-footer-close', 'chip-button-in-row']
    .map(id => [id, { control: 'button' }])),
};

/** The states only a prop sets (`data-dp-case`), and a disabled control inside a disabled parent. */
const PROP_TARGETS: Record<string, Target> = {
  'segment': { control: '.vane-segmented-control-item' },
  'segment-in-disabled-control': { control: '.vane-segmented-control-item' },
  'accordion-item': { control: '.vane-accordion-summary' },
  'label-disabled-input': { control: 'input', label: LABEL_TEXT },
  'field-disabled-input': { control: 'input', label: FIELD_LABEL },
  'radio-group-disabled-radio': { control: '.vane-radio', label: LABEL_TEXT },
  'button-link': { control: '.vane-button', link: true },
  'icon-button-link': { control: '.vane-icon-button', link: true },
  'nav-link-link': { control: '.vane-nav-link', link: true },
  'menu-item-link': { control: '.vane-menu-item', link: true },
};

/** The parts of a target that show it is off: the field itself, every run of text in the control
 *  and in its label. Its strength is the product of its own and every ancestor's opacity. A
 *  toggle's color is that of its mark, not of text, so it is not read. */
type Carrier = { what: string; strength: number; color: string | null };

async function carriersOf(twin: Locator, target: Target): Promise<Carrier[]> {
  return twin.evaluate((root, { control, label }) => {
    for (const animation of root.getAnimations({ subtree: true })) {
      try { animation.finish(); } catch { /* an endless animation has no end to jump to */ }
    }
    const strength = (el: Element) => {
      let opacity = 1;
      for (let node: Element | null = el; node; node = node.parentElement) opacity *= parseFloat(getComputedStyle(node).opacity);
      return Math.round(opacity * 100) / 100;
    };
    const last = (selector: string) => Array.from(root.querySelectorAll(selector)).pop() ?? null;
    const out: { what: string; strength: number; color: string | null }[] = [];
    const texts = (el: Element, part: string) => {
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const text = node.textContent!.trim();
        const parent = node.parentElement!;
        if (text && !parent.closest('option')) out.push({ what: `${part} "${text}"`, strength: strength(parent), color: getComputedStyle(parent).color });
      }
    };
    const box = last(control);
    if (!box) throw new Error(`no ${control} in the twin`);
    if (box.matches('input[type="checkbox"], input[type="radio"]')) out.push({ what: 'the toggle', strength: strength(box), color: null });
    else if (box.matches('input, select, textarea')) out.push({ what: `the <${box.tagName.toLowerCase()}>`, strength: strength(box), color: getComputedStyle(box).color });
    texts(box, 'the control\'s text');
    if (label) {
      const text = last(label);
      if (!text) throw new Error(`no ${label} in the twin`);
      texts(text, 'the label');
    }
    return out;
  }, target);
}

type Point = { x: number; y: number };

/** Where a person points at the control and at its label: the middle of the control's box, and of
 *  the label's first line of text. */
async function pointsOf(page: Page, twin: Locator, target: Target): Promise<{ control: Point; label?: Point }> {
  await twin.locator(target.control).last().scrollIntoViewIfNeeded();
  const points = await twin.evaluate((root, { control, label }) => {
    const last = (selector: string) => Array.from(root.querySelectorAll(selector)).pop()!;
    const middle = (r: DOMRect) => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
    if (!label) return { control: middle(last(control).getBoundingClientRect()) };
    const range = document.createRange();
    range.selectNodeContents(last(label));
    return { control: middle(last(control).getBoundingClientRect()), label: middle(range.getClientRects()[0]) };
  }, target);
  const view = page.viewportSize()!;
  for (const p of [points.control, points.label].filter((p): p is Point => !!p)) {
    expect(p.x >= 0 && p.x < view.width && p.y >= 0 && p.y < view.height, 'the point under the pointer is on screen').toBe(true);
  }
  return points;
}

/** The cursor the page shows with the pointer at `point`: that of the element the pointer hits
 *  there (an element that lets the pointer through shows what is under it). A computed `auto`
 *  shows the hand over a link with an href. */
async function pointerAt(page: Page, point: Point) {
  await page.mouse.move(point.x, point.y);
  return page.evaluate(({ x, y }) => {
    const hit = document.elementFromPoint(x, y);
    if (!hit) return { cursor: 'none', inLink: false, hit: 'nothing' };
    const vane = Array.from(hit.classList).find(c => c.startsWith('vane-'));
    return { cursor: getComputedStyle(hit).cursor, inLink: !!hit.closest('a[href]'), hit: `${hit.tagName.toLowerCase()}${vane ? '.' + vane : ''}` };
  }, point);
}

/** What a click can change: the twin's own click handler ran (`data-clicked`, set by the fixture),
 *  a box or radio was checked, a row opened, the page went to a link's target. And whether focus
 *  moved into the twin, which shows a click reached the enabled twin's field. */
async function stateOf(twin: Locator) {
  return twin.evaluate((root) => ({
    clicked: root.hasAttribute('data-clicked'),
    checked: Array.from(root.querySelectorAll('input')).map(i => i.checked).join(),
    open: Array.from(root.querySelectorAll('details')).map(d => d.open).join(),
    hash: location.hash,
    focused: root.contains(document.activeElement),
  }));
}

async function clickAt(page: Page, point: Point) {
  await page.mouse.click(point.x, point.y);
  await page.keyboard.press('Escape'); // a <select> opens its list
  await page.evaluate(() => history.replaceState(null, '', location.pathname + location.search));
}

/** Checks one disabled twin against the enabled one and lists what is wrong. */
async function disabledFailures(page: Page, twin: Locator, enabled: Locator, target: Target, name: string, checkHover: boolean) {
  const failures: string[] = [];
  await page.mouse.move(0, 0);
  const on = new Map((await carriersOf(enabled, target)).map(c => [c.what, c]));
  for (const carrier of await carriersOf(twin, target)) {
    if (Math.abs(carrier.strength - DISABLED_STRENGTH) > 0.01) failures.push(`${name}: ${carrier.what} at strength ${carrier.strength}`);
    const color = on.get(carrier.what)?.color;
    if (carrier.color !== null && color && carrier.color !== color) failures.push(`${name}: ${carrier.what} turns ${carrier.color} (on: ${color})`);
  }

  const points = await pointsOf(page, twin, target);
  const atRest = checkHover ? await looksOf(twin) : [];
  for (const [part, point] of [['the control', points.control], ['the label', points.label]] as const) {
    if (!point) continue;
    const { cursor, inLink, hit } = await pointerAt(page, point);
    const shows = cursor === 'auto' && inLink ? 'pointer' : cursor;
    if (target.link ? shows === 'pointer' : shows !== 'not-allowed') failures.push(`${name}: ${part} shows cursor ${shows} (hit ${hit})`);
    if (checkHover && part === 'the control') {
      const under = await looksOf(twin);
      const changed = under.filter((look, i) => JSON.stringify(look) !== JSON.stringify(atRest[i])).map(l => l.path);
      if (changed.length) failures.push(`${name}: under the pointer ${changed.join(', ')} change`);
    }
    const before = await stateOf(twin);
    await clickAt(page, point);
    const after = await stateOf(twin);
    for (const key of ['clicked', 'checked', 'open', 'hash'] as const) {
      if (before[key] !== after[key]) failures.push(`${name}: a click on ${part} changes ${key} (${before[key]} to ${after[key]})`);
    }
  }
  return failures;
}

/** The enabled twin takes the same click: the pointer does reach a control at that point. */
async function expectEnabledReacts(page: Page, enabled: Locator, target: Target) {
  const { control } = await pointsOf(page, enabled, target);
  const before = await stateOf(enabled);
  await page.mouse.move(control.x, control.y);
  await page.mouse.click(control.x, control.y);
  const after = await stateOf(enabled);
  await page.keyboard.press('Escape');
  expect(after, 'a click on the enabled twin does something').not.toEqual(before);
}

test.describe('A disabled control is dimmed once, shows not-allowed and takes no click', () => {
  for (const [id, target] of Object.entries(FIELDSET_TARGETS)) {
    test(`${id}: by its prop, by a <fieldset disabled> and by both`, async ({ page }) => {
      const row = page.locator(`[data-ns-case="${id}"]`);
      const enabled = row.locator('[data-ns="enabled"]');
      const failures: string[] = [];
      for (const name of ['prop', 'native', 'both'] as const) {
        // the existing test above compares the looks under the pointer
        failures.push(...await disabledFailures(page, row.locator(`[data-ns="${name}"]`), enabled, target, name, false));
      }
      expect.soft(failures).toEqual([]);
      await expectEnabledReacts(page, enabled, target);
    });
  }

  for (const [id, target] of Object.entries(PROP_TARGETS)) {
    test(`${id}: by its prop`, async ({ page }) => {
      const row = page.locator(`[data-dp-case="${id}"]`);
      const enabled = row.locator('[data-dp="enabled"]');
      const failures = await disabledFailures(page, row.locator('[data-dp="prop"]'), enabled, target, 'prop', true);
      expect.soft(failures).toEqual([]);
      await expectEnabledReacts(page, enabled, target);
    });
  }
});

// A read-only field keeps its surface under the pointer too (its value can still be selected, so
// it takes the pointer): a ghost or filled one took its hover step there, like an editable field.
// And while pressed: a ghost one on a fill held the fill's hover step at rest and under the pointer
// and took the fill's pressed step when pressed (2026-12-19). A press focuses the field, which draws
// its focus ring, so pressed compares the field's surface and text.
const READ_ONLY_HOVER_CASES = [
  'input-ghost', 'input-filled', 'select-ghost', 'select-filled', 'textarea-ghost', 'textarea-filled',
  'input-ghost-on-fill', 'select-ghost-on-fill', 'textarea-ghost-on-fill',
];

test.describe('A read-only field keeps its surface under the pointer', () => {
  for (const id of READ_ONLY_HOVER_CASES) {
    test(`${id}: looks the same at rest, under the pointer and pressed`, async ({ page }) => {
      const row = page.locator(`[data-ro-case="${id}"]`);
      const readOnly = row.locator('[data-ro="readonly"]');
      const editable = row.locator('[data-ro="editable"]');
      await page.mouse.move(0, 0);
      const atRest = await looksOf(readOnly);
      await hover(page, readOnly);
      expect(await looksOf(readOnly), 'the read-only field under the pointer').toEqual(atRest);
      const surface = (looks: Look[]) => looks.filter(l => /:(input|select|textarea)\b/.test(l.path)).map(l => ({ bg: l.bg, color: l.color }));
      await page.mouse.down();
      const pressed = await looksOf(readOnly);
      await page.mouse.up();
      await page.keyboard.press('Escape'); // a <select> opens its list
      expect(surface(pressed), 'the read-only field pressed').toEqual(surface(atRest));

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

// ── a disabled or loading control and the pointer ────────────────────────────────────────────────
// A disabled or loading Button, IconButton, NavLink or MenuItem keeps the pointer (its pointer events
// reach it) so that a Tooltip around it can say why the action is off, and so it shows the
// not-allowed cursor. It still takes no click (its onClick does not run, a link goes nowhere) and
// paints no step under the pointer or while pressed. A cursor prop of its own (`cursorWait` while a
// save runs, `cursorDefault`) wins over not-allowed: in 1.13.2 a loading Button let the pointer
// through, and since the unlayered not-allowed rule (2026-12-19) `<Button loading cursorWait>`
// showed not-allowed. DisabledPointerFixtures. That a Tooltip around one opens on hover is checked
// in every engine, in disabled-tooltip.spec.ts.

/** The control of a twin: the Button, IconButton, NavLink or MenuItem in it. */
const POINTED = '.vane-button, .vane-icon-button, .vane-nav-link, .vane-menu-item';

/** The middle of the twin's control, scrolled on screen. */
async function pointTo(page: Page, twin: Locator): Promise<Point> {
  return middleOnScreen(page, twin.locator(POINTED).first());
}

const POINTER_OFF_CASES = [
  'button-loading', 'button-loading-filled', 'button-loading-ghost', 'icon-button-loading', 'button-loading-link',
  'button-disabled', 'button-disabled-filled', 'icon-button-disabled',
  'nav-link-disabled', 'nav-link-disabled-link', 'menu-item-disabled', 'menu-item-disabled-link',
];

const POINTER_CURSOR_CASES = [
  'button-disabled-wait', 'button-loading-wait', 'button-disabled-default', 'button-disabled-link-wait',
  'icon-button-disabled-wait', 'icon-button-loading-default', 'nav-link-disabled-wait', 'menu-item-disabled-wait',
];


test.describe('A disabled or loading Button, IconButton, NavLink or MenuItem and the pointer', () => {
  test.use({ sections: ['NativeStateFixtures', 'InvalidWidthFixtures', 'DisabledPointerFixtures'] });

  for (const id of POINTER_OFF_CASES) {
    test(`${id}: shows not-allowed, takes no click and paints nothing under the pointer or pressed`, async ({ page }) => {
      const row = page.locator(`[data-pp-case="${id}"]`);
      const off = row.locator('[data-pp="off"]');
      const enabled = row.locator('[data-pp="enabled"]');
      const failures: string[] = [];

      await page.mouse.move(0, 0);
      const atRest = await looksOf(off);
      const point = await pointTo(page, off);
      const { cursor, hit } = await pointerAt(page, point);
      if (cursor !== 'not-allowed') failures.push(`shows cursor ${cursor} (hit ${hit})`);
      const changed = (looks: Look[]) => looks.filter((look, i) => JSON.stringify(look) !== JSON.stringify(atRest[i])).map(l => l.path);
      const under = changed(await looksOf(off));
      if (under.length) failures.push(`under the pointer ${under.join(', ')} change`);
      const before = await stateOf(off);
      await page.mouse.down();
      const pressed = changed(await looksOf(off));
      if (pressed.length) failures.push(`pressed ${pressed.join(', ')} change`);
      await page.mouse.up();
      const after = await stateOf(off);
      await page.evaluate(() => history.replaceState(null, '', location.pathname + location.search));
      for (const key of ['clicked', 'hash'] as const) {
        if (before[key] !== after[key]) failures.push(`a click changes ${key} (${before[key]} to ${after[key]})`);
      }
      expect.soft(failures).toEqual([]);

      // the enabled twin tints under the pointer and takes the click: the pointer reaches it
      await page.mouse.move(0, 0);
      const enabledAtRest = await looksOf(enabled);
      const enabledPoint = await pointTo(page, enabled);
      await page.mouse.move(enabledPoint.x, enabledPoint.y);
      expect(await looksOf(enabled), 'the enabled twin tints under the pointer').not.toEqual(enabledAtRest);
      const enabledBefore = await stateOf(enabled);
      await page.mouse.click(enabledPoint.x, enabledPoint.y);
      const enabledAfter = await stateOf(enabled);
      expect(enabledAfter.clicked || enabledAfter.hash !== enabledBefore.hash, 'a click on the enabled twin runs its handler or follows its link').toBe(true);
      await page.evaluate(() => history.replaceState(null, '', location.pathname + location.search));
    });
  }

  for (const id of POINTER_CURSOR_CASES) {
    test(`${id}: a cursor prop of its own wins over not-allowed`, async ({ page }) => {
      const row = page.locator(`[data-pc-case="${id}"]`);
      const wanted = await row.getAttribute('data-pc-cursor');
      const { cursor, hit } = await pointerAt(page, await pointTo(page, row));
      expect(cursor, `the cursor over it (hit ${hit})`).toBe(wanted);
    });
  }
});

// ── the other components that take `disabled` ───────────────────────────────────────────────────
// Chip, Badge, Code, Kbd, Mark and Link take `disabled` too, and the Modal's close button is a Button
// with the × look. They are held to the Button's rules: dimmed once, on the control itself (no wrapper
// dims it again, nothing inside it is dimmed a second time); the pointer meets the control and shows
// not-allowed, unless a cursor prop of its own asks for another; no tint under the pointer or
// pressed; and a click runs no handler and follows no link, in every form a page clicks them (a
// clickable Chip, a <button> or <div> through `tag`, a link, the plain element with an onClick).
// Until 2026-12 Chip, Badge, Code, Kbd and Mark took `pointer-events: none` for `disabled` (the
// DisabledClassMapper of interactiveClassMappers): the pointer passed through to the page, which
// showed its own cursor, and a Tooltip around one never opened (disabled-tooltip.spec.ts).
// A Link with an onClick and no href (`<Link disabled onClick={resend}>Resend code</Link>`) is an
// <a>, which cannot be disabled natively: in 2026-12 it showed not-allowed at half strength and a
// click still ran `resend`; and a disabled Link's underline still darkened under the pointer (its
// `:hover` rule), with or without an href. DisabledPointerFixtures (`data-pp-case`, `data-pc-case`).

/** The control of a family twin. */
const FAMILY_POINTED = '.vane-chip, .vane-badge, .vane-code, .vane-kbd, .vane-mark, .vane-button, .vane-link';

const FAMILY_OFF_CASES = [
  'chip-clickable-disabled', 'chip-button-disabled', 'chip-div-disabled', 'chip-link-disabled',
  'badge-disabled', 'badge-button-disabled', 'badge-link-disabled',
  'code-disabled', 'code-button-disabled', 'code-link-disabled',
  'kbd-disabled', 'mark-disabled', 'modal-close-disabled', 'modal-close-labelled-disabled',
  'link-disabled', 'link-href-disabled',
];

/** The family twins that change under the pointer while they are on: a linked Chip or Badge tints,
 *  a Link's underline darkens. */
const FAMILY_TINTS_WHEN_ON = new Set(['chip-link-disabled', 'badge-link-disabled', 'link-disabled', 'link-href-disabled']);

const FAMILY_CURSOR_CASES = [
  'chip-clickable-disabled-wait', 'chip-link-disabled-default', 'badge-button-disabled-wait', 'badge-link-disabled-default',
  'code-link-disabled-text', 'kbd-disabled-default', 'mark-disabled-text', 'modal-close-disabled-wait',
];

/** Where the dimming of a twin's control sits: its own opacity, the product of its ancestors'
 *  (the page's included) and the least opacity inside it. Dimmed once on the control is 0.5, 1, 1. */
async function dimmingOf(twin: Locator, selector: string) {
  return twin.evaluate((root, selector) => {
    for (const animation of root.getAnimations({ subtree: true })) {
      try { animation.finish(); } catch { /* an endless animation has no end to jump to */ }
    }
    const control = Array.from(root.querySelectorAll(selector)).pop();
    if (!control) throw new Error(`no ${selector} in the twin`);
    let ancestors = 1;
    for (let node = control.parentElement; node; node = node.parentElement) ancestors *= parseFloat(getComputedStyle(node).opacity);
    const inner = Array.from(control.querySelectorAll('*')).map(el => parseFloat(getComputedStyle(el).opacity));
    const round = (n: number) => Math.round(n * 100) / 100;
    return { own: round(parseFloat(getComputedStyle(control).opacity)), ancestors: round(ancestors), inner: round(Math.min(1, ...inner)) };
  }, selector);
}

test.describe('A disabled Chip, Badge, Code, Kbd, Mark, Link or ModalCloseButton and the pointer', () => {
  test.use({ sections: ['NativeStateFixtures', 'InvalidWidthFixtures', 'DisabledPointerFixtures'] });

  for (const id of FAMILY_OFF_CASES) {
    test(`${id}: dimmed once, shows not-allowed, takes no click and paints nothing under the pointer or pressed`, async ({ page }) => {
      const row = page.locator(`[data-pp-case="${id}"]`);
      const off = row.locator('[data-pp="off"]');
      const enabled = row.locator('[data-pp="enabled"]');
      const target: Target = { control: FAMILY_POINTED };

      // its text at 50% in the color it has while on, not-allowed under the pointer, no step under
      // it, and a click that changes nothing
      const failures = await disabledFailures(page, off, enabled, target, 'prop', true);

      // dimmed once, on the control itself
      await page.mouse.move(0, 0);
      const dimming = await dimmingOf(off, FAMILY_POINTED);
      if (dimming.own !== DISABLED_STRENGTH) failures.push(`the control's own opacity is ${dimming.own}`);
      if (dimming.ancestors !== 1) failures.push(`a wrapper dims it too (${dimming.ancestors})`);
      if (dimming.inner !== 1) failures.push(`something inside it is dimmed again (${dimming.inner})`);

      // pressed: nothing changes, and letting go clicks nothing
      const atRest = await looksOf(off);
      const point = await middleOnScreen(page, off.locator(FAMILY_POINTED).last());
      await page.mouse.move(point.x, point.y);
      const before = await stateOf(off);
      await page.mouse.down();
      const pressed = (await looksOf(off)).filter((look, i) => JSON.stringify(look) !== JSON.stringify(atRest[i])).map(l => l.path);
      if (pressed.length) failures.push(`pressed ${pressed.join(', ')} change`);
      await page.mouse.up();
      const after = await stateOf(off);
      await page.evaluate(() => history.replaceState(null, '', location.pathname + location.search));
      for (const key of ['clicked', 'hash'] as const) {
        if (before[key] !== after[key]) failures.push(`a press and release changes ${key} (${before[key]} to ${after[key]})`);
      }
      expect.soft(failures).toEqual([]);

      // the enabled twin takes the click (and a linked Chip or Badge tints under the pointer): the
      // pointer reaches a control at that point
      if (FAMILY_TINTS_WHEN_ON.has(id)) {
        await page.mouse.move(0, 0);
        const enabledAtRest = await looksOf(enabled);
        const enabledPoint = await middleOnScreen(page, enabled.locator(FAMILY_POINTED).last());
        await page.mouse.move(enabledPoint.x, enabledPoint.y);
        expect(await looksOf(enabled), 'the enabled twin tints under the pointer').not.toEqual(enabledAtRest);
      }
      await expectEnabledReacts(page, enabled, target);
      await page.evaluate(() => history.replaceState(null, '', location.pathname + location.search));
    });
  }

  for (const id of FAMILY_CURSOR_CASES) {
    test(`${id}: a cursor prop of its own wins over not-allowed`, async ({ page }) => {
      const row = page.locator(`[data-pc-case="${id}"]`);
      const wanted = await row.getAttribute('data-pc-cursor');
      const { cursor, hit } = await pointerAt(page, await middleOnScreen(page, row.locator(FAMILY_POINTED).first()));
      expect(cursor, `the cursor over it (hit ${hit})`).toBe(wanted);
    });
  }
});

// ── a disabled Checkbox, Radio or Switch and the pointer ─────────────────────────────────────────
// The main session's decision of 2026-12-20: a disabled toggle's <input> keeps the pointer, as a
// disabled <button> and a segment's radio do, so a Tooltip around it opens on hover whichever way
// it was turned off (disabled-tooltip.spec.ts). It still shows not-allowed, over the control and
// over the Label or Field label around it; it paints no step under the pointer or while pressed;
// and a click changes nothing and runs neither its onChange nor its onClick, by its prop, by a
// <fieldset disabled> and by both. A click a script dispatches (a test, an automation, a script
// that clicks a box for the user) counts too: a browser toggles a disabled box or radio on a
// dispatched click event, attribute or fieldset alike, and React runs onChange for it (in 2026-12
// every one of them changed). The cases above check the cursor and a pointer click on toggles
// without handlers (`data-ns-case`); these carry an onChange and an onClick that mark the twin.
// DisabledPointerFixtures (`data-tp-case`).

const TOGGLE = '.vane-checkbox, .vane-radio, .vane-switch';

/** The toggle of each case (the last one in the twin: the radio a click would select) and the
 *  label text that names it. */
const TOGGLE_TARGETS: Record<string, Target> = {
  ...Object.fromEntries(['checkbox', 'checkbox-checked', 'radio', 'switch', 'switch-checked']
    .map(id => [id, { control: TOGGLE }])),
  ...Object.fromEntries(['label-checkbox', 'label-radio', 'label-switch', 'radio-group']
    .map(id => [id, { control: TOGGLE, label: LABEL_TEXT }])),
  ...Object.fromEntries(['field-checkbox', 'field-switch']
    .map(id => [id, { control: TOGGLE, label: FIELD_LABEL }])),
};

/** What a click on a toggle twin changes: its onClick or onChange ran (`data-clicked`,
 *  `data-changed`, set by the fixture), a box or radio was checked or cleared. */
async function toggleStateOf(twin: Locator) {
  return twin.evaluate((root) => ({
    clicked: root.hasAttribute('data-clicked'),
    changed: root.hasAttribute('data-changed'),
    checked: Array.from(root.querySelectorAll('input')).map(i => i.checked).join(),
  }));
}

/** Clicks the twin's toggle from script, as a test or an automation does: a click event
 *  dispatched on the <input>, then the input's own click(). */
async function dispatchClick(twin: Locator, selector: string, how: 'event' | 'click()') {
  await twin.evaluate((root, { selector, how }) => {
    const input = Array.from(root.querySelectorAll(selector)).pop() as HTMLInputElement | undefined;
    if (!input) throw new Error(`no ${selector} in the twin`);
    if (how === 'event') input.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window }));
    else input.click();
  }, { selector, how });
}

test.describe('A disabled Checkbox, Radio or Switch and the pointer', () => {
  test.use({ sections: ['NativeStateFixtures', 'InvalidWidthFixtures', 'DisabledPointerFixtures'] });

  for (const [id, target] of Object.entries(TOGGLE_TARGETS)) {
    test(`${id}: shows not-allowed, paints nothing under the pointer or pressed and a click changes nothing, by its prop, a <fieldset disabled> and both`, async ({ page }) => {
      const row = page.locator(`[data-tp-case="${id}"]`);
      const failures: string[] = [];
      for (const name of ['prop', 'native', 'both'] as const) {
        const twin = row.locator(`[data-tp="${name}"]`);
        await page.mouse.move(0, 0);
        const atRest = await looksOf(twin);
        const changed = (looks: Look[]) => looks.filter((look, i) => JSON.stringify(look) !== JSON.stringify(atRest[i])).map(l => l.path);
        const points = await pointsOf(page, twin, target);
        for (const [part, point] of [['the control', points.control], ['the label', points.label]] as const) {
          if (!point) continue;
          const { cursor, hit } = await pointerAt(page, point);
          if (cursor !== 'not-allowed') failures.push(`${name}: ${part} shows cursor ${cursor} (hit ${hit})`);
          const under = changed(await looksOf(twin));
          if (under.length) failures.push(`${name}: under the pointer on ${part} ${under.join(', ')} change`);
          const before = await toggleStateOf(twin);
          await page.mouse.down();
          const pressed = changed(await looksOf(twin));
          if (pressed.length) failures.push(`${name}: pressed on ${part} ${pressed.join(', ')} change`);
          await page.mouse.up();
          const after = await toggleStateOf(twin);
          for (const key of ['clicked', 'changed', 'checked'] as const) {
            if (before[key] !== after[key]) failures.push(`${name}: a click on ${part} changes ${key} (${before[key]} to ${after[key]})`);
          }
        }
      }
      expect.soft(failures).toEqual([]);

      // the enabled twin takes the same click: it toggles and its onChange runs
      const enabled = row.locator('[data-tp="enabled"]');
      const { control } = await pointsOf(page, enabled, target);
      const before = await toggleStateOf(enabled);
      await page.mouse.click(control.x, control.y);
      const after = await toggleStateOf(enabled);
      expect(after.checked, 'a click on the enabled twin toggles it').not.toBe(before.checked);
      expect(after.changed, 'a click on the enabled twin runs its onChange').toBe(true);
    });

    test(`${id}: a click dispatched from script changes nothing and runs no handler, by its prop, a <fieldset disabled> and both`, async ({ page }) => {
      const row = page.locator(`[data-tp-case="${id}"]`);
      const failures: string[] = [];
      for (const name of ['prop', 'native', 'both'] as const) {
        const twin = row.locator(`[data-tp="${name}"]`);
        for (const how of ['event', 'click()'] as const) {
          const before = await toggleStateOf(twin);
          await dispatchClick(twin, target.control, how);
          const after = await toggleStateOf(twin);
          for (const key of ['clicked', 'changed', 'checked'] as const) {
            if (before[key] !== after[key]) failures.push(`${name}: a dispatched ${how} changes ${key} (${before[key]} to ${after[key]})`);
          }
        }
      }
      expect.soft(failures).toEqual([]);

      // the enabled twin takes a dispatched click: it toggles and its onChange runs
      const enabled = row.locator('[data-tp="enabled"]');
      const before = await toggleStateOf(enabled);
      await dispatchClick(enabled, target.control, 'event');
      const after = await toggleStateOf(enabled);
      expect(after.checked, 'a dispatched click on the enabled twin toggles it').not.toBe(before.checked);
      expect(after.changed, 'a dispatched click on the enabled twin runs its onChange').toBe(true);
    });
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
