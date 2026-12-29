import '@testing-library/jest-dom';
import { createRef, type ReactElement } from 'react';
import { render, fireEvent } from '@testing-library/react';
import * as fs from 'fs';
import * as path from 'path';

import {
  Field,
  Input,
  Radio,
  RadioGroup,
  ThemeProvider,
  defaultTheme,
  ComponentKeys,
  type FieldProps
} from '../../index';

const renderField = (ui: ReactElement) =>
  render(<ThemeProvider theme={defaultTheme}>{ui}</ThemeProvider>);

describe('Field Component Tests', () => {
  describe('Basic Rendering', () => {
    it('should render with default theme classes', () => {
      const { container } = renderField(<Field><Input /></Field>);
      const field = container.querySelector('.vane-field');
      expect(field).toBeInTheDocument();
      expect(field).toHaveClass('flex', 'flex-col');
      expect(field).toHaveAttribute('data-size', 'sm');
    });

    it('should render only the slots it was given', () => {
      const { container } = renderField(<Field><Input /></Field>);
      expect(container.querySelector('label')).not.toBeInTheDocument();
      expect(container.querySelector('.vane-text')).not.toBeInTheDocument();
    });

    it('should render label, description and error when provided', () => {
      const { getByText } = renderField(
        <Field label="Email" description="No spam" error="Required"><Input /></Field>
      );
      expect(getByText('Email')).toBeInTheDocument();
      expect(getByText('No spam')).toBeInTheDocument();
      expect(getByText('Required')).toBeInTheDocument();
    });

    it('should forward ref to the wrapper', () => {
      const ref = createRef<HTMLDivElement>();
      renderField(<Field ref={ref}><Input /></Field>);
      expect(ref.current).toBeInstanceOf(HTMLDivElement);
      expect(ref.current).toHaveClass('vane-field');
    });

    it('should merge a custom className', () => {
      const { container } = renderField(<Field className="custom-field"><Input /></Field>);
      expect(container.querySelector('.vane-field')).toHaveClass('custom-field');
    });

    it('should not leak slot props to the DOM', () => {
      const { container } = renderField(
        <Field label="Email" description="No spam" error="Required"><Input /></Field>
      );
      const field = container.querySelector('.vane-field') as HTMLElement;
      expect(field.hasAttribute('label')).toBe(false);
      expect(field.hasAttribute('description')).toBe(false);
      expect(field.hasAttribute('error')).toBe(false);
    });
  });

  describe('Control association', () => {
    it('should point the label at the control it wraps', () => {
      const { container } = renderField(<Field label="Email"><Input /></Field>);
      const label = container.querySelector('label') as HTMLLabelElement;
      const input = container.querySelector('input') as HTMLInputElement;
      expect(input.id).toBeTruthy();
      expect(label.getAttribute('for')).toBe(input.id);
    });

    it('should describe the control by both description and error', () => {
      const { container } = renderField(
        <Field label="Email" description="No spam" error="Required"><Input /></Field>
      );
      const input = container.querySelector('input') as HTMLInputElement;
      const describedBy = input.getAttribute('aria-describedby')?.split(' ') ?? [];
      expect(describedBy).toHaveLength(2);
      describedBy.forEach((id) => {
        expect(container.querySelector('#' + id)).toBeInTheDocument();
      });
    });

    it('should omit aria-describedby when there is nothing to describe', () => {
      const { container } = renderField(<Field label="Email"><Input /></Field>);
      expect(container.querySelector('input')).not.toHaveAttribute('aria-describedby');
    });

    it('should mark the control invalid when an error is present', () => {
      const { container } = renderField(<Field error="Required"><Input /></Field>);
      expect(container.querySelector('input')).toHaveAttribute('aria-invalid', 'true');
    });

    it('should leave the control valid when there is no error', () => {
      const { container } = renderField(<Field label="Email"><Input /></Field>);
      expect(container.querySelector('input')).not.toHaveAttribute('aria-invalid');
    });

    it('should let an explicit id on the control win', () => {
      const { container } = renderField(<Field label="Email"><Input id="my-input" /></Field>);
      expect(container.querySelector('input')).toHaveAttribute('id', 'my-input');
      expect(container.querySelector('label')).toHaveAttribute('for', 'my-input');
    });

    it('should keep a control-supplied aria-describedby alongside its own', () => {
      const { container } = renderField(
        <Field description="No spam"><Input aria-describedby="external" /></Field>
      );
      const describedBy = container.querySelector('input')!.getAttribute('aria-describedby');
      expect(describedBy).toContain('external');
      expect(describedBy!.split(' ')).toHaveLength(2);
    });

    it('should generate a distinct id per Field instance', () => {
      const { container } = renderField(
        <>
          <Field label="One"><Input /></Field>
          <Field label="Two"><Input /></Field>
        </>
      );
      const [first, second] = Array.from(container.querySelectorAll('input'));
      expect(first.id).not.toBe(second.id);
    });
  });

  describe('Size propagation', () => {
    it('should make its own size the control default', () => {
      const { container } = renderField(<Field lg><Input /></Field>);
      expect(container.querySelector('input')).toHaveAttribute('data-size', 'lg');
    });

    it('should let an explicit control size win', () => {
      const { container } = renderField(<Field lg><Input xs /></Field>);
      expect(container.querySelector('input')).toHaveAttribute('data-size', 'xs');
    });

    it.each([
      ['xs', 'xs'],
      ['sm', 'sm'],
      ['md', 'sm'],
      ['lg', 'sm'],
      ['xl', 'md'],
    ])('should size the label with the field at %s and the help text at the control text size', (size, help) => {
      const { container } = renderField(
        <Field {...{ [size]: true }} label="Email" description="No spam" error="Required"><Input /></Field>
      );
      expect(container.querySelector('label')).toHaveAttribute('data-size', size);
      expect(container.querySelector('input')).toHaveAttribute('data-size', size);
      expect(container.querySelector('.vane-field-description')).toHaveAttribute('data-size', help);
      expect(container.querySelector('.vane-field-error')).toHaveAttribute('data-size', help);
    });

    it('should move the label size when the field size moves', () => {
      const read = (size: string) => {
        const { container } = renderField(<Field {...{ [size]: true }} label="Email"><Input /></Field>);
        return container.querySelector('label')!.getAttribute('data-size');
      };
      expect(new Set(['xs', 'sm', 'md', 'lg', 'xl'].map(read)).size).toBe(5);
    });
  });

  describe('Group controls', () => {
    it('should label a RadioGroup by reference rather than htmlFor', () => {
      const { container } = renderField(
        <Field label="Plan" description="Pick one">
          <RadioGroup><Radio value="a" /><Radio value="b" /></RadioGroup>
        </Field>
      );
      const group = container.querySelector('[role="radiogroup"]') as HTMLElement;
      const label = container.querySelector('label') as HTMLLabelElement;
      expect(label.id).toBeTruthy();
      expect(group.getAttribute('aria-labelledby')).toBe(label.id);
      expect(group).toHaveAttribute('aria-describedby');
    });

    it('should omit the dangling for attribute on a children-mode radiogroup label', () => {
      const { container } = renderField(
        <Field label="Plan">
          <RadioGroup><Radio value="a" /><Radio value="b" /></RadioGroup>
        </Field>
      );
      const label = container.querySelector('label') as HTMLLabelElement;
      const group = container.querySelector('[role="radiogroup"]') as HTMLElement;
      expect(label.hasAttribute('for')).toBe(false);
      expect(label.id).toBe(group.getAttribute('aria-labelledby'));
    });

    it('should not give the group members duplicate ids', () => {
      const { container } = renderField(
        <Field label="Plan">
          <RadioGroup><Radio value="a" /><Radio value="b" /></RadioGroup>
        </Field>
      );
      const ids = Array.from(container.querySelectorAll('input')).map((i) => i.id).filter(Boolean);
      expect(new Set(ids).size).toBe(ids.length);
    });
  });

  describe('Standalone controls', () => {
    it('should leave a control outside a Field untouched', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}><Input /></ThemeProvider>
      );
      const input = container.querySelector('input') as HTMLInputElement;
      expect(input).not.toHaveAttribute('aria-describedby');
      expect(input).not.toHaveAttribute('aria-invalid');
    });
  });
});

