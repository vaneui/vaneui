import '@testing-library/jest-dom';
import { useEffect, useState } from 'react';
import { render, fireEvent } from '@testing-library/react';

import {
  Button,
  ThemeProvider,
  defaultTheme
} from '../../index';
import { RING_WIDTH_CLASS, RING_INSET_CLASS, BORDER_WIDTH_CLASS, FONT_SIZE_CLASS } from './utils/classAssertions';

describe('Button Component Tests', () => {

  describe('Button Component', () => {
    it('should render as button tag when no href prop is provided', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Button>Click me</Button>
        </ThemeProvider>
      );

      const button = container.querySelector('button');
      expect(button).toBeInTheDocument();
      expect(button).toHaveClass('w-fit', 'h-fit', 'cursor-pointer');
      expect(button).toHaveClass(FONT_SIZE_CLASS); // sm size
      expect(button).toHaveAttribute('data-size', 'sm');
      expect(button).toHaveAttribute('data-vane-type', 'ui'); // UI component type
      // Default Button has non-inherit appearance → emits data attributes
      expect(button).toHaveAttribute('data-variant', 'outline');
      expect(button).toHaveAttribute('data-appearance', 'primary');
      expect(button).toHaveClass('text-(--text-color)'); // reads --text-color from :root
      expect(button).toHaveClass('font-sans'); // sans family
      expect(button).toHaveClass('font-medium'); // medium weight
      expect(button).toHaveClass('inline-flex', 'items-center', 'justify-center');

      // Should not render as anchor
      const anchor = container.querySelector('a');
      expect(anchor).not.toBeInTheDocument();
    });

    it('should render as anchor tag when href prop is provided', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Button href="/test-link">Link Button</Button>
        </ThemeProvider>
      );

      const anchor = container.querySelector('a');
      expect(anchor).toBeInTheDocument();
      expect(anchor).toHaveClass('w-fit', 'h-fit', 'cursor-pointer');
      expect(anchor).toHaveClass(FONT_SIZE_CLASS); // sm size
      expect(anchor).toHaveAttribute('data-size', 'sm');
      expect(anchor).toHaveAttribute('data-vane-type', 'ui'); // UI component type
      expect(anchor).toHaveClass('text-(--text-color)'); // primary appearance
      expect(anchor).toHaveClass('font-sans'); // sans family
      expect(anchor).toHaveClass('font-medium'); // medium weight
      expect(anchor).toHaveClass('inline-flex', 'items-center', 'justify-center');
      expect(anchor).toHaveAttribute('href', '/test-link');
      
      // Should not render as button
      const button = container.querySelector('button');
      expect(button).not.toBeInTheDocument();
    });

    it('should support anchor-specific attributes when href is present', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Button href="/external" target="_blank" rel="noopener noreferrer">
            External Link
          </Button>
        </ThemeProvider>
      );

      const anchor = container.querySelector('a');
      expect(anchor).toBeInTheDocument();
      expect(anchor).toHaveAttribute('href', '/external');
      expect(anchor).toHaveAttribute('target', '_blank');
      expect(anchor).toHaveAttribute('rel', 'noopener noreferrer');
    });

    it('should render as a placeholder anchor (no href) when both href and disabled are present', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Button href="/test-link" disabled>Disabled Link</Button>
        </ThemeProvider>
      );

      // aria-disabled pattern: an <a> WITHOUT href — never a natively
      // disabled <button>, which would leave the tab order
      const anchor = container.querySelector('a');
      expect(anchor).toBeInTheDocument();
      expect(anchor).not.toHaveAttribute('href');
      expect(anchor).not.toHaveAttribute('disabled');
      expect(container.querySelector('button')).not.toBeInTheDocument();
    });

    it('should add aria-disabled and role="link" when href and disabled are both present, staying in tab order', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Button href="/test-link" disabled>Disabled Link</Button>
        </ThemeProvider>
      );

      const anchor = container.querySelector('a') as HTMLElement;
      expect(anchor).toHaveAttribute('aria-disabled', 'true');
      expect(anchor).toHaveAttribute('role', 'link');
      // genuinely focusable, not just "no tabindex=-1"
      expect(anchor).toHaveAttribute('tabindex', '0');
      anchor.focus();
      expect(document.activeElement).toBe(anchor);
    });

    it('should render as normal anchor when href is present without disabled', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Button href="/test-link">Active Link</Button>
        </ThemeProvider>
      );

      const anchor = container.querySelector('a');
      expect(anchor).toBeInTheDocument();
      expect(anchor).toHaveAttribute('href', '/test-link');
      expect(anchor).not.toHaveAttribute('aria-disabled');
      expect(anchor).not.toHaveAttribute('role');
    });

    it('should handle loading + href correctly (disabled placeholder link)', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Button href="/test-link" loading>Loading Link</Button>
        </ThemeProvider>
      );

      // Loading sets disabled=true, which combined with href renders the
      // placeholder anchor (no href, no native disabled, stays focusable)
      const anchor = container.querySelector('a');
      expect(anchor).toBeInTheDocument();
      expect(anchor).not.toHaveAttribute('href');
      expect(anchor).not.toHaveAttribute('disabled');
      expect(anchor).toHaveAttribute('aria-disabled', 'true');
      expect(anchor).toHaveAttribute('role', 'link');
      expect(anchor).toHaveAttribute('data-loading', 'true');
    });

    it('should support button-specific attributes when href is not present', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Button type="submit" disabled>
            Submit Button
          </Button>
        </ThemeProvider>
      );

      const button = container.querySelector('button');
      expect(button).toBeInTheDocument();
      expect(button).toHaveAttribute('type', 'submit');
      expect(button).toBeDisabled();
    });
  });


  describe('Button Variants', () => {
    it('Button with primary variant should have primary classes', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Button primary>Primary Button</Button>
        </ThemeProvider>
      );

      const button = container.querySelector('button');
      expect(button).toBeInTheDocument();
      expect(button).toHaveClass('text-(--text-color)'); // primary color
      expect(button).toHaveClass('bg-(--bg-color)'); // primary background
      expect(button).toHaveClass('px-(--px)', 'py-(--py)'); // padding
    });

    it('Button with secondary variant should have secondary classes', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Button secondary>Secondary Button</Button>
        </ThemeProvider>
      );

      const button = container.querySelector('button');
      expect(button).toBeInTheDocument();
      expect(button).toHaveClass('text-(--text-color)'); // secondary color
      expect(button).toHaveClass('bg-(--bg-color)'); // secondary background
    });
  });

  describe('Button Border, Ring, and Shadow Behavior', () => {
    it('should preserve borders, rings, and shadows for appearance variants', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Button id="btn-default">Default</Button>
          <Button id="btn-primary" primary>Primary</Button>
          <Button id="btn-secondary" secondary>Secondary</Button>
        </ThemeProvider>
      );

      const btnDefault = container.querySelector('#btn-default');
      const btnPrimary = container.querySelector('#btn-primary');
      const btnSecondary = container.querySelector('#btn-secondary');

      // Buttons should not have shadows by default (shadow is opt-in)
      [btnDefault, btnPrimary, btnSecondary].forEach(btn => {
        expect(btn).toHaveAttribute('data-vane-type', 'ui'); // UI component type
        expect(btn).not.toHaveClass('shadow-(--shadow-base)');
      });

      // Note: borders would only be visible when the border prop is enabled
      // The default button theme has noBorder as default, so border classes don't show by default
    });

    it('should demonstrate ring functionality works for buttons when ring prop is enabled', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Button id="btn-default-ring" insetRing primary>Default with Ring</Button>
          <Button id="btn-secondary-ring" insetRing secondary>Secondary with Ring</Button>
        </ThemeProvider>
      );

      const btnDefaultRing = container.querySelector('#btn-default-ring');
      const btnSecondaryRing = container.querySelector('#btn-secondary-ring');

      // Buttons with ring should show ring classes
      expect(btnDefaultRing).toHaveClass('ring-(--ring-color)');
      expect(btnSecondaryRing).toHaveClass('ring-(--ring-color)');
    });
  });

  describe('Custom className override', () => {
    it('should merge custom className with theme classes', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Button className="custom-class">Custom Button</Button>
        </ThemeProvider>
      );

      const button = container.querySelector('button');
      expect(button).toBeInTheDocument();
      expect(button).toHaveClass('w-fit', 'h-fit', 'cursor-pointer'); // theme classes
      expect(button).toHaveClass('custom-class'); // custom class
    });
  });

  describe('Border and Ring Theme Tests', () => {
    describe('Border functionality', () => {
      it('should apply border classes when border prop is true', () => {
        const {container} = render(
          <ThemeProvider theme={defaultTheme}>
            <Button border>Button with Border</Button>
          </ThemeProvider>
        );

        const button = container.querySelector('button');
        expect(button).toHaveClass(BORDER_WIDTH_CLASS);
      });

      it('should not apply border classes when noBorder prop is true', () => {
        const {container} = render(
          <ThemeProvider theme={defaultTheme}>
            <Button noBorder>Button without Border</Button>
          </ThemeProvider>
        );

        const button = container.querySelector('button');
        expect(button).not.toHaveClass(BORDER_WIDTH_CLASS);
        // Should not have any border-related classes
        expect(button!.className).not.toMatch(/\bborder\b(?!-)/);
      });

      it('should not apply border classes by default (no border prop)', () => {
        const {container} = render(
          <ThemeProvider theme={defaultTheme}>
            <Button>Default Button</Button>
          </ThemeProvider>
        );

        const button = container.querySelector('button');
        expect(button).not.toHaveClass(BORDER_WIDTH_CLASS);
      });

      it('should apply border classes for different appearance variants when border is enabled', () => {
        const {container} = render(
          <ThemeProvider theme={defaultTheme}>
            <Button border primary className="border-primary">Primary with Border</Button>
            <Button border secondary className="border-secondary">Secondary with Border</Button>
            <Button border danger className="border-danger">Danger with Border</Button>
          </ThemeProvider>
        );

        const primaryButton = container.querySelector('.border-primary');
        const secondaryButton = container.querySelector('.border-secondary');
        const dangerButton = container.querySelector('.border-danger');

        [primaryButton, secondaryButton, dangerButton].forEach(button => {
          expect(button).toHaveClass(BORDER_WIDTH_CLASS);
        });
      });
    });

    describe('Ring functionality', () => {
      it('should apply ring classes when ring prop is true', () => {
        const {container} = render(
          <ThemeProvider theme={defaultTheme}>
            <Button insetRing>Button with Ring</Button>
          </ThemeProvider>
        );

        const button = container.querySelector('button');
        expect(button).toHaveClass(RING_WIDTH_CLASS, RING_INSET_CLASS);
        // RingClassMapper now has empty hover and active defaults
        expect(button).not.toHaveClass('hover:ring', 'hover:ring-inset');
        expect(button).not.toHaveClass('active:ring', 'active:ring-inset');
      });

      it('should not apply ring classes when noRing prop is true', () => {
        const {container} = render(
          <ThemeProvider theme={defaultTheme}>
            <Button noInsetRing>Button without Ring</Button>
          </ThemeProvider>
        );

        const button = container.querySelector('button');
        expect(button).not.toHaveClass(RING_WIDTH_CLASS);
        expect(button).not.toHaveClass(RING_INSET_CLASS);
        expect(button).not.toHaveClass('hover:ring');
        expect(button).not.toHaveClass('active:ring');
        // Should not have any ring-related classes
        expect(button!.className).not.toMatch(/\bring\b(?!-)/);
      });

      it('should apply ring classes by default (button has ring: true in defaults)', () => {
        const {container} = render(
          <ThemeProvider theme={defaultTheme}>
            <Button>Default Button</Button>
          </ThemeProvider>
        );

        const button = container.querySelector('button');
        expect(button).toHaveClass(RING_WIDTH_CLASS, RING_INSET_CLASS); // Button has ring: true as default
        // RingClassMapper now has empty hover and active defaults
        expect(button).not.toHaveClass('hover:ring', 'hover:ring-inset');
        expect(button).not.toHaveClass('active:ring', 'active:ring-inset');
      });

      it('should apply ring classes for different appearance variants when ring is enabled', () => {
        const {container} = render(
          <ThemeProvider theme={defaultTheme}>
            <Button insetRing primary className="ring-primary">Primary with Ring</Button>
            <Button insetRing secondary className="ring-secondary">Secondary with Ring</Button>
            <Button insetRing success className="ring-success">Success with Ring</Button>
          </ThemeProvider>
        );

        const primaryButton = container.querySelector('.ring-primary');
        const secondaryButton = container.querySelector('.ring-secondary');
        const successButton = container.querySelector('.ring-success');

        [primaryButton, secondaryButton, successButton].forEach(button => {
          expect(button).toHaveClass(RING_WIDTH_CLASS, RING_INSET_CLASS);
          // RingClassMapper now has empty hover and active defaults
          expect(button).not.toHaveClass('hover:ring', 'hover:ring-inset');
          expect(button).not.toHaveClass('active:ring', 'active:ring-inset');
        });
      });
    });

    describe('Combined border and ring functionality', () => {
      it('should apply both border and ring classes when both props are true', () => {
        const {container} = render(
          <ThemeProvider theme={defaultTheme}>
            <Button border insetRing primary>Button with Border and Ring</Button>
          </ThemeProvider>
        );

        const button = container.querySelector('button');
        // Should have border classes
        expect(button).toHaveClass(BORDER_WIDTH_CLASS);
        // Should have ring classes
        expect(button).toHaveClass(RING_WIDTH_CLASS, RING_INSET_CLASS);
        // RingClassMapper now has empty hover and active defaults
        expect(button).not.toHaveClass('hover:ring', 'hover:ring-inset');
        expect(button).not.toHaveClass('active:ring', 'active:ring-inset');
      });

      it('should not apply any border or ring classes when both noBorder and noRing are true', () => {
        const {container} = render(
          <ThemeProvider theme={defaultTheme}>
            <Button noBorder noInsetRing>Button without Border or Ring</Button>
          </ThemeProvider>
        );

        const button = container.querySelector('button');
        // Should not have border classes
        expect(button).not.toHaveClass(BORDER_WIDTH_CLASS);
        expect(button!.className).not.toMatch(/\bborder\b(?!-)/);
        // Should not have ring classes
        expect(button).not.toHaveClass(RING_WIDTH_CLASS);
        expect(button!.className).not.toMatch(/\bring\b(?!-)/);
      });

      it('should apply border but not ring when border=true and noRing=true', () => {
        const {container} = render(
          <ThemeProvider theme={defaultTheme}>
            <Button border noInsetRing>Button with Border only</Button>
          </ThemeProvider>
        );

        const button = container.querySelector('button');
        // Should have border classes
        expect(button).toHaveClass(BORDER_WIDTH_CLASS);
        // Should not have ring classes
        expect(button).not.toHaveClass(RING_WIDTH_CLASS);
        expect(button!.className).not.toMatch(/\bring\b(?!-)/);
      });

      it('should apply ring but not border when ring=true and noBorder=true', () => {
        const {container} = render(
          <ThemeProvider theme={defaultTheme}>
            <Button insetRing noBorder>Button with Ring only</Button>
          </ThemeProvider>
        );

        const button = container.querySelector('button');
        // Should have ring classes
        expect(button).toHaveClass(RING_WIDTH_CLASS, RING_INSET_CLASS);
        // RingClassMapper now has empty hover and active defaults
        expect(button).not.toHaveClass('hover:ring', 'hover:ring-inset');
        // Should not have border classes
        expect(button).not.toHaveClass(BORDER_WIDTH_CLASS);
        expect(button!.className).not.toMatch(/\bborder\b(?!-)/);
      });
    });
  });

  describe('CSS Variable Classes Based on Size', () => {
    describe('Border Radius Variables', () => {
      it('should apply correct --br-unit for xs size', () => {
        const {container} = render(
          <ThemeProvider theme={defaultTheme}>
            <Button xs>XS Button</Button>
          </ThemeProvider>
        );

        const button = container.querySelector('button');
        expect(button).toHaveClass('rounded-(--br-squircle)');
        expect(button).toHaveAttribute('data-size', 'xs');
      });

      it('should apply correct --br-unit for sm size', () => {
        const {container} = render(
          <ThemeProvider theme={defaultTheme}>
            <Button sm>SM Button</Button>
          </ThemeProvider>
        );

        const button = container.querySelector('button');
        expect(button).toHaveClass('rounded-(--br-squircle)');
        expect(button).toHaveAttribute('data-size', 'sm');
      });

      it('should apply correct --br-unit for sm size (default)', () => {
        const {container} = render(
          <ThemeProvider theme={defaultTheme}>
            <Button>SM Button</Button>
          </ThemeProvider>
        );

        const button = container.querySelector('button');
        expect(button).toHaveClass('rounded-(--br-squircle)');
        expect(button).toHaveAttribute('data-size', 'sm');
      });

      it('should apply correct --br-unit for lg size', () => {
        const {container} = render(
          <ThemeProvider theme={defaultTheme}>
            <Button lg>LG Button</Button>
          </ThemeProvider>
        );

        const button = container.querySelector('button');
        expect(button).toHaveClass('rounded-(--br-squircle)');
        expect(button).toHaveAttribute('data-size', 'lg');
      });

      it('should apply correct --br-unit for xl size', () => {
        const {container} = render(
          <ThemeProvider theme={defaultTheme}>
            <Button xl>XL Button</Button>
          </ThemeProvider>
        );

        const button = container.querySelector('button');
        expect(button).toHaveClass('rounded-(--br-squircle)');
        expect(button).toHaveAttribute('data-size', 'xl');
      });
    });

    describe('Padding Variables', () => {
      it('should apply correct aspect-ratio and --py-unit for xs size', () => {
        const {container} = render(
          <ThemeProvider theme={defaultTheme}>
            <Button xs>XS Button</Button>
          </ThemeProvider>
        );

        const button = container.querySelector('button');
        expect(button).toHaveClass('px-(--px)');
        expect(button).toHaveClass('py-(--py)');
        expect(button).toHaveAttribute('data-size', 'xs');
      });

      it('should apply correct aspect-ratio and --py-unit for lg size', () => {
        const {container} = render(
          <ThemeProvider theme={defaultTheme}>
            <Button lg>LG Button</Button>
          </ThemeProvider>
        );

        const button = container.querySelector('button');
        expect(button).toHaveClass('px-(--px)');
        expect(button).toHaveClass('py-(--py)');
        expect(button).toHaveAttribute('data-size', 'lg');
      });
    });

    describe('Gap Variables', () => {
      it('should apply correct --gap-unit for different sizes', () => {
        const {container: xsContainer} = render(
          <ThemeProvider theme={defaultTheme}>
            <Button xs gap>XS Button</Button>
          </ThemeProvider>
        );

        const {container: lgContainer} = render(
          <ThemeProvider theme={defaultTheme}>
            <Button lg gap>LG Button</Button>
          </ThemeProvider>
        );

        const xsButton = xsContainer.querySelector('button');
        const lgButton = lgContainer.querySelector('button');

        expect(xsButton).toHaveClass('gap-(--gap)');
        expect(xsButton).toHaveAttribute('data-size', 'xs');

        expect(lgButton).toHaveClass('gap-(--gap)');
        expect(lgButton).toHaveAttribute('data-size', 'lg');
      });
    });
  });

  describe('Loading State', () => {
    it('should render with data-loading and disabled when loading is true', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Button loading>Save</Button>
        </ThemeProvider>
      );

      const button = container.querySelector('button');
      expect(button).toBeInTheDocument();
      expect(button).toHaveAttribute('data-loading', 'true');
      expect(button).toBeDisabled();
    });

    it('should contain spinner element when loading', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Button loading>Save</Button>
        </ThemeProvider>
      );

      // the loading state renders the Spinner component, not a private button-only ring
      const spinnerRing = container.querySelector('.vane-spinner');
      expect(spinnerRing).toBeInTheDocument();
      expect(spinnerRing!.closest('[aria-hidden="true"]')).toBeInTheDocument();
      // aria-busy on the button conveys the state, so the ring keeps no role of its own
      expect(spinnerRing).not.toHaveAttribute('role');
    });

    it('should keep the children where they are while loading, next to the spinner', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Button loading><svg data-testid="icon" />Save</Button>
        </ThemeProvider>
      );

      // the children stay direct children (rules.css makes them transparent, not hidden, so the
      // button is still announced as "Save"); the spinner overlay is added after them
      const button = container.querySelector('button') as HTMLElement;
      const children = Array.from(button.children);
      expect(children.map(child => child.tagName.toLowerCase())).toEqual(['svg', 'span', 'span']);
      expect(children[1]).toHaveClass('vane-text-run');
      expect(children[1]).toHaveTextContent('Save');
      expect(children[2]).toHaveClass('vane-button-spinner');
      expect(container.querySelector('span.invisible')).not.toBeInTheDocument();
    });

    // The children used to move into a hidden label span while loading, so React mounted them
    // again: a child's state (an animated icon, a counter) reset on every save.
    it('should keep the children mounted, with their state, when loading flips', () => {
      const mounts = jest.fn();
      function Glyph() {
        const [clicks, setClicks] = useState(0);
        useEffect(() => { mounts(); }, []);
        return <svg data-testid="glyph" data-clicks={clicks} onClick={() => setClicks(c => c + 1)} />;
      }
      const ui = (loading: boolean) => (
        <ThemeProvider theme={defaultTheme}>
          <Button loading={loading}><Glyph /> Save</Button>
        </ThemeProvider>
      );
      const {getByTestId, rerender} = render(ui(false));
      const glyph = getByTestId('glyph');
      fireEvent.click(glyph);
      expect(glyph).toHaveAttribute('data-clicks', '1');

      rerender(ui(true));
      expect(getByTestId('glyph')).toBe(glyph);
      rerender(ui(false));
      expect(getByTestId('glyph')).toBe(glyph);
      expect(glyph).toHaveAttribute('data-clicks', '1');
      expect(mounts).toHaveBeenCalledTimes(1);
    });

    it('should keep its accessible name and announce busy state while loading', () => {
      const {getByRole} = render(
        <ThemeProvider theme={defaultTheme}>
          <Button loading>Save</Button>
        </ThemeProvider>
      );

      const button = getByRole('button', {name: 'Save'});
      expect(button).toBeInTheDocument();
      expect(button).toHaveAttribute('aria-busy', 'true');
    });

    it('should not leak loading prop to DOM as HTML attribute', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Button loading>Save</Button>
        </ThemeProvider>
      );

      const button = container.querySelector('button');
      expect(button).not.toHaveAttribute('loading');
    });

    it('should render normally when loading is false', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Button loading={false}>Save</Button>
        </ThemeProvider>
      );

      const button = container.querySelector('button');
      expect(button).toBeInTheDocument();
      expect(button).not.toHaveAttribute('data-loading');
      expect(button).not.toBeDisabled();

      const spinnerRing = container.querySelector('.vane-spinner');
      expect(spinnerRing).not.toBeInTheDocument();
    });

    it('should not leak loading prop when loading is false', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Button loading={false}>Save</Button>
        </ThemeProvider>
      );

      const button = container.querySelector('button');
      expect(button).not.toHaveAttribute('loading');
    });

    it('should work with appearance and size props while loading', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Button loading danger filled lg>Delete</Button>
        </ThemeProvider>
      );

      const button = container.querySelector('button');
      expect(button).toHaveAttribute('data-loading', 'true');
      expect(button).toBeDisabled();
      expect(button).toHaveAttribute('data-size', 'lg');
      expect(button).toHaveAttribute('data-appearance', 'danger');
      expect(button).toHaveAttribute('data-variant', 'filled');
    });
  });

  describe('Ghost Variant', () => {
    it('should emit data-variant="ghost" when ghost prop is passed', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Button ghost>Ghost</Button>
        </ThemeProvider>
      );

      const button = container.querySelector('button');
      expect(button).toHaveAttribute('data-variant', 'ghost');
      expect(button).toHaveAttribute('data-appearance', 'primary');
    });

    it('should support ghost with different appearances', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Button ghost danger>Ghost Danger</Button>
        </ThemeProvider>
      );

      const button = container.querySelector('button');
      expect(button).toHaveAttribute('data-variant', 'ghost');
      expect(button).toHaveAttribute('data-appearance', 'danger');
    });
  });

  describe('Width Props', () => {
    it('should apply wFull class for full width', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Button wFull>Full Width</Button>
        </ThemeProvider>
      );

      const button = container.querySelector('button');
      expect(button).toHaveClass('w-full');
    });

    it('should apply wFit class for fit-content width', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Button wFit>Fit Width</Button>
        </ThemeProvider>
      );

      const button = container.querySelector('button');
      expect(button).toHaveClass('w-fit');
    });

    it('should apply wAuto class for auto width', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Button wAuto>Auto Width</Button>
        </ThemeProvider>
      );

      const button = container.querySelector('button');
      expect(button).toHaveClass('w-auto');
    });

    it('should only apply one width class when multiple are specified (last wins)', () => {
      const warn = jest.spyOn(console, 'warn').mockImplementation(() => {}); // deliberately conflicting props
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Button wFull wFit>Button</Button>
        </ThemeProvider>
      );
      warn.mockRestore();

      const button = container.querySelector('button');
      // Only one width prop should be active
      const classes = button?.className.split(' ') || [];
      const widthClasses = classes.filter(c => c === 'w-full' || c === 'w-fit' || c === 'w-auto');
      expect(widthClasses.length).toBe(1);
    });
  });

  describe('SVG Protection Classes', () => {
    it('should include SVG pointer-events-none class', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <Button>Click me</Button>
        </ThemeProvider>
      );

      const button = container.querySelector('button');
      expect(button).toHaveClass('[&_svg]:pointer-events-none');
    });

    it('should include SVG shrink-0 class', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <Button>Click me</Button>
        </ThemeProvider>
      );

      const button = container.querySelector('button');
      expect(button).toHaveClass('[&_svg]:shrink-0');
    });
  });

  describe('Attribute hygiene (U2)', () => {
    it('strips button-only attrs (type) from a rendered <a>', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <Button href="/x" type="submit">Link</Button>
        </ThemeProvider>
      );
      const anchor = container.querySelector('a');
      expect(anchor).toBeInTheDocument();
      expect(anchor).not.toHaveAttribute('type');
    });

    it('strips anchor-only attrs (download/target/rel) from a rendered <button>', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <Button download="file.pdf" target="_blank" rel="noopener">Save</Button>
        </ThemeProvider>
      );
      const button = container.querySelector('button');
      expect(button).toBeInTheDocument();
      expect(button).not.toHaveAttribute('download');
      expect(button).not.toHaveAttribute('target');
      expect(button).not.toHaveAttribute('rel');
    });

    it('keeps valid attrs on each tag (href on <a>, type on <button>)', () => {
      const { container: a } = render(
        <ThemeProvider theme={defaultTheme}><Button href="/x">L</Button></ThemeProvider>
      );
      expect(a.querySelector('a')).toHaveAttribute('href', '/x');

      const { container: b } = render(
        <ThemeProvider theme={defaultTheme}><Button type="submit">S</Button></ThemeProvider>
      );
      expect(b.querySelector('button')).toHaveAttribute('type', 'submit');
    });
  });
});