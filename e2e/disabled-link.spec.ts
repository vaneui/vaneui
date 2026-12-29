import { test, expect } from './base';

// The fixture sections this spec reads (see `sections` in ./base).
test.use({ sections: ['DisabledLinkFixtures'] });

// The keyboard reaches it, but neither Enter nor a click follows it. The hash in the URL shows a followed link.

test.beforeEach(async ({ page, testPage }) => {
  await page.goto(testPage);
  await page.waitForSelector('[data-testid="disabled-links"]');
});

for (const name of ['chip', 'badge', 'code'] as const) {
  test(`a disabled link ${name} takes focus but cannot be followed`, async ({ page }) => {
    const link = page.locator(`[data-testid="disabled-link-${name}"]`);
    await expect(link).toHaveAttribute('aria-disabled', 'true');
    await expect(link).not.toHaveAttribute('href');

    await link.focus();
    await expect(link).toBeFocused();
    await page.keyboard.press('Enter');
    await page.keyboard.press('Space');
    // the disabled styling blocks the pointer, so a click is sent to the element itself
    await link.dispatchEvent('click');

    expect(new URL(page.url()).hash).toBe('');
  });
}
