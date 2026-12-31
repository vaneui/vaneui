import { spawnSync } from 'node:child_process';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Browser } from '@playwright/test';
import { indexSelectors } from '../scripts/indexSelectorsTransform';
import { dice, filedUnder, forPage, parseList, selectorsIn, treesFor, type OnPage, type Placed } from '../src/components/tests/utils/selectorMeaning';
import { test, expect, type Page } from './base';

// The served stylesheet against the one Tailwind wrote, before the step that lets the browser find rules sooner.

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const fromRoot = (file: string) => path.join(ROOT, file);
const isTailwind = (harnessPage: string) => harnessPage.includes('tailwind');

test.skip(({ browserName }) => browserName !== 'chromium', 'the served stylesheet is the same one, and the trace is a Chromium one');

function compile(input: string, output: string, ...flags: string[]): string {
  const cli = fromRoot('node_modules/@tailwindcss/cli/dist/index.mjs');
  const { status, stderr } = spawnSync(process.execPath, [cli, '-i', input, '-o', output, ...flags], { cwd: ROOT, encoding: 'utf8' });
  expect(status, stderr).toBe(0);
  return fs.readFileSync(output, 'utf8');
}

/** The library's stylesheet, or the one of an app with its own Tailwind, compiled without the step. */
const compiled = new Map<boolean, string>();
function withoutStep(tailwind: boolean): string {
  if (compiled.has(tailwind)) return compiled.get(tailwind)!;
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'index-selectors-'));
  try {
    const file = (name: string) => path.join(folder, name);
    if (!tailwind) compiled.set(false, compile(fromRoot('src/components/index.css'), file('ui.css'), '--minify'));
    else {
      compile(fromRoot('src/components/css/vars.css'), file('vars.css'), '--minify');
      const places: Record<string, string> = {
        tailwindcss: fromRoot('node_modules/tailwindcss/index.css'), '../../dist/vars.css': file('vars.css'),
        '../../dist/tokens.css': fromRoot('dist/tokens.css'), '../../src': fromRoot('src'),
      };
      const consumer = fs.readFileSync(fromRoot('e2e/fixtures/tailwind-consumer.css'), 'utf8');
      fs.writeFileSync(file('app.css'), consumer.replace(/"([^"]+)"/g, (_, from: string) => JSON.stringify(places[from])));
      compiled.set(true, compile(file('app.css'), file('app.out.css')));
    }
  } finally {
    fs.rmSync(folder, { recursive: true, force: true });
  }
  return compiled.get(tailwind)!;
}

