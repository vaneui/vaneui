import type React from 'react';
import type { CSSProperties } from 'react';
import { useIsomorphicLayoutEffect } from '../../utils/isomorphicLayoutEffect';
import { pickFirstTruthyKeyByCategory } from '../../utils/componentUtils';
import { readKey, type AppearanceProps, type ComponentCategoryKey, type VariantProps } from '../props';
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

type FieldTheme = { defaults: object; extraClasses: object };
type FillKeys = Partial<AppearanceProps & VariantProps> & { 'data-ghost-field'?: ''; style?: CSSProperties };

const COLOR_VARIABLES = /^--(seed-|color-|text-color$)/;
const PAINTS_SURFACE = /^(background|--bg-color$)/;

/** What a field hands the parts that sit on its fill, or on the fill under a ghost field, so that they read there. */
export function fillKeysOf(props: Record<string, unknown>, theme: FieldTheme): FillKeys {
  const keyOf = (category: ComponentCategoryKey) => pickFirstTruthyKeyByCategory(props, theme.defaults as Record<string, unknown>, category);
  const variant = keyOf('variant');
  const appearance = keyOf('appearance');
  if (!variant || !appearance || keyOf('inheritColor') === 'inheritColor') return {};
  // the classes an app gives that look may paint another surface, where the parts keep their own color
  if ([variant, appearance].some(key => readKey(theme.extraClasses as Record<string, string | undefined>, key))) return {};

  const { color, ...style } = (props.style ?? {}) as CSSProperties;
  if (variant === 'ghost') {
    return Object.keys(style).some(name => PAINTS_SURFACE.test(name)) ? {} : { ghost: true, 'data-ghost-field': '' };
  }
  // a read-only field paints a muted gray, where the parts keep their own color too
  if (variant !== 'filled' || props.readOnly) return {};
  const colors = Object.entries(style).filter(([name]) => COLOR_VARIABLES.test(name));
  if (color) colors.push(['--text-color', color]);
  return { [appearance]: true, filled: true, ...(colors.length > 0 ? { style: Object.fromEntries(colors) } : {}) };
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

/** A text section's width until it is measured, one `ch` a character. A var() would resolve on the wrapper. */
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
