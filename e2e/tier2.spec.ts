import { test, expect, getStyle, getFontSize, type Locator } from './base';

// The fixture sections this spec reads (see `sections` in ./base).
test.use({ sections: ['tier2-section', 'progress-section', 'field-self-render-section'] });

// Field, Alert, Spinner and Tooltip in a real browser: association and live-region
// semantics that jsdom can assert, plus the computed geometry it cannot.

const WIDE = { width: 1440, height: 900 };
const PHONE = { width: 390, height: 844 };

const padX = (l: Locator) => getStyle(l, 'padding-left').then(parseFloat);

test.beforeEach(async ({ page, testPage }) => {
  await page.setViewportSize(WIDE);
  await page.goto(testPage);
  await page.waitForSelector('[data-testid="tier2-section"]');
});

test.describe('Field', () => {
  test('points its label at the control and describes it', async ({ page }) => {
    const input = page.locator('[data-testid="tier2-field-input"]');
    const inputId = await input.getAttribute('id');
    expect(inputId).toBeTruthy();

    const label = page.locator('[data-testid="tier2-field"] label');
    expect(await label.getAttribute('for')).toBe(inputId);

    const describedBy = (await input.getAttribute('aria-describedby'))!.split(' ');
    expect(describedBy).toHaveLength(2);
    for (const id of describedBy) {
      await expect(page.locator(`#${id}`)).toBeVisible();
    }
  });

  test('marks the control invalid when it carries an error', async ({ page }) => {
    await expect(page.locator('[data-testid="tier2-field-input"]')).toHaveAttribute('aria-invalid', 'true');
    await expect(page.locator('[data-testid="tier2-field-plain-input"]')).not.toHaveAttribute('aria-invalid', 'true');
  });

  test('stacks its parts with a tighter gap than the layout curve', async ({ page }) => {
    const gap = parseFloat(await getStyle(page.locator('[data-testid="tier2-field"]'), 'row-gap'));
    expect(gap).toBe(6); // sm field (the default): the gap of a sm Label, 6px from the label to its field
    expect(gap).toBeLessThan(16); // the generic layout md gap
  });
});

test.describe('Alert', () => {
  test('is a live region, assertive by default and polite on request', async ({ page }) => {
    await expect(page.locator('[data-testid="tier2-alert"]')).toHaveAttribute('role', 'alert');
    await expect(page.locator('[data-testid="tier2-alert-polite"]')).toHaveAttribute('role', 'status');
  });

  test('paints a surface padded like a Popup of its size: 16px, 10px on a phone', async ({ page }) => {
    const alert = page.locator('[data-testid="tier2-alert"]');

    await page.setViewportSize(WIDE);
    expect(await padX(alert)).toBe(16);

    await page.setViewportSize(PHONE);
    expect(await padX(alert)).toBe(10);
  });

  // text one step below body text on the 4px line grid, a rounded radius of its own, tighter than a
  // Card's of its size (squircle by default, at the squircle factor where the browser draws one),
  // the padding of a Popup of its size, a gap between icon and message that widens at every size
  // (two sizes with one gap would be one size under two names), and an icon 2px larger than the text
  const SIZES = {
    xs: { fs: 12, line: 16, radius: 6, gap: 4, pad: 8, icon: 14 },
    sm: { fs: 14, line: 20, radius: 7, gap: 6, pad: 12, icon: 16 },
    md: { fs: 14, line: 20, radius: 8, gap: 8, pad: 16, icon: 16 },
    lg: { fs: 16, line: 24, radius: 10, gap: 12, pad: 20, icon: 18 },
    xl: { fs: 18, line: 28, radius: 12, gap: 16, pad: 24, icon: 20 },
  } as const;

  for (const [size, want] of Object.entries(SIZES)) {
    test(`${size}: text, radius, gap, padding and icon follow the size`, async ({ page }) => {
      const factor = (await page.evaluate(() => CSS.supports('corner-shape', 'squircle'))) ? 2.4 : 1;
      const alert = page.locator(`[data-testid="alert-${size}"]`);
      expect(await getFontSize(alert)).toBe(want.fs);
      expect(parseFloat(await getStyle(alert, 'border-top-left-radius'))).toBeCloseTo(want.radius * factor, 1);
      expect(parseFloat(await getStyle(alert, 'column-gap'))).toBe(want.gap);
      expect(await padX(alert)).toBe(want.pad);

      expect(parseFloat(await getStyle(alert, 'line-height'))).toBeCloseTo(want.line, 1);

      // the icon is 2px larger than the text, whatever its width attribute says, and no taller than a line
      const icon = page.locator(`[data-testid="alert-${size}-icon"]`);
      const box = (await icon.boundingBox())!;
      expect(box.width).toBeCloseTo(want.icon, 1);
      expect(box.height).toBeGreaterThanOrEqual(want.icon - 0.5);
      expect(box.height).toBeLessThanOrEqual(want.line + 0.5);
    });
  }

  test('keeps the size of an icon that has its own size class', async ({ page }) => {
    const box = (await page.locator('[data-testid="alert-icon-sized-icon"]').boundingBox())!;
    expect(box.width).toBe(32);
  });

  for (const [size, want] of Object.entries(SIZES)) {
    test(`${size}: a Text message takes the Alert's text size and lines up with the icon`, async ({ page }) => {
      // Text kept its own 16px, so the message did not follow the Alert's size
      const text = page.locator(`[data-testid="alert-text-${size}-text"]`);
      expect(await getFontSize(text)).toBe(want.fs);
      expect(await getFontSize(text)).toBe(await getFontSize(page.locator(`[data-testid="alert-${size}"]`)));

      // the icon spans the Text's first line box, so their centres meet
      const icon = (await page.locator(`[data-testid="alert-text-${size}-icon"]`).boundingBox())!;
      const t = (await text.boundingBox())!;
      const lineHeight = parseFloat(await getStyle(text, 'line-height'));
      expect(icon.y + icon.height / 2).toBeCloseTo(t.y + lineHeight / 2, 0);
    });
  }

  test('a Text in the message block keeps its step from the Alert\'s size', async ({ page }) => {
    // md Alert: 14px; a `sm` line one step below it
    expect(await getFontSize(page.locator('[data-testid="alert-action-title"]'))).toBe(14);
    expect(await getFontSize(page.locator('[data-testid="alert-action-detail"]'))).toBe(12);
    // lg Alert: 16px for a Text inside a Stack too
    expect(await getFontSize(page.locator('[data-testid="alert-text-stack-text"]'))).toBe(16);
  });

  for (const viewport of [WIDE, PHONE]) {
    test(`puts a trailing action at the end edge at ${viewport.width}px`, async ({ page }) => {
      await page.setViewportSize(viewport);
      const alert = page.locator('[data-testid="alert-action"]');
      const a = (await alert.boundingBox())!;
      const m = (await page.locator('[data-testid="alert-action-message"]').boundingBox())!;
      const b = (await page.locator('[data-testid="alert-action-button"]').boundingBox())!;
      const inner = a.x + a.width - (await padX(alert)) - 1; // 1px border
      const gap = parseFloat(await getStyle(alert, 'column-gap'));

      expect(b.x + b.width).toBeCloseTo(inner, 0);
      // the message block takes the rest of the row
      expect(m.x + m.width + gap).toBeCloseTo(b.x, 0);
    });
  }
});

