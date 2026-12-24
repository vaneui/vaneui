import { test, expect, getStyle } from './base';

// The fixture sections this spec reads (see `sections` in ./base).
test.use({ sections: ['field-self-render-section', 'ratio-section'] });

// Computed-style proof that a self-rendered control keeps its own radius/layout, not the wrapper's.

test.beforeEach(async ({ page, testPage }) => {
  await page.goto(testPage);
  await page.waitForSelector('[data-testid="field-self-render-section"]');
});

test.describe('Field self-rendering', () => {
  test('keeps the control own radius rather than the wrapper sharp default', async ({ page }) => {
    const input = page.getByTestId('field-self-input').locator('input');
    const radius = await getStyle(input, 'border-top-left-radius');
    expect(parseFloat(radius)).toBeGreaterThan(0);
  });

  test('centres an inline checkbox against its label', async ({ page }) => {
    const field = page.getByTestId('field-self-checkbox');
    const box = await field.locator('input').boundingBox();
    const label = await field.locator('label').boundingBox();
    const boxCentre = box!.y + box!.height / 2;
    const labelCentre = label!.y + label!.height / 2;
    // The row now carries the label's own metrics, so this is near-exact; it used to drift ~3px.
    expect(Math.abs(boxCentre - labelCentre)).toBeLessThanOrEqual(1);
  });

  test('centres an inline switch against its label', async ({ page }) => {
    const field = page.getByTestId('field-self-switch');
    const track = await field.locator('input').boundingBox();
    const label = await field.locator('label').boundingBox();
    const trackCentre = track!.y + track!.height / 2;
    const labelCentre = label!.y + label!.height / 2;
    expect(Math.abs(trackCentre - labelCentre)).toBeLessThanOrEqual(1);
  });

  test("sizes the inline control's line box to the label's, not the page root", async ({ page }) => {
    const field = page.getByTestId('field-self-checkbox');
    const wrapper = field.locator('.vane-field-control-row > span').first();
    const label = field.locator('label');
    const wrapperH = (await wrapper.boundingBox())!.height;
    const labelH = (await label.boundingBox())!.height;
    // Resolved against the page root instead, the wrapper would be 16px against a 25.6px label.
    expect(Math.abs(wrapperH - labelH)).toBeLessThanOrEqual(1);
  });

  // an input does not inherit text-align, so the prop has to land on the control itself
  test('aligns the value of the control it renders by its text-align prop', async ({ page }) => {
    const input = page.getByTestId('field-self-amount').locator('input');
    expect(await getStyle(input, 'text-align')).toBe('right');
  });

  test('scales the control-row gap with the Field size instead of a fixed 16px', async ({ page }) => {
    const xsRow = page.getByTestId('field-self-checkbox-xs').locator('.vane-field-control-row');
    const xlRow = page.getByTestId('field-self-checkbox-xl').locator('.vane-field-control-row');
    expect(await xsRow.getAttribute('data-size')).toBe('xs');
    expect(await xlRow.getAttribute('data-size')).toBe('xl');
    const xsGap = parseFloat(await getStyle(xsRow, 'column-gap'));
    const xlGap = parseFloat(await getStyle(xlRow, 'column-gap'));
    expect(xsGap).toBeLessThan(xlGap);
    // the distance between a label and its control, the same in a Field and a Label of the size
    // (4 / 6 / 8 / 10 / 12px), so a form written with either lines up
    expect(xsGap).toBeCloseTo(4, 0);
    expect(xlGap).toBeCloseTo(12, 0);
  });
});

test.describe('Field size reaches every slot', () => {
  test('scales the label and help text with the field', async ({ page }) => {
    const fs = async (testId: string, selector: string) =>
      parseFloat(await getStyle(page.getByTestId(testId).locator(selector), 'font-size'));

    const xsLabel = await fs('field-size-xs', 'label');
    const xlLabel = await fs('field-size-xl', 'label');
    expect(xlLabel).toBeGreaterThan(xsLabel);

    // the label, the help and the error text match the text of their own control
    const xlInput = await fs('field-size-xl', 'input');
    expect(xlLabel).toBeCloseTo(xlInput, 1);
    const xlHelp = await fs('field-size-xl', '.vane-field-description');
    expect(xlHelp).toBeCloseTo(xlLabel, 1);
    expect(await fs('field-size-xl', '.vane-field-error')).toBeCloseTo(xlHelp, 1);
    for (const size of ['xs', 'sm', 'md', 'lg']) {
      expect(await fs(`field-size-${size}`, 'label'), size).toBeCloseTo(await fs(`field-size-${size}`, 'input'), 1);
    }
  });

  // the group used to keep its own md gap in every Field
  test('spaces the options of a radio group by the Field size', async ({ page }) => {
    const gap = async (size: string) =>
      parseFloat(await getStyle(page.getByTestId(`field-radiogroup-${size}`).locator('[role="radiogroup"]'), 'row-gap'));
    const [xs, sm, xl] = [await gap('xs'), await gap('sm'), await gap('xl')];
    expect(xs).toBeLessThan(sm);
    expect(sm).toBeLessThan(xl);
  });
});

test.describe('Field text on a filled surface', () => {
  test('help and error take the card colour instead of their light-page pins', async ({ page }) => {
    const card = page.getByTestId('field-on-filled-card');
    const label = await getStyle(card.locator('label'), 'color');
    const help = await getStyle(card.locator('.vane-field-description'), 'color');
    const error = await getStyle(card.locator('.vane-field-error'), 'color');
    // all three read off the same filled surface, so they resolve to the card's text colour
    expect(help).toBe(label);
    expect(error).toBe(label);
  });

});
