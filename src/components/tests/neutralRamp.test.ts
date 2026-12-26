/**
 * @jest-environment node
 */
import * as fs from 'fs';
import * as path from 'path';

// The grays come from one named ramp. A reader who wants the gray between two surfaces, or a
// designer who copies the palette, finds a step with a name, not one of thirty lightness values
// written once each. The ramp is the neutral steps 50 to 950, declared in tokens.css (so the
// stylesheet and tokens.json both carry it) with the values of the Tailwind palette, so a
// consumer's own `bg-neutral-500` keeps its color. A gray no step can give (a contrast floor between
// two steps) is a tuned step: a `--color-neutral-<name>` of its own, with a comment that says why,
// and only a few of them. Every other gray in tokens.css is a step: `var(--color-neutral-<step>)`
// or a literal with the lightness of one.

const root = path.resolve(__dirname, '../../..');
const tokensCss = fs.readFileSync(path.join(root, 'src/components/css/tokens.css'), 'utf-8').replace(/\r\n/g, '\n');
const paletteCss = fs.readFileSync(require.resolve('tailwindcss/theme.css'), 'utf-8');

const STEPS = ['50', '100', '200', '300', '400', '500', '600', '700', '800', '900', '950'];
const MAX_TUNED = 6;

/** Every `--name: value;` of the file, with the line it is on and the line above it. */
function allDeclarations(css: string) {
  const lines = css.split('\n');
  const out: { name: string; value: string; line: string; above: string; index: number }[] = [];
  lines.forEach((line, i) => {
    for (const m of line.matchAll(/--([a-z0-9-]+):\s*([^;]+);/g)) out.push({ name: m[1], value: m[2].trim(), line, above: lines[i - 1] ?? '', index: i + 1 });
  });
  return out;
}

const declared = allDeclarations(tokensCss);
const palette = new Map([...paletteCss.matchAll(/--([a-z0-9-]+):\s*([^;]+);/g)].map(m => [m[1], m[2].trim()]));

/** OKLCH lightness (0..1) and chroma of an `oklch(...)` literal, or null. */
function oklch(value: string): { l: number; c: number; alpha: number } | null {
  const m = value.match(/^oklch\(\s*([\d.]+)(%?)\s+([\d.]+|none)\s+([\d.]+|none)\s*(?:\/\s*([\d.]+)(%?))?\s*\)$/);
  if (!m) return null;
  const l = Number(m[1]) / (m[2] ? 100 : 1);
  const c = m[3] === 'none' ? 0 : Number(m[3]);
  const alpha = m[5] === undefined ? 1 : Number(m[5]) / (m[6] ? 100 : 1);
  return { l, c, alpha };
}

const ramp = declared.filter(d => /^color-neutral-/.test(d.name));
const rampName = (d: { name: string }) => d.name.slice('color-neutral-'.length);
const standard = ramp.filter(d => STEPS.includes(rampName(d)));
const tuned = ramp.filter(d => !STEPS.includes(rampName(d)));
const rampLightness = () => ramp.map(d => oklch(d.value)?.l).filter((l): l is number => l !== undefined);

describe('the neutral ramp', () => {
  it('declares the eleven neutral steps 50 to 950 in tokens.css', () => {
    expect(STEPS.filter(step => !standard.some(d => rampName(d) === step)).map(s => `--color-neutral-${s}`)).toEqual([]);
  });

  it('gives each step the value of the Tailwind palette, so a consumer\'s own neutral utilities keep their color', () => {
    expect(standard.length).toBe(STEPS.length);
    const problems = standard.filter(d => d.value !== palette.get(d.name)).map(d => `--${d.name}: ${d.value} (palette: ${palette.get(d.name)})`);
    expect(problems).toEqual([]);
  });

  it('runs from light to dark, gray all the way', () => {
    expect(standard.length).toBe(STEPS.length);
    const values = STEPS.map(step => oklch(standard.find(d => rampName(d) === step)!.value));
    expect(values.every(v => v && v.c < 0.002 && v.alpha === 1)).toBe(true);
    for (let i = 1; i < values.length; i++) expect(values[i]!.l).toBeLessThan(values[i - 1]!.l);
  });

  it(`keeps tuned steps to a few (at most ${MAX_TUNED}), each a gray with a comment that says why`, () => {
    expect(tuned.length).toBeLessThanOrEqual(MAX_TUNED);
    const problems = tuned.flatMap(d => {
      const v = oklch(d.value);
      const out: string[] = [];
      if (!v || v.c >= 0.002 || v.alpha !== 1) out.push(`--${d.name} is not an opaque gray: ${d.value}`);
      if (!/\/\*/.test(d.line) && !/\*\/\s*$/.test(d.above)) out.push(`--${d.name} (line ${d.index}) has no comment saying why no step gives it`);
      return out;
    });
    expect(problems).toEqual([]);
  });

  it('gives every gray of tokens.css as a step of the ramp, not a lightness of its own', () => {
    // An opaque achromatic oklch() in any --color-* value, the sides of a light-dark() pair and the
    // colors inside a color-mix() included. White and black are no steps of a ramp and stay as they are.
    expect(rampLightness().length).toBeGreaterThanOrEqual(STEPS.length);
    const steps = rampLightness();
    const problems = declared
      .filter(d => d.name.startsWith('color-') && !d.name.startsWith('color-neutral-'))
      .flatMap(d => [...d.value.matchAll(/oklch\([^()]*\)/g)].flatMap(m => {
        const v = oklch(m[0]);
        if (!v || v.c >= 0.002 || v.alpha < 1 || v.l >= 0.999 || v.l <= 0.001) return [];
        return steps.some(l => Math.abs(l - v.l) < 0.0005) ? [] : [`--${d.name} (line ${d.index}): ${m[0]}`];
      }));
    expect(problems).toEqual([]);
  });

  it('names only steps that exist when it reads one with var()', () => {
    const names = new Set(ramp.map(d => d.name));
    const problems = declared.flatMap(d => [...d.value.matchAll(/var\(--(color-neutral-[a-z0-9-]+)\)/g)]
      .filter(m => !names.has(m[1])).map(m => `--${d.name} (line ${d.index}) reads --${m[1]}, which tokens.css does not declare`));
    expect(problems).toEqual([]);
  });
});
