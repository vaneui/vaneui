import { test, expect, getColor, getFontSize, getStyle, type Page } from './base';

// The fixture sections this spec reads (see `sections` in ./base).
test.use({ sections: ['NarrowContentFixtures'] });

// Text in narrow boxes and nested message blocks.

const byId = (page: Page, id: string) => page.locator(`[data-testid="${id}"]`);

test.beforeEach(async ({ page, testPage }) => {
  await page.goto(testPage);
  await page.waitForSelector('[data-testid="narrow-content-section"]');
});

test.describe('Alert message block one wrapper deeper', () => {
  for (const [name, prefix] of [['Col > Col', 'nc-alert-nested'], ['Row > Col', 'nc-alert-row']] as const) {
    test(`${name}: the title takes the status color and the description the secondary text`, async ({ page }) => {
      expect(await getColor(byId(page, `${prefix}-title`))).toBe(await getColor(byId(page, 'nc-alert-direct-title')));
      expect(await getColor(byId(page, `${prefix}-desc`))).toBe(await getColor(byId(page, 'nc-alert-direct-desc')));
      // the title and the description differ, as they do one wrapper up
      expect(await getColor(byId(page, `${prefix}-title`))).not.toBe(await getColor(byId(page, `${prefix}-desc`)));
    });

    test(`${name}: the text takes the Alert's text size`, async ({ page }) => {
      const direct = await getFontSize(byId(page, 'nc-alert-direct-desc'));
      expect(direct).toBe(14);
      expect(await getFontSize(byId(page, `${prefix}-title`))).toBe(direct);
      expect(await getFontSize(byId(page, `${prefix}-desc`))).toBe(direct);
    });
  }

  test('a Button in the message block keeps its own text', async ({ page }) => {
    const button = byId(page, 'nc-alert-nested-button');
    expect(await getFontSize(button)).toBe(14);
    expect(await getColor(button.locator('.vane-text-run'))).toBe(await getColor(button));
  });

  test('a Card in the message block keeps the look of a Card', async ({ page }) => {
    for (const part of ['first', 'second']) {
      const inAlert = byId(page, `nc-alert-card-${part}`);
      const reference = byId(page, `nc-card-reference-${part}`);
      expect(await getColor(inAlert)).toBe(await getColor(reference));
      expect(await getFontSize(inAlert)).toBe(await getFontSize(reference));
    }
  });
});

/** The client rects of an inline element (one per line) relative to a box's right edge */
async function linesIn(page: Page, id: string, boxId: string) {
  return byId(page, id).evaluate((el, box) => {
    const right = (document.querySelector(`[data-testid="${box}"]`) as HTMLElement).getBoundingClientRect().right;
    const rects = [...el.getClientRects()];
    return { lines: rects.length, overflow: Math.max(...rects.map(r => r.right - right)) };
  }, boxId);
}

test.describe('Inline Code in a narrow column', () => {
  test('a phrase of code wraps at its spaces and stays in the column', async ({ page }) => {
    const { lines, overflow } = await linesIn(page, 'nc-code', 'nc-code-box');
    expect(lines).toBeGreaterThan(1);
    expect(overflow).toBeLessThanOrEqual(0.5);
    const text = await byId(page, 'nc-code-text').evaluate(el => ({ scroll: el.scrollWidth, client: el.clientWidth }));
    expect(text.scroll).toBeLessThanOrEqual(text.client);
  });

  test('a token longer than the column breaks inside it', async ({ page }) => {
    const { lines, overflow } = await linesIn(page, 'nc-code-token', 'nc-code-token-box');
    expect(lines).toBeGreaterThan(1);
    expect(overflow).toBeLessThanOrEqual(0.5);
  });

  test('every line of wrapped code keeps its padding and corners', async ({ page }) => {
    expect(await getStyle(byId(page, 'nc-code'), 'box-decoration-break')).toBe('clone');
  });

  test('a prop name in a table cell keeps its width and stays on one line', async ({ page }) => {
    const code = byId(page, 'nc-code-cell');
    expect(await code.evaluate(el => el.getClientRects().length)).toBe(1);
    const box = await byId(page, 'nc-code-table-box').evaluate(el => ({ scroll: el.scrollWidth, client: el.clientWidth }));
    expect(box.scroll).toBeLessThanOrEqual(box.client);
  });

  test('whitespaceNowrap keeps the code on one line', async ({ page }) => {
    const code = byId(page, 'nc-code-nowrap');
    expect(await getStyle(code, 'white-space-collapse') + ' ' + await getStyle(code, 'text-wrap-mode')).toBe('collapse nowrap');
    expect(await code.evaluate(el => el.getClientRects().length)).toBe(1);
  });
});

