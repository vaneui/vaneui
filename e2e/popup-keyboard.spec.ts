import { test, expect, type Page } from './base';

// Popups with real keys. A popup's content is rendered at the end of <body>, but it belongs after
// the element that opened it: Tab from that element goes into the popup, Tab from the popup's last
// control goes on to the control after that element, and Shift+Tab walks the same way back. Tested
// with page.keyboard, not .focus(), in every way a popup opens (a click, the pointer, focus, a
// Tooltip, a Menu, inside a Modal, a popup inside a popup), with the pointer and the keys mixed.
//
// Each walk runs twice: once as the browser does it (Chromium orders a popover after the element
// named as its source), and once with that option taken away, as in an engine without it, where
// the library orders the popup itself (handlePopupTabOrder in focusTrap.ts).

test.use({ sections: ['PopupKeyboardFixtures'] });

const T = (id: string) => `[data-testid="${id}"]`;

/** What has focus: its data-testid, else its accessible label, the popup scroll box, or BODY. */
async function focused(page: Page): Promise<string> {
  return page.evaluate(() => {
    let el = document.activeElement as Element | null;
    while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement;
    if (!el || el === document.body) return 'BODY';
    if (el.classList.contains('vane-popup-scroll')) return 'scroll-box';
    return el.getAttribute('data-testid') ?? el.getAttribute('aria-label') ?? el.tagName;
  });
}

/** Press each key and record where focus lands after it. */
async function walk(page: Page, keys: string[]): Promise<string[]> {
  const out: string[] = [];
  for (const key of keys) {
    await page.keyboard.press(key);
    out.push(await focused(page));
  }
  return out;
}

const tab = (n: number) => Array<string>(n).fill('Tab');
const shiftTab = (n: number) => Array<string>(n).fill('Shift+Tab');

/** Focus an element from the keyboard: focus the one before it, then Tab. */
async function tabTo(page: Page, before: string, target: string) {
  await page.locator(T(before)).focus();
  await page.keyboard.press('Tab');
  await expect.poll(() => focused(page)).toBe(target);
}

/** Move the pointer onto the middle of an element, then off to an empty corner of the page. */
async function pointOverAndAway(page: Page, id: string, wait?: () => Promise<void>) {
  await page.locator(T(id)).scrollIntoViewIfNeeded();
  const box = (await page.locator(T(id)).boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 4 });
  if (wait) await wait();
  await page.mouse.move(box.x + box.width + 400, box.y - 200 > 0 ? box.y - 200 : box.y + 300, { steps: 4 });
}