describe('Control category registration', () => {
  it('should strip control booleans from the DOM', () => {
    // multiple control keys also trip the engine's own conflicting-props warning; silence it here
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const config = defaultTheme.field.main.getComponentConfig(
      { select: true, textarea: true, checkbox: true, switch: true, radiogroup: true, textInput: true }
    );
    warn.mockRestore();
    expect(config.finalProps).not.toHaveProperty('select');
    expect(config.finalProps).not.toHaveProperty('textarea');
    expect(config.finalProps).not.toHaveProperty('checkbox');
    expect(config.finalProps).not.toHaveProperty('switch');
    expect(config.finalProps).not.toHaveProperty('radiogroup');
    expect(config.finalProps).not.toHaveProperty('textInput');
  });

  it('should type-check every control flag as a usable FieldProps key', () => {
    // Fails `tsc --noEmit` if any control value collides with a native attribute.
    const allControlFlags = Object.fromEntries(ComponentKeys.control.map(key => [key, true])) as
      Record<typeof ComponentKeys.control[number], true>;
    const fieldWithEveryControl: FieldProps = { ...allControlFlags };
    expect(fieldWithEveryControl).toBeTruthy();
  });
});

describe('Control type prop', () => {
  it('should not emit type as an attribute on the wrapper', () => {
    const { container } = renderField(<Field type="password" label="Password"/>);
    const wrapper = container.querySelector('.vane-field') as HTMLElement;
    expect(wrapper.hasAttribute('type')).toBe(false);
  });
});