test.describe('Spinner', () => {
  test('renders a ring that scales with the size prop', async ({ page }) => {
    const md = page.locator('[data-testid="tier2-spinner"]');
    const xl = page.locator('[data-testid="tier2-spinner-xl"]');

    const mdBox = (await md.boundingBox())!;
    const xlBox = (await xl.boundingBox())!;
    expect(mdBox.width).toBeGreaterThan(0);
    expect(xlBox.width).toBeGreaterThan(mdBox.width);
    // the ring is 1em square on both axes, so it stays a circle at every size
    expect(mdBox.width).toBeCloseTo(mdBox.height, 1);
    expect(xlBox.width).toBeCloseTo(xlBox.height, 1);
  });

  test('is round and announced as a live region', async ({ page }) => {
    const spinner = page.locator('[data-testid="tier2-spinner"]');
    await expect(spinner).toHaveAttribute('role', 'status');
    const radius = await getStyle(spinner, 'border-top-left-radius');
    expect(radius).toBe('50%');
  });

  // The ring paints in currentColor, and appearance only reaches --text-color through a
  // variant. Without one every appearance rendered the same inherited color, and the class
  // list was identical either way, so only the computed color catches it.
  test('paints each appearance in a different color', async ({ page }) => {
    const ringColor = (testid: string) =>
      getStyle(page.locator(`[data-testid="${testid}"]`), 'border-top-color');

    const [base, danger, success] = await Promise.all([
      ringColor('tier2-spinner'),
      ringColor('tier2-spinner-danger'),
      ringColor('tier2-spinner-success'),
    ]);
    expect(danger).not.toBe(base);
    expect(success).not.toBe(base);
    expect(danger).not.toBe(success);
  });

  test('filled swaps in the on-fill color rather than the outline one', async ({ page }) => {
    const outline = await getStyle(page.locator('[data-testid="tier2-spinner-danger"]'), 'border-top-color');
    const filled = await getStyle(page.locator('[data-testid="tier2-spinner-filled-danger"]'), 'border-top-color');
    expect(filled).not.toBe(outline);
  });

  // the reason a bare Spinner must NOT resolve an appearance of its own
  test('a bare Spinner inherits the surface it sits on', async ({ page }) => {
    const spinner = page.locator('[data-testid="tier2-spinner-on-fill"]');
    const badge = page.locator('[data-testid="tier2-spinner-badge"]');
    expect(await getStyle(spinner, 'border-top-color')).toBe(await getStyle(badge, 'color'));
  });

  // Button renders the Spinner component now, so the two cannot drift apart in CSS.
  // What can still drift is the size: Spinner defaults to md, so the button has to
  // forward its own size or a sm button gets an oversized ring.
  test('Button loading renders a Spinner at the button size', async ({ page }) => {
    const ring = page.locator('[data-testid="tier2-button-loading"] .vane-spinner');
    const spinner = page.locator('[data-testid="tier2-spinner-sm"]');

    await expect(ring).toHaveAttribute('data-size', 'sm');
    expect(await getStyle(ring, 'font-size')).toBe(await getStyle(spinner, 'font-size'));
    expect(await getStyle(ring, 'border-top-width')).toBe(await getStyle(spinner, 'border-top-width'));
    expect(await getStyle(ring, 'width')).toBe(await getStyle(spinner, 'width'));
  });

  test('the loading Spinner stays decorative inside the button', async ({ page }) => {
    const ring = page.locator('[data-testid="tier2-button-loading"] .vane-spinner');
    // aria-busy on the button already announces the state; a second live region would double up
    await expect(ring).not.toHaveAttribute('role', /.+/);
    expect(await ring.evaluate((el) => !!el.closest('[aria-hidden="true"]'))).toBe(true);
    await expect(page.locator('[data-testid="tier2-button-loading"]')).toHaveAttribute('aria-busy', 'true');
  });

  test('no size paints the ring as a sub-2px hairline', async ({ page }) => {
    for (const id of ['tier2-spinner-sm', 'tier2-spinner', 'tier2-spinner-xl']) {
      const stroke = parseFloat(await getStyle(page.locator(`[data-testid="${id}"]`), 'border-top-width'));
      expect(stroke, `${id} stroke`).toBeGreaterThanOrEqual(2);
    }
  });

  test('a loading button keeps its idle box and hides every child under the spinner', async ({ page }) => {
    const idle = await page.locator('[data-testid="tier2-button-idle-icon"]').boundingBox();
    const loading = page.locator('[data-testid="tier2-button-loading-icon"]');
    const box = await loading.boundingBox();
    expect(box!.width).toBeCloseTo(idle!.width, 1);
    expect(box!.height).toBeCloseTo(idle!.height, 1);

    for (const id of ['tier2-button-loading-icon', 'tier2-button-loading-bare', 'tier2-icon-button-loading']) {
      const button = page.locator(`[data-testid="${id}"]`);
      // every child but the spinner is transparent, the bare text too, and the ring still shows
      const looks = await button.evaluate((el) => Array.from(el.children).map((child) => ({
        spinner: child.classList.contains('vane-button-spinner'),
        opacity: getComputedStyle(child).opacity,
      })));
      expect(looks.filter((look) => look.spinner), `${id} spinner`).toHaveLength(1);
      expect(looks.filter((look) => !look.spinner).map((look) => look.opacity), `${id} children`)
        .toEqual(looks.filter((look) => !look.spinner).map(() => '0'));
      expect(await getStyle(button, 'color'), `${id} bare text`).toBe('rgba(0, 0, 0, 0)');
      const ring = button.locator('.vane-spinner');
      expect(await getStyle(ring, 'border-top-color'), `${id} ring`).not.toBe('rgba(0, 0, 0, 0)');
    }
  });

  test('the loading ring follows the button it sits in', async ({ page }) => {
    const outlineRing = page.locator('[data-testid="tier2-button-loading"] .vane-spinner');
    const filledRing = page.locator('[data-testid="tier2-button-loading-filled"] .vane-spinner');
    expect(await getStyle(filledRing, 'border-top-color')).not.toBe(await getStyle(outlineRing, 'border-top-color'));
  });
});

