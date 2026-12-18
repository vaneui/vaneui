import { Children, forwardRef, isValidElement } from 'react';
import type { CSSProperties } from 'react';
import type { ListProps } from "./ListProps";
import { useTheme } from "../../../themeContext";
import { ThemedComponent } from "../../../themedComponent";
import { pickFirstTruthyKeyByCategory } from "../../../utils/componentUtils";
import { warnSemanticTagOverride } from "../../../utils/warnSemanticTag";
import { defaultListTheme } from "./defaultListTheme";

const ROMAN: [number, string][] = [[1000, 'm'], [900, 'cm'], [500, 'd'], [400, 'cd'], [100, 'c'], [90, 'xc'], [50, 'l'], [40, 'xl'], [10, 'x'], [9, 'ix'], [5, 'v'], [4, 'iv'], [1, 'i']];

/** The marker of number `n` in a list style: 27 is "aa" in lower-alpha and "xxvii" in lower-roman. */
function markerText(style: string, n: number): string {
  if (style === 'listDecimal' || n < 1 || (style === 'listLowerRoman' && n > 3999)) return String(n);
  let s = '';
  if (style === 'listLowerAlpha') {
    for (let k = n; k > 0; k = Math.floor((k - 1) / 26)) s = String.fromCharCode(97 + ((k - 1) % 26)) + s;
    return s;
  }
  for (const [value, letters] of ROMAN) for (; n >= value; n -= value) s += letters;
  return s;
}

/** A marker's width in `ch` (the width of a zero), with narrow and wide letters counted apart. */
function markerWidth(marker: string): number {
  let width = 0;
  for (const c of marker) width += /[ijl-]/.test(c) ? 0.5 : /[mw]/.test(c) ? 1.6 : /\d/.test(c) ? 1 : 1.1;
  return width;
}

/**
 * The width in `ch` of the widest number of an ordered list (`start`, `reversed` and the number of
 * items, in the list's own numbering), when the default indent cannot hold it: three characters
 * and up ("100", "xxxviii"). Undefined for an unordered list or narrow numbers.
 */
function widestMarker(style: string | undefined, start: unknown, reversed: unknown, children: ListProps['children']): number | undefined {
  if (style !== 'listDecimal' && style !== 'listLowerAlpha' && style !== 'listLowerRoman') return undefined;
  const count = Children.toArray(children).filter(isValidElement).length;
  if (count === 0) return undefined;
  const from = start === undefined || start === null || start === '' || !Number.isFinite(Number(start))
    ? (reversed ? count : 1)
    : Math.trunc(Number(start));
  const to = reversed ? from - count + 1 : from + count - 1;
  const low = Math.min(from, to);
  // decimal numbers grow at the ends; letters do not (xxxviii is wider than xl), so a short run is
  // checked number by number
  const numbers = style === 'listDecimal' || count > 200 ? [from, to] : Array.from({ length: count }, (_, i) => low + i);
  const widest = Math.max(...numbers.map(n => markerWidth(markerText(style, n))));
  return widest >= 3 ? Math.round(widest * 10) / 10 : undefined;
}

export const List = forwardRef<HTMLUListElement, ListProps>(
  function List(props, ref) {
    const theme = useTheme();
    const listTheme = theme?.list ?? defaultListTheme;
    warnSemanticTagOverride('List', props.tag, ['ul', 'ol', 'menu']);
    // An ordered list whose numbers outgrow the indent (start={998}, a long roman list) is indented
    // by its widest number (--vane-list-marker, rules.css), so the numbers stay inside the list's
    // box and a Card's padding. The `start` and `reversed` attributes still reach the <ol>.
    const { start, reversed } = props as { start?: unknown; reversed?: unknown };
    const style = pickFirstTruthyKeyByCategory(
      props as Record<string, unknown>, listTheme.defaults as Record<string, unknown>, 'listStyle');
    const marker = widestMarker(style, start, reversed, props.children);
    const markerStyle = marker === undefined
      ? {}
      : { style: { '--vane-list-marker': marker, ...props.style } as CSSProperties };
    return <ThemedComponent ref={ref} theme={listTheme} {...props} {...markerStyle} />
  }
);

List.displayName = 'List';