describe('Control tag prop', () => {
  it('should route tag to the wrapper, not replace the self-rendered control', () => {
    const { container } = render(<Field type="text" tag="section" label="Name"/>);
    expect(container.querySelector('section')).not.toBeNull();
    expect(container.querySelector('input')).not.toBeNull();
  });
});

describe('Self-rendering controls', () => {
  it('should render an input for a native type', () => {
    const { container } = render(<Field type="password" label="Password"/>);
    const input = container.querySelector('input') as HTMLInputElement;
    expect(input).not.toBeNull();
    expect(input.type).toBe('password');
  });

  it('should render a select and forward children as its options', () => {
    const { container } = render(
      <Field select label="Region"><option>Cyprus</option></Field>
    );
    const select = container.querySelector('select') as HTMLSelectElement;
    expect(select).not.toBeNull();
    expect(select.querySelectorAll('option')).toHaveLength(1);
  });

  it('should render a textarea', () => {
    const { container } = render(<Field textarea label="Notes" rows={4}/>);
    const textarea = container.querySelector('textarea') as HTMLTextAreaElement;
    expect(textarea.rows).toBe(4);
  });

  it('should forward native attributes to the control, not the wrapper', () => {
    const { container } = render(
      <Field type="text" label="Name" defaultValue="alex" placeholder="p"/>
    );
    const input = container.querySelector('input') as HTMLInputElement;
    const wrapper = container.querySelector('.vane-field') as HTMLElement;
    expect(input.defaultValue).toBe('alex');
    expect(input.placeholder).toBe('p');
    expect(wrapper.hasAttribute('placeholder')).toBe(false);
  });

  it('should keep the label pointing at the self-rendered control', () => {
    const { container } = render(<Field type="email" label="Email"/>);
    const label = container.querySelector('label') as HTMLLabelElement;
    const input = container.querySelector('input') as HTMLInputElement;
    expect(label.getAttribute('for')).toBe(input.id);
    expect(input.id).toBeTruthy();
  });

  it('should link description and error to the self-rendered control', () => {
    const { container } = render(
      <Field type="text" label="Name" description="Help." error="Bad."/>
    );
    const input = container.querySelector('input') as HTMLInputElement;
    expect(input.getAttribute('aria-describedby')?.split(' ')).toHaveLength(2);
    expect(input.getAttribute('aria-invalid')).toBe('true');
  });

  it('should stay in children mode when no control is named', () => {
    const { container } = render(<Field label="Email"><Input/></Field>);
    expect(container.querySelectorAll('input')).toHaveLength(1);
  });

  // onChange bubbles from input to ancestors, so calledTimes(1) also proves no wrapper leak
  it('should forward onChange to the self-rendered control, and only there', () => {
    const onChange = jest.fn();
    const { container } = render(<Field type="text" label="Name" onChange={onChange}/>);
    const input = container.querySelector('input') as HTMLInputElement;
    fireEvent.change(input, { target: { value: 'x' } });
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('should adopt an explicit id in self-rendering mode', () => {
    const { container } = render(<Field type="text" id="email" label="Email"/>);
    const label = container.querySelector('label') as HTMLLabelElement;
    const input = container.querySelector('input') as HTMLInputElement;
    expect(input.id).toBe('email');
    expect(label.getAttribute('for')).toBe(input.id);
  });

  it('should keep the description colour when a fill routes to the control', () => {
    const { getByText } = render(
      <Field type="text" filled label="Name" description="Help."/>
    );
    expect(getByText('Help.')).toHaveAttribute('data-appearance', 'secondary');
  });
});

describe('Self-rendered radiogroup label', () => {
  it('should omit htmlFor and keep aria-labelledby for a self-rendered radiogroup', () => {
    const { container } = render(
      <Field radiogroup label="Plan"><Radio value="a"/><Radio value="b"/></Field>
    );
    const label = container.querySelector('label') as HTMLLabelElement;
    const group = container.querySelector('[role="radiogroup"]') as HTMLElement;
    expect(label.hasAttribute('for')).toBe(false);
    expect(group.getAttribute('aria-labelledby')).toBe(label.id);
  });
});

describe('Self-rendering prop routing', () => {
  it('should keep the control own visual defaults, not the wrapper ones', () => {
    const { container } = render(<Field type="text" label="Name"/>);
    const input = container.querySelector('input') as HTMLInputElement;
    expect(input.className).toContain('rounded-(--br-squircle)');
    expect(input.className).not.toContain('rounded-none');
  });

  it('should route surface props to the control', () => {
    const { container } = render(<Field type="text" filled danger label="Name"/>);
    const input = container.querySelector('input') as HTMLInputElement;
    expect(input.getAttribute('data-variant')).toBe('filled');
    expect(input.getAttribute('data-appearance')).toBe('danger');
  });

  it('should not also paint the wrapper with a forwarded surface prop', () => {
    const { container } = render(<Field type="text" filled danger label="Name"/>);
    const wrapper = container.querySelector('.vane-field') as HTMLElement;
    expect(wrapper.getAttribute('data-variant')).not.toBe('filled');
  });

  it('should keep layout props on the wrapper', () => {
    const { container } = render(<Field type="text" noGap label="Name"/>);
    const wrapper = container.querySelector('.vane-field') as HTMLElement;
    const input = container.querySelector('input') as HTMLInputElement;
    expect(wrapper.className).not.toContain('gap-(--gap)');
    expect(input.className).not.toContain('gap');
  });

  // A form control does not inherit text-align, so on the wrapper `textRight` changed nothing.
  it.each([
    ['an input', <Field key="input" type="number" label="Amount" textRight defaultValue="42"/>, 'input'],
    ['a textarea', <Field key="textarea" textarea label="Note" textCenter/>, 'textarea'],
    ['a select', <Field key="select" select label="Plan" textEnd><option>Free</option></Field>, 'select'],
  ])('should align the value of %s it renders itself', (_name, ui, tag) => {
    const { container } = render(ui);
    const control = container.querySelector(tag) as HTMLElement;
    const wrapper = container.querySelector('.vane-field') as HTMLElement;
    expect(control.className).toMatch(/\btext-(right|center|end)\b/);
    expect(wrapper.className).not.toMatch(/\btext-(right|center|end)\b/);
    expect(control).not.toHaveAttribute('textRight');
  });

  it('should keep text alignment on the wrapper of a checkbox, where it aligns the label', () => {
    const { container } = render(<Field checkbox label="Subscribe" textCenter/>);
    const wrapper = container.querySelector('.vane-field') as HTMLElement;
    const input = container.querySelector('input') as HTMLInputElement;
    expect(wrapper).toHaveClass('text-center');
    expect(input.className).not.toContain('text-center');
    expect(input).not.toHaveAttribute('textcenter');
  });

  it('should cascade its size to the control', () => {
    const { container } = render(<Field type="text" lg label="Name"/>);
    const input = container.querySelector('input') as HTMLInputElement;
    expect(input.getAttribute('data-size')).toBe('lg');
  });

  it('should point ref at the control when self-rendering', () => {
    const ref = createRef<HTMLInputElement>();
    render(<Field type="text" label="Name" ref={ref}/>);
    expect(ref.current?.tagName).toBe('INPUT');
  });
});

describe('Control conflicts', () => {
  let warn: jest.SpyInstance;
  let err: jest.SpyInstance;
  beforeEach(() => {
    warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    err = jest.spyOn(console, 'error').mockImplementation(() => {});
  });
  afterEach(() => {
    warn.mockRestore();
    err.mockRestore();
  });

  it('should warn when type and a control boolean disagree', () => {
    render(<Field type="select" textarea label="Region"><option>Cyprus</option></Field>);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('type="select"'));
  });

  it('should warn when two control booleans conflict without an explicit type', () => {
    render(<Field select textarea label="Region"/>);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('conflicting control props'));
  });

  it('should not warn for a single control boolean', () => {
    render(<Field select label="Region"/>);
    expect(warn).not.toHaveBeenCalled();
  });

  it('should not warn when composing border side toggles (border is multi-value)', () => {
    render(<Field type="text" borderT borderL label="Name"/>);
    expect(warn).not.toHaveBeenCalled();
  });

  it('should warn when a reset overrides a composed border toggle, naming the reset as winner', () => {
    render(<Field type="text" borderT noBorder label="Name"/>);
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('conflicting border props on <Field>: borderT, noBorder — "noBorder" resets and wins')
    );
  });

  it('should still warn for a genuine surface conflict', () => {
    render(<Field type="text" primary danger label="Name"/>);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('conflicting appearance props on <Field>'));
  });

  it('should warn when a control is named and a single Input child is passed', () => {
    render(<Field select label="Region"><Input/></Field>);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('ignored'));
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('Input'));
  });

  it('should not warn for a plain self-rendered control', () => {
    render(<Field type="password" label="Password"/>);
    expect(warn).not.toHaveBeenCalled();
  });

  it('should not warn for a single Radio child with radiogroup named', () => {
    render(<Field radiogroup label="Option"><Radio value="a"/></Field>);
    expect(warn).not.toHaveBeenCalled();
  });

  it('should not warn for a Fragment of options with select named', () => {
    render(
      <Field select label="Region">
        <>
          <option>Cyprus</option>
          <option>Greece</option>
        </>
      </Field>
    );
    expect(warn).not.toHaveBeenCalled();
  });

  it('should warn when multiple Input children are passed with a named control', () => {
    render(
      <Field select label="Region">
        <Input/>
        <Input/>
      </Field>
    );
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('ignored'));
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('Input'));
  });
});

