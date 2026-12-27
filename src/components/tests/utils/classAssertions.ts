/**
 * Test-side constants for the theme system's CSS class encodings.
 *
 * These are INTENTIONAL test-side copies of the encodings produced by the
 * theme class mappers (ring, border, and font-size mappers). Do NOT import
 * them from production code — sourcing the expected strings from the mappers
 * themselves would make every assertion tautological (the implementation
 * would be compared against itself and could never fail).
 *
 * Instead, these constants pin the public CSS-class contract. When a mapper
 * encoding changes deliberately, this file is the ONE place the tests need
 * updating.
 */

/** Ring width consumer class emitted by the `ring` prop. */
export const RING_WIDTH_CLASS = 'ring-[length:var(--rw)]';

/** Inset modifier emitted alongside RING_WIDTH_CLASS by the `ring` prop. */
export const RING_INSET_CLASS = 'ring-inset';

/** Border width consumer class emitted by the `border` prop. */
export const BORDER_WIDTH_CLASS = 'border-[length:var(--bw)]';

/** Font size consumer class emitted by the size props (xs/sm/md/lg/xl). */
export const FONT_SIZE_CLASS = 'text-(length:--fs)';

// ── What a component's transition fades ───────────────────────────────────────────────────────
//
// jsdom loads no stylesheet, so a test reads the transition from the Tailwind classes an element
// carries, and asks what a reader sees: does the background fade on hover, does the focus ring
// (an outline, a field's box-shadow) show in the first frame of focus. It does not pin the class
// that gives the answer, so a theme may write the transition any way Tailwind 4 reads.

/** The colors Tailwind 4's `transition-colors` fades (and its bare `transition` with them). */
const TAILWIND_COLOR_PROPERTIES = [
  'color', 'background-color', 'border-color', 'outline-color', 'text-decoration-color', 'fill', 'stroke',
  '--tw-gradient-from', '--tw-gradient-via', '--tw-gradient-to',
];

/** The `transition-property` of each named Tailwind 4 transition utility. */
const TAILWIND_TRANSITION_PROPERTIES: Record<string, string[]> = {
  transition: [...TAILWIND_COLOR_PROPERTIES, 'opacity', 'box-shadow', 'transform', 'translate', 'scale', 'rotate', 'filter', '-webkit-backdrop-filter', 'backdrop-filter'],
  'transition-colors': TAILWIND_COLOR_PROPERTIES,
  'transition-all': ['all'],
  'transition-opacity': ['opacity'],
  'transition-shadow': ['box-shadow'],
  'transition-transform': ['transform', 'translate', 'scale', 'rotate'],
  'transition-none': [],
};

/**
 * The properties that fade on `el`, as its unprefixed Tailwind classes set them (the last
 * transition-property class wins, as in the stylesheet, where twMerge has kept one). `'all'` stands
 * for every property. Without a transition-property class the CSS initial value `all` applies, and
 * fades only when a duration class gives it a duration. A duration of 0 fades nothing.
 */
export function fadedProperties(el: Element): string[] {
  const classes = Array.from(el.classList).filter(c => !c.includes(':'));
  if (classes.some(c => c === 'duration-0' || c === 'duration-[0s]' || c === 'duration-[0ms]')) return [];
  const property = classes.filter(c => /^transition(-|$)/.test(c) && !/^transition-(discrete|normal)$/.test(c)).pop();
  if (property === undefined) return classes.some(c => c.startsWith('duration-')) ? ['all'] : [];
  if (property in TAILWIND_TRANSITION_PROPERTIES) return TAILWIND_TRANSITION_PROPERTIES[property];
  const list = property.match(/^transition-\[(.+)\]$/);
  if (!list) throw new Error(`fadedProperties: cannot read the transition of class "${property}"`);
  return list[1].split(',').map(p => p.replace(/_/g, ' ').trim()).filter(Boolean);
}

/** Whether `property` fades on `el` (named in its transition, or the transition is `all`). */
export function fades(el: Element, property: string): boolean {
  const faded = fadedProperties(el);
  return faded.includes('all') || faded.includes(property);
}

/**
 * What every transitioned component holds to: its colors fade on hover and press, and its focus
 * ring does not, so the ring is there in the first frame of focus. The outline (every component's
 * ring) never fades; a text field (`field: true`) also draws its focus line and halo as box-shadows,
 * so its box-shadow does not fade either. Returns what is wrong, as text, for `toEqual([])`.
 */
export function focusRingFadeProblems(el: Element, { field = false, colors = ['background-color', 'color', 'border-color'] }: { field?: boolean; colors?: string[] } = {}): string[] {
  const faded = fadedProperties(el);
  return [
    ...colors.filter(p => !fades(el, p)).map(p => `${p} does not fade (transition: ${faded.join(', ') || 'none'})`),
    ...(faded.includes('all') ? ['every property fades (all), the outline of the focus ring with them'] : []),
    ...faded.filter(p => /^outline/.test(p)).map(p => `${p} fades, so the focus ring fades in`),
    ...(field && fades(el, 'box-shadow') && !faded.includes('all') ? ['box-shadow fades, so the field\'s focus line and halo fade in'] : []),
  ];
}