test.describe('Tooltip', () => {
  test('stays closed until the trigger is hovered, then describes it', async ({ page }) => {
    const trigger = page.locator('[data-testid="tier2-tooltip-trigger"]');
    await expect(page.locator('[data-testid="tier2-tooltip"]')).toHaveCount(0);
    await expect(trigger).not.toHaveAttribute('aria-describedby', /.+/);

    await trigger.hover();
    const tooltip = page.locator('[data-testid="tier2-tooltip"]');
    await expect(tooltip).toBeVisible();
    await expect(tooltip).toHaveAttribute('role', 'tooltip');
    expect(await trigger.getAttribute('aria-describedby')).toBe(await tooltip.getAttribute('id'));
  });

  test('does not advertise disclosure semantics it does not have', async ({ page }) => {
    const trigger = page.locator('[data-testid="tier2-tooltip-trigger"]');
    await trigger.hover();
    await expect(page.locator('[data-testid="tier2-tooltip"]')).toBeVisible();
    await expect(trigger).not.toHaveAttribute('aria-haspopup', /.+/);
    await expect(trigger).not.toHaveAttribute('aria-expanded', /.+/);
  });

  test('opens on keyboard focus, not only on hover', async ({ page }) => {
    await page.locator('[data-testid="tier2-tooltip-trigger"]').focus();
    await expect(page.locator('[data-testid="tier2-tooltip"]')).toBeVisible();
  });
});
