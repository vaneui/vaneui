import React from 'react';
import * as library from '../../index';
import { ComponentKeys, ThemeProvider } from '../../index';
import { PropDescriptions } from '../ui/props';
import { COMPONENTS, draw, drawComponent, firstOf, type Drawn, type UntypedProps } from './utils/everyComponent';

// Some props got a second, clearer name: the old name stays and is deprecated. The rule is the same
// for every component, so these tests walk all of them: a component that does something with the old
// name must do the same with the new one, whichever of the two an app writes.

// each test draws every component several times
jest.setTimeout(60_000);

type Renamed = {
  old: string;
  new: string;
  value: unknown;
  /** a second value of the prop, for both names at once */
  other: unknown;
  /** how many components the old name changes: fewer means it stopped working somewhere */
  atLeast: number;
};

const FLAG = { value: true, other: false };
/** `prefix`, `suffix`, `content` and `radioGroup` are props of a few components: propAliases-components.test.tsx. */
const RENAMED: Renamed[] = [
  { old: 'tag', new: 'as', value: 'section', other: 'article', atLeast: 72 },
  { old: 'desktopHide', new: 'laptopHide', ...FLAG, atLeast: 68 },
  { old: 'desktopShow', new: 'laptopShow', ...FLAG, atLeast: 68 },
  { old: 'desktopStack', new: 'laptopStack', ...FLAG, atLeast: 9 },
  { old: 'desktopWFull', new: 'laptopWFull', ...FLAG, atLeast: 60 },
  { old: 'flexNoWrap', new: 'flexNowrap', ...FLAG, atLeast: 38 },
];
const RENAMED_FLAGS = RENAMED.filter(r => r.value === true);

