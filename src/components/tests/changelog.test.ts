/**
 * @jest-environment node
 */
import * as fs from 'fs';
import * as path from 'path';

// CHANGELOG.md is a page people read (vaneui.com/docs/reference/changelog), so its notes stay short
// and in plain words. The rules are in CONTRIBUTING.md under "Release Notes"; the measurements and
// the reasoning behind a change belong in its pull request.

const changelog = fs.readFileSync(path.resolve(__dirname, '../../../CHANGELOG.md'), 'utf-8').replace(/\r\n/g, '\n');

const GROUPS = ['Added', 'Changed', 'Deprecated', 'Removed', 'Fixed', 'Security', 'Upgrading'];
const MAX_NOTE = 200;
const MAX_SUMMARY = 320;
const MAX_WORDS = 280;

interface Section {
  version: string;
  /** The lines under the heading, without fenced code */
  lines: string[];
}

function sectionsOf(source: string): Section[] {
  const sections: Section[] = [];
  let fenced = false;
  for (const line of source.split('\n')) {
    if (/^\s*```/.test(line)) {
      fenced = !fenced;
      continue;
    }
    if (fenced) continue;
    const heading = line.match(/^## (.*)$/);
    if (heading) sections.push({ version: heading[1], lines: [] });
    else sections[sections.length - 1]?.lines.push(line);
  }
  return sections;
}

/** The text a reader sees: a link is its label */
const rendered = (text: string) => text.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1');

/** Paragraphs and bullets, each joined to one line */
function blocksOf({ lines }: Section): string[] {
  const blocks: string[] = [];
  let open = false;
  for (const line of lines) {
    if (!line.trim() || /^### /.test(line) || /^`\d{4}-\d{2}-\d{2}`$/.test(line)) open = false;
    else if (/^\s*[-*] /.test(line) || !open) {
      blocks.push(line.trimEnd());
      open = true;
    } else blocks[blocks.length - 1] += ` ${line.trim()}`;
  }
  return blocks.map(rendered);
}

/** A block without its bullet */
const textOf = (block: string) => block.replace(/^\s*[-*] /, '');

const wordsOf = (blocks: string[]) => blocks.map(textOf).join(' ').split(/\s+/).length;

/** The steps of an upgrade take the room they need */
function withoutUpgrading(lines: string[]): string[] {
  let upgrading = false;
  return lines.filter(line => {
    if (/^### /.test(line)) upgrading = line === '### Upgrading';
    return !upgrading;
  });
}

const sections = sectionsOf(changelog);
const releases = sections.filter(s => s.version !== 'Unreleased');

/** What a reader can't use: measurements, color values, the story of the old behavior, typographic noise */
const UNREADABLE: Array<[string, RegExp]> = [
  // 1:1 is the shape of a square
  ['a contrast ratio', /(?:\d\d|\.\d|(?<![\d.])[2-9]):1\b/],
  ['a color value', /\b(?:rgb|rgba|hsl|oklch|oklab|color-mix)\(|#(?:[0-9a-f]{6}|[0-9a-f]{8}|(?=\d*[a-f])[0-9a-f]{3,4})\b/i],
  // The three breakpoints are fine, the five sizes of a component are not
  ['a list of values', /\d(?:px|rem)? \/ [\d.]+(?:px|rem)? \/ \d|\d(?:px|rem)?(?:(?:,? and |, )[\d.]+(?:px|rem)?){3}/],
  ['the old behavior told as a story', /\bBefore, /],
  ['bold text', /\*\*/],
  ['an em or en dash', /[\u2013\u2014]/],
];

const unreadable = (text: string) => UNREADABLE.filter(([, pattern]) => pattern.test(text)).map(([what]) => what);

test.each([
  ['text reaches 4.5:1 on a filled card', 'a contrast ratio'],
  ['the line is 3:1 on the page', 'a contrast ratio'],
  ['white on black is 21:1', 'a contrast ratio'],
  ['the ring is rgb(37, 99, 235)', 'a color value'],
  ['the fill was #3b82f6', 'a color value'],
  ['the line was #eee', 'a color value'],
  ['padding is 8 / 12 / 16px', 'a list of values'],
  ['heights are 24, 32, 36, 40 and 48px', 'a list of values'],
  ['Before, the list closed', 'the old behavior told as a story'],
])('the check catches: %s', (text, what) => {
  expect(unreadable(text)).toContain(what);
});

test.each([
  '`aspectSquare` keeps a 1:1 shape',
  'thanks to the report in #123',
  'an element only on screens narrower than 768, 1024 or 1280px',
  'the default `Avatar` grows from 32px to 36px',
])('the check allows: %s', text => {
  expect(unreadable(text)).toEqual([]);
});

test('the check reads the whole file', () => {
  expect(sections[0].version).toBe('Unreleased');
  expect(releases.length).toBeGreaterThan(45);
  expect(releases[releases.length - 1].version).toBe('1.0.0');
});

test('releases are plain version headings, newest first, each with its date on the next line', () => {
  const order = releases.map(r => {
    expect(r.version).toMatch(/^\d+\.\d+\.\d+$/);
    expect(r.lines.find(line => line.trim())).toMatch(/^`\d{4}-\d{2}-\d{2}`$/);
    return r.version.split('.').reduce((sum, part) => sum * 1000 + Number(part), 0);
  });
  expect(order).toEqual([...new Set(order)].sort((a, b) => b - a));
});

describe.each(sections.map(s => [s.version, s] as const))('%s', (_version, section) => {
  const blocks = blocksOf(section);

  test('groups its notes under the known headings', () => {
    const groups = section.lines.flatMap(line => line.match(/^### (.*)$/)?.[1] ?? []);
    expect(groups.filter(group => !GROUPS.includes(group))).toEqual([]);
  });

  test('is short', () => {
    const tooLong = blocks.filter(b => textOf(b).length > (b.startsWith('- ') ? MAX_NOTE : MAX_SUMMARY));
    expect(tooLong).toEqual([]);
    // One level of bullets: a note that needs a list of its own is several notes
    expect(blocks.filter(b => /^\s+[-*] /.test(b))).toEqual([]);
    expect(wordsOf(blocksOf({ ...section, lines: withoutUpgrading(section.lines) }))).toBeLessThanOrEqual(MAX_WORDS);
  });

  test('is in plain words', () => {
    const found = blocks.flatMap(b => unreadable(b).map(what => `${what}: ${b}`));
    expect(found).toEqual([]);
  });
});
