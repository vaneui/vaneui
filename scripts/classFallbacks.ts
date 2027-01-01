import postcss, { type Root, type Rule } from "postcss";
import { twMerge } from "tailwind-merge";
import { scanSelector } from "./scopePreflightTransform";

/** The second name `mergeClasses` keeps a lost theme class under. */
const FALLBACK = ".vane-fallback\\:";

const OWN_CLASS = /^\.((?:\\.|[\w-])+)/;
const ANY_CLASS = /\.((?:\\.|[\w-])+)/g;

/** The name a selector writes with escapes. */
const nameOf = (escaped: string): string => escaped.replace(/\\(.)/g, "$1");

/** False for a selector that ends on another element than the one with the class. */
const isCompound = (selector: string): boolean => {
  const { depths, masked } = scanSelector(selector);
  return ![...selector].some((char, i) => /[\s>+~]/.test(char) && depths[i] === 0 && !masked[i]);
};

/** What a class for one side, a narrower screen or a longhand sets again. */
const SET_AGAIN = /^(padding|margin|gap|font-size|border(-[a-z]+)?-width|display|width|flex|overflow|grid-template)/;

const HOVER_TINT = "hover\\:bg-\\(--bg-hover-color\\)";
const PRESSED_TINT = "active\\:bg-\\(--bg-active-color\\)";

/** Where a class that still counts gives way to a fallback, which weighs less: its own, or the pressed tint. */
const givesWay = (name: string, rule: Rule, css: string): string => {
  if (name === HOVER_TINT && css.includes(`.${PRESSED_TINT}`)) return `:not(:where(${FALLBACK}${PRESSED_TINT}:active))`;
  let setAgain = false;
  rule.walkDecls(SET_AGAIN, () => { setAgain = true; });
  return setAgain ? `:not(:where(${FALLBACK}${name}))` : "";
};

const HAND = "cursor-pointer";
/** NATIVE DISABLED in `rules.css` leaves the cursor to a class of the app, which may have no rule. */
const DISABLED_HAND = `:where(${FALLBACK}${HAND}:is(:disabled,[data-disabled="true"])){cursor:not-allowed}`;

/** The rules of the utilities layer, and the others. */
function splitRules(root: Root): { utilities: Rule[]; others: Rule[] } {
  const utilities = new Set<Rule>();
  root.walkAtRules("layer", (layer) => {
    if (layer.params === "utilities") layer.walkRules((rule) => { utilities.add(rule); });
  });
  const others: Rule[] = [];
  root.walkRules((rule) => { if (!utilities.has(rule)) others.push(rule); });
  return { utilities: [...utilities], others };
}

/** Where a selector asks for a class, it takes another one as well, at the weight of the one. */
const alsoMatch = (selector: string, secondOf: (escaped: string) => string | undefined): string =>
  selector.replace(ANY_CLASS, (own: string, escaped: string, at: number) => {
    const second = secondOf(escaped);
    if (second === undefined) return own;
    const isListed = /[(,]$/.test(selector.slice(0, at)) && /^[,)]/.test(selector.slice(at + own.length));
    return isListed ? `${own},${second}` : `:is(${own},${second})`;
  });

/** Lets the component rules see a class that was taken out, unless the one that did it has a rule in the sheet too. */
function matchFallbacks(rules: readonly Rule[], utilities: readonly Rule[]): void {
  const escapedOf = new Map<string, string>();
  for (const selector of utilities.flatMap(rule => rule.selectors)) {
    const [, escaped] = OWN_CLASS.exec(selector) ?? [];
    if (escaped) escapedOf.set(nameOf(escaped), escaped);
  }
  // one that reads a variable is the theme's own
  const appClasses = [...escapedOf.keys()].filter(name => !name.includes("(--"));

  const fallbacks = new Map([...escapedOf].map(([name, escaped]) => {
    const winners = appClasses.filter(other => other !== name && twMerge(`${name} ${other}`) === other);
    const ruled = winners.map(winner => `.${escapedOf.get(winner)}`).join();
    return [escaped, `${FALLBACK}${escaped}${ruled && `:not(:where(${ruled}))`}`];
  }));
  for (const rule of rules) rule.selector = alsoMatch(rule.selector, escaped => fallbacks.get(escaped));
}

/** For `ui.css`: every utility also works as `vane-fallback:<class>`, where any class of the app wins over it. */
export function addClassFallbacks(css: string): string {
  const root = postcss.parse(css);
  const { utilities, others } = splitRules(root);
  matchFallbacks(others, utilities);

  for (const rule of utilities) {
    const own = rule.selectors.filter(selector => OWN_CLASS.test(selector) && isCompound(selector));
    if (own.length === 0) continue;

    const fallbacks = own.map(selector => selector.replace(OWN_CLASS, `:where(${FALLBACK}$1)`));
    const setsLeading = rule.some(node => node.type === "decl" && node.prop === "--tw-leading");
    // nested rules weigh as much as the heaviest selector of the list around them
    const needsOwnRule = setsLeading || rule.some(node => node.type === "rule" || node.type === "atrule");
    if (needsOwnRule) {
      const fallback = rule.cloneAfter({ selectors: fallbacks });
      // the font sizes of an app's Tailwind read it
      fallback.walkDecls("--tw-leading", (decl) => { decl.remove(); });
    }
    rule.selectors = [
      ...rule.selectors.map(selector => (own.includes(selector)
        ? selector.replace(OWN_CLASS, (match, name: string) => match + givesWay(name, rule, css))
        : selector)),
      ...(needsOwnRule ? [] : fallbacks),
    ];
    if (own.includes(`.${HAND}`)) rule.after(DISABLED_HAND);
  }
  return root.toString();
}

const SURFACE = "bg-\\(--bg-color\\)";
/** What `mergeClasses` writes where a background of the app covers the surface. */
const OWN_BACKGROUND = ".vane-own-background";

/** `[class*="border-b-"]`, quoted or as a minifier writes it. */
const PART_OF_A_CLASS = /\[class\*=(?:"([^"]+)"|'([^']+)'|((?:\\.|[^\]\\])+))\]/g;
const BORDER_SIDES = ["", "t-", "r-", "b-", "l-", "x-", "y-", "s-", "e-"];

/** A selector on a part of a class name passes over the names of the fallbacks. */
const passOverFallbacks = (selector: string): string =>
  selector.replace(PART_OF_A_CLASS, (whole: string, double?: string, single?: string, bare?: string) => {
    const part = double ?? single ?? nameOf(bare!);
    if (part.startsWith(" ")) return whole;
    // the width alone stands for a border on any side
    const names = part.startsWith("[") ? BORDER_SIDES.map(side => `border-${side}${part}`) : [part];
    const anyAfter = (start: string) => names.map(name => `[class*="${start}${name}"]`).join();
    return `${whole}:where(${anyAfter(" ")},:not(${anyAfter("vane-fallback:")}))`;
  });

/** For `vars.css`, where the classes of the app have rules: a fallback tells nothing, a background of its own does. */
export function ignoreClassFallbacks(css: string): string {
  const root = postcss.parse(css);
  root.walkRules((rule) => {
    const plainOnly = passOverFallbacks(rule.selector);
    rule.selector = alsoMatch(plainOnly, escaped => (escaped === SURFACE ? OWN_BACKGROUND : undefined));
  });
  return root.toString();
}
