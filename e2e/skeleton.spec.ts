import { test, expect, getStyle, getBg, getColor, isVisibleColor, TRANSPARENT, type Locator, type Page } from './base';
import { decodePng, pixel, distance, type Image } from './pixels';

// The fixture sections this spec reads (see `sections` in ./base).
test.use({ sections: ['SkeletonFixtures', 'ColorAndFieldFixtures'] });

// Read with reduced motion, where the pulse stands still.

test.beforeEach(async ({ page, testPage }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(testPage);
  await page.waitForSelector('[data-testid="skeleton-section"]');
});

const px = async (locator: Locator, property: string) => parseFloat(await getStyle(locator, property));

const box = async (locator: Locator) => {
  const rect = await locator.boundingBox();
  if (!rect) throw new Error('element has no box');
  return rect;
};

/** The fill a skeleton paints, read from the line-through of its text. */
const decorationColor = (locator: Locator) => getStyle(locator, 'text-decoration-color');

/** Relative luminance of an rgb()/oklab() color the browser resolved, through a canvas. */
const luminance = (page: Page, color: string) => page.evaluate((c) => {
  const ctx = document.createElement('canvas').getContext('2d')!;
  ctx.fillStyle = c;
  ctx.fillRect(0, 0, 1, 1);
  const [r, g, b] = Array.from(ctx.getImageData(0, 0, 1, 1).data).map(v => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}, color);

/** WCAG contrast ratio of two resolved colors. */
const contrast = async (page: Page, a: string, b: string) => {
  const [la, lb] = [await luminance(page, a), await luminance(page, b)];
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
};

test.describe('skeleton on a container', () => {
  test('keeps the surface and border of the container', async ({ page }) => {
    const on = page.getByTestId('skeleton-card');
    const off = page.getByTestId('skeleton-off');
    expect(await getBg(on)).toBe(await getBg(off));
    expect(await getStyle(on, 'border-top-color')).toBe(await getStyle(off, 'border-top-color'));
    expect(await px(on, 'border-top-width')).toBeGreaterThan(0);
  });

  test('turns text into bars of one opaque fill', async ({ page }) => {
    for (const id of ['skeleton-card-title', 'skeleton-card-text', 'skeleton-card-link']) {
      const text = page.getByTestId(id);
      expect(await getColor(text)).toBe('rgba(0, 0, 0, 0)');
      expect(await getStyle(text, 'text-decoration-line')).toBe('line-through');
      expect(isVisibleColor(await decorationColor(text))).toBe(true);
    }
    const fill = await decorationColor(page.getByTestId('skeleton-card-title'));
    expect(fill).not.toBe(await getBg(page.getByTestId('skeleton-card')));
    expect(fill).not.toMatch(/\/\s*0?\.\d+\)$/); // no alpha: a bar over a box of the same fill adds nothing
  });

  test('sizes the bars with the text', async ({ page }) => {
    const title = await px(page.getByTestId('skeleton-card-title'), 'text-decoration-thickness');
    const text = await px(page.getByTestId('skeleton-card-text'), 'text-decoration-thickness');
    expect(title).toBeGreaterThan(text);
    expect(text).toBeGreaterThan(8);
  });

  test('gives the text of a Label a box of its own, so every engine draws the full bar', async ({ page }) => {
    // WebKit takes the bar's thickness from the box that holds the text, and a bare text in a flex box has none
    const run = page.getByTestId('skeleton-card').locator('label > .vane-label-text');
    await expect(run).toHaveText('Keep me posted');
    expect(await px(run, 'text-decoration-thickness')).toBeGreaterThan(8);
  });

  test('turns boxes into solid shapes of the same fill and hides what they hold', async ({ page }) => {
    const fill = await decorationColor(page.getByTestId('skeleton-card-title'));
    for (const id of ['skeleton-card-avatar', 'skeleton-card-badge', 'skeleton-card-button', 'skeleton-card-input', 'skeleton-card-checkbox']) {
      const part = page.getByTestId(id);
      expect(await getBg(part)).toBe(fill);
      expect(await getStyle(part, 'border-top-color')).toBe('rgba(0, 0, 0, 0)');
      expect(await getStyle(part, 'box-shadow')).toBe('none');
    }
    const button = page.getByTestId('skeleton-card-button');
    expect(await getStyle(button.locator('svg'), 'visibility')).toBe('hidden');
    expect(await getStyle(button.locator('.vane-text-run'), 'visibility')).toBe('hidden');
    // the initials are bare text in the avatar
    expect(await getColor(page.getByTestId('skeleton-card-avatar'))).toBe('rgba(0, 0, 0, 0)');
  });

  test('keeps the shape and size of each box', async ({ page }) => {
    for (const id of ['avatar', 'button', 'input', 'badge']) {
      const on = await box(page.getByTestId(`skeleton-card-${id}`));
      const off = await box(page.getByTestId(`skeleton-off-${id}`));
      expect(Math.abs(on.width - off.width)).toBeLessThan(0.5);
      expect(Math.abs(on.height - off.height)).toBeLessThan(0.5);
    }
    expect(await px(page.getByTestId('skeleton-card-avatar'), 'border-top-left-radius'))
      .toBe(await px(page.getByTestId('skeleton-off-avatar'), 'border-top-left-radius'));
  });

  test('hides the parts that only decorate a control', async ({ page }) => {
    const card = page.getByTestId('skeleton-card');
    expect(await getStyle(card.locator('.vane-input-section'), 'visibility')).toBe('hidden');
    const checkbox = page.getByTestId('skeleton-card-checkbox');
    const overlays = checkbox.locator('xpath=following-sibling::*');
    expect(await overlays.count()).toBeGreaterThan(0);
    for (const overlay of await overlays.all()) {
      expect(await getStyle(overlay, 'visibility')).toBe('hidden');
    }
    // a section next to a field that is itself the skeleton
    expect(await getStyle(page.getByTestId('skeleton-input').locator('xpath=following-sibling::*[contains(@class, "vane-input-section")]'), 'visibility')).toBe('hidden');
    const separators = page.getByTestId('skeleton-breadcrumb').locator('.vane-breadcrumb-separator');
    expect(await separators.count()).toBe(2);
    expect(await getStyle(separators.first(), 'visibility')).toBe('hidden');
  });

  test('takes no focus or clicks', async ({ page }) => {
    const button = page.getByTestId('skeleton-card-button');
    await button.evaluate(el => (el as HTMLElement).focus());
    await expect(button).not.toBeFocused();
    expect(await page.getByTestId('skeleton-card').evaluate(el => (el as HTMLElement).inert)).toBe(true);
  });

  test('paints a darker fill in a dark subtree', async ({ page }) => {
    const light = await decorationColor(page.getByTestId('skeleton-card-title'));
    const dark = await decorationColor(page.getByTestId('skeleton-dark-title'));
    expect(await luminance(page, dark)).toBeLessThan(await luminance(page, light));
    expect(await getBg(page.getByTestId('skeleton-dark-button'))).toBe(dark);
  });

  test('tints the surface it sits on, so a raised dark Card shows its bars as clearly as the page', async ({ page }) => {
    const card = page.getByTestId('skeleton-dark');
    const fill = await decorationColor(page.getByTestId('skeleton-dark-title'));
    const onCard = await contrast(page, fill, await getBg(card));
    const onPage = await contrast(page, await decorationColor(page.getByTestId('skeleton-card-title')), await getBg(page.getByTestId('skeleton-card')));
    expect(onCard).toBeGreaterThan(1.3);
    expect(Math.abs(onCard - onPage)).toBeLessThan(0.25);
  });

  test('on a fill, draws the bars and boxes as a tint of the fill, not as light bars', async ({ page }) => {
    const card = page.getByTestId('skeleton-filled');
    const fill = await decorationColor(page.getByTestId('skeleton-filled-title'));
    const ratio = await contrast(page, fill, await getBg(card));
    expect(ratio).toBeGreaterThan(1.3);
    expect(ratio).toBeLessThan(2.5);
    expect(await getBg(page.getByTestId('skeleton-filled-button'))).toBe(fill);
    // a light page keeps its fill
    expect(await decorationColor(page.getByTestId('skeleton-card-title'))).not.toBe(fill);
  });

  test('keeps the surface of a nav item and draws its icon as a shape', async ({ page }) => {
    const nav = page.getByTestId('skeleton-nav');
    const active = nav.locator('.vane-nav-link').first();
    const fill = await decorationColor(active);
    expect(await getBg(active)).not.toBe(fill);
    expect(await getBg(active.locator('svg'))).toBe(fill);
  });

  test('rounds a wide drawing with round corners, not a long ellipse', async ({ page }) => {
    // A radius in percent of each side made a 384x88 banner's corners 83px wide and 19px tall.
    const cover = page.getByTestId('skeleton-cover');
    const rect = await box(cover);
    const shot = (await cover.screenshot()).toString('base64');
    const [corner, inside, center] = await page.evaluate(async ({ b64, width, points }) => {
      const img = new Image();
      img.src = `data:image/png;base64,${b64}`;
      await img.decode();
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(img, 0, 0);
      const scale = img.width / width;
      return points.map(([x, y]) =>
        Array.from(ctx.getImageData(Math.floor(x * scale), Math.floor(y * scale), 1, 1).data).join(','));
    }, { b64: shot, width: rect.width, points: [[0, 0], [20, 3], [rect.width / 2, rect.height / 2]] });
    expect(inside).toBe(center);
    expect(corner).not.toBe(center);
  });
});