describe('Inline control layout', () => {
  it('should put a checkbox before its label in a control row', () => {
    const { container } = render(<Field checkbox label="Subscribe"/>);
    const row = container.querySelector('.vane-field-control-row') as HTMLElement;
    expect(row).not.toBeNull();
    const kids = Array.from(row.children);
    const labelIndex = kids.findIndex(k => k.tagName === 'LABEL');
    const controlIndex = kids.findIndex(k => k.querySelector('input') || k.tagName === 'INPUT');
    expect(controlIndex).toBeLessThan(labelIndex);
  });

  it('should keep description below the row, not inside it', () => {
    const { container } = render(
      <Field checkbox label="Subscribe" description="Weekly digest."/>
    );
    const row = container.querySelector('.vane-field-control-row') as HTMLElement;
    expect(row.textContent).not.toContain('Weekly digest.');
    expect(container.textContent).toContain('Weekly digest.');
  });

  it('should render a switch inside its control row, not just anywhere', () => {
    const { container } = render(<Field switch label="Beta"/>);
    const row = container.querySelector('.vane-field-control-row') as HTMLElement;
    expect(row).not.toBeNull();
    expect(row.querySelector('input[role="switch"]')).not.toBeNull();
  });

  it('should fall back to the stacked layout when a direction is given', () => {
    const { container } = render(<Field checkbox column label="Subscribe"/>);
    const wrapper = container.querySelector('.vane-field') as HTMLElement;
    const firstChild = wrapper.firstElementChild as HTMLElement;
    expect(firstChild.tagName).toBe('LABEL');
    expect(container.querySelector('.vane-field-control-row')).toBeNull();

    // same control without the override, to prove the row was actually dropped, not just absent
    const { container: baseline } = render(<Field checkbox label="Notify"/>);
    expect(baseline.querySelector('.vane-field-control-row')).not.toBeNull();
  });

  it("should give the row its own class and the Field's resolved size, not a hardcoded md", () => {
    const { container: xsContainer } = render(<Field checkbox xs label="Subscribe"/>);
    const { container: xlContainer } = render(<Field checkbox xl label="Subscribe"/>);
    const xsRow = xsContainer.querySelector('.vane-field-control-row') as HTMLElement;
    const xlRow = xlContainer.querySelector('.vane-field-control-row') as HTMLElement;
    expect(xsRow).not.toHaveClass('vane-col');
    expect(xsRow).toHaveAttribute('data-size', 'xs');
    expect(xlRow).toHaveAttribute('data-size', 'xl');
  });
});

