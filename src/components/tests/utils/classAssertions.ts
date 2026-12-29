/** Written out on purpose: imported from the mappers, these would compare the code with itself. */

/** Ring width consumer class emitted by the `ring` prop. */
export const RING_WIDTH_CLASS = 'ring-[length:var(--rw)]';

/** Inset modifier emitted alongside RING_WIDTH_CLASS by the `ring` prop. */
export const RING_INSET_CLASS = 'ring-inset';

/** Border width consumer class emitted by the `border` prop. */
export const BORDER_WIDTH_CLASS = 'border-[length:var(--bw)]';

/** Font size consumer class emitted by the size props (xs/sm/md/lg/xl). */
export const FONT_SIZE_CLASS = 'text-(length:--fs)';

// jsdom loads no stylesheet, so what fades is read from the Tailwind classes, whichever way a theme writes them.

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

/** The last transition-property class wins. With none, CSS fades `all`, but only when a class gives a duration. */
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

/** Colors fade and the focus ring does not; a text field (`field`) also draws its focus as box-shadows. */
export function focusRingFadeProblems(el: Element, { field = false, colors = ['background-color', 'color', 'border-color'] }: { field?: boolean; colors?: string[] } = {}): string[] {
  const faded = fadedProperties(el);
  return [
    ...colors.filter(p => !fades(el, p)).map(p => `${p} does not fade (transition: ${faded.join(', ') || 'none'})`),
    ...(faded.includes('all') ? ['every property fades (all), the outline of the focus ring with them'] : []),
    ...faded.filter(p => /^outline/.test(p)).map(p => `${p} fades, so the focus ring fades in`),
    ...(field && fades(el, 'box-shadow') && !faded.includes('all') ? ['box-shadow fades, so the field\'s focus line and halo fade in'] : []),
  ];
}