/** The text of the page's stylesheet as served, and as it was before the step. */
async function sheetsOf(page: Page, harnessPage: string): Promise<{ before: string; served: string }> {
  const html = await (await page.request.get(harnessPage)).text();
  const served = await (await page.request.get(html.match(/<link rel="stylesheet"[^>]*href="([^"]+)"/)![1])).text();
  const raw = withoutStep(isTailwind(harnessPage)).trim();
  if (isTailwind(harnessPage)) return { before: raw, served: served.trim() };
  const built = fs.readFileSync(fromRoot('dist/ui.css'), 'utf8').trim();
  expect(served.split(built), 'the page serves dist/ui.css').toHaveLength(2);
  return { before: served.split(built).join(raw), served };
}

type Sheets = Awaited<ReturnType<typeof sheetsOf>>;

/** The selectors of each rule the step wrote out: as Tailwind wrote them, and as served. */
function writtenOut({ before, served }: Sheets): [before: string, served: string][] {
  const [then, now] = [before, served].map(selectorsIn);
  expect(now).toHaveLength(then.length);
  const changed = then.map((selectors, i): [string, string] => [selectors, now[i]]).filter(([was, is]) => was !== is);
  expect(changed.length, 'rules the served stylesheet finds sooner than the one Tailwind wrote').toBeGreaterThan(100);
  return [...new Map(changed.map(pair => [pair.join(), pair])).values()];
}

/** Opens the page with the earlier sheet beside the served one. Only the served one applies until a test switches. */
async function openWithBoth(page: Page, url: string, before: string): Promise<void> {
  await page.goto(url);
  await page.waitForSelector('[data-testid]');
  await page.evaluate(async css => {
    await document.fonts.ready;
    const link = document.querySelector<HTMLLinkElement>('link[rel="stylesheet"]')!;
    const earlier = Object.assign(document.createElement('style'), { id: 'before', textContent: css });
    link.after(earlier);
    earlier.sheet!.disabled = true;
    // a transition would show the value of the other sheet for a while
    const still = '*, ::before, ::after, ::placeholder { transition-duration: 0s !important; transition-delay: 0s !important; }';
    document.head.append(Object.assign(document.createElement('style'), { textContent: still }));
  }, before);
}

type Painted = { read: number; rules: [before: number, served: number]; differences: string[] };

/** Reads each property a rule sets on every element and the parts it draws, under one sheet and then under the other. */
function comparePaint(): Painted {
  const [served, before] = [document.querySelector<HTMLLinkElement>('link[rel="stylesheet"]')!, document.querySelector<HTMLStyleElement>('#before')!]
    .map(owner => owner.sheet!);
  const elements = [...document.querySelectorAll('body, body *')];
  const declaredIn = (list: CSSRuleList): string[] => [...list].flatMap(rule => [
    ...('style' in rule ? [...(rule.style as CSSStyleDeclaration)].filter(name => name && !name.startsWith('--')) : []),
    ...('cssRules' in rule ? declaredIn(rule.cssRules as CSSRuleList) : []),
  ]);
  const names = [...new Set([before, served].flatMap(sheet => declaredIn(sheet.cssRules)))].sort();
  const partsOf = (el: Element) => ['', '::before', '::after', ...(el.matches('input, textarea') ? ['::placeholder'] : [])];
  const read = () => elements.map(el => partsOf(el).map(part => {
    const style = getComputedStyle(el, part || undefined);
    if (/^::(before|after)$/.test(part) && /^(none|normal)$/.test(style.content)) return '';
    return names.map(name => style.getPropertyValue(name)).join('\n');
  }));
  const rulesIn = (list: CSSRuleList): number =>
    [...list].reduce((sum, rule) => sum + 1 + ('cssRules' in rule ? rulesIn(rule.cssRules as CSSRuleList) : 0), 0);

  const now = read();
  [served.disabled, before.disabled] = [true, false];
  const then = read();
  [served.disabled, before.disabled] = [false, true];

  const differences: string[] = [];
  elements.forEach((el, i) => partsOf(el).forEach((part, k) => {
    if (then[i][k] === now[i][k]) return;
    const [was, is] = [then[i][k], now[i][k]].map(text => text.split('\n'));
    const at = names.findIndex((_, n) => was[n] !== is[n]);
    const change = was.length === is.length ? `${names[at]} was ${was[at]}, is ${is[at]}` : `is ${is.length > 1 ? 'drawn' : 'not drawn'} now`;
    differences.push(`<${el.tagName.toLowerCase()} class="${(el.getAttribute('class') ?? '').slice(0, 60)}">${part} ${change}`);
  }));
  return { read: elements.length, rules: [rulesIn(before.cssRules), rulesIn(served.cssRules)], differences };
}

test.describe('the served stylesheet paints what the one before the step painted', () => {
  test.use({ sections: ['CatalogueFixtures', 'SkeletonFixtures'] });

  const PAGES: Record<string, (page: Page) => Promise<void>> = {
    'on a light page': async () => {},
    'on a dark page': page => page.evaluate(() => { document.documentElement.dataset.theme = 'dark'; }),
    'in forced colors': page => page.emulateMedia({ forcedColors: 'active' }),
    'in print': page => page.emulateMedia({ media: 'print' }),
    'with more contrast': page => page.emulateMedia({ contrast: 'more' }),
  };

  for (const [name, prepare] of Object.entries(PAGES)) {
    test(name, async ({ page, testPage, harnessPage }) => {
      const sheets = await sheetsOf(page, harnessPage);
      writtenOut(sheets);
      await openWithBoth(page, `${testPage}&catalogue=forced`, sheets.before);
      await prepare(page);
      const { read, rules, differences } = await page.evaluate(comparePaint);
      expect(read).toBeGreaterThan(1000);
      expect(rules[1]).toBe(rules[0]);
      expect(differences.slice(0, 5)).toEqual([]);
    });
  }

  test('and the comparison sees one changed declaration, weight or alternative', async ({ page, testPage, harnessPage }) => {
    const { before } = await sheetsOf(page, harnessPage);
    const SAME = ':is(.vane-badge, .vane-chip)::before { content: "a"; color: rgb(1, 2, 3) } '
      + '.vane-badge.vane-badge::before { color: rgb(4, 5, 6) } .vane-input.vane-input::placeholder { color: rgb(7, 8, 9) }';
    const CHANGES = {
      'nothing': SAME,
      'a declaration': SAME.replace('4, 5, 6', '4, 5, 7'),
      'a placeholder': SAME.replace('7, 8, 9', '7, 8, 8'),
      'a weight': SAME.replace('.vane-badge.vane-badge', ':where(.vane-badge)'),
      'an alternative': SAME.replace(', .vane-chip', ''),
    };
    const seen: Record<string, boolean> = {};
    for (const [name, css] of Object.entries(CHANGES)) {
      await openWithBoth(page, testPage, `${before}\n${css}`);
      await page.evaluate(({ was, extra }) => {
        const link = document.querySelector('link[rel="stylesheet"]')!;
        const now = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: URL.createObjectURL(new Blob([was + extra], { type: 'text/css' })) });
        link.replaceWith(now);
        return new Promise(resolve => { now.onload = resolve; });
      }, { was: before, extra: `\n${SAME}` });
      seen[name] = (await page.evaluate(comparePaint)).differences.length > 0;
    }
    expect(seen).toEqual({ 'nothing': false, 'a declaration': true, 'a placeholder': true, 'a weight': true, 'an alternative': true });
  });
});