const rulesCss = fs.readFileSync(path.resolve(__dirname, '../css/rules.css'), 'utf-8');

// Reads the value a rules.css declaration block assigns to one custom property.
const cssVar = (selector: string, variable: string): string | undefined => {
  const start = rulesCss.indexOf(`${selector} {`);
  if (start === -1) return undefined;
  const block = rulesCss.slice(start, rulesCss.indexOf('}', start));
  const at = block.indexOf(`${variable}:`);
  if (at === -1) return undefined;
  return block.slice(at + variable.length + 1, block.indexOf(';', at)).trim();
};

const SIZES = ['xs', 'sm', 'md', 'lg', 'xl'] as const;

describe('Inline control row alignment', () => {
  it('should give the row the same size as the label it sits beside', () => {
    for (const size of SIZES) {
      const { container } = render(<Field checkbox {...{ [size]: true }} label="Subscribe"/>);
      const row = container.querySelector('.vane-field-control-row') as HTMLElement;
      const label = container.querySelector('label') as HTMLElement;
      expect(row.getAttribute('data-size')).toBe(size);
      expect(label.getAttribute('data-size')).toBe(size);
    }
  });

  it("should carry the label's font metrics, so the control's line box matches the label's", () => {
    // The checkbox/switch wrapper is h-[calc(var(--lh)*var(--fs))]. As a sibling of the label it
    // inherits both from the row, so the row must resolve them exactly as .vane-label does.
    expect(cssVar('.vane-label', '--lh')).toBeTruthy();
    expect(cssVar('.vane-field-control-row', '--lh')).toBe(cssVar('.vane-label', '--lh'));
    for (const size of SIZES) {
      const labelFs = cssVar(`.vane-label[data-size="${size}"]`, '--fs-unit');
      expect(labelFs).toBeTruthy();
      expect(cssVar(`.vane-field-control-row[data-size="${size}"]`, '--fs-unit')).toBe(labelFs);
    }
  });

  it('should keep the control pinned to the first text row', () => {
    const { container } = render(<Field checkbox label="Subscribe"/>);
    const wrapper = container.querySelector('.vane-field-control-row')!.firstElementChild as HTMLElement;
    expect(wrapper).toHaveClass('self-start');
    expect(wrapper).toHaveClass('h-[calc(var(--lh)*var(--fs))]');
  });
});

