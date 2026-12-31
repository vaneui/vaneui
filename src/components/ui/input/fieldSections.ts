import type React from 'react';
import type { CSSProperties } from 'react';
import { useIsomorphicLayoutEffect } from '../../utils/isomorphicLayoutEffect';
import { pickFirstTruthyKeyByCategory } from '../../utils/componentUtils';
import type { InputSectionProps } from './InputSectionProps';

// a prefix or a unit reads like the value next to it, not like the text around the field
const SECTION_CATEGORIES = ['size', 'fontFamily', 'fontWeight'] as const;

type FillKeys = { 'data-appearance'?: string; 'data-variant'?: string; style?: CSSProperties };

/** The field's resolved size, font family and weight (own prop > Label size > theme default), as section props */
export function sectionKeysOf(props: Record<string, unknown>, defaults: Record<string, unknown>): Partial<InputSectionProps> {
  const keys: Record<string, boolean> = {};
  for (const category of SECTION_CATEGORIES) {
    const key = pickFirstTruthyKeyByCategory(props, defaults, category);
    if (key) keys[key] = true;
  }
  return keys as Partial<InputSectionProps>;
}

/** What a filled field hands the parts that sit on its fill: its palette, with the seeds of its own style. */
export function fillKeysOf(props: Record<string, unknown>, defaults: Record<string, unknown>): FillKeys {
  const variant = pickFirstTruthyKeyByCategory(props, defaults, 'variant');
  const appearance = pickFirstTruthyKeyByCategory(props, defaults, 'appearance');
  const inherits = pickFirstTruthyKeyByCategory(props, defaults, 'inheritColor') === 'inheritColor';
  // a read-only field paints a muted gray, where the parts keep their own color
  if (variant !== 'filled' || !appearance || inherits || props.readOnly) return {};
  const seeds = Object.entries(props.style ?? {}).filter(([name]) => name.startsWith('--seed-'));
  return {
    'data-appearance': appearance,
    'data-variant': variant,
    ...(seeds.length > 0 ? { style: Object.fromEntries(seeds) } : {}),
  };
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
