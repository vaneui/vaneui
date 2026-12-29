import type React from 'react';
import type { CSSProperties } from 'react';
import { useIsomorphicLayoutEffect } from '../../utils/isomorphicLayoutEffect';
import { pickFirstTruthyKeyByCategory } from '../../utils/componentUtils';
import type { InputSectionProps } from './InputSectionProps';

// a prefix or a unit reads like the value next to it, not like the text around the field
const SECTION_CATEGORIES = ['size', 'fontFamily', 'fontWeight'] as const;

/** The field's resolved size, font family and weight (own prop > Label size > theme default), as section props */
export function sectionKeysOf(props: Record<string, unknown>, defaults: Record<string, unknown>): Partial<InputSectionProps> {
  const keys: Record<string, boolean> = {};
  for (const category of SECTION_CATEGORIES) {
    const key = pickFirstTruthyKeyByCategory(props, defaults, category);
    if (key) keys[key] = true;
  }
  return keys as Partial<InputSectionProps>;
}

// Inline style that sizes or places the control goes on the wrapper; the rest stays on the field.
const WRAPPER_STYLE_KEYS = new Set<string>([
  'width', 'minWidth', 'maxWidth', 'inlineSize', 'minInlineSize', 'maxInlineSize',
  'flex', 'flexBasis', 'flexGrow', 'flexShrink', 'alignSelf', 'justifySelf', 'order',
  'gridArea', 'gridColumn', 'gridColumnStart', 'gridColumnEnd', 'gridRow', 'gridRowStart', 'gridRowEnd',
  'margin', 'marginTop', 'marginRight', 'marginBottom', 'marginLeft',
  'marginInline', 'marginInlineStart', 'marginInlineEnd', 'marginBlock', 'marginBlockStart', 'marginBlockEnd',
]);

export function splitStyle(style: CSSProperties | undefined): { wrapperStyle?: CSSProperties; fieldStyle?: CSSProperties } {
  if (!style) return {};
  const wrapperStyle: Record<string, unknown> = {};
  const fieldStyle: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(style)) {
    (WRAPPER_STYLE_KEYS.has(key) ? wrapperStyle : fieldStyle)[key] = value;
  }
  return {
    wrapperStyle: Object.keys(wrapperStyle).length > 0 ? wrapperStyle : undefined,
    fieldStyle: Object.keys(fieldStyle).length > 0 ? fieldStyle : undefined,
  };
}

/** Props that size and place the whole control, so they go on the wrapper (not the field) */
export const WRAPPER_PROP_KEYS = [
  'className',
  'wFull', 'wFit', 'wAuto', 'wScreen',
  'mobileWFull', 'tabletWFull', 'laptopWFull', 'desktopWFull',
  'mobileHide', 'tabletHide', 'laptopHide', 'desktopHide',
  'mobileShow', 'tabletShow', 'laptopShow', 'desktopShow',
  'flex1', 'flexAuto', 'flexNone',
  'noShrink',
  'alignSelfAuto', 'alignSelfStart', 'alignSelfEnd', 'alignSelfCenter', 'alignSelfStretch', 'alignSelfBaseline',
] as const;

/** Splits the props into the wrapper's and the field's. `disabled` goes to both: dimming and attribute. */
export function splitWrapperProps<P extends Record<string, unknown>>(props: P): {
  wrapperProps: Record<string, unknown>;
  fieldProps: Record<string, unknown>;
} {
  const wrapperProps: Record<string, unknown> = {};
  const fieldProps: Record<string, unknown> = { ...props };
  for (const key of WRAPPER_PROP_KEYS) {
    if (key in fieldProps) {
      wrapperProps[key] = fieldProps[key];
      delete fieldProps[key];
    }
  }
  const { wrapperStyle, fieldStyle } = splitStyle(props.style as CSSProperties | undefined);
  wrapperProps.style = wrapperStyle;
  fieldProps.style = fieldStyle;
  wrapperProps.disabled = props.disabled;
  return { wrapperProps, fieldProps };
}

/** A section slot is present when it holds something React renders */
export function hasSection(node: React.ReactNode): boolean {
  return node !== undefined && node !== null && node !== false && node !== true && node !== '';
}

/** The custom properties the field's padding reads (the unlayered block in rules.css) */
const START_VAR = '--field-start-section';
const END_VAR = '--field-end-section';

/** The custom properties a text section's estimated width goes in, until it is measured */
const START_TEXT_VAR = '--field-start-text';
const END_TEXT_VAR = '--field-end-text';

/** The width of a text section until it is measured: one `ch` a character. No var(), which would resolve too early. */
function estimateWidth(node: React.ReactNode): string | undefined {
  if (typeof node !== 'string' && typeof node !== 'number') return undefined;
  return `${String(node).length}ch`;
}

/** The wrapper's inline style with the estimated widths of its text sections; a measured width takes over */
export function withSectionEstimates(
  style: CSSProperties | undefined,
  prefix: React.ReactNode,
  suffix: React.ReactNode,
): CSSProperties | undefined {
  const start = estimateWidth(prefix);
  const end = estimateWidth(suffix);
  if (!start && !end) return style;
  return {
    ...(start ? { [START_TEXT_VAR]: start } : {}),
    ...(end ? { [END_TEXT_VAR]: end } : {}),
    ...style,
  } as CSSProperties;
}

/** Writes each section's width on the wrapper, measured before paint, so the field reserves that much room. */
export function useSectionWidths(
  wrapperRef: React.RefObject<HTMLElement | null>,
  startRef: React.RefObject<HTMLElement | null>,
  endRef: React.RefObject<HTMLElement | null>,
  hasStart: boolean,
  hasEnd: boolean,
): void {
  useIsomorphicLayoutEffect(() => {
    const wrapper = wrapperRef.current;
    if (!wrapper) return;
    const slots: Array<[React.RefObject<HTMLElement | null>, string, boolean]> = [
      [startRef, START_VAR, hasStart],
      [endRef, END_VAR, hasEnd],
    ];
    const measure = () => {
      for (const [ref, name, present] of slots) {
        const el = ref.current;
        if (present && el) wrapper.style.setProperty(name, `${el.offsetWidth}px`);
        else wrapper.style.removeProperty(name);
      }
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    for (const [ref, , present] of slots) {
      if (present && ref.current) observer.observe(ref.current);
    }
    return () => observer.disconnect();
  }, [wrapperRef, startRef, endRef, hasStart, hasEnd]);
}