describe('Field text on a filled surface', () => {
  it('should give the help and error text their own classes', () => {
    const { container } = render(<Field label="Email" description="No spam" error="Required"><Input/></Field>);
    expect(container.querySelector('.vane-field-description')).toHaveTextContent('No spam');
    expect(container.querySelector('.vane-field-error')).toHaveTextContent('Required');
  });

  // Their color on a fill (the fill's text color) and in a filled part that paints nothing (a
  // Label, List or Caption: their own colors, as in an outline one) is read in a browser, by the
  // computed color: filled-typography.spec.ts, "the messages of a Field in a filled part". Jest
  // has no cascade, and the test that stood here pinned the text of the rule's selector
  // (`[data-variant="filled"] :is(...)`, any filled ancestor), which held that rule to the bug.

  it('should keep the pinned help and error colors off a filled surface', () => {
    const { container } = render(<Field label="Email" description="No spam" error="Required"><Input/></Field>);
    expect(container.querySelector('.vane-field-description')).toHaveAttribute('data-appearance', 'secondary');
    expect(container.querySelector('.vane-field-error')).toHaveAttribute('data-appearance', 'danger');
  });
});

describe('Field radiogroup state', () => {
  const radiosOf = (container: HTMLElement) =>
    Array.from(container.querySelectorAll('input[type="radio"]')) as HTMLInputElement[];

  it('should disable the radios of a child RadioGroup', () => {
    const { container } = renderField(
      <Field label="Plan" disabled>
        <RadioGroup><Radio value="a" /><Radio value="b" /></RadioGroup>
      </Field>
    );
    expect(radiosOf(container).every((input) => input.disabled)).toBe(true);
  });

  it('should make the radios of a child RadioGroup read-only', () => {
    const { container } = renderField(
      <Field label="Plan" readOnly>
        <RadioGroup><Radio value="a" /><Radio value="b" /></RadioGroup>
      </Field>
    );
    const [a] = radiosOf(container);
    fireEvent.click(a);
    expect(a.checked).toBe(false);
    // ARIA allows aria-readonly on the radiogroup, not on a radio
    expect(container.querySelector('[role="radiogroup"]')).toHaveAttribute('aria-readonly', 'true');
    expect(a).not.toHaveAttribute('aria-readonly');
    expect(a).toHaveAttribute('data-readonly', 'true');
  });

  it('should mark the radios of a child RadioGroup invalid on error', () => {
    const { container } = renderField(
      <Field label="Plan" error="Pick a plan">
        <RadioGroup><Radio value="a" /><Radio value="b" /></RadioGroup>
      </Field>
    );
    const group = container.querySelector('[role="radiogroup"]') as HTMLElement;
    expect(group).toHaveAttribute('aria-invalid', 'true');
    for (const input of radiosOf(container)) {
      expect(input).toHaveAttribute('aria-invalid', 'true');
    }
  });

  it('should pass disabled and error to a self-rendered radiogroup', () => {
    const { container } = renderField(
      <Field radiogroup label="Plan" disabled error="Pick a plan">
        <Radio value="a" /><Radio value="b" />
      </Field>
    );
    for (const input of radiosOf(container)) {
      expect(input.disabled).toBe(true);
      expect(input).toHaveAttribute('aria-invalid', 'true');
    }
  });
});