test.describe('Truncated list items', () => {
  /** What decides whether the <li> paints its outside marker, and where its text sits */
  async function itemBox(page: Page, id: string) {
    return byId(page, id).evaluate(li => {
      const cs = getComputedStyle(li);
      const box = li.getBoundingClientRect();
      const text = li.querySelector('.vane-list-item-text') as HTMLElement | null;
      const textBox = text?.getBoundingClientRect();
      return {
        display: cs.display, overflow: cs.overflowX, listStyle: cs.listStyleType,
        liLeft: box.left + parseFloat(cs.paddingLeft), liTop: box.top, liRight: box.right,
        lineHeight: parseFloat(cs.lineHeight),
        text: text && textBox ? {
          left: textBox.left, top: textBox.top, right: textBox.right, height: textBox.height,
          cut: text.scrollWidth > text.clientWidth || text.scrollHeight > text.clientHeight,
        } : null,
      };
    });
  }

  for (const id of ['nc-list-truncate', 'nc-list-clamp', 'nc-olist-truncate']) {
    test(`${id} stays a list item with its marker, and its text is cut inside it`, async ({ page }) => {
      const item = await itemBox(page, id);
      // an outside marker needs display: list-item and no clipping on the <li>
      expect(item.display).toBe('list-item');
      expect(item.overflow).toBe('visible');
      expect(item.listStyle).not.toBe('none');
      expect(item.text).not.toBeNull();
      expect(item.text!.cut).toBe(true);
      // the text starts where a plain item's text starts, on the marker's line, and ends inside the item
      expect(Math.abs(item.text!.left - item.liLeft)).toBeLessThanOrEqual(0.5);
      expect(Math.abs(item.text!.top - item.liTop)).toBeLessThanOrEqual(0.5);
      expect(item.text!.right).toBeLessThanOrEqual(item.liRight + 0.5);
    });
  }

  test('a truncated item is one line, a clamped one two', async ({ page }) => {
    const truncated = await itemBox(page, 'nc-list-truncate');
    const clamped = await itemBox(page, 'nc-list-clamp');
    expect(truncated.text!.height).toBeCloseTo(truncated.lineHeight, 0);
    expect(clamped.text!.height).toBeCloseTo(2 * clamped.lineHeight, 0);
    expect(await getStyle(byId(page, 'nc-list-truncate').locator('.vane-list-item-text'), 'text-overflow')).toBe('ellipsis');
  });

  test('an icon item keeps the icon and the cut text on one line', async ({ page }) => {
    const li = byId(page, 'nc-list-icon-truncate');
    const icon = await li.locator('.vane-list-item-icon').boundingBox();
    const text = await li.locator('.vane-list-item-text').boundingBox();
    expect(icon!.y).toBeLessThan(text!.y + text!.height);
    expect(icon!.x + icon!.width).toBeLessThanOrEqual(text!.x + 0.5);
  });
});

test.describe('A long token in a Row', () => {
  test('an email beside its label wraps inside the row instead of running past it', async ({ page }) => {
    const row = await byId(page, 'nc-token-row').boundingBox();
    const value = await byId(page, 'nc-token-value').evaluate(el => {
      const box = el.getBoundingClientRect();
      return { right: box.right, scroll: el.scrollWidth, client: el.clientWidth };
    });
    expect(value.right).toBeLessThanOrEqual(row!.x + row!.width + 0.5);
    expect(value.scroll).toBeLessThanOrEqual(value.client);
  });

  test('a short label beside a full-width control keeps its word whole', async ({ page }) => {
    const label = byId(page, 'nc-label-row-text');
    const lines = await label.evaluate(el => {
      const range = document.createRange();
      range.selectNodeContents(el);
      return new Set([...range.getClientRects()].map(r => Math.round(r.top))).size;
    });
    expect(lines).toBe(1);
  });
});

test.describe('A Label sentence with inline Code', () => {
  test('the sentence is one flex item next to the control and wraps as a paragraph', async ({ page }) => {
    const layout = await byId(page, 'nc-label').evaluate(label => {
      const walker = document.createTreeWalker(label, NodeFilter.SHOW_TEXT);
      const sentence: Node[] = [];
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        if (node.textContent!.trim() !== '') sentence.push(node);
      }
      const rectsOf = (node: Node) => {
        const range = document.createRange();
        range.selectNodeContents(node);
        return [...range.getClientRects()];
      };
      const first = rectsOf(sentence[0])[0];
      // every box of the sentence on a later line than its first word
      const later = [...sentence.flatMap(rectsOf), ...[...label.querySelectorAll('code')].map(code => code.getBoundingClientRect())]
        .filter(rect => rect.top > first.bottom - 2);
      const control = (label.firstElementChild as HTMLElement).getBoundingClientRect();
      return {
        items: label.children.length,
        firstLeft: first.left,
        laterLines: later.length, laterLeft: Math.min(...later.map(rect => rect.left)),
        controlRight: control.right, labelRight: label.getBoundingClientRect().right,
        right: Math.max(...sentence.flatMap(rectsOf).map(r => r.right)),
      };
    });
    // the control and the sentence
    expect(layout.items).toBe(2);
    expect(layout.firstLeft).toBeGreaterThan(layout.controlRight);
    // the sentence wraps onto a second line that starts under its first word
    expect(layout.laterLines).toBeGreaterThan(0);
    expect(Math.abs(layout.laterLeft - layout.firstLeft)).toBeLessThanOrEqual(1);
    expect(layout.right).toBeLessThanOrEqual(layout.labelRight + 0.5);
  });
});

test.describe('Breadcrumb with an item that wraps', () => {
  test('the separator stays centred on the first line of the item', async ({ page }) => {
    const layout = await byId(page, 'nc-breadcrumb-long').evaluate(item => {
      const li = item.closest('li')!;
      const icon = li.querySelector('.vane-breadcrumb-separator svg')!.getBoundingClientRect();
      const range = document.createRange();
      range.selectNodeContents(item);
      const lines = [...range.getClientRects()];
      const firstLine = lines[0];
      return {
        lines: new Set(lines.map(rect => Math.round(rect.top))).size,
        iconMiddle: icon.top + icon.height / 2,
        // the middle of the first line box: the text rect is the font's box, centred in the line
        lineMiddle: firstLine.top + firstLine.height / 2,
        secondLineTop: lines.map(rect => rect.top).find(top => top > firstLine.bottom - 1)!,
      };
    });
    expect(layout.lines).toBeGreaterThan(1);
    expect(Math.abs(layout.iconMiddle - layout.lineMiddle)).toBeLessThanOrEqual(1.5);
    expect(layout.iconMiddle).toBeLessThan(layout.secondLineTop);
  });
});
