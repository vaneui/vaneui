import '@testing-library/jest-dom';
import type React from 'react';
import { render } from '@testing-library/react';
import {
  ThemeProvider, Input, Textarea, Select, Checkbox, Radio, RadioGroup, Switch, SegmentedControl,
  SegmentedControlItem, Label, Field, Avatar, AvatarGroup, Accordion, AccordionItem, Button, Badge,
} from '../../index';
import type { ThemeDefaults } from '../themeTypes';

/*
 * Context matrix: where a component's size can come from, crossed with every parent that hands
 * its size down. The order, from strongest to weakest:
 *
 *   1. a size prop on the component itself
 *   2. a size chosen on the parent around it (a prop, or a ThemeProvider default for the parent)
 *   3. a ThemeProvider default for the component
 *   4. the parent's own built-in size (Label and Field are sm)
 *   5. the component's own built-in size
 *
 * Every cell renders the component in its parent under a ThemeProvider and reads the size the
 * component resolved (data-size), the way a user sees it: the control's height and text follow it.
 */

type Size = 'xs' | 'sm' | 'md' | 'lg' | 'xl';
type SizeProps = Partial<Record<Size, boolean>>;
const sized = (size?: Size): SizeProps => (size ? { [size]: true } : {});

interface Control {
  name: string;
  /** themeDefaults that set this control's own size */
  node: (size: Size) => ThemeDefaults;
  render: (props: SizeProps) => React.ReactElement;
  /** the element whose data-size is the control's size */
  find: (root: HTMLElement) => Element | null;
  builtIn: Size;
}

const controls: Control[] = [
  { name: 'Input', node: s => ({ input: { [s]: true } }), builtIn: 'sm',
    render: p => <Input aria-label="Name" {...p} />, find: r => r.querySelector('input') },
  { name: 'Textarea', node: s => ({ textarea: { [s]: true } }), builtIn: 'sm',
    render: p => <Textarea aria-label="Note" {...p} />, find: r => r.querySelector('textarea') },
  { name: 'Select', node: s => ({ select: { [s]: true } }), builtIn: 'sm',
    render: p => <Select aria-label="Plan" {...p}><option>Free</option></Select>, find: r => r.querySelector('select') },
  { name: 'Checkbox', node: s => ({ checkbox: { input: { [s]: true } } }), builtIn: 'md',
    render: p => <Checkbox aria-label="Terms" {...p} />, find: r => r.querySelector('input[type="checkbox"]:not([role])') },
  { name: 'Radio', node: s => ({ radio: { input: { [s]: true } } }), builtIn: 'md',
    render: p => <Radio aria-label="Pro" value="pro" {...p} />, find: r => r.querySelector('input[type="radio"]') },
  { name: 'Switch', node: s => ({ switch: { input: { [s]: true } } }), builtIn: 'md',
    render: p => <Switch aria-label="Alerts" {...p} />, find: r => r.querySelector('input[role="switch"]') },
  { name: 'SegmentedControl', node: s => ({ segmentedControl: { main: { [s]: true } } }), builtIn: 'sm',
    render: p => <SegmentedControl aria-label="View" {...p}><SegmentedControlItem value="a">A</SegmentedControlItem></SegmentedControl>,
    find: r => r.querySelector('.vane-segmented-control') },
  { name: 'RadioGroup', node: s => ({ radioGroup: { [s]: true } }), builtIn: 'md',
    render: p => <RadioGroup aria-label="Plan" {...p}><Radio aria-label="Pro" value="pro" /></RadioGroup>,
    find: r => r.querySelector('[role="radiogroup"]') },
];

interface Parent {
  name: string;
  node: (size: Size) => ThemeDefaults;
  wrap: (child: React.ReactElement, props: SizeProps) => React.ReactElement;
  builtIn: Size;
}

const parents: Parent[] = [
  { name: 'Label', node: s => ({ label: { [s]: true } }), builtIn: 'sm',
    wrap: (child, p) => <Label {...p}>Name {child}</Label> },
  { name: 'Field', node: s => ({ field: { main: { [s]: true } } }), builtIn: 'sm',
    wrap: (child, p) => <Field label="Name" {...p}>{child}</Field> },
];

