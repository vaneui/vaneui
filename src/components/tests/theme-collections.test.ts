import { COMPONENT, defaultTheme, themeDefaults, type ThemeExtraClasses } from '../../';

// Utility to compare sets irrespective of order
const toSorted = (arr: string[]) => [...arr].sort();

/**
 * Tailwind classes that correspond to VaneUI boolean props.
 * These must NEVER appear in a component's base class string —
 * use the defaults object with the boolean prop instead.
 *
 * Allowed exceptions (comment with reason in base class):
 * - Child selectors: [&_svg]:pointer-events-none (applies to children, not self)
 * - Conditional selectors: hover:underline, has-[input]:cursor-pointer
 * - CSS resets: appearance-none, ring-transparent
 * - Structural classes with no prop: align-middle, aspect-square
 */
const REPLACEABLE_CLASSES: Record<string, string> = {
  // items
  'items-start': 'itemsStart', 'items-end': 'itemsEnd', 'items-center': 'itemsCenter',
  'items-baseline': 'itemsBaseline', 'items-stretch': 'itemsStretch',
  // justify
  'justify-start': 'justifyStart', 'justify-end': 'justifyEnd', 'justify-center': 'justifyCenter',
  'justify-between': 'justifyBetween', 'justify-around': 'justifyAround', 'justify-evenly': 'justifyEvenly',
  // cursor
  'cursor-pointer': 'cursorPointer', 'cursor-default': 'cursorDefault',
  'cursor-not-allowed': 'cursorNotAllowed', 'cursor-none': 'cursorNone',
  // position
  'relative': 'relative', 'absolute': 'absolute', 'fixed': 'fixed', 'sticky': 'sticky',
  // display
  'flex': 'flex', 'inline-flex': 'inlineFlex', 'block': 'block', 'inline-block': 'inlineBlock',
  'grid': 'grid', 'hidden': 'hidden', 'inline': 'inline', 'contents': 'contents',
  // overflow
  'overflow-auto': 'overflowAuto', 'overflow-hidden': 'overflowHidden',
  'overflow-scroll': 'overflowScroll', 'overflow-visible': 'overflowVisible',
  // direction
  'flex-row': 'row', 'flex-col': 'column',
  'flex-row-reverse': 'rowReverse', 'flex-col-reverse': 'columnReverse',
  // wrap
  'flex-wrap': 'flexWrap', 'flex-nowrap': 'flexNoWrap',
  // font weight
  'font-thin': 'thin', 'font-light': 'light', 'font-normal': 'normal',
  'font-medium': 'medium', 'font-semibold': 'semibold', 'font-bold': 'bold',
  'font-extrabold': 'extrabold', 'font-black': 'black',
  // text align
  'text-left': 'textLeft', 'text-center': 'textCenter',
  'text-right': 'textRight', 'text-justify': 'textJustify',
  'text-start': 'textStart', 'text-end': 'textEnd',
  // text decoration
  'underline': 'underline', 'line-through': 'lineThrough', 'no-underline': 'noUnderline',
  // text transform
  'uppercase': 'uppercase', 'lowercase': 'lowercase', 'capitalize': 'capitalize',
  // width
  'w-full': 'wFull', 'w-fit': 'wFit', 'w-auto': 'wAuto', 'w-screen': 'wScreen',
  // height
  'h-full': 'hFull', 'h-fit': 'hFit', 'h-auto': 'hAuto', 'h-screen': 'hScreen',
  // display (stragglers)
  'inline-grid': 'inlineGrid', 'table': 'table', 'table-cell': 'tableCell',
  // position (straggler)
  'static': 'static',
  // justify (stragglers)
  'justify-stretch': 'justifyStretch', 'justify-baseline': 'justifyBaseline',
  // wrap (straggler)
  'flex-wrap-reverse': 'flexWrapReverse',
  // cursor (stragglers)
  'cursor-text': 'cursorText', 'cursor-move': 'cursorMove', 'cursor-wait': 'cursorWait',
  // pointer events
  'pointer-events-none': 'pointerEventsNone', 'pointer-events-auto': 'pointerEventsAuto',
  // font style / family
  'italic': 'italic', 'not-italic': 'notItalic',
  'font-sans': 'sans', 'font-serif': 'serif', 'font-mono': 'mono', 'font-heading': 'heading',
  'font-extralight': 'extralight',
  // text decoration / transform (stragglers)
  'overline': 'overline', 'normal-case': 'normalCase',
  // shape (border radius)
  'rounded-full': 'pill', 'rounded-none': 'sharp',
  // transition
  'transition': 'transition', 'transition-none': 'noTransition',
  // background / list style
  'bg-transparent': 'transparent', 'list-disc': 'disc', 'list-decimal': 'decimal',
  // truncation / line clamp
  'truncate': 'truncate', 'line-clamp-2': 'lineClamp2', 'line-clamp-3': 'lineClamp3',
  'line-clamp-4': 'lineClamp4', 'line-clamp-5': 'lineClamp5', 'line-clamp-none': 'noTruncate',
  // letter spacing
  'tracking-tighter': 'trackingTighter', 'tracking-tight': 'trackingTight',
  'tracking-normal': 'trackingNormal', 'tracking-wide': 'trackingWide',
  'tracking-wider': 'trackingWider', 'tracking-widest': 'trackingWidest',
  // whitespace
  'whitespace-nowrap': 'whitespaceNowrap', 'whitespace-normal': 'whitespaceNormal',
  'whitespace-pre': 'whitespacePre', 'whitespace-pre-wrap': 'whitespacePreWrap',
  'whitespace-pre-line': 'whitespacePreLine', 'whitespace-break-spaces': 'whitespaceBreakSpaces',
  // object fit
  'object-cover': 'objectCover', 'object-contain': 'objectContain', 'object-fill': 'objectFill',
  'object-none': 'objectNone', 'object-scale-down': 'objectScaleDown',
  // overflow (stragglers — axis + clip)
  'overflow-clip': 'overflowClip',
  'overflow-x-auto': 'overflowXAuto', 'overflow-y-auto': 'overflowYAuto',
  'overflow-x-hidden': 'overflowXHidden', 'overflow-y-hidden': 'overflowYHidden',
  'overflow-x-clip': 'overflowXClip', 'overflow-y-clip': 'overflowYClip',
  'overflow-x-visible': 'overflowXVisible', 'overflow-y-visible': 'overflowYVisible',
  'overflow-x-scroll': 'overflowXScroll', 'overflow-y-scroll': 'overflowYScroll',
};