test.describe('skeleton on single components', () => {
  test('fills the box of a component that carries the prop itself', async ({ page }) => {
    for (const id of ['skeleton-button', 'skeleton-input', 'skeleton-switch', 'skeleton-progress', 'skeleton-img']) {
      const el = page.getByTestId(id);
      expect(await getBg(el)).toBe(await decorationColor(el));
    }
    expect(await getStyle(page.getByTestId('skeleton-progress').locator('> *').first(), 'visibility')).toBe('hidden');
  });

  test('drops the resize grip of a Textarea', async ({ page }) => {
    const textarea = page.getByTestId('skeleton-textarea');
    expect(await getBg(textarea)).toBe(await decorationColor(textarea));
    expect(await getStyle(textarea, 'resize')).toBe('none');
  });

  test('moves the picture of an image out of its box', async ({ page }) => {
    const img = page.getByTestId('skeleton-img');
    const [x] = (await getStyle(img, 'object-position')).split(' ');
    expect(parseFloat(x)).toBeGreaterThan((await box(img)).width);
  });

  test('draws a text bar the length of the text', async ({ page }) => {
    const text = page.getByTestId('skeleton-text');
    expect(await getColor(text)).toBe('rgba(0, 0, 0, 0)');
    expect((await box(text)).width).toBeLessThan(200);
  });
});

