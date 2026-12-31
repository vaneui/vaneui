import '@testing-library/jest-dom';
import type { CSSProperties, ReactElement } from 'react';
import { render } from '@testing-library/react';
import { Checkbox, ComponentKeys, Field, Input, Radio, Select, Switch, ThemeProvider } from '../../index';
import type { CategoryProps } from '../ui/props';
import {
  AlignSelfClassMapper, DisplayClassMapper, HideClassMapper, PositionClassMapper, WidthClassMapper,
} from '../ui/theme/layout';

// A control in a box of its own is placed by that box. On the field alone, a prop leaves the mark or the "$" behind.

type Untyped = Record<string, unknown> & { style?: CSSProperties };

const BOXED: Record<string, (props?: Untyped) => ReactElement> = {
  Checkbox: props => <Checkbox aria-label="Agree" {...props} />,
  Radio: props => <Radio aria-label="Monthly" {...props} />,
  Switch: props => <Switch aria-label="Wi-Fi" {...props} />,
  Select: props => <Select aria-label="Plan" {...props}><option>Pro</option></Select>,
  'Input with a prefix': props => <Input aria-label="Price" prefix="$" {...props} />,
  'Input with a suffix': props => <Input aria-label="Weight" suffix="kg" {...props} />,
  'invalid Input': props => <Input aria-label="Email" invalid {...props} />,
};
const TOGGLES = ['Checkbox', 'Radio', 'Switch'];

function draw(ui: ReactElement) {
  const { container } = render(<ThemeProvider>{ui}</ThemeProvider>);
  const field = container.querySelector<HTMLElement>('input, select')!;
  return { box: container.firstElementChild as HTMLElement, field, container };
}

const mappers = [
  new AlignSelfClassMapper(), new DisplayClassMapper(), new HideClassMapper(), new PositionClassMapper(), new WidthClassMapper(),
];
/** What the library's own mappers write for a prop, so the test names no class. */
const classesOf = (category: string, key: string) =>
  mappers.flatMap(mapper => mapper.getClasses({ [category]: key } as CategoryProps)).join(' ').split(' ').filter(Boolean);

const PLACING = [
  ...(['alignSelf', 'hide', 'show', 'position', 'width', 'responsiveWidth'] as const)
    .flatMap(category => ComponentKeys[category].map(key => [category, key] as const)),
  ['display', 'hidden'] as const,
];

describe.each(Object.entries(BOXED))('a prop that places a %s', (name, control) => {
  // a static wrapper would let go of the chevron and the "$"; e2e/control-placement.spec.ts checks that prop
  const props = TOGGLES.includes(name) ? PLACING : PLACING.filter(([, key]) => key !== 'static');

  it.each(props)('acts on its outer box: %s %s', (category, key) => {
    const classes = classesOf(category, key);
    expect(classes).not.toEqual([]);
    const plain = draw(control());
    const { box, field } = draw(control({ [key]: true }));
    expect(box).toHaveClass(...classes);
    // the field looks the same as without the prop
    expect(field.className).toBe(plain.field.className);
    expect(field).not.toHaveAttribute(key.toLowerCase());
  });

  it('keeps several of them together on the box', () => {
    const { box } = draw(control({ alignSelfEnd: true, tabletHide: true, absolute: true, wFit: true }));
    expect(box).toHaveClass('self-end', 'max-tablet:hidden', 'absolute', 'w-fit');
  });
});

/** Style that places an element, by any of the names CSS has for it. */
const PLACING_STYLE: CSSProperties = {
  alignSelf: 'flex-end', justifySelf: 'end', order: 2, gridArea: '1 / 2', flexGrow: 1, flexShrink: 0,
  position: 'absolute', top: 1, right: 2, bottom: 3, left: 4, zIndex: 5,
  insetInlineStart: 6, insetInlineEnd: 7, insetBlockStart: 8, insetBlockEnd: 9,
  marginTop: 10, marginInlineStart: 11, display: 'none',
};
const WIDTH_STYLE: CSSProperties = {
  width: 120, minWidth: 100, maxWidth: 140, inlineSize: 121, minInlineSize: 101, maxInlineSize: 141,
};
const HEIGHT_STYLE: CSSProperties = {
  height: 24, minHeight: 20, maxHeight: 40, blockSize: 25, minBlockSize: 21, maxBlockSize: 41,
};
const LOOK_STYLE = { color: 'red', outlineColor: 'blue', '--focus-color': 'green' } as CSSProperties;

