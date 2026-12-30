import '@testing-library/jest-dom';
import { render } from '@testing-library/react';
import { ComponentKeys, Field, Input, Select, Textarea, ThemeProvider } from '../../index';

// JavaScript, or a spread, can still hand these over: they style nothing there and must not become attributes.

const NOT_ON_A_FIELD = [
  ...ComponentKeys.minW, ...ComponentKeys.minH, ...ComponentKeys.divided, ...ComponentKeys.glide, ...ComponentKeys.strongBorder,
  ...ComponentKeys.scrollShadow, ...ComponentKeys.scrollFade, ...ComponentKeys.pointerEvents, ...ComponentKeys.fontVariantNumeric,
];
/** A Field hands these to the control it renders, so around a control of the app's own they mean nothing. */
const FOR_THE_CONTROL = [...ComponentKeys.cursor, ...ComponentKeys.whitespace, ...ComponentKeys.focusVisible];

let errors: jest.SpyInstance;
beforeEach(() => { errors = jest.spyOn(console, 'error').mockImplementation(() => {}); });
afterEach(() => { errors.mockRestore(); });

type Ui = (props: object) => React.ReactElement;
const attributesOf = (el: React.ReactElement) => {
  const { container, unmount } = render(<ThemeProvider>{el}</ThemeProvider>);
  const names = [...container.querySelectorAll('*')].flatMap(node => [...node.attributes].map(a => a.name)).sort();
  unmount();
  return names;
};

/** `true` on an unknown attribute is written nowhere and named in the console once per run; a text is always written. */
function expectNoTrace(ui: Ui, key: string) {
  const plain = attributesOf(ui({}));
  expect(attributesOf(ui({ [key]: 'given' }))).toEqual(plain);
  errors.mockClear();
  expect(attributesOf(ui({ [key]: true }))).toEqual(plain);
  expect(attributesOf(ui({ [key]: false }))).toEqual(plain);
  expect(errors.mock.calls).toEqual([]);
}

describe('a prop that does nothing on a form field does not reach the DOM', () => {
  describe('Field around a control of the app', () => {
    it.each([...NOT_ON_A_FIELD, ...FOR_THE_CONTROL])('%s', (key) => {
      expectNoTrace(props => <Field label="Name" {...props}><input /></Field>, key);
    });
  });

  describe.each(['email', 'textarea', 'select', 'checkbox', 'switch', 'radioGroup'] as const)('Field type="%s"', (type) => {
    it.each(NOT_ON_A_FIELD)('%s', (key) => {
      expectNoTrace(props => <Field label="Name" type={type} {...props} />, key);
    });
  });

  describe.each<[string, Ui]>([
    ['Input', props => <Input aria-label="Name" {...props} />],
    ['Input with a prefix', props => <Input aria-label="Name" prefix="$" {...props} />],
    ['Textarea', props => <Textarea aria-label="Name" {...props} />],
    ['Select', props => <Select aria-label="Name" {...props} />],
    ['Field type="email"', props => <Field label="Name" type="email" {...props} />],
  ])('%s', (_, ui) => {
    it.each(ComponentKeys.wordBreak)('%s', (key) => {
      expectNoTrace(ui, key);
    });
  });
});

describe('what a Field hands to the control it renders still works', () => {
  const control = (props: object) => {
    const { container } = render(<ThemeProvider><Field label="Name" type="email" {...props} /></ThemeProvider>);
    return container.querySelector('input')!;
  };

  it('a cursor, a whitespace and the focus ring reach the Input', () => {
    expect(control({ cursorWait: true })).toHaveClass('cursor-wait');
    expect(control({ whitespacePre: true })).toHaveClass('whitespace-pre');
    const ring = (el: HTMLElement) => [...el.classList].filter(c => c.startsWith('focus-visible:'));
    expect(ring(control({}))).not.toEqual([]);
    expect(ring(control({ noFocusVisible: true }))).toEqual([]);
  });
});
