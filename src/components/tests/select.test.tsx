import '@testing-library/jest-dom';
import { createRef } from 'react';
import { render } from '@testing-library/react';

import {
  Field,
  Select,
  ThemeProvider,
  defaultTheme
} from '../../index';
import { RING_WIDTH_CLASS, RING_INSET_CLASS, BORDER_WIDTH_CLASS, FONT_SIZE_CLASS, focusRingFadeProblems } from './utils/classAssertions';

const renderSelect = (ui: React.ReactElement) =>
  render(<ThemeProvider theme={defaultTheme}>{ui}</ThemeProvider>);

describe('Select Component Tests', () => {

  describe('Basic Select Rendering', () => {
    it('should render as select tag with default classes', () => {
      const {container} = renderSelect(<Select />);

      const el = container.querySelector('select');
      expect(el).toBeInTheDocument();
      expect(el).toHaveClass('w-full', 'duration-(--transition-duration)', 'ease-(--transition-timing)');
      // its colors fade on hover; its focus line and halo (box-shadows) and the outline do not
      expect(focusRingFadeProblems(el!, { field: true })).toEqual([]);
      expect(el).toHaveClass(FONT_SIZE_CLASS); // md size
      expect(el).toHaveClass('px-(--px)', 'py-(--py)'); // padding
      expect(el).toHaveClass('font-sans', 'font-normal'); // typography
      expect(el).toHaveClass('rounded-(--br-squircle)'); // rounded
      expect(el).toHaveClass('vane-select');
      expect(el).toHaveClass('appearance-none'); // native arrow suppressed for the themed chevron
      expect(el).toHaveClass('cursor-pointer');
    });

    it('should render with default appearance classes', () => {
      const {container} = renderSelect(<Select />);

      const el = container.querySelector('select');
      expect(el).toHaveClass('bg-(--bg-color)');
      expect(el).toHaveClass('text-(--text-color)');
    });

    it('should render with ring classes by default (but not border)', () => {
      const {container} = renderSelect(<Select />);

      const el = container.querySelector('select');
      expect(el).not.toHaveClass(BORDER_WIDTH_CLASS);
      expect(el).toHaveClass(RING_WIDTH_CLASS, RING_INSET_CLASS);
      expect(el).toHaveClass('ring-(--ring-color)');
    });

    it('should render with focus-visible support by default', () => {
      const {container} = renderSelect(<Select />);

      const el = container.querySelector('select');
      expect(el).toHaveClass('focus-visible:outline-2', 'focus-visible:outline-offset-2');
      expect(el).toHaveClass('focus-visible:outline-(--focus-color)');
    });

    it('carries the field focus marker by default, and noFocusVisible drops it with the outline', () => {
      const {container} = renderSelect(<Select />);
      const {container: off} = renderSelect(<Select noFocusVisible />);

      // the unlayered FIELD FOCUS rule (focus border and halo) applies only to .vane-field-focus
      expect(container.querySelector('select')).toHaveClass('vane-field-focus');
      const el = off.querySelector('select');
      expect(el).not.toHaveClass('vane-field-focus');
      expect(el).not.toHaveClass('focus-visible:outline-2');
    });

    it('should emit the default data attributes', () => {
      const {container} = renderSelect(<Select />);

      const el = container.querySelector('select') as HTMLElement;
      expect(el.getAttribute('data-size')).toBe('sm');
      expect(el.getAttribute('data-appearance')).toBe('primary');
      expect(el.getAttribute('data-variant')).toBe('outline');
      expect(el.getAttribute('data-vane-type')).toBe('ui');
    });

    it('should render options passed as children', () => {
      const {container} = renderSelect(
        <Select defaultValue="b">
          <option value="a">Alpha</option>
          <option value="b">Bravo</option>
        </Select>
      );

      const el = container.querySelector('select') as HTMLSelectElement;
      expect(el.querySelectorAll('option')).toHaveLength(2);
      expect(el.value).toBe('b');
    });
  });

  describe('Select Sizes', () => {
    it.each(['xs', 'sm', 'md', 'lg', 'xl'] as const)('should emit data-size for %s', (size) => {
      const props = { [size]: true };
      const {container} = renderSelect(<Select {...props} />);

      expect(container.querySelector('select')?.getAttribute('data-size')).toBe(size);
      expect(container.querySelector('select')).toHaveClass('px-(--px)', 'py-(--py)');
    });

    it('should size the chevron with the field', () => {
      const {container} = renderSelect(<Select lg />);

      expect(container.querySelector('.vane-select-chevron')?.getAttribute('data-size')).toBe('lg');
    });

    it('should size the chevron from themeDefaults, not just explicit size props', () => {
      const {container} = render(
        <ThemeProvider themeDefaults={{ select: { lg: true } }}>
          <Select />
        </ThemeProvider>
      );

      expect(container.querySelector('select')?.getAttribute('data-size')).toBe('lg');
      expect(container.querySelector('.vane-select-chevron')?.getAttribute('data-size')).toBe('lg');
    });
  });

  describe('Select Appearances', () => {
    it.each(['primary', 'secondary', 'success', 'danger', 'warning', 'info'] as const)(
      'should emit data-appearance for %s',
      (appearance) => {
        const props = { [appearance]: true };
        const {container} = renderSelect(<Select {...props} />);

        expect(container.querySelector('select')?.getAttribute('data-appearance')).toBe(appearance);
      }
    );
  });

  describe('Select Variants', () => {
    it('should emit data-variant for filled', () => {
      const {container} = renderSelect(<Select filled />);
      expect(container.querySelector('select')?.getAttribute('data-variant')).toBe('filled');
    });

    it('should emit data-variant for ghost', () => {
      const {container} = renderSelect(<Select ghost />);
      expect(container.querySelector('select')?.getAttribute('data-variant')).toBe('ghost');
    });
  });

  describe('Select Shape', () => {
    it('should apply pill radius', () => {
      const {container} = renderSelect(<Select pill />);
      expect(container.querySelector('select')).toHaveClass('rounded-full');
    });

    it('should apply sharp radius', () => {
      const {container} = renderSelect(<Select sharp />);
      expect(container.querySelector('select')).toHaveClass('rounded-none');
    });
  });

  describe('Select Chevron and Wrapper', () => {
    it('should always render the wrapper and a decorative chevron', () => {
      const {container} = renderSelect(<Select />);

      const wrapper = container.querySelector('.vane-select-wrapper') as HTMLElement;
      expect(wrapper).toBeInTheDocument();
      expect(wrapper).toHaveClass('relative', 'flex', 'w-full');
      expect(wrapper).toHaveAttribute('data-vane-type', 'ui');
      expect(wrapper.querySelector('select.vane-select')).toBeInTheDocument();

      const chevron = container.querySelector('.vane-select-chevron') as HTMLElement;
      expect(chevron).toBeInTheDocument();
      expect(chevron).toHaveAttribute('aria-hidden', 'true');
      expect(chevron).toHaveClass('pointer-events-none');
      expect(chevron.querySelector('svg')).toBeInTheDocument();
      expect(chevron.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    });

    it('should let a consumer swap the chevron via themeOverride', () => {
      const {container} = render(
        <ThemeProvider
          theme={defaultTheme}
          themeOverride={(t) => {
            t.selectChevron.themes.chevronElement = () => <svg data-testid="custom-chevron" />;
            return t;
          }}
        >
          <Select />
        </ThemeProvider>
      );

      expect(container.querySelector('[data-testid="custom-chevron"]')).toBeInTheDocument();
    });

    it('should let the wrapper be customized via theme.selectWrapper', () => {
      const {container} = render(
        <ThemeProvider
          theme={defaultTheme}
          themeOverride={(t) => {
            t.selectWrapper.defaults = { ...t.selectWrapper.defaults, wFull: false, wFit: true };
            return t;
          }}
        >
          <Select />
        </ThemeProvider>
      );

      expect(container.querySelector('.vane-select-wrapper')).toHaveClass('w-fit');
    });
  });

  describe('Select Validity', () => {
    it('should emit aria-invalid and data-status when invalid is set (not color-only)', () => {
      const {container} = renderSelect(<Select invalid />);

      const el = container.querySelector('select');
      expect(el).toHaveAttribute('aria-invalid', 'true');
      expect(el).toHaveAttribute('data-status', 'error');
      expect(el).toHaveClass('border-(--vane-danger-ink)');
    });

    it('should not emit aria-invalid or data-status without invalid', () => {
      const {container} = renderSelect(<Select />);

      const el = container.querySelector('select');
      expect(el).not.toHaveAttribute('aria-invalid');
      expect(el).not.toHaveAttribute('data-status');
    });

    it('should respect a consumer-supplied aria-invalid value', () => {
      const {container} = renderSelect(<Select invalid aria-invalid="grammar" />);

      expect(container.querySelector('select')).toHaveAttribute('aria-invalid', 'grammar');
    });
  });

  describe('Select DOM Contract', () => {
    it('should forward ref to the select element, not the wrapper', () => {
      const ref = createRef<HTMLSelectElement>();
      renderSelect(<Select ref={ref} />);

      expect(ref.current).toBeInstanceOf(HTMLSelectElement);
    });

    it('should not leak boolean props to the DOM', () => {
      const {container} = renderSelect(<Select lg success filled wFull noShadow cursorPointer />);

      const el = container.querySelector('select') as HTMLElement;
      for (const leaked of ['lg', 'success', 'filled', 'wFull', 'wfull', 'noShadow', 'noshadow', 'cursorPointer', 'cursorpointer']) {
        expect(el.hasAttribute(leaked)).toBe(false);
      }
    });

    it('should pass through HTML attributes', () => {
      const onChange = jest.fn();
      const {container} = renderSelect(
        <Select
          name="country"
          id="country-select"
          required
          multiple
          size={4}
          aria-describedby="country-help"
          data-custom-attr="custom"
          onChange={onChange}
        >
          <option value="cy">Cyprus</option>
        </Select>
      );

      const el = container.querySelector('select') as HTMLSelectElement;
      expect(el).toHaveAttribute('name', 'country');
      expect(el).toHaveAttribute('id', 'country-select');
      expect(el).toBeRequired();
      expect(el).toHaveAttribute('multiple');
      expect(el).toHaveAttribute('size', '4');
      expect(el).toHaveAttribute('aria-describedby', 'country-help');
      expect(el).toHaveAttribute('data-custom-attr', 'custom');
    });

    it('should merge a custom className onto the wrapper, not the field', () => {
      // width sizes the whole control: on the field alone the wrapper would stay
      // full width and the absolutely-positioned chevron would detach from the field
      const {container} = renderSelect(<Select className="max-w-xs" />);

      const wrapper = container.querySelector('.vane-select-wrapper');
      expect(wrapper).toHaveClass('max-w-xs');
      expect(container.querySelector('select')).toHaveClass('w-full');
    });

    it('should route width and hide props to the wrapper so the chevron tracks the field', () => {
      const {container} = renderSelect(<Select wFit mobileHide />);

      const wrapper = container.querySelector('.vane-select-wrapper');
      expect(wrapper).toHaveClass('w-fit');
      expect(wrapper).toHaveClass('max-mobile:hidden');
    });

    // A style width on the field narrowed only the <select>: the wrapper stayed full width and the
    // chevron sat at its far edge, 300px away from the field.
    it('should size the wrapper by a style width and keep the rest of the style on the field', () => {
      const {container} = renderSelect(
        <Select style={{ width: 200, maxWidth: '50%', marginInlineStart: 8, color: 'red', fontStyle: 'italic' }} />
      );

      const wrapper = container.querySelector('.vane-select-wrapper') as HTMLElement;
      const field = container.querySelector('select') as HTMLSelectElement;
      expect(wrapper.style.width).toBe('200px');
      expect(wrapper.style.maxWidth).toBe('50%');
      expect(wrapper.style.marginInlineStart).toBe('8px');
      expect(wrapper.style.color).toBe('');
      expect(field.style.width).toBe('');
      expect(field.style.maxWidth).toBe('');
      expect(field.style.color).toBe('red');
      expect(field.style.fontStyle).toBe('italic');
    });

    it('should put no style attribute on either element when none is given', () => {
      const {container} = renderSelect(<Select style={{ flex: 1 }} />);

      expect((container.querySelector('.vane-select-wrapper') as HTMLElement).style.flex).toContain('1');
      expect(container.querySelector('select')).not.toHaveAttribute('style');
    });

    it('should size the wrapper of a Field select by the style the Field passes to its control', () => {
      const {container} = renderSelect(
        <Field select label="Country" style={{ width: 200 }}><option>Estonia</option></Field>
      );

      expect((container.querySelector('.vane-select-wrapper') as HTMLElement).style.width).toBe('200px');
      expect((container.querySelector('select') as HTMLSelectElement).style.width).toBe('');
      expect((container.querySelector('.vane-field') as HTMLElement).style.width).toBe('');
    });

    it('should dim the chevron along with the field when disabled', () => {
      const {container} = renderSelect(<Select disabled />);

      // the chevron is a sibling of the field, so dimming only the field would leave it bright
      expect(container.querySelector('.vane-select-wrapper')).toHaveClass('opacity-(--disabled-opacity)');
    });

    it('should support disabled', () => {
      const {container} = renderSelect(<Select disabled />);

      const el = container.querySelector('select');
      expect(el).toBeDisabled();
      expect(el).toHaveAttribute('data-disabled', 'true');
    });

    it('should support a controlled value', () => {
      const {container} = renderSelect(
        <Select value="b" onChange={() => {}}>
          <option value="a">Alpha</option>
          <option value="b">Bravo</option>
        </Select>
      );

      expect((container.querySelector('select') as HTMLSelectElement).value).toBe('b');
    });
  });

  describe('Select Theme Integration', () => {
    it('should apply themeDefaults from ThemeProvider', () => {
      const {container} = render(
        <ThemeProvider themeDefaults={{ select: { lg: true } }}>
          <Select />
        </ThemeProvider>
      );

      expect(container.querySelector('select')?.getAttribute('data-size')).toBe('lg');
    });

    it('should let an explicit prop win over themeDefaults', () => {
      const {container} = render(
        <ThemeProvider themeDefaults={{ select: { lg: true } }}>
          <Select xs />
        </ThemeProvider>
      );

      expect(container.querySelector('select')?.getAttribute('data-size')).toBe('xs');
    });

    it('should apply extraClasses from ThemeProvider', () => {
      const {container} = render(
        <ThemeProvider extraClasses={{ select: { primary: 'custom-primary-class' } }}>
          <Select />
        </ThemeProvider>
      );

      expect(container.querySelector('select')).toHaveClass('custom-primary-class');
    });
  });
});

describe('Select placeholder', () => {
  const selectOf = (container: HTMLElement) => container.querySelector('select') as HTMLSelectElement;

  it('should render the placeholder as a first empty option that cannot be picked', () => {
    const {container} = renderSelect(
      <Select placeholder="Choose a region"><option value="cy">Cyprus</option></Select>
    );
    const select = selectOf(container);
    const first = select.options[0];
    expect(first.value).toBe('');
    expect(first.textContent).toBe('Choose a region');
    expect(first.disabled).toBe(true);
    expect(first.hidden).toBe(true);
    expect(select.hasAttribute('placeholder')).toBe(false);
  });

  it('should start an uncontrolled select on the placeholder, not the first real option', () => {
    const {container} = renderSelect(
      <Select placeholder="Choose"><option value="cy">Cyprus</option><option value="gr">Greece</option></Select>
    );
    expect(selectOf(container).value).toBe('');
  });

  it('should keep a passed defaultValue or value', () => {
    const {container} = renderSelect(
      <Select placeholder="Choose" defaultValue="gr"><option value="cy">Cyprus</option><option value="gr">Greece</option></Select>
    );
    expect(selectOf(container).value).toBe('gr');

    const controlled = renderSelect(
      <Select placeholder="Choose" value="cy" onChange={() => {}}><option value="cy">Cyprus</option></Select>
    );
    expect(selectOf(controlled.container).value).toBe('cy');
  });

  it('should fail required validation while the placeholder is shown', () => {
    const {container} = renderSelect(
      <Select placeholder="Choose" required><option value="cy">Cyprus</option></Select>
    );
    expect(selectOf(container).checkValidity()).toBe(false);
  });

  it('should ignore the placeholder on a multiple select', () => {
    const {container} = renderSelect(
      <Select placeholder="Choose" multiple><option value="cy">Cyprus</option></Select>
    );
    expect(selectOf(container).options).toHaveLength(1);
  });

  it('should reach the select a Field renders', () => {
    const {container} = renderSelect(
      <Field select label="Region" placeholder="Choose a region"><option value="cy">Cyprus</option></Field>
    );
    const select = selectOf(container);
    expect(select.options[0].textContent).toBe('Choose a region');
    expect(select.value).toBe('');
  });
});
