import '@testing-library/jest-dom';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { ComponentKeys, Field, Input, Modal, Select, Textarea, ThemeProvider } from '../../index';
import { NO_EFFECT_ON_SCRIM } from './utils/noEffectProps';

// An app can still write these (deprecated, or untyped for aspect*): they do nothing and must not become attributes.

const NOT_ON_A_FIELD = [
  ...ComponentKeys.aspect,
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

describe('a prop in the overlayProps of a Modal that only an Overlay of its own can use', () => {
  const modal = (props: object) => (
    <ThemeProvider><Modal open title="Terms" {...props}>You agree to pay.</Modal></ThemeProvider>
  );
  const scrimAttributes = (overlayProps?: object) => {
    const { unmount } = render(modal({ overlayProps }));
    const scrim = document.querySelector('.vane-overlay')!;
    // the layer number goes up with every Modal opened here
    const attributes = Object.fromEntries([...scrim.attributes].map(({ name, value }) => [name, value.replace(/--z-index: \d+/, '--z-index: n')]));
    unmount();
    return attributes;
  };
  const VALUES: Record<typeof NO_EFFECT_ON_SCRIM[number], unknown[]> = {
    open: [true, false], onClose: [() => {}], portal: [true, false], keepMounted: [true, false], noAnimation: [true, false],
    transitionDuration: [100, 0], onEnterComplete: [() => {}], onExitComplete: [() => {}],
  };

  it.each(NO_EFFECT_ON_SCRIM)('%s leaves no trace on the scrim', (name) => {
    const plain = scrimAttributes();
    errors.mockClear();
    for (const value of VALUES[name]) expect(scrimAttributes({ [name]: value })).toEqual(plain);
    expect(errors.mock.calls.map(([text, ...words]) => [String(text).split('\n')[0], ...words.slice(0, 2)])).toEqual([]);
  });

  it('all of them together leave the Modal open, in its portal and closed by its own onClose', () => {
    jest.useFakeTimers();
    try {
      const onClose = jest.fn();
      const ignored = { onClose: jest.fn(), onEnterComplete: jest.fn(), onExitComplete: jest.fn() };
      const overlayProps = { open: false, portal: false, keepMounted: true, noAnimation: true, transitionDuration: 5000, ...ignored };
      const { container, rerender } = render(modal({ onClose, overlayProps }));
      act(() => { jest.advanceTimersByTime(300); });
      expect(screen.getByRole('dialog', { name: 'Terms' })).toBeInTheDocument();
      expect(container.querySelector('.vane-overlay')).toBeNull();

      fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' });
      expect(onClose).toHaveBeenCalledTimes(1);

      rerender(modal({ open: false, onClose, overlayProps }));
      act(() => { jest.advanceTimersByTime(300); });
      expect(document.querySelector('.vane-overlay')).toBeNull();
      expect(Object.values(ignored).map(handler => handler.mock.calls)).toEqual([[], [], []]);
    } finally {
      jest.useRealTimers();
    }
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
