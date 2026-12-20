import { test, expect, getContrastRatio, type Page } from './base';

// The fixture sections this spec reads (see `sections` in ./base).
test.use({ sections: ['TextRoleFixtures', 'PhoneFixtures'] });

// Text roles: `lead`, `label`, `caption` and `metric` on Text name four uses of body text, each the
// props a page would otherwise write out (fixtures/text-role-fixtures.tsx):
//   lead = lg secondary, label = sm fontMedium, caption = xs secondary,
//   metric = xl fontSemibold tabularNums.
// A role Text must read exactly like the Text written with those props, on the page, in a Card and
// one wrapper deeper in a Card (the Card's panel scale reaches both alike); a prop of the same
// category next to the role wins over it; and every role keeps 4.5:1 in the dark scheme.

const ROLES = ['lead', 'label', 'caption', 'metric'] as const;
const CONTEXTS = [
  { ctx: 'page', label: 'on the page' },
  { ctx: 'card', label: 'in a Card' },
  { ctx: 'nested', label: 'in a Col inside a Card' },
] as const;

/** What a reader sees of a text: its size, line height, weight, color and digits. */
async function looks(page: Page, testId: string) {
  return page.locator(`[data-testid="${testId}"]`).evaluate(el => {
    const s = getComputedStyle(el);
    return {
      tag: el.tagName.toLowerCase(),
      fontSize: s.fontSize,
      lineHeight: s.lineHeight,
      fontWeight: s.fontWeight,
      color: s.color,
      fontVariantNumeric: s.fontVariantNumeric,
      fontFamily: s.fontFamily,
      letterSpacing: s.letterSpacing,
    };
  });
}

test.beforeEach(async ({ page, testPage }) => {
  await page.goto(testPage);
  await page.waitForSelector('[data-testid="text-roles-section"]');
});

for (const { ctx, label } of CONTEXTS) {
  test(`each role reads like the props it stands for ${label}`, async ({ page }) => {
    const differences: string[] = [];
    for (const role of ROLES) {
      const actual = await looks(page, `role-${ctx}-${role}`);
      const expected = await looks(page, `role-${ctx}-${role}-ref`);
      if (JSON.stringify(actual) !== JSON.stringify(expected)) {
        differences.push(`${role}: ${JSON.stringify(actual)} instead of ${JSON.stringify(expected)}`);
      }
    }
    expect(differences).toEqual([]);
  });
}

test('a role and its props render the same classes and data attributes', async ({ page }) => {
  // the role leaves no attribute of its own on the element, and adds nothing the props do not
  const markup = (testId: string) => page.locator(`[data-testid="${testId}"]`).evaluate(el => ({
    classes: Array.from(el.classList).sort(),
    attributes: Array.from(el.attributes).map(a => a.name).filter(n => n !== 'data-testid' && n !== 'class').sort(),
    data: Array.from(el.attributes).filter(a => a.name.startsWith('data-') && a.name !== 'data-testid').map(a => `${a.name}=${a.value}`).sort(),
  }));
  for (const role of ROLES) {
    expect(await markup(`role-page-${role}`), role).toEqual(await markup(`role-page-${role}-ref`));
  }
});

test('a prop of the same category next to a role wins over it', async ({ page }) => {
  for (const id of ['caption-danger', 'caption-sm', 'metric-bold', 'lead-primary', 'two', 'provider']) {
    expect(await looks(page, `role-ov-${id}`), id).toEqual(await looks(page, `role-ov-${id}-ref`));
  }
});

test('the sizes of the roles keep their order: caption, label, body, lead, metric', async ({ page }) => {
  const size = async (testId: string) => parseFloat((await looks(page, testId)).fontSize);
  for (const { ctx } of CONTEXTS) {
    const caption = await size(`role-${ctx}-caption`);
    const labelSize = await size(`role-${ctx}-label`);
    const lead = await size(`role-${ctx}-lead`);
    const metric = await size(`role-${ctx}-metric`);
    expect(caption, ctx).toBeLessThan(labelSize);
    expect(labelSize, ctx).toBeLessThan(lead);
    expect(lead, ctx).toBeLessThan(metric);
  }
});

test('every role keeps 4.5:1 on the dark page and on a dark Card', async ({ page }) => {
  for (const role of ROLES) {
    for (const [where, surface] of [['page', 'role-dark-page'], ['card', 'role-dark-card']] as const) {
      const text = page.locator(`[data-testid="role-dark-${where}-${role}"]`);
      const ratio = await getContrastRatio(text, page.locator(`[data-testid="${surface}"]`));
      expect(ratio, `${role} on the dark ${where}`).toBeGreaterThanOrEqual(4.5);
    }
  }
  // and the role is applied there: a caption is the secondary text color, not the primary one
  const caption = await looks(page, 'role-dark-page-caption');
  const lead = await looks(page, 'role-dark-page-lead');
  const plain = await page.locator('[data-testid="role-dark-page"]').evaluate(el => getComputedStyle(el).color);
  expect(caption.color).toBe(lead.color);
  expect(caption.color).not.toBe(plain);
});

test.describe('on a phone', () => {
  for (const width of [320, 375]) {
    test(`a metric and a lead stay inside a narrow Card at ${width}px`, async ({ page, testPage }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(testPage);
      await page.waitForSelector('[data-testid="phone-text-roles"]');
      await page.evaluate(() => document.fonts.ready);
      const box = await page.locator('[data-testid="phone-text-roles"]').evaluate(card => {
        const r = card.getBoundingClientRect();
        const s = getComputedStyle(card);
        return { left: r.left + parseFloat(s.paddingLeft), right: r.right - parseFloat(s.paddingRight) };
      });
      for (const id of ['phone-role-label', 'phone-role-metric', 'phone-role-caption', 'phone-role-lead']) {
        const r = await page.locator(`[data-testid="${id}"]`).evaluate(el => {
          const range = document.createRange();
          range.selectNodeContents(el);
          const text = range.getBoundingClientRect();
          return { left: text.left, right: text.right, scroll: el.scrollWidth - el.clientWidth };
        });
        expect(r.left, `${id} starts inside the Card`).toBeGreaterThanOrEqual(box.left - 0.5);
        expect(r.right, `${id} ends inside the Card`).toBeLessThanOrEqual(box.right + 0.5);
        expect(r.scroll, `${id} does not overflow`).toBeLessThanOrEqual(1);
      }
      // the metric is drawn at its own size there, the size of the Text written out with its props
      expect(await looks(page, 'phone-role-metric')).toEqual(await looks(page, 'phone-role-metric-ref'));
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    });
  }
});