test.describe('skeleton on components with no text yet', () => {
  /** The computed style of a pseudo-element. */
  const pseudo = (locator: Locator, which: '::before' | '::after', property: string) =>
    locator.evaluate((el, [w, p]) => getComputedStyle(el, w).getPropertyValue(p), [which, property] as const);

  /** Width of `n` zero digits in the element's font, which is what `n`ch is. */
  const ch = (locator: Locator) => locator.evaluate((el) => {
    const probe = document.createElement('span');
    probe.textContent = '0'.repeat(100);
    probe.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap';
    el.parentElement!.appendChild(probe);
    probe.style.font = getComputedStyle(el).font;
    const width = probe.getBoundingClientRect().width / 100;
    probe.remove();
    return width;
  });

  test('an empty text draws one bar of 8 to 16 characters (12 without random()), one line tall', async ({ page }) => {
    const random = await page.evaluate(() => CSS.supports('inline-size', 'random(8ch, 16ch)'));
    for (const id of ['title', 'text']) {
      const empty = page.getByTestId(`skeleton-empty-${id}`);
      const full = page.getByTestId(`skeleton-full-${id}`);
      expect(await pseudo(empty, '::before', 'content')).toBe('""');
      const width = parseFloat(await pseudo(empty, '::before', 'width')) / await ch(empty);
      if (random) {
        expect(width).toBeGreaterThanOrEqual(7.99);
        expect(width).toBeLessThanOrEqual(16.01);
      } else {
        expect(width).toBeCloseTo(12, 1);
      }
      expect((await box(empty)).height).toBeCloseTo((await box(full)).height, 1);
      // a band of the same fill as the bars over real text
      expect(await pseudo(empty, '::before', 'background-image')).toContain(await decorationColor(full));
    }
  });

  test('--skeleton-text-width sets the length of that bar', async ({ page }) => {
    const short = page.getByTestId('skeleton-empty-short');
    expect(parseFloat(await pseudo(short, '::before', 'width'))).toBeCloseTo(5 * await ch(short), 0);
  });

  test('a bar longer than the room stops at the content edge of a narrow Card, also beside an Avatar in a Row', async ({ page }) => {
    const card = page.getByTestId('skeleton-narrow-card');
    const cardBox = await box(card);
    const contentRight = cardBox.x + cardBox.width - await px(card, 'padding-right') - await px(card, 'border-right-width');
    for (const id of ['title', 'text', 'row-title']) {
      const text = page.getByTestId(`skeleton-narrow-${id}`);
      const textBox = await box(text);
      const bar = parseFloat(await pseudo(text, '::before', 'width'));
      expect(bar, id).toBeGreaterThan(0);
      expect(textBox.x + textBox.width, id).toBeLessThanOrEqual(contentRight + 0.5);
      expect(textBox.x + bar, id).toBeLessThanOrEqual(contentRight + 0.5);
    }
    // a 30-character bar fills the line it has
    const title = page.getByTestId('skeleton-narrow-title');
    expect(parseFloat(await pseudo(title, '::before', 'width'))).toBeCloseTo(contentRight - (await box(title)).x, 0);
  });

  test('with random(), each empty text draws its own length and keeps it', async ({ page }) => {
    test.skip(!(await page.evaluate(() => CSS.supports('inline-size', 'random(8ch, 16ch)'))), 'needs random()');
    const read = () => page.evaluate(() => {
      const ids = Array.from({ length: 8 }, (_, i) => `skeleton-random-${i}`).concat('skeleton-random-own');
      const els = ids.map(id => document.querySelector(`[data-testid="${id}"]`) as HTMLElement);
      // the width of one ch in the bars' font: all nine share it
      const probe = document.createElement('span');
      probe.textContent = '0'.repeat(100);
      probe.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap';
      els[0].parentElement!.appendChild(probe);
      probe.style.font = getComputedStyle(els[0]).font;
      const ch = probe.getBoundingClientRect().width / 100;
      probe.remove();
      return els.map(el => parseFloat(getComputedStyle(el, '::before').width) / ch);
    });
    const widths = await read();
    const own = widths.pop()!;
    for (const w of widths) {
      expect(w).toBeGreaterThanOrEqual(7.99);
      expect(w).toBeLessThanOrEqual(16.01);
    }
    expect(new Set(widths.map(w => w.toFixed(2))).size).toBeGreaterThan(2);
    // a consumer's --skeleton-text-width wins over random()
    expect(own).toBeCloseTo(5, 1);
    // the same lengths on the next style pass: a bar does not jump
    await page.evaluate(() => document.body.classList.toggle('skeleton-random-reflow'));
    expect((await read()).slice(0, -1)).toEqual(widths);
  });

  test('without random() the bar keeps its 12 characters', async ({ page }) => {
    // the length the stylesheet gives outside the @supports (random()) block
    const lengths = await page.evaluate(() => {
      const out: { inSupports: boolean; value: string }[] = [];
      const walk = (rules: CSSRuleList, inSupports: boolean) => {
        for (const rule of Array.from(rules)) {
          const supports = inSupports || (rule instanceof CSSSupportsRule && rule.conditionText.includes('random('));
          if ('cssRules' in rule && (rule as CSSGroupingRule).cssRules) walk((rule as CSSGroupingRule).cssRules, supports);
          if (rule instanceof CSSStyleRule && rule.selectorText.includes(':empty::before')) {
            const value = rule.style.getPropertyValue('inline-size');
            if (value) out.push({ inSupports, value });
          }
        }
      };
      for (const sheet of Array.from(document.styleSheets)) walk(sheet.cssRules, false);
      return out;
    });
    expect(lengths.filter(l => !l.inSupports).map(l => l.value.replace(/\s/g, ''))).toEqual(['var(--skeleton-text-width,12ch)']);
    expect(lengths.filter(l => l.inSupports).map(l => l.value.replace(/\s/g, ''))).toEqual(['var(--skeleton-text-width,random(8ch,16ch))']);
  });

  test('an empty box keeps the height of a labelled one and takes the room of a short label', async ({ page }) => {
    for (const id of ['button', 'badge']) {
      const empty = await box(page.getByTestId(`skeleton-empty-${id}`));
      const full = await box(page.getByTestId(`skeleton-full-${id}`));
      expect(empty.height).toBeCloseTo(full.height, 1);
      expect(empty.width).toBeGreaterThan(empty.height);
    }
    const dot = await box(page.getByTestId('skeleton-empty-dot'));
    expect(dot.width).toBeCloseTo(dot.height, 1);
  });

  test('an empty nav item and table cell keep the height of a full one', async ({ page }) => {
    for (const id of ['navlink', 'cell']) {
      const empty = page.getByTestId(`skeleton-empty-${id}`);
      expect((await box(empty)).height).toBeCloseTo((await box(page.getByTestId(`skeleton-full-${id}`))).height, 1);
      expect(await pseudo(empty, '::before', 'content')).toBe('""');
    }
  });

  test('an empty text outside a skeleton draws nothing', async ({ page }) => {
    const outside = page.getByTestId('skeleton-empty-outside');
    expect(await pseudo(outside, '::before', 'content')).toBe('none');
    expect((await box(outside)).height).toBe(0);
  });
});