/** What a component draws and says with these props. A warning may name the prop the app wrote. */
const see = (name: string, props: UntypedProps = {}): string => {
  const { html, warnings }: Drawn = draw(drawComponent(name, props));
  return [html, ...warnings.map(w => w.replace(/ as="/g, ' tag="'))].join('\n');
};

/** The components on which the old name does something. `as` is no prop of ModalCloseButton, nor is `tag`. */
const takers = (r: Renamed): string[] => {
  const names = COMPONENTS.filter(name => name !== 'ModalCloseButton' && see(name, { [r.old]: r.value }) !== see(name));
  expect(names.length).toBeGreaterThanOrEqual(r.atLeast);
  return names;
};

describe.each(RENAMED)('$new, the new name of $old', (r) => {
  it('draws exactly what the old name draws, on every component that takes it', () => {
    const different = takers(r).filter(name => see(name, { [r.new]: r.value }) !== see(name, { [r.old]: r.value }));
    expect(firstOf(different)).toEqual([]);
  });

  it('wins over the old name on the same element, and the old one counts when it is undefined', () => {
    const wrong = takers(r).flatMap(name => [
      ['new wins', { [r.old]: r.value, [r.new]: r.other }, { [r.old]: r.other }],
      ['new wins, written first', { [r.new]: r.value, [r.old]: r.other }, { [r.old]: r.value }],
      ['undefined is not given', { [r.old]: r.value, [r.new]: undefined }, { [r.old]: r.value }],
      ['both the same', { [r.old]: r.value, [r.new]: r.value }, { [r.old]: r.value }],
    ].filter(([, both, one]) => see(name, both as UntypedProps) !== see(name, one as UntypedProps)).map(([rule]) => `${name}: ${rule as string}`));
    expect(firstOf(wrong)).toEqual([]);
  });

  it('never reaches the page as an attribute, and neither does the old name', () => {
    // a string, because React writes an unknown prop on an element only when it is one
    const value = r.value === true ? 'yes' : r.value;
    const attribute = new RegExp(`\\s(?:${r.old}|${r.new})=`, 'i');
    const leaking = takers(r).filter(name => attribute.test(draw(drawComponent(name, { [r.old]: value, [r.new]: value })).html));
    expect(firstOf(leaking)).toEqual([]);
  });
});

describe('as and tag on a component element', () => {
  // a router's link is a component, and gets the props instead of an element
  let received: Record<string, unknown>[] = [];
  const Router = ({ children, ...props }: { children?: React.ReactNode }) => {
    received.push(props);
    return <div data-router="">{children}</div>;
  };
  const props = (name: string, given: UntypedProps) => {
    received = [];
    const { html } = draw(drawComponent(name, given));
    return { html, first: Object.keys(received[0] ?? {}).sort() };
  };

  it('as={Component} hands the component the same props as tag={Component}, without either name', () => {
    const wrong = COMPONENTS.filter(name => name !== 'ModalCloseButton').filter(name => {
      const old = props(name, { tag: Router });
      if (!old.first.length) return false; // PopupTrigger, which draws only its child
      const now = props(name, { as: Router });
      return now.html !== old.html || now.first.join() !== old.first.join() || now.first.includes('as') || now.first.includes('tag');
    });
    expect(firstOf(wrong)).toEqual([]);
  });

  it('a disabled link stays the plain placeholder <a>, whatever as names', () => {
    const link = (name: string, given: UntypedProps = {}) => draw(drawComponent(name, { href: '/page', disabled: true, ...given })).html;
    // MenuItem draws a placeholder of its own: an <a> with the menuitem role and no href
    const placeholder = [...COMPONENTS.filter(name => link(name).includes('role="link"')), 'MenuItem'];
    expect(placeholder).toEqual(expect.arrayContaining(['Button', 'IconButton', 'NavLink', 'Badge', 'Chip', 'Code', 'Link']));
    const wrong = placeholder.filter(name => link(name, { as: Router }) !== link(name) || link(name, { as: 'span' }) !== link(name));
    expect(firstOf(wrong)).toEqual([]);
  });

  it('with href and disabled every other component does the same with either name', () => {
    const wrong = COMPONENTS.filter(name => name !== 'ModalCloseButton').filter(name => [{ href: '/page' }, { disabled: true }, { href: '/page', disabled: true }]
      .some(state => ['button', 'a', 'span', Router].some(element =>
        see(name, { ...state, as: element }) !== see(name, { ...state, tag: element }))));
    expect(firstOf(wrong)).toEqual([]);
  });
});

describe('the new on/off names in their category', () => {
  const conflicts = (name: string, props: UntypedProps) =>
    draw(drawComponent(name, props)).warnings.filter(w => w.includes('conflicting'));

  it.each(RENAMED_FLAGS)('$new next to $old is one choice, not a conflict', (r) => {
    // the pair must also work: a name the library does not know would warn about nothing
    expect(see('Card', { [r.new]: true, [r.old]: true })).toBe(see('Card', { [r.old]: true }));
    expect(see('Card', { [r.new]: true })).toBe(see('Card', { [r.old]: true }));
    expect(conflicts('Card', { [r.new]: true, [r.old]: true })).toEqual([]);
  });

  it.each([
    ['laptopHide', 'desktopHide', 'tabletHide', 'hide'],
    ['laptopShow', 'desktopShow', 'mobileShow', 'show'],
    ['laptopStack', 'desktopStack', 'mobileStack', 'breakpoint'],
    ['laptopWFull', 'desktopWFull', 'tabletWFull', 'responsiveWidth'],
    ['flexNowrap', 'flexNoWrap', 'flexWrapReverse', 'wrap'],
  ])('%s and %s warn next to %s, once, naming both props', (now, old, other, category) => {
    for (const name of [now, old]) {
      const warnings = conflicts('Row', { [name]: true, [other]: true });
      expect(warnings).toHaveLength(1);
      expect(warnings[0]).toContain(`conflicting ${category} props`);
      expect(warnings[0]).toContain(other);
      expect(warnings[0]).toMatch(new RegExp(`${now}|${old}`));
    }
    expect(conflicts('Row', { [now]: true, [old]: true, [other]: true })).toHaveLength(1);
  });

  it.each([
    ['laptopStack', 'desktopStack', ['tabletStack', 'mobileStack']],
    ['laptopHide', 'desktopHide', ['tabletHide', 'mobileHide']],
    ['laptopShow', 'desktopShow', ['tabletShow', 'mobileShow']],
    ['laptopWFull', 'desktopWFull', ['tabletWFull', 'mobileWFull']],
  ])('the widest wins: %s, and %s', (now, old, narrower) => {
    const html = (props: UntypedProps) => draw(drawComponent('Row', props)).html;
    const widest = html({ [old]: true });
    for (const name of narrower) {
      expect(html({ [name]: true })).not.toBe(widest);
      expect(html({ [name]: true, [now]: true })).toBe(widest);
      expect(html({ [name]: true, [old]: true })).toBe(widest);
    }
  });

  it('emits the class that does the work, below the same 1280px', () => {
    expect(see('Row', { laptopStack: true })).toContain('max-desktop:flex-col');
    expect(see('Row', { laptopHide: true })).toContain('max-desktop:hidden');
    expect(see('Row', { laptopShow: true })).toContain('desktop:hidden');
    expect(see('Row', { laptopWFull: true })).toContain('max-desktop:w-full');
    expect(see('Row', { flexNowrap: true })).toContain('flex-nowrap');
  });

  it('draws the lines of a divided Row the same, whichever name stacks it', () => {
    const divided = see('Row', { divided: true, desktopStack: true });
    expect(divided).not.toBe(see('Row', { divided: true }));
    expect(see('Row', { divided: true, laptopStack: true })).toBe(divided);
    const reversed = see('Row', { divided: true, rowReverse: true, desktopStack: true });
    expect(see('Row', { divided: true, rowReverse: true, laptopStack: true })).toBe(reversed);
  });
});

describe('the lists of names an app or a tool reads', () => {
  const DEPRECATED = {
    desktopHide: 'laptopHide',
    desktopShow: 'laptopShow',
    desktopStack: 'laptopStack',
    desktopWFull: 'laptopWFull',
    flexNoWrap: 'flexNowrap',
    radiogroup: 'radioGroup',
  };
  const keys = ComponentKeys as Record<string, readonly string[]>;

  it('ComponentKeys lists the new name right before the old one', () => {
    expect(keys.hide).toEqual(['laptopHide', 'desktopHide', 'tabletHide', 'mobileHide']);
    expect(keys.show).toEqual(['laptopShow', 'desktopShow', 'tabletShow', 'mobileShow']);
    expect(keys.breakpoint).toEqual(['laptopStack', 'desktopStack', 'tabletStack', 'mobileStack']);
    expect(keys.responsiveWidth).toEqual(['laptopWFull', 'desktopWFull', 'tabletWFull', 'mobileWFull']);
    expect(keys.wrap).toEqual(['flexWrap', 'flexNowrap', 'flexNoWrap', 'flexWrapReverse']);
    expect(keys.control).toEqual(['textInput', 'textarea', 'select', 'checkbox', 'switch', 'radioGroup', 'radiogroup']);
  });

  it('DeprecatedKeys, exported from the package root, maps every deprecated on/off prop to its new name', () => {
    expect((library as Record<string, unknown>).DeprecatedKeys).toEqual(DEPRECATED);
  });

  it('DeprecatedKeys and ComponentKeys agree', () => {
    const deprecated = Object.entries((library as Record<string, unknown>).DeprecatedKeys as Record<string, string> ?? {});
    expect(deprecated).not.toEqual([]);
    const names = Object.values(keys).flat();
    // each pair sits in one category, new before old, and a new name is not itself deprecated
    const misplaced = deprecated.filter(([old, now]) =>
      !Object.values(keys).some(category => category.includes(now) && category.indexOf(old) === category.indexOf(now) + 1)
      || deprecated.some(([other]) => other === now));
    expect(misplaced).toEqual([]);
    // no key of ComponentKeys carries an old word without being listed
    const unlisted = names.filter(name => /^desktop|NoWrap$|^radiogroup$/.test(name) && !deprecated.some(([old]) => old === name));
    expect(unlisted).toEqual([]);
  });

  it('PropDescriptions describes both, and says which one is deprecated and what to write instead', () => {
    const find = (name: string) => Object.values(PropDescriptions).flatMap(({ props }) => (name in props ? [props[name].description] : []));
    for (const [old, now] of Object.entries(DEPRECATED)) {
      expect({ [now]: find(now) }).toEqual({ [now]: [expect.any(String)] });
      expect({ [old]: find(old) }).toEqual({ [old]: [expect.stringMatching(/deprecated/i)] });
      expect(find(old)[0]).toContain(now);
      expect(find(now)[0]).not.toMatch(/deprecated/i);
    }
  });
});

describe('the console', () => {
  it('no deprecated name is reported when it is used', () => {
    const { warnings } = draw(
      <ThemeProvider themeDefaults={{ row: { desktopStack: true } }} extraClasses={{ row: { flexNoWrap: 'mine' } }}>
        {drawComponent('Row', { tag: 'nav', desktopHide: true, desktopShow: true, desktopStack: true, desktopWFull: true, flexNoWrap: true })}
        {drawComponent('Input', { startSection: '$', endSection: 'USD' })}
        {drawComponent('PopupTrigger', { popup: 'Popup' })}
      </ThemeProvider>,
    );
    expect(warnings).toEqual([]);
  });
});