type Pair = { rule: string; before: OnPage[]; served: OnPage[]; trees: Placed[] };

/** A rule before and after the step, with elements it matches and elements it nearly matches, each in states of their own. */
function pairOf(rule: string, before: string, served: string): Pair {
  const page = forPage();
  const write = (list: string) => parseList(list).map(page.selector);
  const trees = Array.from(treesFor(parseList(before), dice()), page.tree).filter((_, i) => i % 2 === 0);
  return { rule, before: write(before), served: write(served), trees };
}

/** Finds the elements of each rule with both its lists, and the heaviest weight each has there. */
function compareMatches(pairs: Pair[]): { unread: string[]; differences: string[] } {
  const add = ({ tag, classes, attributes, children }: Placed, parent: Element) => {
    const el = parent.appendChild(document.createElement(tag));
    el.classList.add(...classes);
    for (const name of attributes) el.setAttribute(name, '');
    children.forEach(child => add(child, el));
  };
  const read = (list: OnPage[], page: Element) => {
    const heaviest = new Map<Element, Record<string, number>>();
    for (const { part, selector, weight: [ids, classes, types] } of list) {
      for (const el of page.querySelectorAll(selector)) {
        const parts = heaviest.get(el) ?? {};
        parts[part] = Math.max(ids * 1e6 + classes * 1e3 + types, parts[part] ?? 0);
        heaviest.set(el, parts);
      }
    }
    return heaviest;
  };
  const [unread, differences]: string[][] = [[], []];
  for (const { rule, before, served, trees } of pairs) {
    const page = document.createElement('div');
    for (const tree of trees) add(tree, page.appendChild(document.createElement('div')));
    const [was, is] = [read(before, page), read(served, page)];
    if (!was.size) unread.push(rule);
    const isSame = ([el, parts]: [Element, Record<string, number>]) =>
      [...Object.keys(parts), ...Object.keys(is.get(el) ?? {})].every(part => parts[part] === is.get(el)?.[part]);
    if (was.size !== is.size || ![...was].every(isSame)) differences.push(rule);
  }
  return { unread, differences };
}