describe('Field validity and disabled state', () => {
  it('should mark a child control invalid with the invalid prop, without error text', () => {
    const { container } = renderField(<Field label="Email" invalid><Input /></Field>);
    const input = container.querySelector('input') as HTMLInputElement;
    const wrapper = container.querySelector('.vane-field') as HTMLElement;
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).not.toHaveAttribute('aria-describedby');
    expect(wrapper).not.toHaveAttribute('invalid');
    expect(wrapper).not.toHaveAttribute('aria-invalid');
  });

  it('should mark a self-rendered control invalid with the invalid prop', () => {
    const { container } = renderField(<Field type="email" label="Email" invalid/>);
    expect(container.querySelector('input')).toHaveAttribute('aria-invalid', 'true');
  });

  it('should render no empty error element for error={true}', () => {
    const { container } = renderField(<Field label="Email" error><Input /></Field>);
    const input = container.querySelector('input') as HTMLInputElement;
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).not.toHaveAttribute('aria-describedby');
    expect(container.querySelector('.vane-field-error')).toBeNull();
    expect(container.querySelectorAll('.vane-field > p')).toHaveLength(0);
  });

  it('should still render and link real error text', () => {
    const { container } = renderField(<Field label="Email" error="Required"><Input /></Field>);
    const input = container.querySelector('input') as HTMLInputElement;
    const error = container.querySelector(`#${input.getAttribute('aria-describedby')}`);
    expect(error).toHaveTextContent('Required');
  });

  // `error={errors.email ?? ''}` and `error={message}` with an empty message are common ways to
  // say "no error". An empty string used to count as an error: the control went invalid, an
  // empty error element was rendered and aria-describedby pointed at it.
  describe('an empty string is no error and no description', () => {
    it.each([
      ['a child control', <Field label="Email" error=""><Input /></Field>],
      ['a self-rendered control', <Field type="email" label="Email" error=""/>],
    ])('error="" on %s: not invalid, no error element, no aria-describedby', (_name, ui) => {
      const { container } = renderField(ui);
      const input = container.querySelector('input') as HTMLInputElement;
      expect(input).not.toHaveAttribute('aria-invalid');
      expect(input).not.toHaveAttribute('data-status');
      expect(input).not.toHaveAttribute('aria-describedby');
      expect(container.querySelector('.vane-field-error')).toBeNull();
      expect(container.querySelector('.vane-input-error-icon')).toBeNull();
      expect(container.querySelectorAll('.vane-field > p')).toHaveLength(0);
    });

    it.each([
      ['a child control', <Field label="Email" description=""><Input /></Field>],
      ['a self-rendered control', <Field type="email" label="Email" description=""/>],
    ])('description="" on %s: no description element, no aria-describedby', (_name, ui) => {
      const { container } = renderField(ui);
      const input = container.querySelector('input') as HTMLInputElement;
      expect(input).not.toHaveAttribute('aria-describedby');
      expect(container.querySelector('.vane-field-description')).toBeNull();
      expect(container.querySelectorAll('.vane-field > p')).toHaveLength(0);
    });

    it('describes the control by the one message that has text', () => {
      const { container } = renderField(
        <>
          <Field label="Email" description="" error="Required"><Input data-testid="only-error" /></Field>
          <Field label="Name" description="As on your card" error=""><Input data-testid="only-help" /></Field>
        </>
      );
      const onlyError = container.querySelector('[data-testid="only-error"]') as HTMLInputElement;
      const onlyHelp = container.querySelector('[data-testid="only-help"]') as HTMLInputElement;

      expect(onlyError).toHaveAttribute('aria-invalid', 'true');
      expect(onlyError.getAttribute('aria-describedby')).toBe(`${onlyError.id}-error`);
      expect(container.querySelector(`#${onlyError.id}-error`)).toHaveTextContent('Required');

      expect(onlyHelp).not.toHaveAttribute('aria-invalid');
      expect(onlyHelp.getAttribute('aria-describedby')).toBe(`${onlyHelp.id}-description`);
      expect(container.querySelector(`#${onlyHelp.id}-description`)).toHaveTextContent('As on your card');
    });

    it('every id in aria-describedby points at an element that exists', () => {
      const { container } = renderField(
        <>
          <Field label="A" description="" error=""><Input /></Field>
          <Field label="B" description="Help" error=""><Input /></Field>
          <Field label="C" description="" error="Bad"><Input /></Field>
          <Field label="D" description="Help" error="Bad"><Input /></Field>
        </>
      );
      const inputs = Array.from(container.querySelectorAll('input'));
      expect(inputs.map(input => (input.getAttribute('aria-describedby') ?? '').split(' ').filter(Boolean).length))
        .toEqual([0, 1, 1, 2]);
      for (const input of inputs) {
        for (const id of (input.getAttribute('aria-describedby') ?? '').split(' ').filter(Boolean)) {
          expect(container.querySelector(`#${id}`)).not.toBeNull();
        }
      }
    });

    it('a radiogroup with error="" is neither invalid nor described', () => {
      const { container } = renderField(
        <Field label="Plan" error="" description="">
          <RadioGroup name="plan"><Radio value="a" /><Radio value="b" /></RadioGroup>
        </Field>
      );
      const group = container.querySelector('[role="radiogroup"]') as HTMLElement;
      expect(group).not.toHaveAttribute('aria-invalid');
      expect(group).not.toHaveAttribute('aria-describedby');
      for (const radio of Array.from(container.querySelectorAll('input'))) {
        expect(radio).not.toHaveAttribute('aria-invalid');
      }
    });

    it('clearing the error to "" makes the field valid again', () => {
      const { container, rerender } = renderField(<Field label="Email" error="Required"><Input /></Field>);
      const input = container.querySelector('input') as HTMLInputElement;
      expect(input).toHaveAttribute('aria-invalid', 'true');

      rerender(<ThemeProvider theme={defaultTheme}><Field label="Email" error=""><Input /></Field></ThemeProvider>);
      expect(container.querySelector('input')).toBe(input);
      expect(input).not.toHaveAttribute('aria-invalid');
      expect(input).not.toHaveAttribute('aria-describedby');
      expect(container.querySelector('.vane-field-error')).toBeNull();
    });

    it('`invalid` still marks the field invalid when the error is an empty string', () => {
      const { container } = renderField(<Field label="Email" error="" invalid><Input /></Field>);
      const input = container.querySelector('input') as HTMLInputElement;
      expect(input).toHaveAttribute('aria-invalid', 'true');
      expect(input).not.toHaveAttribute('aria-describedby');
      expect(container.querySelector('.vane-field-error')).toBeNull();
    });
  });

  it('should dim the label of a disabled Field', () => {
    const { container } = renderField(<Field label="Email" disabled><Input /></Field>);
    const label = container.querySelector('label') as HTMLLabelElement;
    expect(label).toHaveAttribute('data-disabled', 'true');
    expect(label).toHaveClass('opacity-(--disabled-opacity)');
    expect(label).not.toHaveAttribute('disabled');
  });

  it('should dim the label when the child control is disabled', () => {
    const { container } = renderField(<Field label="Email"><Input disabled /></Field>);
    expect(container.querySelector('label')).toHaveAttribute('data-disabled', 'true');
  });

  it('should dim the label of a disabled self-rendered control', () => {
    const { container } = renderField(<Field type="text" label="Name" disabled/>);
    expect(container.querySelector('label')).toHaveAttribute('data-disabled', 'true');
    expect(container.querySelector('input')).toBeDisabled();
  });

  it('should leave the label of an enabled Field alone', () => {
    const { container } = renderField(<Field label="Email"><Input /></Field>);
    expect(container.querySelector('label')).not.toHaveAttribute('data-disabled');
  });
});
