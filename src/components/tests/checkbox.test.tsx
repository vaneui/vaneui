import '@testing-library/jest-dom';
import { createRef } from 'react';
import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import {
  Checkbox,
  Field,
  Radio,
  Switch,
  ThemeProvider,
  defaultTheme
} from '../../index';

describe('Checkbox Component Tests', () => {

  describe('Checkbox Component', () => {
    it('should render with wrapper span and check element', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Checkbox />
        </ThemeProvider>
      );

      const wrapper = container.querySelector('span.inline-grid');
      expect(wrapper).toBeInTheDocument();
      expect(wrapper).toHaveClass('inline-grid', 'items-center', 'justify-center');
      // self-start (align-self) pins the one-line-tall wrapper to the top of the
      // flex line so the checkbox stays centered on the FIRST text row inside a
      // multi-line Label. See alignSelf prop + checkboxWrapperDefaults.
      expect(wrapper).toHaveClass('self-start');

      const checkbox = wrapper?.querySelector('input[type="checkbox"]');
      expect(checkbox).toBeInTheDocument();
      expect(checkbox).toHaveClass('peer', 'col-start-1', 'row-start-1', 'cursor-pointer', 'appearance-none');
      
      // Check element span
      const checkElement = wrapper?.querySelector('span.invisible');
      expect(checkElement).toBeInTheDocument();
      expect(checkElement).toHaveClass('invisible', 'col-start-1', 'row-start-1', 'peer-checked:visible');
      
      // SVG is inside the check element
      const svg = checkElement?.querySelector('svg');
      expect(svg).toBeInTheDocument();
      
      const path = svg?.querySelector('path');
      expect(path).toBeInTheDocument();
      expect(path).toHaveAttribute('d', 'M3 8L6 11L11 3.5');
      expect(path).toHaveAttribute('stroke', 'currentColor');
    });

    it('should render with default theme classes', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Checkbox />
        </ThemeProvider>
      );

      const checkbox = container.querySelector('input[type="checkbox"]');
      expect(checkbox).toBeInTheDocument();
      expect(checkbox).toHaveClass('cursor-pointer');
      expect(checkbox).toHaveClass('size-(--size)'); // md size default
      expect(checkbox).toHaveClass('rounded-(--br-squircle)'); // rounded default for md size
      // Note: Ring is disabled by default (noRing: true in defaults), so no ring classes expected
    });

    it('should support checked state', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Checkbox checked readOnly />
        </ThemeProvider>
      );

      const checkbox = container.querySelector('input[type="checkbox"]');
      expect(checkbox).toBeChecked();
    });

    it('should support disabled state', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Checkbox disabled />
        </ThemeProvider>
      );

      const checkbox = container.querySelector('input[type="checkbox"]');
      expect(checkbox).toBeDisabled();
    });

    it('should support different sizes', () => {
      const sizes = ['xs', 'sm', 'md', 'lg', 'xl'] as const;

      sizes.forEach((prop) => {
        const {container} = render(
          <ThemeProvider theme={defaultTheme}>
            <Checkbox {...{[prop]: true}} />
          </ThemeProvider>
        );

        const checkbox = container.querySelector('input[type="checkbox"]');
        expect(checkbox).toBeInTheDocument();
        expect(checkbox).toHaveClass('size-(--size)');
        expect(checkbox).toHaveAttribute('data-size', prop);
      });
    });

    it('should support checked appearance with color variants', () => {
      const appearances = ['primary', 'secondary', 'tertiary', 'success', 'danger', 'warning', 'info'] as const;
      
      appearances.forEach(appearance => {
        const {container} = render(
          <ThemeProvider theme={defaultTheme}>
            <Checkbox {...{[appearance]: true}} />
          </ThemeProvider>
        );

        const checkbox = container.querySelector('input[type="checkbox"]');
        expect(checkbox).toBeInTheDocument();
        // Check for checked state classes using filled theme (default)
        expect(checkbox).toHaveClass(`checked:[background:var(--checked-bg-color)]`);
        // Border appearance is separate from checked state
        expect(checkbox).toHaveClass(`border-(--border-color)`);
      });
    });

    it('should render check element with correct props', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Checkbox primary />
        </ThemeProvider>
      );

      const checkElement = container.querySelector('span.invisible');
      expect(checkElement).toBeInTheDocument();
      
      const svg = checkElement?.querySelector('svg');
      expect(svg).toBeInTheDocument();
      expect(svg).toHaveAttribute('viewBox', '0 0 14 14');
      expect(svg).toHaveAttribute('fill', 'none');
    });

    it('should support shape variants', () => {
      const shapes = [
        { prop: 'pill', class: 'rounded-full' },
        { prop: 'sharp', class: 'rounded-none' },
        { prop: 'rounded', class: 'rounded-(--br)' }
      ] as const;

      shapes.forEach(({prop, class: expectedClass}) => {
        const {container} = render(
          <ThemeProvider theme={defaultTheme}>
            <Checkbox {...{[prop]: true}} />
          </ThemeProvider>
        );

        const checkbox = container.querySelector('input[type="checkbox"]');
        expect(checkbox).toHaveClass(expectedClass);
      });
    });

    it('should support custom className on wrapper (not input)', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Checkbox className="custom-checkbox-class" />
        </ThemeProvider>
      );

      // className goes to the visible wrapper, not the hidden input
      const wrapper = container.firstChild as HTMLElement;
      expect(wrapper).toHaveClass('custom-checkbox-class');

      const checkbox = container.querySelector('input[type="checkbox"]');
      expect(checkbox).not.toHaveClass('custom-checkbox-class');
    });

    it('should handle form attributes', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Checkbox id="test-id" name="test-checkbox" value="test-value" required />
        </ThemeProvider>
      );

      const checkbox = container.querySelector('input[type="checkbox"]');
      expect(checkbox).toHaveAttribute('id', 'test-id');
      expect(checkbox).toHaveAttribute('name', 'test-checkbox');
      expect(checkbox).toHaveAttribute('value', 'test-value');
      expect(checkbox).toBeRequired();
    });

    it('should support onChange handler', () => {
      const handleChange = jest.fn();
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Checkbox onChange={handleChange} />
        </ThemeProvider>
      );

      const checkbox = container.querySelector('input[type="checkbox"]') as HTMLInputElement;
      checkbox.click();
      expect(handleChange).toHaveBeenCalled();
    });

    it('should support filled variant', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Checkbox filled primary />
        </ThemeProvider>
      );

      const checkbox = container.querySelector('input[type="checkbox"]');
      expect(checkbox).toBeInTheDocument();
      expect(checkbox).toHaveClass('checked:[background:var(--checked-bg-color)]');
      // Border is not tied to checked state but to regular border appearance
      expect(checkbox).toHaveClass('border-(--border-color)');
      
      // Check element should also receive filled variant
      const checkElement = container.querySelector('span.invisible');
      expect(checkElement).toBeInTheDocument();
      
      const svg = checkElement?.querySelector('svg');
      expect(svg).toBeInTheDocument();
    });

    it('should support outline variant', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Checkbox outline secondary />
        </ThemeProvider>
      );

      const checkbox = container.querySelector('input[type="checkbox"]');
      expect(checkbox).toBeInTheDocument();
      expect(checkbox).toHaveClass('checked:[background:var(--checked-bg-color)]');
      // Outline variant uses regular border colors
      expect(checkbox).toHaveClass('border-(--border-color)');
    });

    // The mark takes its color from the wrapper's variant and the box from the input's. When
    // `ghost` reached only the input, the wrapper stayed `filled` and drew a white mark on the
    // white ghost box.
    it.each(['filled', 'outline', 'ghost'] as const)('sends %s to the wrapper as well as the input', (variant) => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Checkbox {...{[variant]: true}} defaultChecked />
        </ThemeProvider>
      );

      const input = container.querySelector('input[type="checkbox"]') as HTMLInputElement;
      expect(input).toHaveAttribute('data-variant', variant);
      expect(input.parentElement).toHaveAttribute('data-variant', variant);
      expect(input).not.toHaveAttribute(variant);
      expect(input.parentElement).not.toHaveAttribute(variant);
    });

    it.each([
      ['Checkbox', Checkbox],
      ['Radio', Radio],
      ['Switch', Switch],
    ] as const)('%s ghost: wrapper and input agree on the variant', (_name, Toggle) => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Toggle ghost defaultChecked />
        </ThemeProvider>
      );

      const input = container.querySelector('input') as HTMLInputElement;
      expect(input).toHaveAttribute('data-variant', 'ghost');
      expect(input.parentElement).toHaveAttribute('data-variant', 'ghost');
    });

    it('should use filled variant by default based on theme defaults', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Checkbox accent />
        </ThemeProvider>
      );

      const checkbox = container.querySelector('input[type="checkbox"]');
      expect(checkbox).toBeInTheDocument();
      // Based on the theme defaults showing filled: true
      expect(checkbox).toHaveClass('checked:[background:var(--checked-bg-color)]');
      // Border is separate from checked state
      expect(checkbox).toHaveClass('border-(--border-color)');
    });

    describe('Check Element Color Tests', () => {
      it('should apply white text color to check element with filled variant for all appearances', () => {
        const appearances = ['primary', 'secondary', 'tertiary', 'success', 'danger', 'warning', 'info', 'accent'] as const;
        
        appearances.forEach(appearance => {
          const {container} = render(
            <ThemeProvider theme={defaultTheme}>
              <Checkbox filled {...{[appearance]: true}} />
            </ThemeProvider>
          );

          const checkElement = container.querySelector('span.invisible');
          expect(checkElement).toBeInTheDocument();
          // Filled variant should have light colored text for the check mark
          expect(checkElement).toHaveClass('text-(--text-color)');
        });
      });

      it('should apply colored text to check element with outline variant matching appearance colors', () => {
        const appearances = [
          { prop: 'primary', expectedClass: 'text-(--text-color)' },
          { prop: 'secondary', expectedClass: 'text-(--text-color)' },
          { prop: 'tertiary', expectedClass: 'text-(--text-color)' },
          { prop: 'success', expectedClass: 'text-(--text-color)' },
          { prop: 'danger', expectedClass: 'text-(--text-color)' },
          { prop: 'warning', expectedClass: 'text-(--text-color)' },
          { prop: 'info', expectedClass: 'text-(--text-color)' },
          { prop: 'accent', expectedClass: 'text-(--text-color)' }
        ] as const;
        
        appearances.forEach(({prop, expectedClass}) => {
          const {container} = render(
            <ThemeProvider theme={defaultTheme}>
              <Checkbox outline {...{[prop]: true}} />
            </ThemeProvider>
          );

          const checkElement = container.querySelector('span.invisible');
          expect(checkElement).toBeInTheDocument();
          // Outline variant should have colored text matching the appearance
          expect(checkElement).toHaveClass(expectedClass);
        });
      });

      it('should apply proper check colors for mixed filled and outline variants', () => {
        const {container: filledContainer} = render(
          <ThemeProvider theme={defaultTheme}>
            <div>
              <Checkbox filled primary data-testid="filled-primary" />
              <Checkbox outline primary data-testid="outline-primary" />
              <Checkbox filled danger data-testid="filled-danger" />
              <Checkbox outline danger data-testid="outline-danger" />
            </div>
          </ThemeProvider>
        );

        // Test filled primary checkbox - should have white check
        const filledPrimaryWrapper = filledContainer.querySelector('[data-testid="filled-primary"]')?.parentElement;
        const filledPrimaryCheck = filledPrimaryWrapper?.querySelector('span.invisible');
        expect(filledPrimaryCheck).toHaveClass('text-(--text-color)');

        // Test outline primary checkbox - should have primary colored check  
        const outlinePrimaryWrapper = filledContainer.querySelector('[data-testid="outline-primary"]')?.parentElement;
        const outlinePrimaryCheck = outlinePrimaryWrapper?.querySelector('span.invisible');
        expect(outlinePrimaryCheck).toHaveClass('text-(--text-color)');

        // Test filled danger checkbox - should have white check
        const filledDangerWrapper = filledContainer.querySelector('[data-testid="filled-danger"]')?.parentElement;
        const filledDangerCheck = filledDangerWrapper?.querySelector('span.invisible');
        expect(filledDangerCheck).toHaveClass('text-(--text-color)');

        // Test outline danger checkbox - should have danger colored check
        const outlineDangerWrapper = filledContainer.querySelector('[data-testid="outline-danger"]')?.parentElement;
        const outlineDangerCheck = outlineDangerWrapper?.querySelector('span.invisible');
        expect(outlineDangerCheck).toHaveClass('text-(--text-color)');
      });

      it('should verify check element SVG uses currentColor for proper theming', () => {
        const {container} = render(
          <ThemeProvider theme={defaultTheme}>
            <Checkbox outline success />
          </ThemeProvider>
        );

        const checkElement = container.querySelector('span.invisible');
        const svg = checkElement?.querySelector('svg');
        const path = svg?.querySelector('path');

        // Verify that the SVG path uses currentColor to inherit text color
        expect(path).toHaveAttribute('stroke', 'currentColor');
        // Verify check element has the proper color class
        expect(checkElement).toHaveClass('text-(--text-color)');
      });
    });
  });

  describe('Width Props', () => {
    it('should apply wFull class for full width', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Checkbox wFull />
        </ThemeProvider>
      );
      const el = container.querySelector('input');
      expect(el).toHaveClass('w-full');
    });

    it('should apply wFit class for fit-content width', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Checkbox wFit />
        </ThemeProvider>
      );
      const el = container.querySelector('input');
      expect(el).toHaveClass('w-fit');
    });

    it('should apply wAuto class for auto width', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Checkbox wAuto />
        </ThemeProvider>
      );
      const el = container.querySelector('input');
      expect(el).toHaveClass('w-auto');
    });
  });

  describe('Height Props', () => {
    it('should apply hFull class for full height', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Checkbox hFull />
        </ThemeProvider>
      );
      const el = container.querySelector('input');
      expect(el).toHaveClass('h-full');
    });

    it('should apply hFit class for fit-content height', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Checkbox hFit />
        </ThemeProvider>
      );
      const el = container.querySelector('input');
      expect(el).toHaveClass('h-fit');
    });

    it('should apply hAuto class for auto height', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Checkbox hAuto />
        </ThemeProvider>
      );
      const el = container.querySelector('input');
      expect(el).toHaveClass('h-auto');
    });
  });

  describe('Status Props (Validation)', () => {
    it('should apply error state classes when error prop is set', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Checkbox invalid />
        </ThemeProvider>
      );

      const checkbox = container.querySelector('input[type="checkbox"]');
      expect(checkbox).toBeInTheDocument();
      expect(checkbox).toHaveClass('border-(--vane-danger-ink)');
      expect(checkbox).toHaveClass('ring-(--vane-danger-ink)');
    });

    it('should not apply error classes when error is false', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Checkbox />
        </ThemeProvider>
      );

      const checkbox = container.querySelector('input[type="checkbox"]');
      expect(checkbox).not.toHaveClass('border-(--vane-danger-ink)');
      expect(checkbox).not.toHaveClass('ring-(--vane-danger-ink)');
    });

    it('should work with other props alongside error', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Checkbox invalid lg primary />
        </ThemeProvider>
      );

      const checkbox = container.querySelector('input[type="checkbox"]');
      expect(checkbox).toHaveClass('border-(--vane-danger-ink)'); // error state
      expect(checkbox).toHaveAttribute('data-size', 'lg'); // size prop
      expect(checkbox).toHaveAttribute('data-appearance', 'primary'); // appearance
    });
  });

  describe('Indeterminate State', () => {
    it('should render indeterminate element alongside check element', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Checkbox />
        </ThemeProvider>
      );

      const wrapper = container.querySelector('span.inline-grid');
      // Should have two invisible span elements: check and indeterminate
      const invisibleSpans = wrapper?.querySelectorAll('span.invisible');
      expect(invisibleSpans?.length).toBe(2);
    });

    it('should have indeterminate element with dash SVG', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Checkbox />
        </ThemeProvider>
      );

      const wrapper = container.querySelector('span.inline-grid');
      const indeterminateElement = wrapper?.querySelector('span.peer-indeterminate\\:visible');
      expect(indeterminateElement).toBeInTheDocument();

      const svg = indeterminateElement?.querySelector('svg');
      expect(svg).toBeInTheDocument();

      const path = svg?.querySelector('path');
      expect(path).toHaveAttribute('d', 'M3 7H11'); // dash line path
      expect(path).toHaveAttribute('stroke', 'currentColor');
    });

    it('should have check element that hides when indeterminate', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Checkbox />
        </ThemeProvider>
      );

      const wrapper = container.querySelector('span.inline-grid');
      const checkElement = wrapper?.querySelector('span.peer-checked\\:visible');
      expect(checkElement).toBeInTheDocument();
      // Check element should be hidden when indeterminate
      expect(checkElement).toHaveClass('peer-indeterminate:invisible');
    });

    it('should set indeterminate property on input when indeterminate prop is true', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Checkbox indeterminate />
        </ThemeProvider>
      );

      const checkbox = container.querySelector('input[type="checkbox"]') as HTMLInputElement;
      expect(checkbox).toBeInTheDocument();
      // The indeterminate property is set via useEffect
      expect(checkbox.indeterminate).toBe(true);
    });

    it('should not set indeterminate property when indeterminate prop is false', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Checkbox indeterminate={false} />
        </ThemeProvider>
      );

      const checkbox = container.querySelector('input[type="checkbox"]') as HTMLInputElement;
      expect(checkbox.indeterminate).toBe(false);
    });

    it('should work with indeterminate and other props', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Checkbox indeterminate primary lg />
        </ThemeProvider>
      );

      const checkbox = container.querySelector('input[type="checkbox"]') as HTMLInputElement;
      expect(checkbox.indeterminate).toBe(true);
      expect(checkbox).toHaveAttribute('data-size', 'lg');
      expect(checkbox).toHaveAttribute('data-appearance', 'primary');
    });
  });

  describe('Disabled Opacity on Wrapper', () => {
    it('should apply the disabled opacity to wrapper when disabled', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Checkbox disabled />
        </ThemeProvider>
      );

      const wrapper = container.querySelector('span.inline-grid');
      expect(wrapper).toHaveClass('opacity-(--disabled-opacity)');
    });

    // The input keeps the pointer (a Tooltip around it opens on hover), so what matters is that it
    // is disabled, shows the not-allowed cursor and takes no click; whether its pointer events are
    // on is the browser's to check (e2e/disabled-tooltip.spec.ts, e2e/native-states.spec.ts).
    it('should disable the input and give it the not-allowed cursor but not the disabled opacity, and no click checks it', async () => {
      const onChange = jest.fn();
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Checkbox disabled onChange={onChange} />
        </ThemeProvider>
      );

      const checkbox = container.querySelector('input[type="checkbox"]') as HTMLInputElement;
      expect(checkbox).toBeDisabled();
      expect(checkbox).toHaveClass('cursor-not-allowed');
      expect(checkbox).not.toHaveClass('opacity-(--disabled-opacity)');
      await userEvent.setup({ pointerEventsCheck: 0 }).click(checkbox);
      expect(checkbox).not.toBeChecked();
      expect(onChange).not.toHaveBeenCalled();
    });

    it('should show check element when disabled and checked', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Checkbox disabled checked readOnly />
        </ThemeProvider>
      );

      const wrapper = container.querySelector('span.inline-grid');
      expect(wrapper).toHaveClass('opacity-(--disabled-opacity)');

      const checkbox = container.querySelector('input[type="checkbox"]');
      expect(checkbox).toBeChecked();

      // Check element SVG should still be present
      const checkElement = wrapper?.querySelector('span.peer-checked\\:visible');
      expect(checkElement).toBeInTheDocument();
      const svg = checkElement?.querySelector('svg');
      expect(svg).toBeInTheDocument();
    });

    it('should show indeterminate element when disabled and indeterminate', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Checkbox disabled indeterminate />
        </ThemeProvider>
      );

      const wrapper = container.querySelector('span.inline-grid');
      expect(wrapper).toHaveClass('opacity-(--disabled-opacity)');

      const checkbox = container.querySelector('input[type="checkbox"]') as HTMLInputElement;
      expect(checkbox.indeterminate).toBe(true);

      // Indeterminate element should still be present
      const indeterminateElement = wrapper?.querySelector('span.peer-indeterminate\\:visible');
      expect(indeterminateElement).toBeInTheDocument();
      const svg = indeterminateElement?.querySelector('svg');
      expect(svg).toBeInTheDocument();
    });

    it('should not apply the disabled opacity to wrapper when not disabled', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Checkbox />
        </ThemeProvider>
      );

      const wrapper = container.querySelector('span.inline-grid');
      expect(wrapper).not.toHaveClass('opacity-(--disabled-opacity)');
    });
  });

  describe('Decorative overlays hidden from AT (S4)', () => {
    it('marks the check and indeterminate overlay spans aria-hidden (state lives on the <input>)', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}><Checkbox /></ThemeProvider>
      );
      const wrapper = container.firstElementChild as HTMLElement;
      // wrapper children = the real <input> + the two decorative overlays
      const decorative = Array.from(wrapper.children).filter((c) => c.tagName !== 'INPUT');
      expect(decorative).toHaveLength(2);
      decorative.forEach((el) => expect(el).toHaveAttribute('aria-hidden', 'true'));
      // the input itself must NOT be hidden — it carries the actual checkbox state
      expect(wrapper.querySelector('input')).not.toHaveAttribute('aria-hidden');
    });
  });

  // The ref is the native control, as for Radio and Switch: code that reads `.checked`,
  // calls `.focus()` or registers the field by ref needs the <input>, not the wrapper span.
  describe('Ref forwarding', () => {
    it('forwards an object ref to the <input>', () => {
      const ref = createRef<HTMLInputElement>();
      const { container } = render(
        <ThemeProvider theme={defaultTheme}><Checkbox ref={ref} defaultChecked /></ThemeProvider>
      );
      expect(ref.current).toBeInstanceOf(HTMLInputElement);
      expect(ref.current).toBe(container.querySelector('input[type="checkbox"]'));
      expect(ref.current?.checked).toBe(true);
      ref.current?.focus();
      expect(document.activeElement).toBe(ref.current);
    });

    it('forwards a callback ref to the <input> and clears it on unmount', () => {
      const seen: (HTMLInputElement | null)[] = [];
      const { container, unmount } = render(
        <ThemeProvider theme={defaultTheme}><Checkbox ref={(node) => { seen.push(node); }} /></ThemeProvider>
      );
      const input = container.querySelector('input[type="checkbox"]');
      unmount();
      expect(seen).toEqual([input, null]);
    });

    it('still drives `indeterminate` when a ref is passed', () => {
      const ref = createRef<HTMLInputElement>();
      const ui = (indeterminate: boolean) => (
        <ThemeProvider theme={defaultTheme}><Checkbox ref={ref} indeterminate={indeterminate} /></ThemeProvider>
      );
      const { rerender } = render(ui(true));
      expect(ref.current?.indeterminate).toBe(true);
      rerender(ui(false));
      expect(ref.current?.indeterminate).toBe(false);
    });

    it('gives the same kind of element as Radio and Switch', () => {
      const checkbox = createRef<HTMLInputElement>();
      const radio = createRef<HTMLInputElement>();
      const toggle = createRef<HTMLInputElement>();
      render(
        <ThemeProvider theme={defaultTheme}>
          <Checkbox ref={checkbox} /><Radio ref={radio} /><Switch ref={toggle} />
        </ThemeProvider>
      );
      for (const ref of [checkbox, radio, toggle]) {
        expect(ref.current?.tagName).toBe('INPUT');
      }
    });

    it('reaches the <input> through a self-rendering Field, as for a switch', () => {
      const checkbox = createRef<HTMLInputElement>();
      const toggle = createRef<HTMLInputElement>();
      render(
        <ThemeProvider theme={defaultTheme}>
          <Field type="checkbox" label="Terms" ref={checkbox} />
          <Field switch label="Alerts" ref={toggle} />
        </ThemeProvider>
      );
      expect(checkbox.current?.tagName).toBe('INPUT');
      expect(checkbox.current?.type).toBe('checkbox');
      expect(toggle.current?.tagName).toBe('INPUT');
    });

    it('reaches the <input> on a Checkbox passed to Field as a child', () => {
      const ref = createRef<HTMLInputElement>();
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <Field label="Terms"><Checkbox ref={ref} /></Field>
        </ThemeProvider>
      );
      expect(ref.current).toBe(container.querySelector('input[type="checkbox"]'));
      // the label points at the element the ref holds
      expect(container.querySelector('label')).toHaveAttribute('for', ref.current?.id);
    });

    it('keeps className on the wrapper, not on the ref target', () => {
      const ref = createRef<HTMLInputElement>();
      const { container } = render(
        <ThemeProvider theme={defaultTheme}><Checkbox ref={ref} className="custom-checkbox" /></ThemeProvider>
      );
      expect(container.firstElementChild).toHaveClass('custom-checkbox');
      expect(ref.current).not.toHaveClass('custom-checkbox');
    });
  });
});
