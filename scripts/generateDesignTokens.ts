import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { FocusVisibleClassMapper } from "../src/components/ui/theme/layout/focusVisibleClassMapper.js";
import { textDefaults } from "../src/components/ui/typography/text/textDefaults.js";
import { titleDefaults } from "../src/components/ui/typography/title/titleDefaults.js";
import { sectionTitleDefaults } from "../src/components/ui/typography/sectionTitle/sectionTitleDefaults.js";
import { pageTitleDefaults } from "../src/components/ui/typography/pageTitle/pageTitleDefaults.js";

/**
 * Writes `@vaneui/ui/tokens.json`: the tokens of src/components/css/tokens.css in the Design Tokens
 * Community Group format (2025.10), for tools that read tokens rather than CSS (design tools, native
 * apps, a docs page). `npm run build` runs it into dist/tokens.json, after dist is emptied, so the
 * file never drifts from the stylesheet.
 *
 *   tsx scripts/generateDesignTokens.ts <output.json>
 *
 * Groups (the CSS name without its group prefix):
 *   --color-neutral-<n> palette.neutral.<n> (the neutral ramp, once, outside the schemes)
 *   --color-<name>      light.color.<name> and dark.color.<name>
 *   --shadow-<name>     light.shadow.<name> and dark.shadow.<name> (the alphas differ per scheme)
 *   --transition-<name> transition.<name>
 *   --breakpoint-<name> breakpoint.<name>
 *   --z-<name>          zIndex.<name>
 * and the groups a design tool needs to draw what the components paint, read from rules.css and the
 * typography defaults: typography (families, weights, the type scale of Text, Title, SectionTitle and
 * PageTitle per size and breakpoint), spacing, radius (a surface's and a control's corner per size),
 * controlHeight, opacity, borderWidth and focusRing. Every other public token of tokens.css sits in one
 * of them with `$extensions["com.vaneui"].css` naming its custom property.
 *
 * Both schemes hold the same keys: a color one scheme leaves unset (the light page leaves the raised
 * surface unset) is an alias of the color a role token falls back to there. Every gray of a scheme is
 * an alias of a step of the neutral ramp, matched by its lightness.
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

/** The neutral ramp: the --color-neutral-<step> values of @theme, lightest first. */
const NEUTRAL = "color-neutral-";
const ramp = [...theme.keys()].filter(n => n.startsWith(NEUTRAL))
  .map(name => ({ step: name.slice(NEUTRAL.length), color: parseColor(theme.get(name)!) }))
  .sort((a, b) => b.color.l - a.color.l);
if (ramp.length === 0) throw new Error("tokens.css: no neutral ramp in @theme");