function sizeOf(ui: React.ReactElement, themeDefaults: ThemeDefaults, find: Control['find']): string | null {
  const { container, unmount } = render(<ThemeProvider themeDefaults={themeDefaults}>{ui}</ThemeProvider>);
  const size = find(container)?.getAttribute('data-size') ?? null;
  unmount();
  return size;
}

const merge = (...parts: ThemeDefaults[]): ThemeDefaults => {
  const out: Record<string, unknown> = {};
  for (const part of parts) {
    for (const [key, value] of Object.entries(part)) {
      const current = out[key];
      out[key] = current && typeof current === 'object' && value && typeof value === 'object'
        ? { ...current, ...value }
        : value;
    }
  }
  return out as ThemeDefaults;
};

describe('a control takes the size it should from its parent, the ThemeProvider and its own props', () => {
  describe.each(controls)('$name', (control) => {
    it('alone: its own default, or the provider default for it', () => {
      expect(sizeOf(control.render({}), {}, control.find)).toBe(control.builtIn);
      expect(sizeOf(control.render({}), control.node('lg'), control.find)).toBe('lg');
      expect(sizeOf(control.render(sized('xs')), control.node('lg'), control.find)).toBe('xs');
    });

    describe.each(parents)('in a $name', (parent) => {
      const cell = (opts: { own?: Size; parentProp?: Size; providerControl?: Size; providerParent?: Size }) => sizeOf(
        parent.wrap(control.render(sized(opts.own)), sized(opts.parentProp)),
        merge(
          opts.providerControl ? control.node(opts.providerControl) : {},
          opts.providerParent ? parent.node(opts.providerParent) : {},
        ),
        control.find,
      );

      it("takes the parent's built-in size when nothing else is set", () => {
        expect(cell({})).toBe(parent.builtIn);
      });
      it("takes a ThemeProvider default for the control over the parent's built-in size", () => {
        expect(cell({ providerControl: 'lg' })).toBe('lg');
        expect(cell({ providerControl: 'xl' })).toBe('xl');
      });
      it('takes a size chosen on the parent over a ThemeProvider default for the control', () => {
        expect(cell({ providerControl: 'lg', parentProp: 'xs' })).toBe('xs');
        expect(cell({ providerControl: 'lg', providerParent: 'xl' })).toBe('xl');
        expect(cell({ parentProp: 'md' })).toBe('md');
        expect(cell({ providerParent: 'lg' })).toBe('lg');
      });
      it('keeps its own size prop over everything', () => {
        expect(cell({ own: 'md', parentProp: 'xs', providerControl: 'lg', providerParent: 'xl' })).toBe('md');
      });
    });
  });

  it('a Field that renders its own control follows the same order', () => {
    const find = (r: HTMLElement) => r.querySelector('input');
    expect(sizeOf(<Field type="email" label="Email" />, { input: { lg: true } }, find)).toBe('lg');
    expect(sizeOf(<Field type="email" label="Email" xs />, { input: { lg: true } }, find)).toBe('xs');
    expect(sizeOf(<Field type="email" label="Email" />, {}, find)).toBe('sm');
  });

  it('the label of a Field follows the size the Field chose, not a control default', () => {
    const find = (r: HTMLElement) => r.querySelector('label');
    expect(sizeOf(<Field label="Email"><Input /></Field>, { input: { lg: true } }, find)).toBe('sm');
    expect(sizeOf(<Field label="Email" lg><Input /></Field>, { input: { sm: true } }, find)).toBe('lg');
  });

  it("an invalid Input's error icon has the Input's size, wherever it came from", () => {
    const sizes = (ui: React.ReactElement, defaults: ThemeDefaults) => {
      const { container, unmount } = render(<ThemeProvider themeDefaults={defaults}>{ui}</ThemeProvider>);
      const result = [container.querySelector('input'), container.querySelector('.vane-input-error-icon')]
        .map(el => el?.getAttribute('data-size'));
      unmount();
      return result;
    };
    expect(sizes(<Input aria-label="Name" invalid />, { input: { lg: true } })).toEqual(['lg', 'lg']);
    expect(sizes(<Label>Name <Input invalid /></Label>, { input: { lg: true } })).toEqual(['lg', 'lg']);
    expect(sizes(<Label xl>Name <Input invalid /></Label>, { input: { lg: true } })).toEqual(['xl', 'xl']);
  });
});

