import type React from 'react';
import { render } from '@testing-library/react';
import { Field, Input, Select, Textarea, ThemeProvider } from '../../index';
import type { FieldProps, InputProps, SelectProps, TextareaProps } from '../../index';
import type { NO_EFFECT_ON_FIELD, NO_EFFECT_ON_TEXT_CONTROL } from './utils/noEffectProps';

// An app that wrote one of these before must still compile, and the compile error names the prop that is gone.

/** The names of the list that do not take `true`, `false` and `undefined`. */
type Rejected<P, Names extends readonly string[]> = {
  [K in Names[number]]: K extends keyof P ? ([boolean | undefined] extends [P[K]] ? never : K) : K
}[Names[number]];
const none = <Name extends never>(rejected?: Name) => expect(rejected).toBeUndefined();

describe('a prop that never did anything on a form field still compiles', () => {
  it('on a Field, on or off', () => {
    none<Rejected<FieldProps, typeof NO_EFFECT_ON_FIELD>>();
  });

  it('on an Input, a Textarea and a Select, on or off', () => {
    none<Rejected<InputProps, typeof NO_EFFECT_ON_TEXT_CONTROL>>();
    none<Rejected<TextareaProps, typeof NO_EFFECT_ON_TEXT_CONTROL>>();
    none<Rejected<SelectProps, typeof NO_EFFECT_ON_TEXT_CONTROL>>();
  });

  it('as an app writes it', () => {
    const wide = true as boolean;
    const elements: Array<[string, React.ReactElement]> = [
      ['a Field around a control', <Field label="Email" minW0 tabularNums divided={wide}><Input breakAll /></Field>],
      ['a Field that renders its control', <Field label="Notes" type="textarea" strongBorder scrollShadow scrollFade glide />],
      ['a Field that spans a page', <Field label="Plan" type="select" minHDvh pointerEventsAuto proportionalNums={false}><option>Pro</option></Field>],
      ['a Textarea', <Textarea aria-label="Notes" breakWords />],
      ['a Select', <Select aria-label="Plan" breakKeep={wide}><option>Pro</option></Select>],
    ];
    const errors = jest.spyOn(console, 'error').mockImplementation(() => {});
    for (const [name, element] of elements) {
      const { container, unmount } = render(<ThemeProvider>{element}</ThemeProvider>);
      expect({ name, fields: container.querySelectorAll('input, textarea, select').length }).toEqual({ name, fields: 1 });
      unmount();
    }
    expect(errors.mock.calls).toEqual([]);
    errors.mockRestore();
  });
});

it('an aspect prop, which a Field never took, is rejected as before', () => {
  const rejected = [
    // @ts-expect-error a Field has no shape of its own
    <Field key={1} label="Photo" aspectSquare />,
    // @ts-expect-error see above
    <Field key={2} label="Photo" aspectVideo />,
  ];
  expect(rejected).toHaveLength(2);
});