test.describe('pulse', () => {
  test.use({ sections: ['SkeletonFixtures', 'SkeletonPulseFixtures'] });

  test.beforeEach(async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
  });

  /** Stops every endless animation at this share of its cycle; a scroll timeline has no cycle. */
  const pauseAt = (page: Page, share: number) => page.evaluate((at) => {
    for (const animation of document.getAnimations()) {
      if (!(animation instanceof CSSAnimation) || animation.timeline !== document.timeline) continue;
      const { delay, duration } = animation.effect!.getComputedTiming();
      animation.pause();
      animation.currentTime = Number(delay) + Number(duration) * at;
    }
  }, share);

  /** The strength each part shows at: its opacity times that of everything around it. */
  const readStrengths = (set: Locator) => set.evaluate((root) => {
    const strength = (el: Element | null): number => el ? Number(getComputedStyle(el).opacity) * strength(el.parentElement) : 1;
    const all = Array.from(root.querySelectorAll<HTMLElement | SVGElement>('*'));
    const idOf = (el: Element) => el.closest<HTMLElement>('[data-testid]')!.dataset.testid!;
    const still: [string, number][] = [];
    const hidden: [string, number][] = [];
    const placeholders: [string, number][] = [];
    for (const el of all) {
      const id = el.dataset.testid ?? '';
      const style = getComputedStyle(el);
      const group = id.startsWith('still-') ? still : id.startsWith('hidden-') ? hidden : null;
      group?.push([id, strength(el)]);
      if (group || !el.closest('[data-skeleton]') || style.visibility === 'hidden') continue;
      const before = getComputedStyle(el, '::before');
      const bar = el.childNodes.length === 0 && before.content === '""';
      const text = Array.from(el.childNodes).some(node => node.nodeType === Node.TEXT_NODE && node.textContent!.trim() !== '');
      const box = style.backgroundColor !== 'rgba(0, 0, 0, 0)'; // each painted surface of the set is a `still-` one
      if (bar || text || box || id.startsWith('whole-')) placeholders.push([idOf(el), strength(el) * (bar ? Number(before.opacity) : 1)]);
    }
    const drawn = new Set(placeholders.map(([id]) => id));
    const missing = all.map(el => el.dataset.testid ?? '').filter(id => id.startsWith('pulse-') && !drawn.has(id));
    return { placeholders, still, hidden, missing };
  });

  /** The parts that are not at `strength`, with what they are at. */
  const off = (parts: [string, number][], strength: number) =>
    parts.filter(([, at]) => Math.abs(at - strength) > 0.005).map(([id, at]) => `${id}: ${at.toFixed(2)}`);

  for (const scheme of ['light', 'dark'] as const) {
    test(`every placeholder fades to 0.55 of its strength and back, once however deep it sits (${scheme})`, async ({ page }) => {
      const set = page.getByTestId(`skeleton-pulse-${scheme}`);
      for (const [share, strength] of [[0, 1], [0.5, 0.55], [1, 1]] as const) {
        await pauseAt(page, share);
        const { placeholders, missing } = await readStrengths(set);
        expect(missing).toEqual([]);
        expect(off(placeholders, strength), `${share} of the way through`).toEqual([]);
      }
    });

    test(`surfaces, fills and lines keep their full strength (${scheme})`, async ({ page }) => {
      const set = page.getByTestId(`skeleton-pulse-${scheme}`);
      const [table, cell] = [set.getByTestId('still-table'), set.getByTestId('pulse-td')];
      // a collapsed row line belongs to no element, so it is read from the picture, beside the text of a cell
      const lines = async () => {
        const [t, c] = [await box(table), await box(cell)];
        const img = decodePng(await table.screenshot());
        return Array.from({ length: img.height }, (_, y) => pixel(img, Math.round(c.x + c.width - t.x) - 4, y).join());
      };
      await pauseAt(page, 0);
      const full = await lines();
      expect(new Set(full).size, 'the lines show').toBeGreaterThan(1);
      await pauseAt(page, 0.5);
      expect(await lines()).toEqual(full);
      const { still } = await readStrengths(set);
      expect(still.length).toBeGreaterThan(0);
      expect(off(still, 1)).toEqual([]);
    });
  }

  test('a part the app hides with a class stays hidden', async ({ page }) => {
    for (const share of [0, 0.25, 0.5, 1]) {
      await pauseAt(page, share);
      const { hidden } = await readStrengths(page.getByTestId('skeleton-pulse-light'));
      expect(hidden.length).toBeGreaterThan(0);
      expect(off(hidden, 0), `${share} of the way through`).toEqual([]);
    }
  });

  test('nothing changes in a placeholder but its opacity', async ({ page }) => {
    const looks = () => page.getByTestId('skeleton-pulse-light').evaluate(root =>
      Array.from(root.querySelectorAll('[data-skeleton], [data-skeleton] *'), (el) => {
        const style = getComputedStyle(el);
        return {
          id: el.closest<HTMLElement>('[data-testid]')!.dataset.testid!,
          style: Object.fromEntries(Array.from(style, name => [name, style.getPropertyValue(name)])),
        };
      }));
    await page.waitForTimeout(400); // a transition that follows the pulse starts after it
    // turning motion on starts one on the hidden bar of a Progress, and ending it by hand would end a faulty one too
    await expect.poll(() => page.evaluate(() => Array.from(document.querySelectorAll('.vane-progress-fill'))
      .flatMap(bar => bar.getAnimations()).filter(a => a instanceof CSSTransition).length)).toBe(0);
    const transitions = await page.evaluate(() => document.getAnimations()
      .filter((a): a is CSSTransition => a instanceof CSSTransition).map(a => a.transitionProperty));
    expect([...new Set(transitions)]).toEqual([]);

    await pauseAt(page, 0);
    const full = await looks();
    await pauseAt(page, 0.5);
    const weak = await looks();
    const changed: Record<string, string> = {}; // each property once, with the last part it changed on
    full.forEach(({ id, style }, i) => {
      for (const name in style) if (name !== 'opacity' && style[name] !== weak[i].style[name]) changed[name] = id;
    });
    expect(changed).toEqual({});
  });

  test('a part that turns disabled as the skeleton comes on fades with no transition beside it', async ({ page }) => {
    const button = page.getByTestId('skeleton-pulse-light').getByTestId('pulse-button');
    const running = await button.evaluate(async (el) => {
      const around = el.closest('[data-skeleton]')!;
      around.removeAttribute('data-skeleton');
      await new Promise(resolve => setTimeout(resolve, 400)); // drawn as a Button, with the transitions of one
      around.setAttribute('data-skeleton', '');
      (el as HTMLButtonElement).disabled = true;
      return el.getAnimations().map(a => a instanceof CSSTransition ? a.transitionProperty : (a as CSSAnimation).animationName);
    });
    expect(running).toEqual(['vane-skeleton-pulse']);
  });

  // the system colors of a contrast theme swing far more than a tint does
  for (const media of [{ reducedMotion: 'reduce' }, { forcedColors: 'active' }] as const) {
    test(`stands still with ${Object.entries(media).flat().join(': ')}`, async ({ page }) => {
      const moving = () => page.evaluate(() => [...new Set(document.getAnimations()
        .map(a => (a.effect as KeyframeEffect).target).filter(el => el?.closest('[data-skeleton]'))
        .map(el => el!.closest<HTMLElement>('[data-testid]')!.dataset.testid!))]);
      expect(await moving()).not.toEqual([]);
      await page.emulateMedia(media);
      await expect.poll(moving).toEqual([]);
    });
  }

  test.describe('on a small page', () => {
    // a machine that draws in software paints the large fixture too rarely to count its frames
    test.use({ sections: ['SkeletonFixtures'] });

    test('costs no style work while it runs', async ({ page, browserName }) => {
      test.skip(browserName !== 'chromium', 'the count of style recalculations comes from the DevTools protocol');
      await page.getByTestId('skeleton-card').scrollIntoViewIfNeeded();
      const running = await page.evaluate(() => document.getAnimations().filter(a => a.playState === 'running').length);
      expect(running, 'the pulse runs').toBeGreaterThan(0);
      const cdp = await page.context().newCDPSession(page);
      await cdp.send('Performance.enable');
      const recalcs = async () => (await cdp.send('Performance.getMetrics')).metrics.find(m => m.name === 'RecalcStyleCount')!.value;
      await page.waitForTimeout(300);
      const before = await recalcs();
      await page.waitForTimeout(1000);
      // a pulse of anything but opacity or a transform needs one for each frame; a few are other work on the page
      expect(await recalcs() - before).toBeLessThan(8);
    });
  });
});