describe('Theme structure consistency', () => {
  test('COMPONENT contains the same items as ThemeProps (defaultTheme keys)', () => {
    const componentList = Array.from(COMPONENT);
    const themeKeys = Object.keys(defaultTheme);

    expect(toSorted(themeKeys)).toEqual(toSorted(componentList));
  });

  test('ThemeExtraClasses contains all items from COMPONENT (including checkbox nested structure)', () => {
    // This literal is intentionally exhaustive; TypeScript will error if ThemeExtraClasses
    // is missing any key found in COMPONENT, providing compile-time safety.
    const allExtraClasses: ThemeExtraClasses = {
      button: {},
      iconButton: {},
      badge: {},
      chip: {},
      code: {},
      kbd: {},
      mark: {},
      icon: {},
      card: {},
      field: { main: {}, label: {}, description: {}, error: {} },
      alert: {},
      spinner: {},
      progress: { main: {}, fill: {} },
      divider: {},
      container: {},
      row: {},
      col: {},
      stack: {},
      section: {},
      grid2: {},
      grid3: {},
      grid4: {},
      grid5: {},
      grid6: {},
      pageTitle: {},
      sectionTitle: {},
      title: {},
      text: {},
      blockquote: {},
      blockquoteCite: {},
      link: {},
      list: {},
      listItem: {},
      checkbox: { input: {}, check: {}, wrapper: {} },
      label: {},
      img: {},
      input: {},
      inputErrorIcon: {},
      inputWrapper: {},
      textarea: {},
      select: {},
      selectChevron: {},
      selectWrapper: {},
      switch: { input: {}, thumb: {}, wrapper: {} },
      radio: { input: {}, dot: {}, wrapper: {} },
      radioGroup: {},
      overlay: {},
      modal: {},
      popup: {},
      tooltip: {},
      menu: {},
      navLink: {},
      table: {},
      inputSection: {},
      avatar: {},
      avatarGroup: {},
      skeleton: {},
      breadcrumb: { main: {}, list: {}, item: {}, separator: {} },
      segmentedControl: { main: {}, item: {} },
      accordion: { main: {}, item: {}, summary: {}, content: {}, chevron: {} },
    };

    // At runtime, also ensure the keys align with COMPONENT
    const extraKeys = Object.keys(allExtraClasses);
    const componentList = Array.from(COMPONENT);

    expect(toSorted(extraKeys)).toEqual(toSorted(componentList));
  });

  test('No replaceable Tailwind classes in component base class strings', () => {
    // Base class strings should use boolean prop defaults instead of hardcoded
    // Tailwind classes when a corresponding boolean prop exists.
    //
    // Exceptions (not flagged):
    // - Child selectors like [&_svg]:pointer-events-none
    // - Conditional selectors like hover:underline, has-[...]:cursor-pointer
    // - Classes inside arbitrary value brackets like [--icon-size:...]
    const violations: string[] = [];

    function checkBase(name: string, base: string) {
      const tokens = base.split(/\s+/);
      for (const token of tokens) {
        // Skip child/variant/conditional selectors (contain : before the class)
        if (token.includes(':')) continue;
        // Skip arbitrary value brackets
        if (token.includes('[')) continue;

        if (REPLACEABLE_CLASSES[token]) {
          violations.push(
            `${name}: base class "${token}" should use ` +
            `"${REPLACEABLE_CLASSES[token]}" in defaults instead`
          );
        }
      }
    }

    for (const key of Object.keys(defaultTheme)) {
      const value = (defaultTheme as unknown as Record<string, unknown>)[key];
      if (value && typeof value === 'object' && 'base' in value && typeof (value as { base: unknown }).base === 'string') {
        checkBase(key, (value as { base: string }).base);
      } else if (value && typeof value === 'object') {
        // Handle nested themes (checkbox.input, checkbox.wrapper, modal.content, etc.)
        for (const subKey of Object.keys(value)) {
          const subTheme = (value as Record<string, unknown>)[subKey];
          if (subTheme && typeof subTheme === 'object' && 'base' in subTheme && typeof (subTheme as { base: unknown }).base === 'string') {
            checkBase(`${key}.${subKey}`, (subTheme as { base: string }).base);
          }
        }
      }
    }

    expect(violations).toEqual([]);
  });

  test('themeDefaults aggregator covers every component in defaultTheme', () => {
    // Every leaf ComponentTheme in defaultTheme must have a corresponding entry
    // in the themeDefaults aggregator (theme/defaults.ts). This ensures all
    // component defaults are customizable via ThemeProvider's themeDefaults prop.
    const missing: string[] = [];

    for (const key of Object.keys(defaultTheme)) {
      const themeValue = (defaultTheme as unknown as Record<string, unknown>)[key];
      const defaultsValue = (themeDefaults as unknown as Record<string, unknown>)[key];

      if (themeValue && typeof themeValue === 'object' && 'defaults' in themeValue) {
        // Flat component (e.g., badge, divider, iconButton)
        if (defaultsValue === undefined) {
          missing.push(key);
        }
      } else if (themeValue && typeof themeValue === 'object') {
        // Nested component group (e.g., button.main, modal.content, menu.item)
        if (defaultsValue === undefined) {
          // Entire group missing
          for (const subKey of Object.keys(themeValue)) {
            missing.push(`${key}.${subKey}`);
          }
        } else if (typeof defaultsValue === 'object') {
          for (const subKey of Object.keys(themeValue)) {
            if ((defaultsValue as Record<string, unknown>)[subKey] === undefined) {
              missing.push(`${key}.${subKey}`);
            }
          }
        }
      }
    }

    if (missing.length > 0) {
      throw new Error(
        `The following components are in defaultTheme but missing from themeDefaults aggregator ` +
        `(src/components/ui/theme/defaults.ts):\n` +
        missing.map(k => `  - ${k}`).join('\n') +
        `\n\nEvery component must have its defaults in the aggregator ` +
        `so they are customizable via ThemeProvider.`
      );
    }

    expect(missing).toEqual([]);
  });
});
