import { twMerge } from "tailwind-merge";
import { dropOverriddenResponsiveClasses, variantEnd } from "./responsiveOverride";

/** The second name of a lost theme class. Only the prebuilt stylesheet paints it (scripts/classFallbacks.ts). */
const FALLBACK = 'vane-fallback:';

/** The class of a component that paints its background. */
const SURFACE = 'bg-(--bg-color)';
/** Stands for it under a background of the app that covers it, for the stylesheet of an app's own Tailwind build. */
const OWN_BACKGROUND = 'vane-own-background';
/** An opacity under 100, after a color or in one. */
const OPACITY = /\/(?!(?:100|\[100%\]|\[1\])$)[^/]*$/;
/** An alpha as the fourth part of a hex color, or of one with commas. */
const ALPHA = /#(?:.{4}|.{8})\]$|(?:rgb|hsl)a?\((?:[^,]+,){3}/;
/** A mix may have an alpha, the others are no color of their own. */
const MAY_SHOW = /color-mix|inherit|transparent/;

/* The screen widths a class can be for, in the order of the stylesheet, where a later one wins. */
const WIDTHS = ['', 'max-desktop', 'max-tablet', 'max-mobile', 'mobile', 'tablet', 'desktop'];

const words = (classes: string): string[] => classes.split(/\s+/).filter(Boolean);

/** The width a class is for, as its place in WIDTHS (-1 for a state), and the class without its variants. */
function parse(cls: string): { width: number; bare: string } {
  const end = variantEnd(cls);
  return { width: WIDTHS.indexOf(cls.slice(0, Math.max(end, 0))), bare: cls.slice(end + 1) };
}

/** Whether `lost` won over `kept` where both apply, as `max-tablet:py-(--py-tablet)` does over `py-(--py-desktop)`. */
function satUnder(kept: string, lost: string): boolean {
  const [under, over] = [parse(kept), parse(lost)];
  return under.width !== -1 && under.width <= over.width
    // twMerge lets a font size take out a line height, since Tailwind's sizes set one; the theme's do not
    && !over.bare.startsWith('leading-')
    && twMerge(`${over.bare} ${under.bare}`) === under.bare;
}

/** Whether a background of the app took the place of the surface and hides what is under it. */
function coversSurface(left: ReadonlySet<string>, lost: readonly string[]): boolean {
  const background = lost.includes(SURFACE) && [...left].find(cls => twMerge(`${SURFACE} ${cls}`) === cls);
  return background ? ![OPACITY, ALPHA, MAY_SHOW].some(pattern => pattern.test(background)) : false;
}

function merge(theme: readonly string[], extra: readonly string[], className: string, responsive: ReadonlySet<string>): string {
  const own = [...extra, className].join(' ');
  const merged = twMerge(...dropOverriddenResponsiveClasses([...theme, ...extra], responsive, own), className);

  const left = new Set(words(merged));
  const themeClasses = words(twMerge(...theme));
  const lost = themeClasses.filter(cls => !left.has(cls));
  if (lost.length === 0) {
    return merged;
  }
  // a class that still counts would win over the fallback of the one it sat under, so it gets the second name too
  const written = new Set(words(own));
  const fallbacks = themeClasses.filter(cls =>
    !left.has(cls) || (!written.has(cls) && lost.some(over => satUnder(cls, over))));
  const marks = coversSurface(left, lost) ? [OWN_BACKGROUND] : [];
  return [merged, ...marks, ...fallbacks.map(cls => FALLBACK + cls)].join(' ');
}

/* Per theme, by everything that goes in. Capped, so that new class names cannot fill it. */
const mergedCache = new WeakMap<ReadonlySet<string>, Map<string, string>>();
const MAX_CACHED_MERGES = 200;

/** The app's classes over the theme's. A theme class they take out stays as a fallback, since they may have no rule. */
export function mergeClasses(
  theme: readonly string[],
  extra: readonly string[],
  className: string | undefined,
  responsive: ReadonlySet<string>,
): string {
  let merges = mergedCache.get(responsive);
  if (merges === undefined) {
    merges = new Map();
    mergedCache.set(responsive, merges);
  }
  const key = [theme.join(' '), extra.join(' '), className].join('\n');
  let merged = merges.get(key);
  if (merged === undefined) {
    merged = merge(theme, extra, className ?? '', responsive);
    if (merges.size >= MAX_CACHED_MERGES) {
      merges.clear();
    }
    merges.set(key, merged);
  }
  return merged;
}