const styleOf = (element: HTMLElement, name: string) => name.startsWith('--')
  ? element.style.getPropertyValue(name)
  : String((element.style as unknown as Record<string, unknown>)[name] ?? '');

/** Expects one declaration on `on` as React writes it on any element, and nothing of it on `off`. */
function expectStyleOn(on: HTMLElement, off: HTMLElement, key: string, value: unknown) {
  const { box: any } = draw(<div style={{ [key]: value }} />);
  expect(styleOf(any, key)).not.toBe('');
  expect(styleOf(on, key)).toBe(styleOf(any, key));
  expect(styleOf(off, key)).toBe('');
}

describe.each(Object.entries(BOXED))('the style of a %s', (name, control) => {
  const isToggle = TOGGLES.includes(name);

  it.each([...Object.entries(PLACING_STYLE), ['inset', 0], ['insetInline', 3], ['insetBlock', 4]])('places its outer box: %s %s', (key, value) => {
    const { box, field } = draw(control({ style: { [key]: value } }));
    expectStyleOn(box, field, key, value);
  });

  // a toggle is as large as its drawn box; a field with a chevron or a "$" is as wide as the box around them
  it.each(Object.entries(WIDTH_STYLE))(`sets the width of ${isToggle ? 'what is drawn' : 'its outer box'}: %s`, (key, value) => {
    const { box, field } = draw(control({ style: { [key]: value } }));
    if (isToggle) expectStyleOn(field, box, key, value);
    else expectStyleOn(box, field, key, value);
  });

  it.each(Object.entries(HEIGHT_STYLE))('sets the height of what is drawn: %s', (key, value) => {
    const { box, field } = draw(control({ style: { [key]: value } }));
    expectStyleOn(field, box, key, value);
  });

  it('is taken apart when it holds a size and a place', () => {
    const { box, field } = draw(control({ style: { height: 24, marginTop: 10, top: 1, color: 'red' } }));
    expect([styleOf(box, 'marginTop'), styleOf(box, 'top')]).toEqual(['10px', '1px']);
    expect([styleOf(field, 'height'), styleOf(field, 'color')]).toEqual(['24px', 'red']);
    expect([styleOf(field, 'marginTop'), styleOf(field, 'top'), styleOf(box, 'height'), styleOf(box, 'color')]).toEqual(['', '', '', '']);
  });

  it.each(Object.entries(LOOK_STYLE))('draws the field with the rest: %s', (key, value) => {
    const { box, field } = draw(control({ style: { ...PLACING_STYLE, [key]: value } }));
    expect(styleOf(field, key)).toBe(value);
    expect(styleOf(box, key)).toBe('');
  });
});

it('leaves a plain Input to place itself, as it has no box around it', () => {
  const { box, field } = draw(<Input aria-label="Name" {...{ absolute: true, hidden: true }} style={{ top: 4, position: 'absolute' }} />);
  expect(box).toHaveClass('contents');
  expect(box).not.toHaveAttribute('style');
  expect(field).toHaveClass('absolute', 'hidden');
  expect(field.style.top).toBe('4px');
});

describe('a control that is invalid', () => {
  const INVALID: Array<[string, ReactElement]> = [
    ...Object.entries(BOXED).map(([name, control]) => [name, control({ invalid: true })] as [string, ReactElement]),
    ['Checkbox with aria-invalid of its own', BOXED.Checkbox({ 'aria-invalid': true })],
    ...['Checkbox', 'Switch', 'Select'].map(name =>
      [`${name} in a Field with an error`, <Field key={name} label="Terms" error="Required">{BOXED[name]()}</Field>] as [string, ReactElement]),
  ];

  // read twice, or announced on an element that holds no value, when it is on the box too
  it.each(INVALID)('says so once, on the field: %s', (_, ui) => {
    const { container, field } = draw(ui);
    expect(Array.from(container.querySelectorAll('[aria-invalid]'))).toEqual([field]);
    expect(Array.from(container.querySelectorAll('[data-status]')).filter(el => el !== field)).toEqual([]);
  });
});