test.describe('Skeleton box', () => {
  // the line of a Text of its size: 16 / 20 / 24 / 28 / 28px, where lg and xl are the same
  test('is one line of text tall at its size, from xs to xl', async ({ page }) => {
    const heights: number[] = [];
    for (const size of ['xs', 'sm', 'md', 'lg', 'xl']) {
      heights.push(Math.round((await box(page.getByTestId(`skeleton-box-${size}`))).height * 100) / 100);
    }
    expect(heights).toEqual([16, 20, 24, 28, 28]);
  });

  test('paints the fill with size-driven corners', async ({ page }) => {
    const md = page.getByTestId('skeleton-box-md');
    expect(isVisibleColor(await getBg(md))).toBe(true);
    const xs = await px(page.getByTestId('skeleton-box-xs'), 'border-top-left-radius');
    const xl = await px(page.getByTestId('skeleton-box-xl'), 'border-top-left-radius');
    expect(xs).toBeGreaterThan(0);
    expect(xl).toBeGreaterThan(xs);
  });

  test('takes its shape from the aspect and shape props', async ({ page }) => {
    const video = await box(page.getByTestId('skeleton-box-video'));
    expect(Math.abs(video.width / video.height - 16 / 9)).toBeLessThan(0.02);
    const circle = page.getByTestId('skeleton-box-circle');
    const rect = await box(circle);
    expect(Math.abs(rect.width - rect.height)).toBeLessThan(0.5);
    expect(await px(circle, 'border-top-left-radius')).toBeGreaterThanOrEqual(rect.width / 2);
  });
});