/** The comment above a declaration, or on its line, in an @theme block. */
function commentOf(name: string): string | undefined {
  const at = tokensCss.search(new RegExp(`^\\s*--${name}:`, "m"));
  if (at === -1) return undefined;
  const line = tokensCss.slice(at, tokensCss.indexOf("\n", at));
  const same = line.match(/\/\*([\s\S]*?)\*\//);
  if (same) return same[1].replace(/\s+/g, " ").trim();
  const before = tokensCss.slice(0, at).match(/\/\*((?:(?!\*\/)[\s\S])*)\*\/\s*$/);
  return before ? before[1].replace(/\s+/g, " ").trim() : undefined;
}

function paletteGroup(): Group {
  const neutral: Group = { $type: "color" };
  for (const { step, color } of [...ramp].reverse().sort((a, b) => Number(a.step) - Number(b.step))) {
    const token: Group = { $value: colorValue(color) };
    // the tuned steps between the Tailwind ones say what they are for
    const note = commentOf(NEUTRAL + step);
    if (note && /^Tuned/.test(note)) token.$description = note;
    neutral[step] = token;
  }
  return {
    $description: "Primitives: the neutral ramp every gray of the schemes is a step of. The steps 50 to 950 are the Tailwind palette's; the others are tuned steps between them.",
    neutral,
  };
}

/** The palette alias of a gray (no chroma, opaque, neither white nor black), or undefined. */
function rampAlias(color: Oklch): string | undefined {
  if (color.c >= 0.002 || color.alpha < 1 || color.l >= 0.999 || color.l <= 0.001) return undefined;
  const step = ramp.find(r => Math.abs(r.color.l - color.l) <= 0.0005);
  if (!step) throw new Error(`tokens.css: the gray oklch(${round(color.l * 100, 2)}% 0 0) is no step of the neutral ramp`);
  return `{palette.neutral.${step.step}}`;
}

/** The color tokens of a scheme: every --color-* of @theme but the ramp, and --color-bg-raised where it is set. */
function colorNames(scheme: Scheme): string[] {
  const names = [...theme.keys()].filter(n => n.startsWith("color-") && !n.startsWith(NEUTRAL));
  for (const name of darkRule.keys()) if (scheme === "dark" && name.startsWith("color-") && !names.includes(name)) names.push(name);
  return names.filter(name => rawValue(name, scheme) !== undefined);
}

/** A color's token value in a scheme: an alias of another color token or of a ramp step, or the color itself. */
function colorToken(value: string, scheme: Scheme, tokens: Set<string>): Json {
  const ref = parseVar(value);
  if (ref) {
    if (tokens.has(ref.name)) return `{${scheme}.color.${ref.name.slice("color-".length)}}`;
    if (ref.name.startsWith(NEUTRAL) && theme.has(ref.name)) return `{palette.neutral.${ref.name.slice(NEUTRAL.length)}}`;
    const target = palette.get(ref.name) ?? (ref.name.startsWith("color-") ? undefined : rawValue(ref.name, scheme));
    if (target !== undefined && !ref.name.startsWith("vane-seed-")) return colorToken(target, scheme, tokens);
    if (ref.fallback !== undefined) return colorToken(ref.fallback, scheme, tokens);
    throw new Error(`tokens.css: --${ref.name} has no value in the ${scheme} scheme`);
  }
  const color = parseColor(value);
  return rampAlias(color) ?? colorValue(color);
}

/** For a color a scheme leaves unset: the color a role token falls back to in its place
 *  (`var(--color-bg-raised, var(--color-bg-primary))`). */
function unsetFallback(name: string): string {
  for (const value of theme.values()) {
    const ref = parseVar(value);
    const fallback = ref?.name === name && ref.fallback ? parseVar(ref.fallback) : undefined;
    if (fallback?.name.startsWith("color-")) return fallback.name;
  }
  throw new Error(`tokens.css: --${name} is unset in a scheme and no token falls back from it`);
}

/** The hover and pressed tints, which a browser with relative colors does not paint as they are. */
const STEP_TOKEN = /^bg-(filled-)?(hover|active)(-|$)/;
function stepDescription(key: string): string {
  const pressed = /active/.test(key);
  return `The ${pressed ? "pressed" : "hover"} tint: the fallback, painted only where the browser has no relative colors. `
    + "Elsewhere a component moves its own rest background one OKLCH lightness step in the hue of this tint and the direction it goes from the rest color: "
    + (pressed ? "0.08 in the light scheme and 0.14 in the dark one" : "0.045 in the light scheme and 0.08 in the dark one")
    + ", and its text moves just enough to keep 4.5:1 (HOVER AND PRESSED STEPS in rules.css).";
}

function colorGroup(scheme: Scheme): Group {
  const own = colorNames(scheme);
  const all = [...new Set([...own, ...SCHEMES.flatMap(colorNames)])];
  const tokens = new Set(all);
  const group: Group = { $type: "color" };
  for (const name of all) {
    const key = name.slice("color-".length);
    const token: Group = {
      $value: own.includes(name)
        ? colorToken(rawValue(name, scheme)!, scheme, tokens)
        : `{${scheme}.color.${unsetFallback(name).slice("color-".length)}}`,
    };
    if (STEP_TOKEN.test(key)) token.$description = stepDescription(key);
    group[key] = token;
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

// ── rules.css: the values the components paint ───────────────────────────────────────────────
interface CssRule { at: string[]; selectors: string[]; decls: Map<string, string> }

/** Every rule of a stylesheet with its declarations and the at-rules around it. */
function cssRules(css: string): CssRule[] {
  const src = css.replace(/\/\*[\s\S]*?\*\//g, "");
  const out: CssRule[] = [];
  const stack: { prelude: string; body: string }[] = [];
  let start = 0;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (ch === '"' || ch === "'") {
      const end = src.indexOf(ch, i + 1);
      i = end === -1 ? src.length : end;
    } else if (ch === "{") {
      stack.push({ prelude: src.slice(start, i).trim(), body: "" });
      start = i + 1;
    } else if (ch === ";" && stack.length > 0) {
      stack[stack.length - 1].body += src.slice(start, i + 1);
      start = i + 1;
    } else if (ch === "}") {
      const block = stack.pop();
      if (block && !block.prelude.startsWith("@")) {
        const body = block.body + src.slice(start, i) + ";";
        const decls = new Map([...body.matchAll(/(?:^|[;{\s])--([a-z0-9-]+)\s*:\s*([^;]+);/g)].map(m => [m[1], m[2].trim()]));
        out.push({ at: stack.map(b => b.prelude), selectors: splitTop(block.prelude).map(sel => sel.replace(/\s+/g, " ")), decls });
      }
      start = i + 1;
    }
  }
  return out;
}
const componentRules = cssRules(fs.readFileSync(path.join(root, "src/components/css/rules.css"), "utf8"))
  // the rules that apply everywhere: in a layer, not under a media query, @supports or @scope
  .filter(r => r.at.every(a => a.startsWith("@layer")));

/** The declarations every plain rule for exactly this selector makes, later ones winning. */
function declsOf(selector: string): Map<string, string> {
  const merged = new Map<string, string>();
  for (const rule of componentRules) {
    if (rule.selectors.includes(selector)) for (const [k, v] of rule.decls) merged.set(k, v);
  }
  if (merged.size === 0) throw new Error(`rules.css: no rule for ${selector}`);
  return merged;
}

/** A computed length, number or em share. */
interface Amount { v: number; u: "" | "px" | "em" }

/** Evaluates a CSS value made of numbers, px, rem and em lengths, calc(), min(), max() and var(),
 *  with the custom properties looked up in `scope`, then in tokens.css, then in the Tailwind theme. */
function evaluate(value: string, scope: Map<string, string> = new Map(), seen: string[] = []): Amount {
  let i = 0;
  const text = value.trim();
  const space = () => { while (/\s/.test(text[i] ?? "")) i++; };
  const fail = (): never => { throw new Error(`a value this script cannot compute: ${value}`); };
  const lookup = (name: string) => scope.get(name) ?? theme.get(name) ?? palette.get(name);
  function args(): Amount[] {
    const list = [sum()];
    space();
    while (text[i] === ",") { i++; list.push(sum()); space(); }
    if (text[i++] !== ")") fail();
    return list;
  }
  function operand(): Amount {
    space();
    const fn = text.slice(i).match(/^(calc|min|max|var)\(/);
    if (fn) {
      i += fn[0].length;
      if (fn[1] === "var") {
        const ref = text.slice(i).match(/^\s*--([a-z0-9-]+)\s*/);
        if (!ref) fail();
        i += ref![0].length;
        let fallback: string | undefined;
        if (text[i] === ",") {
          let depth = 0;
          const from = ++i;
          for (; i < text.length && !(depth === 0 && text[i] === ")"); i++) depth += text[i] === "(" ? 1 : text[i] === ")" ? -1 : 0;
          fallback = text.slice(from, i);
        }
        if (text[i++] !== ")") fail();
        const name = ref![1];
        const found = seen.includes(name) ? undefined : lookup(name);
        if (found !== undefined) return evaluate(found, scope, [...seen, name]);
        return fallback !== undefined ? evaluate(fallback, scope, seen) : fail();
      }
      const list = args();
      if (fn[1] === "calc") return list.length === 1 ? list[0] : fail();
      if (list.some(a => a.u !== list[0].u)) fail();
      return { v: (fn[1] === "min" ? Math.min : Math.max)(...list.map(a => a.v)), u: list[0].u };
    }
    if (text[i] === "(") {
      i++;
      const inner = sum();
      space();
      if (text[i++] !== ")") fail();
      return inner;
    }
    const num = text.slice(i).match(/^(-?(?:\d+\.?\d*|\.\d+))(px|rem|em|%)?/);
    if (!num) fail();
    i += num![0].length;
    const n = Number(num![1]);
    switch (num![2]) {
      case "px": return { v: n, u: "px" };
      case "rem": return { v: n * 16, u: "px" };
      case "em": return { v: n, u: "em" };
      case "%": return { v: n / 100, u: "" };
      default: return { v: n, u: "" };
    }
  }
  function product(): Amount {
    let left = operand();
    for (space(); text[i] === "*" || text[i] === "/"; space()) {
      const op = text[i++];
      const right = operand();
      if (op === "*") {
        if (left.u && right.u) fail();
        left = { v: left.v * right.v, u: left.u || right.u };
      } else {
        if (right.u) fail();
        left = { v: left.v / right.v, u: left.u };
      }
    }
    return left;
  }
  function sum(): Amount {
    let left = product();
    for (space(); (text[i] === "+" || text[i] === "-") && /\s/.test(text[i + 1] ?? ""); space()) {
      const op = text[i++];
      const right = product();
      if (left.u !== right.u) fail();
      left = { v: op === "+" ? left.v + right.v : left.v - right.v, u: left.u };
    }
    return left;
  }
  const result = sum();
  space();
  if (i !== text.length) fail();
  return result;
}
const px = (value: string, scope?: Map<string, string>) => {
  const a = evaluate(value, scope);
  if (a.u !== "px" && !(a.u === "" && a.v === 0)) throw new Error(`not a length: ${value}`);
  return a.v;
};
const num = (value: string, scope?: Map<string, string>) => {
  const a = evaluate(value, scope);
  if (a.u !== "") throw new Error(`not a number: ${value}`);
  return a.v;
};
const dimension = (value: number): Json => ({ value: round(value, 3), unit: "px" });
const cssName = (name: string): Group => ({ "com.vaneui": { css: `--${name}` } });

const SIZES = ["xs", "sm", "md", "lg", "xl"] as const;
/** The tiers of the type scale by screen width, each with the suffix of its rules.css units
 *  (`--fs-unit-desktop` and the others) and the widths it covers. The widest is `base`, not
 *  `desktop`: it starts at 1024px, below the 1280px `desktop` breakpoint of the same file. */
const BREAKPOINTS = ["base", "tablet", "mobile"] as const;
const TIER: Record<typeof BREAKPOINTS[number], { css: string; widths: string }> = {
  base: { css: "desktop", widths: "1024px and up" },
  tablet: { css: "tablet", widths: "768 to 1023px" },
  mobile: { css: "mobile", widths: "below 768px" },
};

/** A size rule of a component on top of its base rule, as the cascade applies them. */
function sizedDecls(base: string, size: string): Map<string, string> {
  const own = (selector: string) => { try { return declsOf(selector); } catch { return new Map<string, string>(); } };
  const merged = new Map([...own("[data-size]"), ...own(base), ...own(`${base}[data-size="${size}"]`)]);
  if (merged.size === 0) throw new Error(`rules.css: no rule for ${base}`);
  return merged;
}

// ── typography ────────────────────────────────────────────────────────────────────────────────
const camelToKebab = (key: string) => key.replace(/[A-Z]/g, c => `-${c.toLowerCase()}`);

/** The font families: the Tailwind sans and mono stacks, and the heading font of tokens.css. */
function fontFamilies(): Group {
  const group: Group = { $type: "fontFamily" };
  for (const name of ["sans", "heading", "mono"]) {
    const cssVar = `font-${name}`;
    const value = theme.get(cssVar) ?? palette.get(cssVar);
    if (value === undefined) throw new Error(`no --${cssVar} in tokens.css or the Tailwind theme`);
    const ref = parseVar(value);
    group[name] = {
      $value: ref?.name.startsWith("font-") ? `{typography.fontFamily.${ref.name.slice("font-".length)}}` : splitTop(value).map(f => f.replace(/^["']|["']$/g, "")),
      $extensions: cssName(cssVar),
    };
  }
  return group;
}

const WEIGHT = "font-weight-";
function fontWeights(): Group {
  const group: Group = { $type: "fontWeight" };
  for (const [name, value] of palette) if (name.startsWith(WEIGHT)) group[name.slice(WEIGHT.length)] = { $value: Number(value) };
  return group;
}

/** The type scale of a typography component: its size and line height from rules.css, its family,
 *  weight and tracking from its defaults, per size and breakpoint (responsive ones step down). */
function typeScale(cls: string, defaults: Record<string, unknown>): Group {
  const on = (re: RegExp) => Object.keys(defaults).filter(k => defaults[k] === true && re.test(k));
  const family = on(/^font[A-Z][a-z]+$/).map(k => camelToKebab(k).slice("font-".length)).find(n => theme.has(`font-${n}`) || palette.has(`font-${n}`)) ?? "sans";
  const weight = on(/^font[A-Z][a-z]+$/).map(k => camelToKebab(k).slice("font-".length)).find(n => palette.has(WEIGHT + n)) ?? "normal";
  const tracking = on(/^tracking[A-Z][a-z]+$/).map(camelToKebab).find(n => palette.has(n));
  const responsive = defaults.responsiveSizing === true;
  const group: Group = { $type: "typography" };
  for (const size of SIZES) {
    const decls = sizedDecls(`.${cls}`, size);
    const sizeGroup: Group = {};
    for (const bp of BREAKPOINTS) {
      const unit = (responsive ? decls.get(`fs-unit-${TIER[bp].css}`) : undefined) ?? decls.get("fs-unit");
      if (unit === undefined) throw new Error(`rules.css: .${cls}[data-size="${size}"] sets no font size`);
      const fontSize = num(unit, decls) * px("var(--fs-base)", decls);
      const ls = evaluate(tracking ? palette.get(tracking)! : decls.get("ls") ?? "0em", decls);
      sizeGroup[bp] = {
        $description: `On screens ${TIER[bp].widths}.`,
        $value: {
          fontFamily: `{typography.fontFamily.${family}}`,
          fontSize: dimension(fontSize),
          fontWeight: `{typography.fontWeight.${weight}}`,
          letterSpacing: dimension(ls.u === "em" ? ls.v * fontSize : ls.v),
          lineHeight: round(num(decls.get("lh") ?? "var(--lh-base)", decls), 4),
        },
      };
    }
    group[size] = sizeGroup;
  }
  return group;
}

function typographyGroup(): Group {
  const scales: [string, string, Record<string, unknown>][] = [
    ["text", "vane-text", textDefaults],
    ["title", "vane-title", titleDefaults],
    ["section-title", "vane-section-title", sectionTitleDefaults],
    ["page-title", "vane-page-title", pageTitleDefaults],
  ];
  const group: Group = {
    $description: "The type scale of Text, Title, SectionTitle and PageTitle on a page, per size and screen width (base on screens 1024px and up, tablet 768 to 1023px, mobile below 768px); in a Card, a Modal or a Popup a Title and an unsized Text read a step smaller.",
    fontFamily: fontFamilies(),
    fontWeight: fontWeights(),
    lineHeight: { base: { $type: "number", $value: round(num(theme.get("lh-base")!), 4), $description: "The line height of UI text (20 / 14).", $extensions: cssName("lh-base") } },
    letterSpacing: Object.fromEntries(["base", "display"].map(name => [name, {
      $type: "number",
      $value: evaluate(theme.get(`ls-${name}`)!).v,
      $description: `In em, a share of the font size: ${name === "base" ? "body text, links and Title" : "SectionTitle"}.`,
      $extensions: cssName(`ls-${name}`),
    }])),
  };
  for (const [key, cls, defaults] of scales) group[key] = typeScale(cls, defaults);
  return group;
}

// ── spacing, corners, heights, layers and widths ─────────────────────────────────────────────
function spacingGroup(): Group {
  const base = palette.get("spacing");
  if (!base) throw new Error("no --spacing in the Tailwind theme");
  const unit = px(base);
  const group: Group = {
    $type: "dimension",
    $description: "The spacing base every padding, gap and size multiplies, and steps of it named by the multiplier, as the spacing utilities are (4 is 16px).",
    base: { $value: length(base), $extensions: cssName("spacing") },
  };
  for (const n of [1, 2, 3, 4, 5, 6, 8, 10, 12, 16, 20, 24]) group[String(n)] = { $value: dimension(n * unit) };
  return group;
}

const CONTROL = ".vane-button";
const UI_SIZED = '[data-vane-type="ui"][data-size]';
/** The height of a control (a Button, and the fields, NavLink and MenuItem of its size). */
const controlHeight = (size: string) => {
  const scope = new Map([...sizedDecls(CONTROL, size), ...declsOf(UI_SIZED)]);
  return px(scope.get("min-h")!, sizedDecls(CONTROL, size));
};

function radiusGroup(): Group {
  const surface: Group = { $description: "The corner of a surface (Card, Modal, Popup, Accordion) at the rounded shape. An Alert has its own, tighter one." };
  const control: Group = { $description: "The corner of a control (Button, IconButton, the fields) at the rounded shape: a quarter of its height." };
  for (const size of SIZES) {
    const layout = new Map([...declsOf("[data-size]"), ...declsOf(`[data-vane-type="layout"][data-size="${size}"]`)]);
    surface[size] = { $value: dimension(px(layout.get("br")!, layout)) };
    const ui = new Map([...sizedDecls(CONTROL, size), ["min-h", `${controlHeight(size)}px`]]);
    control[size] = { $value: dimension(px(declsOf(UI_SIZED).get("br")!, ui)) };
  }
  return {
    $type: "dimension",
    surface,
    control,
    base: { $value: length(palette.get(parseVar(theme.get("br-base")!)?.name ?? "") ?? theme.get("br-base")!), $description: "The unit a radius multiplies.", $extensions: cssName("br-base") },
    scale: { $type: "number", $value: num(theme.get("br-scale")!), $description: "Multiplies every corner radius; pill and sharp keep their shape. A control's squircle already reaches half its height at 1, so above about 0.84 the scale changes no control: above 1 it rounds the surfaces only (2 makes them twice as round), below 1 it sharpens everything (0 is square).", $extensions: cssName("br-scale") },
    squircleScale: { $type: "number", $value: num(theme.get("squircle-scale")!), $description: "A squircle corner's radius as a multiple of the rounded one, where corner-shape is supported.", $extensions: cssName("squircle-scale") },
  };
}

function controlHeightGroup(): Group {
  const group: Group = { $type: "dimension", $description: "The height of a Button, IconButton, field, NavLink, MenuItem and Avatar at each size." };
  for (const size of SIZES) group[size] = { $value: dimension(controlHeight(size)) };
  return group;
}

function zIndexGroup(): Group {
  const group: Group = { $type: "number", $description: "The base of each overlay layer; script stacks open overlays from it." };
  for (const [name, value] of theme) if (name.startsWith("z-")) group[name.slice(2)] = { $value: num(value), $extensions: cssName(name) };
  return group;
}

function focusRingGroup(): Group {
  const classes = new FocusVisibleClassMapper().focusVisible.split(/\s+/);
  const pick = (prefix: string) => {
    const cls = classes.find(c => c.startsWith(prefix) && /^\d+$/.test(c.slice(prefix.length)));
    if (!cls) throw new Error(`the focus-visible classes hold no ${prefix}<n>: ${classes.join(" ")}`);
    return Number(cls.slice(prefix.length));
  };
  // put together, so the Tailwind builds, which scan the repository, find no variant class here
  const ring = "focus-visible:" + "outline";
  return {
    $type: "dimension",
    $description: "The keyboard focus ring of a control, drawn outside it in the focus color.",
    width: { $value: dimension(pick(`${ring}-`)) },
    offset: { $value: dimension(pick(`${ring}-offset-`)) },
  };
}

function overlayGroup(): Group {
  const width: Group = { $type: "dimension", $description: "The width of a Modal at each size (at most the screen less 2rem)." };
  for (const size of SIZES) width[size] = { $value: length(theme.get(`modal-width-${size}`)!), $extensions: cssName(`modal-width-${size}`) };
  const modalDefault = parseVar(theme.get("modal-width")!);
  width.default = { $value: `{overlay.modalWidth.${modalDefault?.name.slice("modal-width-".length)}}`, $extensions: cssName("modal-width") };
  return {
    background: { $type: "color", $value: colorValue(parseColor(theme.get("overlay-bg")!)), $description: "The scrim behind a Modal or an Overlay.", $extensions: cssName("overlay-bg") },
    blur: { $type: "dimension", $value: length(theme.get("overlay-blur")!), $description: "The backdrop blur of an Overlay with blur.", $extensions: cssName("overlay-blur") },
    modalWidth: width,
  };
}

// ── the file ──────────────────────────────────────────────────────────────────────────────────
const file: Group = {
  $description: "VaneUI design tokens, generated from tokens.css and rules.css. Scheme colors and shadows are in the light and dark groups, the neutral ramp they alias in palette.",
};
file.palette = paletteGroup();
for (const scheme of SCHEMES) {
  file[scheme] = {
    $description: `The ${scheme} scheme (data-theme="${scheme}")`,
    color: colorGroup(scheme),
    shadow: shadowGroup(scheme),
  };
}
file.transition = transitionGroup();
file.breakpoint = breakpointGroup();
file.typography = typographyGroup();
file.spacing = spacingGroup();
file.radius = radiusGroup();
file.controlHeight = controlHeightGroup();
file.zIndex = zIndexGroup();
const disabled = evaluate(theme.get("disabled-opacity")!);
file.opacity = { disabled: { $type: "number", $value: disabled.v, $description: "A disabled control is dimmed once, to this opacity.", $extensions: cssName("disabled-opacity") } };
const borderWidth = declsOf(":root").get("bw");
if (!borderWidth) throw new Error("rules.css: no border width (--bw) on :root");
file.borderWidth = { default: { $type: "dimension", $value: dimension(px(borderWidth)), $description: "The border of a Card, a field and an outline control." } };
file.focusRing = focusRingGroup();
file.overlay = overlayGroup();

fs.mkdirSync(path.dirname(path.resolve(output)), { recursive: true });
fs.writeFileSync(output, JSON.stringify(file, null, 2) + "\n");
