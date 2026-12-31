import { forwardRef } from 'react';
import type { CSSProperties } from 'react';
import type { ListProps } from "./ListProps";
import { useTheme } from "../../../themeContext";
import { ThemedComponent } from "../../../themedComponent";
import { flattenChildren } from "../../../utils/flattenChildren";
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

/** Width in `ch` of an ordered list's widest number, when the default indent cannot hold it. */
function widestMarker(style: string | undefined, start: unknown, reversed: unknown, children: ListProps['children']): number | undefined {
  if (style !== 'listDecimal' && style !== 'listLowerAlpha' && style !== 'listLowerRoman') return undefined;
  const count = flattenChildren(children).length;
  if (count === 0) return undefined;
  const from = start === undefined || start === null || start === '' || !Number.isFinite(Number(start))
    ? (reversed ? count : 1)
    : Math.trunc(Number(start));
  const to = reversed ? from - count + 1 : from + count - 1;
  const low = Math.min(from, to);
  // letters do not grow with the number (xxxviii is wider than xl), so a short run is checked one by one
  const numbers = style === 'listDecimal' || count > 200 ? [from, to] : Array.from({ length: count }, (_, i) => low + i);
  const widest = Math.max(...numbers.map(n => markerWidth(markerText(style, n))));
  return widest >= 3 ? Math.round(widest * 10) / 10 : undefined;
}

export const List = forwardRef<HTMLUListElement, ListProps>(
  function List(props, ref) {
    const theme = useTheme();
    const listTheme = theme?.list ?? defaultListTheme;
    warnSemanticTagOverride('List', props, ['ul', 'ol', 'menu']);
    // Numbers wider than the indent set it (--vane-list-marker), so that they stay inside the list.
    const { start, reversed } = props as { start?: unknown; reversed?: unknown };
    const style = pickFirstTruthyKeyByCategory(
      props as Record<string, unknown>, listTheme.defaults as Record<string, unknown>, 'listStyle');
    // Without a marker prop or a provider default for one, rules.css gives a nested List the marker of its level.
    const chosen = pickFirstTruthyKeyByCategory(props as Record<string, unknown>, {}, 'listStyle') !== undefined
      || (style !== undefined && listTheme.setsDefault('listStyle'));
    const marker = widestMarker(style, start, reversed, props.children);
    const markerStyle = marker === undefined
      ? {}
      : { style: { '--vane-list-marker': marker, ...props.style } as CSSProperties };
    return <ThemedComponent ref={ref} theme={listTheme} {...(chosen ? {} : { 'data-level-marker': '' })} {...props} {...markerStyle} />
  }
);

List.displayName = 'List';
