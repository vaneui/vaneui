import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

/**
 * Writes `@vaneui/ui/tokens.json`: the tokens of src/components/css/tokens.css in the Design Tokens
 * Community Group format (2025.10), for tools that read tokens rather than CSS (design tools, native
 * apps, a docs page). `npm run build` runs it into dist/tokens.json, after dist is emptied, so the
 * file never drifts from the stylesheet.
 *
 *   tsx scripts/generateDesignTokens.ts <output.json>
 *
 * Groups (the CSS name without its group prefix):
 *   --color-<name>      light.color.<name> and dark.color.<name>
 *   --shadow-<name>     light.shadow.<name> and dark.shadow.<name> (the alphas differ per scheme)
 *   --transition-<name> transition.<name>
 *   --breakpoint-<name> breakpoint.<name>
 *
 * A scheme color takes the value tokens.css gives it in that scheme: the light side is the @theme
 * value, the dark side comes from the data-theme="dark" rule or the dark side of the light-dark()
 * pairs. A token that is var() of another token of its group is an alias ("{light.color.bg-primary}");
 * var() of a Tailwind palette color is that color's value, and var() of an internal variable
 * (`--vane-chart-*`) is that variable's value in the scheme. The seed variables (`--vane-seed-*`) are
 * not tokens, so a seeded role color is written as its unseeded fallback. The transition group holds
 * the motion set: the duration and curve the components read (`--transition-duration` and
 * `--transition-timing`, in the first @theme block, where they were before the set existed) and the
 * motion page tokens (the `@theme default reference` block). A transition value of @theme that no
 * rule reads and that is no page token is not part of it.
 *
 * A value this script cannot read fails the build, so a new token form is never written wrong.
 */

const require = createRequire(import.meta.url);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const output = process.argv[2];
if (!output) {
  console.error("usage: tsx scripts/generateDesignTokens.ts <output.json>");
  process.exit(1);
}

type Scheme = "light" | "dark";
const SCHEMES: Scheme[] = ["light", "dark"];

type Json = null | boolean | number | string | Json[] | { [key: string]: Json };
type Group = { [key: string]: Json };

// ── tokens.css ────────────────────────────────────────────────────────────────────────────────
const tokensCss = fs.readFileSync(path.join(root, "src/components/css/tokens.css"), "utf8").replace(/\r\n/g, "\n");
const paletteCss = fs.readFileSync(require.resolve("tailwindcss/theme.css"), "utf8");

function declarations(block: string): Map<string, string> {
  return new Map([...block.matchAll(/^\s*--([a-z0-9-]+):\s*([^;]+);/gm)].map(m => [m[1], m[2].trim()]));
}

