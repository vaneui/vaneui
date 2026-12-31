import postcss, { type Rule } from "postcss";
import { scanSelector } from "./scopePreflightTransform";

/** The second name `mergeClasses` keeps a lost theme class under. */
const FALLBACK = ".vane-fallback\\:";

const OWN_CLASS = /^\.((?:\\.|[\w-])+)/;

/** False for a selector that ends on another element than the one with the class. */
const isCompound = (selector: string): boolean => {
  const { depths, masked } = scanSelector(selector);
  return ![...selector].some((char, i) => /[\s>+~]/.test(char) && depths[i] === 0 && !masked[i]);
};

/** What a class for one side, a narrower screen or a longhand sets again. */
const SET_AGAIN = /^(padding|margin|gap|font-size|border(-[a-z]+)?-width|display|width|flex|overflow|grid-template)/;

const HOVER_TINT = "hover\\:bg-\\(--bg-hover-color\\)";
const PRESSED_TINT = "active\\:bg-\\(--bg-active-color\\)";

/** Where a class that still counts gives way to a fallback, which weighs less: as its own fallback, or while pressed. */
const givesWay = (name: string, rule: Rule, css: string): string => {
  if (name === HOVER_TINT && css.includes(`.${PRESSED_TINT}`)) return `:not(:where(${FALLBACK}${PRESSED_TINT}:active))`;
  let setAgain = false;
  rule.walkDecls(SET_AGAIN, () => { setAgain = true; });
  return setAgain ? `:not(:where(${FALLBACK}${name}))` : "";
};

/** For `ui.css`: every utility also works as `vane-fallback:<class>`, where any class of the app wins over it. */
export function addClassFallbacks(css: string): string {
  const root = postcss.parse(css);
  root.walkAtRules("layer", (layer) => {
    if (layer.params !== "utilities") return;
    layer.walkRules((rule) => {
      const own = rule.selectors.filter(selector => OWN_CLASS.test(selector) && isCompound(selector));
      if (own.length === 0) return;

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
    });
  });
  return root.toString();
}

/** `[class*="border-b-"]`, quoted or as a minifier writes it. */
const PART_OF_A_CLASS = /\[class\*=(?:"([^"]+)"|'([^']+)'|((?:\\.|[^\]\\])+))\]/g;

/** For `vars.css`, where no rule paints a fallback: a selector on a part of a class name passes over their names. */
export const ignoreClassFallbacks = (css: string): string =>
  css.replace(PART_OF_A_CLASS, (selector: string, double?: string, single?: string, bare?: string) => {
    const part = double ?? single ?? bare!.replace(/\\(.)/g, "$1");
    if (part.startsWith(" ")) return selector;
    // a border class is also told by its value alone
    const name = part.replace(/^\[/, "border-[");
    return `${selector}:where([class*=" ${name}"],:not([class*="vane-fallback:${name}"]))`;
  });
