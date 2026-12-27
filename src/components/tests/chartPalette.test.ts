/**
 * @jest-environment node
 */
import * as fs from 'fs';
import * as path from 'path';
import { contrast, distance, type Deficiency, type Rgba } from '../../../e2e/color-vision';

// The chart palette (`--vane-chart-1` to `8` in tokens.css, which `--color-chart-1` to `8` read, a
// copy of the series of @vaneui/charts) colors marks a reader tells apart and reads against the
// card: a line, a bar, a dot or a legend key is a graphic object, so each series needs 3:1 against
// what it is drawn on (WCAG 1.4.11), in the light scheme on the white card and in the dark scheme on
// the raised surface a Card paints (--color-bg-raised). Next to each other in the order the series
// take them, two slots stay apart for a reader with a red-green deficiency.

const tokensCss = fs.readFileSync(path.resolve(__dirname, '../css/tokens.css'), 'utf8').replace(/\r\n/g, '\n');
const SLOTS = [1, 2, 3, 4, 5, 6, 7, 8];
type Scheme = 'light' | 'dark';

/** sRGB bytes of a CSS color tokens.css writes (#rgb, #rrggbb, oklch() with % or 0..1 lightness). */
function toRgba(css: string): Rgba {
  const hex = css.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (hex) {
    const h = hex[1].length === 3 ? hex[1].split('').map(c => c + c).join('') : hex[1];
    return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)).concat(255);
  }
  const m = css.match(/^oklch\(\s*([\d.]+)(%?)\s+([\d.]+)\s+([\d.]+|none)\s*\)$/);
  if (!m) throw new Error(`unsupported color ${css}`);
  const L = Number(m[1]) / (m[2] ? 100 : 1);
  const C = Number(m[3]);
  const H = m[4] === 'none' ? 0 : (Number(m[4]) * Math.PI) / 180;
  const a = C * Math.cos(H);
  const b = C * Math.sin(H);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const mm = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const lin = [
    4.0767416621 * l - 3.3077115913 * mm + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * mm - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * mm + 1.707614701 * s,
  ];
  return lin.map(v => {
    const c = Math.min(1, Math.max(0, v));
    return Math.round((c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055) * 255);
  }).concat(255);
}

/** A custom property's value in a scheme: the light side in the first @theme block, the dark side
 *  in the scheme pair (`light-dark(light, dark)`) or else in the dark rule that sets it alone (the
 *  raised surface), with var() followed. */
function valueOf(name: string, scheme: Scheme, depth = 0): string {
  const theme = tokensCss.slice(tokensCss.indexOf('@theme {'), tokensCss.indexOf('\n}\n'));
  const pair = tokensCss.match(new RegExp(`^\\s*${name}:\\s*light-dark\\((.+),\\s*(.+)\\);`, 'm'));
  const plain = theme.match(new RegExp(`^\\s*${name}:\\s*([^;]+);`, 'm'));
  const darkAlone = [...tokensCss.slice(tokensCss.indexOf('\n}\n')).matchAll(new RegExp(`^\\s*${name}:\\s*([^;]+);`, 'gm'))]
    .map(m => m[1].trim()).find(v => v !== 'initial' && !v.startsWith('light-dark('));
  let value = scheme === 'dark' ? (pair ? pair[2] : darkAlone ?? plain?.[1]) : plain?.[1];
  if (value === undefined) throw new Error(`${name} has no ${scheme} value in tokens.css`);
  value = value.trim();
  const ref = value.match(/^var\((--[\w-]+)\)$/);
  return ref && depth < 8 ? valueOf(ref[1], scheme, depth + 1) : value;
}

const chart = (n: number, scheme: Scheme) => toRgba(valueOf(`--vane-chart-${n}`, scheme));
const CARD: Record<Scheme, Rgba> = {
  light: toRgba('#ffffff'),
  // the raised surface a primary Card paints in the dark scheme
  dark: toRgba(valueOf('--color-bg-raised', 'dark')),
};

describe('the chart palette', () => {
  it('has a light and a dark side for every slot, and the light side of the pair is the @theme value', () => {
    const problems = SLOTS.flatMap(n => {
      const pair = tokensCss.match(new RegExp(`^\\s*--vane-chart-${n}:\\s*light-dark\\((.+),\\s*(.+)\\);`, 'm'));
      if (!pair) return [`--vane-chart-${n} has no light-dark() pair`];
      const theme = toRgba(valueOf(`--vane-chart-${n}`, 'light'));
      return toRgba(pair[1].trim()).join() === theme.join() ? [] : [`--vane-chart-${n}: the pair's light side ${pair[1]} is not the @theme value`];
    });
    expect(problems).toEqual([]);
  });

  it.each(['light', 'dark'] as const)('reaches 3:1 against the card in the %s scheme, every slot', (scheme) => {
    const ratios = SLOTS.map(n => ({ slot: n, color: valueOf(`--vane-chart-${n}`, scheme), ratio: Math.round(contrast(chart(n, scheme), CARD[scheme]) * 100) / 100 }));
    expect(ratios.filter(r => r.ratio < 3)).toEqual([]);
  });

  it('keeps the dark slots 2 and 4 (an orange and an amber, which sit two series apart) apart for a reader with deuteranopia (OKLab distance at least 5)', () => {
    const d = Math.round(distance(chart(2, 'dark'), chart(4, 'dark'), 'deutan') * 100) / 100;
    expect({ slots: '2 and 4', deutan: d, apart: d >= 5 }).toEqual({ slots: '2 and 4', deutan: d, apart: true });
  });

  // the order the series take the colors in: neighbours are the pairs a reader compares most
  it.each(['light', 'dark'] as const)('keeps each slot apart from the next one for every reader in the %s scheme (OKLab distance at least 5)', (scheme) => {
    const DEFICIENCIES: Deficiency[] = ['none', 'protan', 'deutan'];
    const close = SLOTS.slice(0, -1).flatMap(n => DEFICIENCIES
      .map(def => ({ slots: `${n} and ${n + 1}`, deficiency: def, distance: Math.round(distance(chart(n, scheme), chart(n + 1, scheme), def) * 100) / 100 }))
      .filter(x => x.distance < 5));
    expect(close).toEqual([]);
  });
});
