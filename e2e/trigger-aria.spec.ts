import AxeBuilder from '@axe-core/playwright';
import { test, expect, type Page } from './base';

// Trigger ARIA in a real browser. A Menu, PopupTrigger or Tooltip adds attributes to the element
// that opens it, and what fits depends on that element: aria-expanded and aria-haspopup on a button,
// a link or a combobox, aria-controls alone on a text field or a span. Each case of
// TriggerAriaFixtures is scanned closed and open with the axe rules for ARIA attributes, its popup
// must have a name (a popup named after a text field used to read the field's empty value), and
// aria-controls must point at the open popup. The Tooltip cases check the nested shapes: a Tooltip
// around a Menu or a PopupTrigger describes the button, not the menu.

test.use({ sections: ['TriggerAriaFixtures'] });

const ARIA_RULES = [
  'aria-allowed-attr', 'aria-required-attr', 'aria-valid-attr-value', 'aria-valid-attr',
  'aria-prohibited-attr', 'aria-allowed-role', 'aria-dialog-name', 'aria-input-field-name',
  'aria-command-name', 'aria-tooltip-name', 'nested-interactive',
];

const T = (id: string) => `[data-testid="${id}"]`;

async function scan(page: Page, ...selectors: string[]) {
  let builder = new AxeBuilder({ page }).withRules(ARIA_RULES);
  for (const selector of selectors) builder = builder.include(selector);
  const results = await builder.analyze();
  return results.violations.map(v => ({ id: v.id, nodes: v.nodes.map(n => n.html.slice(0, 160)) }));
}

test.beforeEach(async ({ page, testPage }) => {
  await page.goto(testPage);
  await page.waitForSelector(T('trigger-aria-section'));
});

const CASES = [
  'pt-button', 'pt-input', 'pt-input-section', 'pt-textarea', 'pt-field', 'pt-combobox',
  'pt-native-combobox', 'pt-badge', 'pt-card', 'pt-avatar', 'pt-link', 'pt-alertdialog', 'pt-region',
  'menu-button', 'menu-badge', 'menu-avatar', 'menu-avatar-button', 'tooltip-in-menu',
  'tooltip-around-menu', 'tooltip-around-popup', 'tooltip-input',
];

test.describe('every trigger passes the ARIA rules, closed and open', () => {
  for (const id of CASES) {
    test(id, async ({ page }) => {
      const area = `[data-trigger-case="${id}"]`;
      const how = await page.locator(area).getAttribute('data-open');
      const trigger = page.locator(T(`ta-${id}`));
      const popup = page.locator(T(`ta-${id}-popup`));

      expect(await scan(page, area)).toEqual([]);

      if (how === 'click') await trigger.click();
      else if (how === 'hover') await trigger.hover();
      else await trigger.focus();
      await expect(popup).toBeVisible();

      // a popup without a name is announced as an unnamed dialog or menu
      await expect(popup).toHaveAccessibleName(/\S/);

      const expanded = await trigger.getAttribute('aria-expanded');
      if (expanded !== null) expect(expanded).toBe('true');
      const controls = await trigger.getAttribute('aria-controls');
      if (controls !== null) {
        expect(await page.evaluate(ids => ids.split(' ').every(i => !!document.getElementById(i)), controls)).toBe(true);
      }

      expect(await scan(page, area, T(`ta-${id}-popup`))).toEqual([]);
    });
  }
});

test.describe('trigger ARIA fits the element', () => {
  test('a text field opens a popup named by its label, with no expanded state', async ({ page }) => {
    const field = page.locator(T('ta-pt-field'));
    await field.focus();
    const popup = page.locator(T('ta-pt-field-popup'));
    await expect(popup).toBeVisible();
    await expect(popup).toHaveAccessibleName('City');
    await expect(field).not.toHaveAttribute('aria-expanded');
    await expect(field).not.toHaveAttribute('aria-haspopup');
    await expect(field).toHaveAttribute('aria-controls', (await popup.getAttribute('id'))!);
  });

  test('a combobox gets aria-expanded, which ARIA requires on it', async ({ page }) => {
    const combobox = page.locator(T('ta-pt-combobox'));
    await expect(combobox).toHaveAttribute('aria-expanded', 'false');
    await combobox.focus();
    await expect(combobox).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator(T('ta-pt-combobox-popup'))).toHaveAccessibleName('Country');
  });

  test('an alert dialog popup makes its trigger aria-haspopup="dialog"', async ({ page }) => {
    await expect(page.locator(T('ta-pt-alertdialog'))).toHaveAttribute('aria-haspopup', 'dialog');
    // a region has no aria-haspopup value: the trigger is a plain disclosure button
    await expect(page.locator(T('ta-pt-region'))).not.toHaveAttribute('aria-haspopup');
    await expect(page.locator(T('ta-pt-region'))).toHaveAttribute('aria-expanded', 'false');
  });

  test('a Badge or Avatar opening a menu gets no expanded state; an IconButton around the Avatar does', async ({ page }) => {
    for (const id of ['ta-menu-badge', 'ta-menu-avatar']) {
      await expect(page.locator(T(id))).not.toHaveAttribute('aria-expanded');
      await expect(page.locator(T(id))).not.toHaveAttribute('aria-haspopup');
    }
    const button = page.locator(T('ta-menu-avatar-button'));
    await expect(button).toHaveAttribute('aria-haspopup', 'menu');
    await expect(button).toHaveAttribute('aria-expanded', 'false');
  });
});

test.describe('a Tooltip one wrapper away describes the button', () => {
  for (const id of ['tooltip-in-menu', 'tooltip-around-menu', 'tooltip-around-popup']) {
    test(`${id}: the tooltip shows on hover and describes the button`, async ({ page }) => {
      const trigger = page.locator(T(`ta-${id}`));
      await trigger.hover();
      await expect(page.locator(T(`ta-${id}-tip-popup`))).toBeVisible();
      await expect(trigger).toHaveAccessibleDescription(/\S/);
    });
  }

  test('a Tooltip around a Menu leaves the menu working: a click focuses its first item', async ({ page }) => {
    await page.locator(T('ta-tooltip-around-menu')).click();
    const menu = page.locator(T('ta-tooltip-around-menu-popup'));
    await expect(menu).toBeVisible();
    await expect(menu.getByRole('menuitem').first()).toBeFocused();
    await expect(menu).not.toHaveAttribute('aria-describedby');
  });
});