describe('the radios of a RadioGroup', () => {
  const radioSize = (ui: React.ReactElement, defaults: ThemeDefaults = {}) =>
    sizeOf(ui, defaults, r => r.querySelector('input[type="radio"]'));
  const group = (props: SizeProps = {}, radio: SizeProps = {}) => (
    <RadioGroup aria-label="Plan" {...props}><Label row><Radio value="pro" {...radio} />Pro</Label></RadioGroup>
  );

  it('take the size the group chose, by prop or ThemeProvider', () => {
    expect(radioSize(group({ lg: true }))).toBe('lg');
    expect(radioSize(group(), { radioGroup: { lg: true } })).toBe('lg');
    expect(radioSize(group({ xs: true }), { radio: { input: { lg: true } } })).toBe('xs');
  });
  it("take their own ThemeProvider default over the option Label's built-in size", () => {
    expect(radioSize(group(), { radio: { input: { lg: true } } })).toBe('lg');
    expect(radioSize(group())).toBe('sm');
  });
  it('keep their own size prop', () => {
    expect(radioSize(group({ lg: true }, { xs: true }), { radioGroup: { xl: true } })).toBe('xs');
  });
  it('follow a Field around the group', () => {
    expect(radioSize(<Field label="Plan" lg>{group()}</Field>, { radio: { input: { sm: true } } })).toBe('lg');
  });
});

describe('the avatars of an AvatarGroup', () => {
  const avatarSizes = (ui: React.ReactElement, defaults: ThemeDefaults = {}) => {
    const { container, unmount } = render(<ThemeProvider themeDefaults={defaults}>{ui}</ThemeProvider>);
    const result = Array.from(container.querySelectorAll('.vane-avatar')).map(el => el.getAttribute('data-size'));
    unmount();
    return result;
  };
  const group = (props: SizeProps = {}) => (
    <AvatarGroup aria-label="Team" max={1} {...props}><Avatar name="Ada Lovelace" /><Avatar name="Alan Turing" /></AvatarGroup>
  );

  it('take a ThemeProvider default for Avatar over the group built-in size, the "+N" avatar too', () => {
    expect(avatarSizes(group(), { avatar: { lg: true } })).toEqual(['lg', 'lg']);
  });
  it('take the size the group chose', () => {
    expect(avatarSizes(group({ sm: true }), { avatar: { lg: true } })).toEqual(['sm', 'sm']);
    expect(avatarSizes(group(), { avatar: { lg: true }, avatarGroup: { xs: true } })).toEqual(['xs', 'xs']);
    expect(avatarSizes(group())).toEqual(['md', 'md']);
  });
});

describe('the segments of a SegmentedControl and the items of an Accordion', () => {
  const read = (ui: React.ReactElement, defaults: ThemeDefaults, selector: string) =>
    sizeOf(ui, defaults, r => r.querySelector(selector));
  const segments = (props: SizeProps = {}) => (
    <SegmentedControl aria-label="View" {...props}><SegmentedControlItem value="a">A</SegmentedControlItem></SegmentedControl>
  );
  const accordion = (props: SizeProps = {}) => (
    <Accordion {...props}><AccordionItem title="One">Body</AccordionItem></Accordion>
  );

  it('take a ThemeProvider default for the part when the parent chose nothing', () => {
    expect(read(segments(), { segmentedControl: { item: { lg: true } } }, '.vane-segmented-control-item')).toBe('lg');
    expect(read(accordion(), { accordion: { item: { lg: true } } }, 'details')).toBe('lg');
  });
  it('take the size the parent chose', () => {
    expect(read(segments({ xs: true }), { segmentedControl: { item: { lg: true } } }, '.vane-segmented-control-item')).toBe('xs');
    expect(read(segments(), { segmentedControl: { main: { xl: true }, item: { lg: true } } }, '.vane-segmented-control-item')).toBe('xl');
    expect(read(accordion({ xs: true }), { accordion: { item: { lg: true } } }, 'details')).toBe('xs');
    expect(read(accordion(), { accordion: { main: { xl: true }, item: { lg: true } } }, 'details')).toBe('xl');
  });
});

