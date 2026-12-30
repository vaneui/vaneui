import '@testing-library/jest-dom';
import type { ReactElement } from 'react';
import { render } from '@testing-library/react';
import { Button, Checkbox, Field, Input, Select, Textarea, ThemeProvider } from '../../index';

// A Field speaks for one control: the field itself. A control in its prefix or suffix has a name of its own.

const code = <Select aria-label="Country code"><option>+372</option></Select>;
const unit = <Input aria-label="Currency" />;

type FieldState = Record<string, unknown>;

const FIELDS: Record<string, (state?: FieldState) => ReactElement> = {
  'a Select in the prefix': state => <Field label="Phone" type="tel" prefix={code} {...state} />,
  'a Select in the suffix': state => <Field label="Phone" type="tel" suffix={code} {...state} />,
  'an Input in the suffix': state => <Field label="Phone" type="tel" suffix={unit} {...state} />,
  'a control on both sides': state => <Field label="Phone" type="tel" prefix={code} suffix={unit} {...state} />,
  'an Input passed as a child': state => <Field label="Phone" {...state}><Input type="tel" prefix={code} /></Field>,
  'a control nested in the section': state => <Field label="Phone" type="tel" prefix={<span>{code}</span>} {...state} />,
  'a Checkbox before a Select': state => (
    <Field label="Phone" {...state}><Select prefix={<Checkbox aria-label="Known" />}><option>+372</option></Select></Field>
  ),
};

function draw(ui: ReactElement) {
  const { container } = render(<ThemeProvider>{ui}</ThemeProvider>);
  const label = container.querySelector('label')!;
  const controls = Array.from(container.querySelectorAll<HTMLInputElement | HTMLSelectElement>('input, select'));
  const inner = controls.filter(el => el.hasAttribute('aria-label'));
  const field = controls.find(el => !el.hasAttribute('aria-label'))!;
  return { container, label, field, inner };
}

describe.each(Object.entries(FIELDS))('a Field with %s', (_, ui) => {
  it('labels the field, and gives each control an id of its own or none', () => {
    const { container, label, field, inner } = draw(ui());
    expect(inner).not.toHaveLength(0);
    expect(label.control).toBe(field);
    const ids = Array.from(container.querySelectorAll('[id]'), el => el.id);
    expect(ids).toEqual([...new Set(ids)]);
  });

  it('marks the field alone with its error and its help text', () => {
    const { field, inner } = draw(ui({ error: 'Required', description: 'With the area code.' }));
    expect(field).toHaveAttribute('aria-invalid', 'true');
    expect(field).toHaveAccessibleDescription(expect.stringContaining('Required'));
    for (const control of inner) {
      expect(control).not.toHaveAttribute('aria-invalid');
      expect(control).not.toHaveAttribute('data-status');
      expect(control).not.toHaveAccessibleDescription();
    }
  });

  it('makes the field alone required', () => {
    const { field, inner } = draw(ui({ required: true }));
    expect(field).toBeRequired();
    for (const control of inner) expect(control).not.toBeRequired();
  });
});

it('leaves the id and the state a control in the prefix has of its own', () => {
  const { label, field, inner: [select] } = draw(
    <Field
      label="Phone"
      type="tel"
      error="Required"
      prefix={<Select aria-label="Country code" id="code" required aria-describedby="hint"><option>+372</option></Select>}
    />,
  );
  expect(select.id).toBe('code');
  expect(select).toBeRequired();
  expect(select).toHaveAttribute('aria-describedby', 'hint');
  expect(label.control).toBe(field);
});

it('still wires the field when its sections hold no control', () => {
  const { container } = render(
    <ThemeProvider>
      <Field label="Price" error="Required"><Input prefix="$" suffix={<Button>Max</Button>} /></Field>
      <Field label="Notes" error="Required"><Textarea /></Field>
    </ThemeProvider>,
  );
  const [price, notes] = Array.from(container.querySelectorAll('label'), label => label.control);
  expect(price).toHaveAccessibleDescription('Required');
  expect(notes).toHaveAccessibleDescription('Required');
  expect(container.querySelector('button')).not.toHaveAttribute('id');
});