for (const mode of ['browser', 'script'] as const) {
  test.describe(`popup Tab order (${mode === 'browser' ? 'ordered by the browser' : 'ordered by the library'})`, () => {
    test.beforeEach(async ({ page, testPage, browserName }) => {
      if (mode === 'script') {
        // an engine without showPopover({ source }): the option is dropped before it is read
        await page.addInitScript(() => {
          const show = HTMLElement.prototype.showPopover;
          HTMLElement.prototype.showPopover = function showPopover() { return show.call(this); };
        });
      }
      await page.goto(testPage);
      await page.waitForSelector(T('pk-click-trigger'));
      if (browserName !== 'chromium') {
        await page.locator(T('pk-probe-a')).focus();
        const probe = await walk(page, tab(2));
        test.skip(probe.join() !== 'pk-probe-link,pk-probe-b', 'this engine leaves buttons or links out of the Tab order');
      }
    });

    test('click popup: Tab goes in, through and on to the control after the trigger', async ({ page }) => {
      await tabTo(page, 'pk-click-before', 'pk-click-trigger');
      await page.keyboard.press('Enter');
      await expect(page.locator(T('pk-click-popup'))).toBeVisible();
      await expect.poll(() => focused(page)).toBe('pk-click-in1');

      expect(await walk(page, tab(2))).toEqual(['pk-click-in2', 'pk-click-after']);
      // the popup stays open (it closes on Escape or a press outside) and Shift+Tab walks back through it
      await expect(page.locator(T('pk-click-popup'))).toBeVisible();
      expect(await walk(page, shiftTab(4))).toEqual(['pk-click-in2', 'pk-click-in1', 'pk-click-trigger', 'pk-click-before']);
    });

    test('click popup opened with the pointer: Tab from its last control reaches the control after the trigger', async ({ page }) => {
      await page.locator(T('pk-click-trigger')).click();
      await expect.poll(() => focused(page)).toBe('pk-click-in1');
      expect(await walk(page, tab(2))).toEqual(['pk-click-in2', 'pk-click-after']);
      // Escape from inside closes it and focus goes back to the trigger
      await page.locator(T('pk-click-in1')).focus();
      await page.keyboard.press('Escape');
      await expect(page.locator(T('pk-click-popup'))).toBeHidden();
      expect(await focused(page)).toBe('pk-click-trigger');
    });

    test('hover card: keyboard focus on the trigger opens it and Tab reaches its controls', async ({ page }) => {
      await tabTo(page, 'pk-hover-before', 'pk-hover-trigger');
      await expect(page.locator(T('pk-hover-popup'))).toBeVisible();
      expect(await walk(page, tab(3))).toEqual(['pk-hover-in1', 'pk-hover-in2', 'pk-hover-after']);
      await expect(page.locator(T('pk-hover-popup'))).toBeHidden();
      // back: the trigger opens it again, and one more Shift+Tab leaves it
      expect(await walk(page, shiftTab(2))).toEqual(['pk-hover-trigger', 'pk-hover-before']);
    });

    test('hover card opened with the pointer: Shift+Tab from the control after the trigger goes into it', async ({ page }) => {
      await page.locator(T('pk-hover-trigger')).scrollIntoViewIfNeeded();
      const box = (await page.locator(T('pk-hover-trigger')).boundingBox())!;
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await expect(page.locator(T('pk-hover-popup'))).toBeVisible();
      await page.locator(T('pk-hover-after')).focus();
      expect(await walk(page, shiftTab(2))).toEqual(['pk-hover-in2', 'pk-hover-in1']);
      // focus in the card keeps it open after the pointer leaves
      await page.mouse.move(box.x + box.width + 400, box.y + 300, { steps: 4 });
      await page.waitForTimeout(400);
      await expect(page.locator(T('pk-hover-popup'))).toBeVisible();
      expect(await walk(page, shiftTab(2))).toEqual(['pk-hover-trigger', 'pk-hover-before']);
    });

    test('focus popup: one Tab leaves the field, through the suggestions and on', async ({ page }) => {
      await tabTo(page, 'pk-focus-before', 'pk-focus-trigger');
      await expect(page.locator(T('pk-focus-popup'))).toBeVisible();
      expect(await walk(page, tab(3))).toEqual(['pk-focus-in1', 'pk-focus-in2', 'pk-focus-after']);
      await expect(page.locator(T('pk-focus-popup'))).toBeHidden();
      // Shift+Tab: the field, then one press past it
      expect(await walk(page, shiftTab(2))).toEqual(['pk-focus-trigger', 'pk-focus-before']);
      await expect(page.locator(T('pk-focus-popup'))).toBeHidden();
    });

    test('focus popup with nothing to focus: one Tab and one Shift+Tab leave the field', async ({ page }) => {
      await tabTo(page, 'pk-focustext-before', 'pk-focustext-trigger');
      await expect(page.locator(T('pk-focustext-popup'))).toBeVisible();
      expect(await walk(page, tab(1))).toEqual(['pk-focustext-after']);
      await expect(page.locator(T('pk-focustext-popup'))).toBeHidden();
      expect(await walk(page, shiftTab(2))).toEqual(['pk-focustext-trigger', 'pk-focustext-before']);
    });

    test('a popup whose text overflows is one Tab stop, to scroll it', async ({ page }) => {
      await tabTo(page, 'pk-scroll-before', 'pk-scroll-trigger');
      const popup = page.locator(T('pk-scroll-popup'));
      await expect(popup).toBeVisible();
      expect(await walk(page, tab(1))).toEqual(['scroll-box']);
      await page.keyboard.press('PageDown');
      await expect.poll(() => popup.locator('.vane-popup-scroll').evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
      expect(await walk(page, tab(1))).toEqual(['pk-scroll-after']);
      await expect(popup).toBeHidden();
    });

    test('tooltip: Tab passes over each trigger once, and the tooltip follows focus', async ({ page }) => {
      await tabTo(page, 'pk-tip-before', 'pk-tip-trigger');
      await expect(page.locator(T('pk-tip-popup'))).toBeVisible();
      expect(await walk(page, tab(1))).toEqual(['pk-tipinput-trigger']);
      await expect(page.locator(T('pk-tip-popup'))).toBeHidden();
      await expect(page.locator(T('pk-tipinput-popup'))).toBeVisible();
      expect(await walk(page, tab(1))).toEqual(['pk-tip-after']);
      await expect(page.locator(T('pk-tipinput-popup'))).toBeHidden();
      expect(await walk(page, shiftTab(2))).toEqual(['pk-tipinput-trigger', 'pk-tip-trigger']);
    });

    test('tooltip with a link in it: Tab reaches the link, then the control after the trigger', async ({ page }) => {
      await tabTo(page, 'pk-tiplink-before', 'pk-tiplink-trigger');
      await expect(page.locator(T('pk-tiplink-popup'))).toBeVisible();
      expect(await walk(page, tab(2))).toEqual(['pk-tiplink-in1', 'pk-tiplink-after']);
      await expect(page.locator(T('pk-tiplink-popup'))).toBeHidden();
    });

    test('menu: Tab and Shift+Tab close it and move on from its trigger', async ({ page }) => {
      await tabTo(page, 'pk-menu-before', 'pk-menu-trigger');
      await page.keyboard.press('Enter');
      await expect.poll(() => focused(page)).toBe('pk-menu-in1');
      expect(await walk(page, tab(1))).toEqual(['pk-menu-after']);
      await expect(page.locator('[role="menu"]')).toBeHidden();

      await page.locator(T('pk-menu-trigger')).click();
      await expect.poll(() => focused(page)).toBe('pk-menu-in1');
      await page.keyboard.press('ArrowDown');
      expect(await walk(page, shiftTab(1))).toEqual(['pk-menu-before']);
      await expect(page.locator('[role="menu"]')).toBeHidden();
    });

    test('popup in a popup: each follows its own trigger', async ({ page }) => {
      await tabTo(page, 'pk-nest-before', 'pk-nest-trigger');
      await page.keyboard.press('Enter');
      await expect.poll(() => focused(page)).toBe('pk-nest-in1');
      expect(await walk(page, tab(1))).toEqual(['pk-nest-in2']);
      await page.keyboard.press('Enter');
      await expect.poll(() => focused(page)).toBe('pk-nest-inner1');
      expect(await walk(page, tab(3))).toEqual(['pk-nest-inner2', 'pk-nest-in3', 'pk-nest-after']);
      expect(await walk(page, shiftTab(6))).toEqual([
        'pk-nest-in3', 'pk-nest-inner2', 'pk-nest-inner1', 'pk-nest-in2', 'pk-nest-in1', 'pk-nest-trigger',
      ]);
      // Escape closes the inner popup first, then the outer one, each time back to its trigger
      await page.locator(T('pk-nest-inner1')).focus();
      await page.keyboard.press('Escape');
      await expect(page.locator(T('pk-nest-inner-popup'))).toBeHidden();
      expect(await focused(page)).toBe('pk-nest-in2');
      await page.keyboard.press('Escape');
      await expect(page.locator(T('pk-nest-popup'))).toBeHidden();
      expect(await focused(page)).toBe('pk-nest-trigger');
    });

    test('popups in a Modal: Tab stays in the dialog and visits each popup after its trigger', async ({ page }) => {
      await page.locator(T('pk-modal-open')).click();
      await expect(page.locator(T('pk-modal'))).toBeVisible();
      // the dialog puts focus on its first stop
      await expect.poll(() => focused(page)).not.toBe('pk-modal-open');
      const firstStop = await focused(page);
      expect(firstStop).not.toBe('BODY');
      await page.locator(T('pk-m-first')).focus();
      expect(await walk(page, tab(1))).toEqual(['pk-m-trigger']);
      await page.keyboard.press('Enter');
      await expect.poll(() => focused(page)).toBe('pk-m-in1');
      expect(await walk(page, tab(3))).toEqual(['pk-m-in2', 'pk-m-after', 'pk-m-last-trigger']);
      // the dialog's last control opens a popup: its content is the dialog's last stop, and Tab
      // from it wraps to the dialog's first stop
      await page.keyboard.press('Enter');
      await expect.poll(() => focused(page)).toBe('pk-m-last-in1');
      expect(await walk(page, tab(2))).toEqual(['pk-m-last-in2', firstStop]);
      expect(await walk(page, shiftTab(6))).toEqual([
        'pk-m-last-in2', 'pk-m-last-in1', 'pk-m-last-trigger', 'pk-m-after', 'pk-m-in2', 'pk-m-in1',
      ]);
      // Escape closes the popup on top, not the dialog, and focus in it goes back to its trigger
      await page.locator(T('pk-m-last-in1')).focus();
      await page.keyboard.press('Escape');
      await expect(page.locator(T('pk-m-last-popup'))).toBeHidden();
      await expect(page.locator(T('pk-modal'))).toBeVisible();
      expect(await focused(page)).toBe('pk-m-last-trigger');
      await page.keyboard.press('Escape');
      await expect(page.locator(T('pk-m-popup'))).toBeHidden();
      await expect(page.locator(T('pk-modal'))).toBeVisible();
      expect(await focused(page)).toBe('pk-m-last-trigger');
    });
  });
}

// A control fixed to the screen has no offset parent, which hid it from the focus order the library
// keeps: a dialog's trap wrapped past it.
test('a fixed-position control in a dialog stays in its Tab order', async ({ page, testPage }) => {
  await page.goto(testPage);
  await page.waitForSelector(T('pk-fixed-open'));
  await page.locator(T('pk-fixed-open')).click();
  await expect(page.locator(T('pk-fixed-modal'))).toBeVisible();
  await page.locator(T('pk-f-second')).focus();
  expect(await walk(page, tab(2))).toEqual(['pk-f-fixed', 'pk-f-first']);
  expect(await walk(page, shiftTab(1))).toEqual(['pk-f-fixed']);
});

// The pointer and the keyboard on the same trigger: what one does must not undo or fake the other.
test.describe('pointer and keyboard on hover popups', () => {
  test.beforeEach(async ({ page, testPage }) => {
    await page.goto(testPage);
    await page.waitForSelector(T('pk-tip-trigger'));
  });

  test('pointing at a tooltip trigger and away leaves focus where it was', async ({ page }) => {
    await pointOverAndAway(page, 'pk-tip-trigger', () => expect(page.locator(T('pk-tip-popup'))).toBeVisible());
    await expect(page.locator(T('pk-tip-popup'))).toBeHidden();
    expect(await focused(page)).toBe('BODY');
    // no focus ring on a button nobody focused
    expect(await page.locator(T('pk-tip-trigger')).evaluate((el) => el.matches(':focus-visible'))).toBe(false);
  });

  test('pointing at a field with a tooltip and away does not let the next keys type into it', async ({ page }) => {
    await pointOverAndAway(page, 'pk-tipinput-trigger', () => expect(page.locator(T('pk-tipinput-popup'))).toBeVisible());
    await expect(page.locator(T('pk-tipinput-popup'))).toBeHidden();
    await page.keyboard.type('x');
    await expect(page.locator(T('pk-tipinput-trigger'))).toHaveValue('');
    expect(await focused(page)).toBe('BODY');
  });

  test('Escape on a tooltip shown by the pointer closes it and leaves focus where it was', async ({ page }) => {
    await page.locator(T('pk-tip-trigger')).scrollIntoViewIfNeeded();
    const box = (await page.locator(T('pk-tip-trigger')).boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await expect(page.locator(T('pk-tip-popup'))).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator(T('pk-tip-popup'))).toBeHidden();
    expect(await focused(page)).toBe('BODY');
  });

  test('pointing at a hover card trigger and away leaves focus where it was', async ({ page }) => {
    await page.locator(T('pk-hover-before')).focus();
    await pointOverAndAway(page, 'pk-hover-trigger', () => expect(page.locator(T('pk-hover-popup'))).toBeVisible());
    await expect(page.locator(T('pk-hover-popup'))).toBeHidden();
    expect(await focused(page)).toBe('pk-hover-before');
  });

  test('a tooltip shown by keyboard focus stays while the pointer passes over its trigger', async ({ page }) => {
    await tabTo(page, 'pk-tip-before', 'pk-tip-trigger');
    const tooltip = page.locator(T('pk-tip-popup'));
    await expect(tooltip).toBeVisible();
    await pointOverAndAway(page, 'pk-tip-trigger');
    await page.waitForTimeout(500);
    await expect(tooltip).toBeVisible();
    expect(await focused(page)).toBe('pk-tip-trigger');
    // it goes with the focus
    await page.keyboard.press('Tab');
    await expect(tooltip).toBeHidden();
  });

  test('a hover card with keyboard focus in it stays while the pointer passes over its trigger', async ({ page }) => {
    await tabTo(page, 'pk-hover-before', 'pk-hover-trigger');
    await page.keyboard.press('Tab');
    expect(await focused(page)).toBe('pk-hover-in1');
    await pointOverAndAway(page, 'pk-hover-trigger');
    await page.waitForTimeout(500);
    await expect(page.locator(T('pk-hover-popup'))).toBeVisible();
    expect(await focused(page)).toBe('pk-hover-in1');
  });

  test('hovering a focus popup trigger and moving away keeps the suggestions while the field has focus', async ({ page }) => {
    await tabTo(page, 'pk-focus-before', 'pk-focus-trigger');
    await expect(page.locator(T('pk-focus-popup'))).toBeVisible();
    await pointOverAndAway(page, 'pk-focus-trigger');
    await page.waitForTimeout(400);
    await expect(page.locator(T('pk-focus-popup'))).toBeVisible();
    // a click on the page outside closes it and does not send focus back to the field
    await page.mouse.click(5, 5);
    await expect(page.locator(T('pk-focus-popup'))).toBeHidden();
    expect(await focused(page)).toBe('BODY');
  });
});

// A MenuItem with href is a link: Ctrl/Cmd+Enter and Shift+Enter on it open the page in a new tab
// or window, as on any link, and the page with the menu stays where it is.
test.describe('a link in a Menu', () => {
  test('Ctrl+Enter and Shift+Enter open it in a new page', async ({ page, context, testPage }) => {
    await page.goto(testPage);
    await page.waitForSelector(T('pk-menu-trigger'));
    const url = page.url();
    for (const key of ['ControlOrMeta+Enter', 'Shift+Enter']) {
      if (!(await page.locator(T('pk-menu-link')).isVisible())) await page.locator(T('pk-menu-trigger')).click();
      await expect.poll(() => focused(page)).toMatch(/^pk-menu-(in1|link)$/);
      if ((await focused(page)) !== 'pk-menu-link') await page.keyboard.press('End');
      expect(await focused(page)).toBe('pk-menu-link');
      const opened = context.waitForEvent('page', { timeout: 5000 });
      await page.keyboard.press(key);
      const other = await opened;
      await other.waitForURL(/opened-from-menu/, { waitUntil: 'commit' });
      await other.close();
      expect(page.url(), key).toBe(url);
      // the item's click closes the menu; wait out its exit animation before opening it again
      await expect(page.locator(T('pk-menu-link'))).toBeHidden();
    }
  });
});