describe('themeOverride that replaces defaults with a spread', () => {
  // the documented pattern: `theme.button.main.defaults = { ...theme.button.main.defaults, filled: true }`
  const attr = (override: (t: Parameters<NonNullable<React.ComponentProps<typeof ThemeProvider>['themeOverride']>>[0]) => void, ui: React.ReactElement, selector: string, name: string) => {
    const { container, unmount } = render(
      <ThemeProvider themeOverride={(t) => { override(t); return t; }}>{ui}</ThemeProvider>
    );
    const value = container.querySelector(selector)?.getAttribute(name);
    unmount();
    return value;
  };

  it.each([
    [{ lg: true }, 'data-size', 'lg'],
    [{ xl: true }, 'data-size', 'xl'],
    [{ xs: true }, 'data-size', 'xs'],
    [{ ghost: true }, 'data-variant', 'ghost'],
    [{ filled: true }, 'data-variant', 'filled'],
    [{ danger: true }, 'data-appearance', 'danger'],
    [{ accent: true }, 'data-appearance', 'accent'],
  ])('on button.main, adding %j wins over the old key of its group', (extra, name, value) => {
    expect(attr(t => { t.button.main.defaults = { ...t.button.main.defaults, ...extra }; }, <Button>Save</Button>, 'button', name)).toBe(value);
  });

  it('on a flat node (badge) and a sub-theme (checkbox.input) too', () => {
    expect(attr(t => { t.badge.defaults = { ...t.badge.defaults, lg: true, success: true }; }, <Badge>New</Badge>, '.vane-badge', 'data-size')).toBe('lg');
    expect(attr(t => { t.badge.defaults = { ...t.badge.defaults, lg: true, success: true }; }, <Badge>New</Badge>, '.vane-badge', 'data-appearance')).toBe('success');
    expect(attr(t => { t.checkbox.input.defaults = { ...t.checkbox.input.defaults, xl: true }; }, <Checkbox aria-label="x" />, 'input', 'data-size')).toBe('xl');
  });

  it('an edit of the defaults object in place counts too', () => {
    expect(attr(t => { Object.assign(t.button.main.defaults, { xl: true }); }, <Button>Save</Button>, 'button', 'data-size')).toBe('xl');
  });

  it('a key it turns off stays off, and a size prop still wins', () => {
    expect(attr(t => { t.button.main.defaults = { ...t.button.main.defaults, outline: false, ghost: true }; }, <Button>Save</Button>, 'button', 'data-variant')).toBe('ghost');
    expect(attr(t => { t.button.main.defaults = { ...t.button.main.defaults, lg: true }; }, <Button xs>Save</Button>, 'button', 'data-size')).toBe('xs');
  });

  it('a themeDefaults on the same provider still wins over it', () => {
    const { container } = render(
      <ThemeProvider
        themeOverride={(t) => { t.button.main.defaults = { ...t.button.main.defaults, lg: true }; return t; }}
        themeDefaults={{ button: { main: { xl: true } } }}
      >
        <Button>Save</Button>
      </ThemeProvider>
    );
    expect(container.querySelector('button')).toHaveAttribute('data-size', 'xl');
  });
});

describe('ThemeProvider dev warning for customizations that match no theme node', () => {
  let warn: jest.SpyInstance;
  beforeEach(() => { warn = jest.spyOn(console, 'warn').mockImplementation(() => {}); });
  afterEach(() => warn.mockRestore());

  it('stays silent for a branch that is undefined or null (a conditional theme)', () => {
    const compact = false;
    render(
      <ThemeProvider
        themeDefaults={{ button: compact ? { main: { xs: true } } : undefined, card: { main: undefined }, badge: null as never }}
        extraClasses={{ badge: null as never, chip: undefined }}
      >
        <Button>Save</Button>
      </ThemeProvider>
    );
    expect(warn).not.toHaveBeenCalled();
  });

  it('still warns for the flat form of a component with sub-themes', () => {
    render(<ThemeProvider themeDefaults={{ button: { filled: true } as never }}><Button>Save</Button></ThemeProvider>);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('"button.filled"'));
  });
});