test.describe('each rule reaches the elements it reached before, with the same weight', () => {
  test('hovered, focused, pressed, invalid and in every other state', async ({ page, harnessPage }) => {
    const pairs = writtenOut(await sheetsOf(page, harnessPage)).map(([before, served]) => pairOf(before, before, served));
    expect(await page.evaluate(compareMatches, pairs)).toEqual({ unread: [], differences: [] });
  });

  test('in a scope, also with an ancestor outside it', async ({ page }) => {
    const inScope = (selector: string) => `@scope (.s) { ${selector} { order: 1 } }`;
    const reachedBy = async (css: string) => {
      await page.setContent(`<style>${css}</style>
        <div class="p">
          <i class="a" title="outside the scope"></i>
          <div class="s"><i class="a" title="ancestor outside"></i><div class="p"><i class="b" title="ancestor inside"></i></div></div>
        </div>
        <div class="s p"><i class="b" title="ancestor is the root"></i></div>
        <div class="s"><i class="a" title="no ancestor"></i></div>`);
      return page.evaluate(() => [...document.querySelectorAll('i')].filter(el => getComputedStyle(el).order === '1').map(el => el.title));
    };
    const before = inScope(':is(.a, .b):is(.p *)');
    const after = indexSelectors(before);
    expect(after).not.toBe(before);
    expect(await reachedBy(before)).toEqual(['ancestor outside', 'ancestor inside', 'ancestor is the root']);
    expect(await reachedBy(after)).toEqual(await reachedBy(before));
    expect(await reachedBy(inScope('.p .a, .p .b')), 'with the ancestor in front').toEqual(['ancestor inside']);
  });

  test('and the comparison sees a lost state, weight or alternative', async ({ page }) => {
    const CHANGES: [string, string][] = [
      [':is(.a, .b):hover', '.a:hover, .b:hover'],
      [':is(.a, .b):hover', '.a:hover, .b'],
      [':is(.a, .b):hover', '.a:hover'],
      [':is(.a, #b):hover', '.a:hover, #b:hover'],
      [':is(.a, .b)::before', '.a::before, .b::after'],
      ['.a:is(:focus-visible, .b) > i', '.a:is(:focus, .b) > i'],
    ];
    const pairs = CHANGES.map(([before, served]) => pairOf(`${before} -> ${served}`, before, served));
    const { differences } = await page.evaluate(compareMatches, pairs);
    expect(differences).toEqual(pairs.slice(1).map(({ rule }) => rule));
  });
});

test.describe('the browser tries few rules on every element', () => {
  test.use({ sections: ['ContrastFixtures'] });

  test('because nearly every selector names what it is for', async ({ page, harnessPage }) => {
    const { served } = await sheetsOf(page, harnessPage);
    const everywhere = selectorsIn(served).flatMap(parseList).filter(selector => filedUnder(selector) === 'everything').map(String);
    expect(everywhere.length, everywhere.join('\n')).toBeLessThanOrEqual(isTailwind(harnessPage) ? 160 : 130);
  });

  type Restyle = { elements: number; tries: number };

  /** Styles the whole page again and counts the rules the browser tried, from its own trace. */
  async function restyle(browser: Browser, page: Page): Promise<Restyle> {
    await browser.startTracing(page, { categories: ['devtools.timeline', 'disabled-by-default-blink.debug'] });
    await page.evaluate(() => {
      const root = document.documentElement;
      root.style.display = 'none';
      document.body.getBoundingClientRect();
      root.style.display = '';
      document.body.getBoundingClientRect();
    });
    const { traceEvents } = JSON.parse((await browser.stopTracing()).toString()) as {
      traceEvents: { name: string; ph: string; args: { elementCount?: number; selector_stats?: { selector_timings: { match_attempts: number }[] } } }[];
    };
    const sum = (numbers: number[]) => numbers.reduce((total, number) => total + number, 0);
    return {
      elements: sum(traceEvents.filter(({ name, ph }) => name === 'UpdateLayoutTree' && ph === 'X').map(({ args }) => args.elementCount ?? 0)),
      tries: sum(traceEvents.filter(({ name }) => name === 'SelectorStats')
        .flatMap(({ args }) => args.selector_stats?.selector_timings ?? []).map(timing => timing.match_attempts)),
    };
  }

  test('and tries far fewer than before the step', async ({ browser, page, testPage, harnessPage }) => {
    const { before } = await sheetsOf(page, harnessPage);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await openWithBoth(page, testPage, before);
    const now = await restyle(browser, page);
    await page.evaluate(() => {
      const link = document.querySelector<HTMLLinkElement>('link[rel="stylesheet"]')!;
      [link.sheet!.disabled, document.querySelector<HTMLStyleElement>('#before')!.sheet!.disabled] = [true, false];
      document.body.getBoundingClientRect();
    });
    const then = await restyle(browser, page);
    expect(now.elements).toBeGreaterThan(1000);
    expect(now.elements).toBe(then.elements);
    expect(now.tries / then.tries).toBeLessThan(0.7);
  });
});