/** Every `@theme` block of the file, in order, with its options (`default reference`). */
function themeBlocks(css: string): { options: string[]; body: string }[] {
  const blocks: { options: string[]; body: string }[] = [];
  for (const m of css.matchAll(/^@theme\b([^{]*)\{/gm)) {
    const start = m.index! + m[0].length;
    const end = css.indexOf("\n}\n", start);
    if (end === -1) throw new Error("tokens.css: unclosed @theme block");
    blocks.push({ options: m[1].trim().split(/\s+/).filter(Boolean), body: css.slice(start, end) });
  }
  if (blocks.length === 0) throw new Error("tokens.css: no @theme block");
  return blocks;
}

const theme = new Map<string, string>();
// The page tokens (role colors, chart palette, elevation, motion): the `@theme default reference`
// block, which only names them for a Tailwind build. Their values are the PAGE TOKENS rules.
const pageTokens = new Map<string, string>();
for (const block of themeBlocks(tokensCss)) {
  const page = block.options.includes("reference");
  for (const [name, value] of declarations(block.body)) {
    theme.set(name, value);
    if (page) pageTokens.set(name, value);
  }
}
if (pageTokens.size === 0) throw new Error("tokens.css: no `@theme default reference` block of page tokens");
// When Tailwind 4.1 drops a theme variable nothing reads and its value holds color-mix() over a
// var(), it deletes the last declaration of the block instead (it took --fs-unit-lg and -xl).
for (const [name, value] of theme) {
  if (/color-mix\(/.test(value) && /var\(/.test(value)) throw new Error(`tokens.css: --${name} holds color-mix() over a var() in @theme; declare that value in a plain rule`);
}

// the top-level plain rules (not the ones inside @media or @supports, which are indented)
const rules = [...tokensCss.matchAll(/^([^\s/*{}@][^{}]*?)\s*\{([^{}]*)\n\}/gm)]
  .map(m => ({ selectors: m[1].replace(/\/\*[\s\S]*?\*\//g, "").split(",").map(s => s.trim()), body: m[2] }));
const SYSTEM = /data-theme="system"/;
function ruleWith(selectors: string[]): Map<string, string> {
  const rule = rules.find(r => r.selectors.filter(s => !SYSTEM.test(s)).join() === selectors.join());
  if (!rule) throw new Error(`tokens.css: no rule for ${selectors.join(", ")}`);
  return declarations(rule.body);
}
const DARK = [':root[data-theme="dark"]', '[data-theme="dark"]', ':host([data-theme="dark"])'];
const LIGHT = ['[data-theme="light"]:not(:root)', ':host([data-theme="light"])'];
const darkRule = ruleWith(DARK);
const pairs = ruleWith([...DARK, ...LIGHT]);
const palette = declarations(paletteCss);

// The page tokens take their values from the PAGE TOKENS rules: `@layer theme { :where(...) {...} }`,
// on the root and data-theme elements, or on the root alone, so that an app's own declaration of
// one of these names wins. Each copy must say what its @theme line says, every page token must have
// its copy, and no other rule may declare a page token: one with any weight would beat the app's.
{
  const layer = tokensCss.match(/^@layer theme \{\n([\s\S]*?)\n\}\n/m);
  if (!layer) throw new Error("tokens.css: no `@layer theme { ... }` block of page tokens");
  const plain = new Map<string, string>();
  const SELECTORS = [":where(:root, :host, [data-theme])", ":where(:root, :host)"];
  for (const m of layer[1].matchAll(/^\s*([^{}]+?)\s*\{([^{}]*)\}/gm)) {
    if (!SELECTORS.includes(m[1])) throw new Error(`tokens.css: a page-token rule on ${m[1]}, not on ${SELECTORS.join(" or ")}`);
    for (const [name, value] of declarations(m[2])) {
      if (plain.has(name)) throw new Error(`tokens.css: --${name} has two copies in the page-token rules`);
      plain.set(name, value);
    }
  }
  for (const [name, value] of plain) {
    if (pageTokens.get(name) !== value) throw new Error(`tokens.css: --${name} is ${value} in the page-token rules but ${pageTokens.get(name) ?? "missing"} in their @theme block`);
  }
  for (const name of pageTokens.keys()) {
    if (!plain.has(name)) throw new Error(`tokens.css: --${name} has no copy in the page-token rules`);
  }
  let others = tokensCss.replace(/\/\*[\s\S]*?\*\//g, "").replace(layer[0], "");
  for (let at = others.search(/^@theme\b/m); at > -1; at = others.search(/^@theme\b/m)) {
    others = others.slice(0, at) + others.slice(others.indexOf("\n}\n", at) + 3);
  }
  for (const name of pageTokens.keys()) {
    if (new RegExp(`--${name}\\s*:`).test(others)) throw new Error(`tokens.css: --${name} is declared outside the page-token rules, where it would beat an app's own value`);
  }
}

/** The dark side of a `light-dark(light, dark)` pair. */
function darkSide(pair: string): string {
  const m = pair.match(/^light-dark\((.+), (.+)\)$/);
  if (!m) throw new Error(`tokens.css: not a light-dark() pair: ${pair}`);
  return m[2].trim();
}

/** The CSS value of a custom property in one scheme, before var() is followed; undefined when the
 *  scheme leaves it unset (`initial`, or a seed variable that only a page sets). */
function rawValue(name: string, scheme: Scheme): string | undefined {
  let value: string | undefined;
  if (scheme === "dark" && darkRule.has(name)) value = darkRule.get(name);
  else if (scheme === "dark" && pairs.has(name)) value = darkSide(pairs.get(name)!);
  else value = theme.get(name);
  return value === "initial" ? undefined : value;
}

// ── colors ────────────────────────────────────────────────────────────────────────────────────
interface Oklch { l: number; c: number; h: number | "none"; alpha: number }

const round = (n: number, digits: number) => Number(n.toFixed(digits));

function hexToOklch(hex: string): Oklch {
  let h = hex.slice(1);
  if (h.length === 3) h = h.split("").map(x => x + x).join("");
  const [r, g, b] = [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255)
    .map(v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s;
  const C = Math.hypot(A, B);
  return { l: L, c: C < 1e-4 ? 0 : C, h: C < 1e-4 ? "none" : ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360, alpha: 1 };
}

/** A CSS color literal: `#rgb`, `#rrggbb` or `oklch(L C H [/ A])`. */
function parseColor(value: string): Oklch {
  if (/^#[0-9a-f]{3}([0-9a-f]{3})?$/i.test(value)) return hexToOklch(value);
  const m = value.match(/^oklch\(\s*([\d.]+)(%?)\s+([\d.]+)\s+([\d.]+|none)\s*(?:\/\s*([\d.]+)(%?))?\s*\)$/);
  if (!m) throw new Error(`tokens.css: a color this script cannot read: ${value}`);
  const h = m[4] === "none" ? "none" : Number(m[4]) % 360;
  return {
    l: Number(m[1]) / (m[2] ? 100 : 1),
    c: Number(m[3]),
    h,
    alpha: m[5] === undefined ? 1 : Number(m[5]) / (m[6] ? 100 : 1),
  };
}

/** sRGB hex of an OKLCH color, clipped to the gamut, for tools that take hex only. */
function toHex({ l, c, h }: Oklch): string {
  const hue = h === "none" ? 0 : (h * Math.PI) / 180;
  const a = c * Math.cos(hue);
  const b = c * Math.sin(hue);
  const l3 = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m3 = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s3 = (l - 0.0894841775 * a - 1.2914855480 * b) ** 3;
  const linear = [
    4.0767416621 * l3 - 3.3077115913 * m3 + 0.2309699292 * s3,
    -1.2684380046 * l3 + 2.6097574011 * m3 - 0.3413193965 * s3,
    -0.0041960863 * l3 - 0.7034186147 * m3 + 1.7076147010 * s3,
  ];
  return "#" + linear.map(v => {
    const clipped = Math.min(1, Math.max(0, v));
    const encoded = clipped <= 0.0031308 ? 12.92 * clipped : 1.055 * clipped ** (1 / 2.4) - 0.055;
    return Math.round(encoded * 255).toString(16).padStart(2, "0");
  }).join("");
}

function colorValue(color: Oklch): Json {
  const value: Group = {
    colorSpace: "oklch",
    components: [round(color.l, 4), round(color.c, 4), color.h === "none" ? "none" : round(color.h, 3)],
  };
  if (color.alpha !== 1) value.alpha = round(color.alpha, 4);
  value.hex = toHex(color);
  return value;
}

/** `var(--name)` or `var(--name, fallback)`. */
function parseVar(value: string): { name: string; fallback?: string } | undefined {
  const m = value.match(/^var\(--([a-z0-9-]+)\s*(?:,\s*(.+))?\)$/);
  return m ? { name: m[1], fallback: m[2]?.trim() } : undefined;
}

/** The color tokens of a scheme: every --color-* of @theme, and --color-bg-raised where it is set. */
function colorNames(scheme: Scheme): string[] {
  const names = [...theme.keys()].filter(n => n.startsWith("color-"));
  for (const name of darkRule.keys()) if (scheme === "dark" && name.startsWith("color-") && !names.includes(name)) names.push(name);
  return names.filter(name => rawValue(name, scheme) !== undefined);
}

/** A color's token value in a scheme: an alias of another color token, or the color itself. */
function colorToken(value: string, scheme: Scheme, tokens: Set<string>): Json {
  const ref = parseVar(value);
  if (ref) {
    if (tokens.has(ref.name)) return `{${scheme}.color.${ref.name.slice("color-".length)}}`;
    const target = palette.get(ref.name) ?? (ref.name.startsWith("color-") ? undefined : rawValue(ref.name, scheme));
    if (target !== undefined && !ref.name.startsWith("vane-seed-")) return colorToken(target, scheme, tokens);
    if (ref.fallback !== undefined) return colorToken(ref.fallback, scheme, tokens);
    throw new Error(`tokens.css: --${ref.name} has no value in the ${scheme} scheme`);
  }
  return colorValue(parseColor(value));
}

function colorGroup(scheme: Scheme): Group {
  const names = colorNames(scheme);
  const tokens = new Set(names);
  const group: Group = { $type: "color" };
  for (const name of names) {
    group[name.slice("color-".length)] = { $value: colorToken(rawValue(name, scheme)!, scheme, tokens) };
  }
  return group;
}

// ── shadows ───────────────────────────────────────────────────────────────────────────────────
/** Splits at the commas outside parentheses. */
function splitTop(value: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < value.length; i++) {
    if (value[i] === "(") depth++;
    else if (value[i] === ")") depth--;
    else if (value[i] === "," && depth === 0) {
      parts.push(value.slice(start, i).trim());
      start = i + 1;
    }
  }
  return [...parts, value.slice(start).trim()];
}

function length(value: string): Json {
  const m = value.match(/^(-?[\d.]+)(px|rem)?$/);
  if (!m || (m[2] === undefined && Number(m[1]) !== 0)) throw new Error(`tokens.css: a length this script cannot read: ${value}`);
  return { value: Number(m[1]), unit: m[2] ?? "px" };
}

function number(name: string, scheme: Scheme): number {
  const value = rawValue(name, scheme);
  if (value === undefined || Number.isNaN(Number(value))) throw new Error(`tokens.css: --${name} is not a number`);
  return Number(value);
}

/** `x y blur spread rgb(var(--shadow-color) / var(--shadow-alpha))`, one layer. */
function shadowLayer(layer: string, scheme: Scheme): Json {
  const m = layer.match(/^(\S+)\s+(\S+)\s+(\S+)\s+(\S+)\s+rgb\(var\(--([a-z0-9-]+)\)\s*\/\s*var\(--([a-z0-9-]+)\)\)$/);
  if (!m) throw new Error(`tokens.css: a shadow layer this script cannot read: ${layer}`);
  const channels = (rawValue(m[5], scheme) ?? "").split(/\s+/).map(Number);
  if (channels.length !== 3 || channels.some(Number.isNaN)) throw new Error(`tokens.css: --${m[5]} is not three RGB channels`);
  const hex = "#" + channels.map(v => Math.round(v).toString(16).padStart(2, "0")).join("");
  return {
    offsetX: length(m[1]),
    offsetY: length(m[2]),
    blur: length(m[3]),
    spread: length(m[4]),
    color: colorValue({ ...hexToOklch(hex), alpha: number(m[6], scheme) }),
  };
}

function shadowGroup(scheme: Scheme): Group {
  const names = [...theme.keys()].filter(n => n.startsWith("shadow-") && !/^shadow-(color|alpha)/.test(n));
  const group: Group = { $type: "shadow" };
  for (const name of names) {
    const value = rawValue(name, scheme)!;
    const ref = parseVar(value);
    group[name.slice("shadow-".length)] = {
      $value: ref && names.includes(ref.name)
        ? `{${scheme}.shadow.${ref.name.slice("shadow-".length)}}`
        : splitTop(value).map(layer => shadowLayer(layer, scheme)),
    };
  }
  return group;
}

// ── motion and breakpoints ────────────────────────────────────────────────────────────────────
/** The motion set: the transition-* page tokens, and the transition-* values of @theme that the
 *  components read in rules.css (a @theme value that is only there for a utility class, which no
 *  rule reads, is no token of the set). Durations first, then curves. */
function motionTokens(): Map<string, string> {
  const rulesCss = fs.readFileSync(path.join(root, "src/components/css/rules.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  const read = (name: string) => new RegExp(`var\\(--${name}\\s*[,)]`).test(rulesCss);
  const names = [...theme.keys()].filter(name => name.startsWith("transition-") && (pageTokens.has(name) || read(name)));
  const kind = (name: string) => (name.startsWith("transition-duration") ? 0 : 1);
  names.sort((a, b) => kind(a) - kind(b));
  if (!names.includes("transition-duration") || !names.includes("transition-timing")) {
    throw new Error("tokens.css: the components' --transition-duration and --transition-timing are missing from @theme");
  }
  return new Map(names.map(name => [name, theme.get(name)!]));
}

function transitionGroup(): Group {
  const group: Group = {};
  const motion = motionTokens();
  for (const [name, value] of motion) {
    const key = name.slice("transition-".length);
    const ref = parseVar(value);
    if (ref && motion.has(ref.name)) {
      group[key] = { $type: key.startsWith("timing") ? "cubicBezier" : "duration", $value: `{transition.${ref.name.slice("transition-".length)}}` };
      continue;
    }
    const duration = value.match(/^([\d.]+)(ms|s)$/);
    const curve = value.match(/^cubic-bezier\(([^)]+)\)$/);
    if (duration) group[key] = { $type: "duration", $value: { value: Number(duration[1]), unit: duration[2] } };
    else if (curve) group[key] = { $type: "cubicBezier", $value: curve[1].split(",").map(v => Number(v.trim())) };
    else throw new Error(`tokens.css: a transition value this script cannot read: --${name}: ${value}`);
  }
  return group;
}

function breakpointGroup(): Group {
  const group: Group = { $type: "dimension" };
  for (const [name, value] of theme) {
    if (name.startsWith("breakpoint-")) group[name.slice("breakpoint-".length)] = { $value: length(value) };
  }
  return group;
}

// ── the file ──────────────────────────────────────────────────────────────────────────────────
const file: Group = {
  $description: "VaneUI design tokens, generated from tokens.css. Scheme colors and shadows are in the light and dark groups.",
};
for (const scheme of SCHEMES) {
  file[scheme] = {
    $description: `The ${scheme} scheme (data-theme="${scheme}")`,
    color: colorGroup(scheme),
    shadow: shadowGroup(scheme),
  };
}
file.transition = transitionGroup();
file.breakpoint = breakpointGroup();

fs.mkdirSync(path.dirname(path.resolve(output)), { recursive: true });
fs.writeFileSync(output, JSON.stringify(file, null, 2) + "\n");