test.describe('fields with a placeholder, a prompt or a value under a skeleton', () => {
  // A skeleton draws a field as a bar, so no word of a value or a prompt may show on it.
  test.use({ sections: ['SkeletonFixtures', 'SkeletonPlaceholderFixtures'] });

  const PLACES = ['self', 'card', 'card.col', 'field'] as const;
  const PROMPTS = ['select', 'select.option', 'select.optgroup'];
  const PINNED = ['input', 'textarea', 'value.select', 'value.input'];

  type FieldRead = {
    id: string; kind: string; look: string; skeleton: boolean;
    x: number; y: number; w: number; h: number; borderX: number; borderY: number; radius: number;
    fill: number[]; fillAlpha: number; text: string;
  };

  /** In the cell's screenshot: its box, borders and corner, its fill, and the color its text is drawn in. */
  const readFields = (cell: Locator): Promise<FieldRead[]> => cell.evaluate((c) => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1;
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    const rgba = (color: string) => {
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = '#000';
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, 1, 1);
      return Array.from(ctx.getImageData(0, 0, 1, 1).data);
    };
    const origin = c.getBoundingClientRect();
    return Array.from(c.querySelectorAll<HTMLElement>('[data-testid^="skp-"]:is(input, textarea, select)')).map((el) => {
      const r = el.getBoundingClientRect();
      const s = getComputedStyle(el);
      const id = el.getAttribute('data-testid')!;
      const empty = (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) && el.value === '';
      const fill = rgba(s.backgroundColor);
      return {
        id, kind: id.split('-')[1], look: id.split('-').slice(2).join('-'),
        skeleton: el.matches('[data-skeleton], [data-skeleton] *'),
        x: r.left - origin.left, y: r.top - origin.top, w: r.width, h: r.height,
        borderX: parseFloat(s.borderLeftWidth), borderY: parseFloat(s.borderTopWidth),
        radius: parseFloat(s.borderTopLeftRadius),
        fill: fill.slice(0, 3), fillAlpha: fill[3],
        text: empty ? getComputedStyle(el, '::placeholder').color : s.color,
      };
    });
  });

  /** Pixels inside the bar that differ from its fill by more than 8 in a channel: glyphs or a chevron. */
  const inkOnBar = (img: Image, f: FieldRead) => {
    const inset = Math.max(f.radius, f.borderX) + 1;
    const [x0, x1] = [Math.ceil(f.x + inset), Math.floor(f.x + f.w - inset)];
    const [y0, y1] = [Math.ceil(f.y + f.borderY + 1), Math.floor(f.y + f.h - f.borderY - 1)];
    let ink = 0;
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (distance(pixel(img, x, y), f.fill) > 8) ink++;
    return ink;
  };

  /** Each field of the scheme in every place, with the ink on its bar. */
  const readScheme = async (page: Page, scheme: 'light' | 'dark') => {
    const all: Array<FieldRead & { place: string; ink: number }> = [];
    for (const place of PLACES) {
      const cell = page.getByTestId(`skp-cell-${scheme}-${place}`);
      await cell.scrollIntoViewIfNeeded();
      const img = decodePng(await cell.screenshot({ animations: 'disabled' }));
      for (const field of await readFields(cell)) all.push({ ...field, place, ink: inkOnBar(img, field) });
    }
    return all;
  };

  for (const scheme of ['light', 'dark'] as const) {
    test(`a Select showing its prompt draws no text over the bar, with the skeleton on it, on a Card, one Col deeper and on a Field (${scheme})`, async ({ page }) => {
      const fields = await readScheme(page, scheme);
      const prompts = fields.filter(f => PROMPTS.includes(f.kind));
      // 3 prompt shapes x 3 variants x 2 appearances x 4 places
      expect(prompts).toHaveLength(72);
      for (const f of prompts) {
        expect(f.skeleton, `${f.id} is under a skeleton`).toBe(true);
        expect(f.fillAlpha, `${f.id} paints an opaque bar`).toBe(255);
      }
      // What a reader sees: the bar and nothing on it.
      expect(prompts.filter(f => f.ink > 0).map(f => `${f.id}: ${f.ink} pixels of text on the bar`)).toEqual([]);
      // The prompt is drawn like the value of a Select in the same look: in no color at all.
      const valueText = new Map(fields.filter(f => f.kind === 'value.select').map(f => [f.look, f.text]));
      expect(prompts.filter(f => f.text !== valueText.get(f.look)).map(f => `${f.id}: ${f.text}, the value ${valueText.get(f.look)}`)).toEqual([]);
    });

    test(`an Input or Textarea placeholder and a value draw no text over the bar (${scheme})`, async ({ page }) => {
      const fields = (await readScheme(page, scheme)).filter(f => PINNED.includes(f.kind));
      // 4 kinds x 3 variants x 2 appearances x 4 places
      expect(fields).toHaveLength(96);
      for (const f of fields) {
        expect(f.skeleton, `${f.id} is under a skeleton`).toBe(true);
        expect(f.fillAlpha, `${f.id} paints an opaque bar`).toBe(255);
      }
      expect(fields.filter(f => f.text !== TRANSPARENT).map(f => `${f.id}: ${f.text}`)).toEqual([]);
      expect(fields.filter(f => f.ink > 0).map(f => `${f.id}: ${f.ink} pixels of text on the bar`)).toEqual([]);
    });
  }
});
