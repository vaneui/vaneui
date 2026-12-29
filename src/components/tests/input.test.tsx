import '@testing-library/jest-dom';
import { useState } from 'react';
import { render, fireEvent } from '@testing-library/react';

import {
  Field,
  Input,
  ThemeProvider,
  defaultTheme
} from '../../index';
import { RING_WIDTH_CLASS, RING_INSET_CLASS, BORDER_WIDTH_CLASS, FONT_SIZE_CLASS, focusRingFadeProblems } from './utils/classAssertions';

describe('Input Component Tests', () => {

  describe('Basic Input Rendering', () => {
    it('should render as input tag with default classes', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Input placeholder="Test input" />
        </ThemeProvider>
      );

      const input = container.querySelector('input');
      expect(input).toBeInTheDocument();
      expect(input).toHaveClass('w-full', 'duration-(--transition-duration)', 'ease-(--transition-timing)');
      // its colors fade on hover; its focus line and halo (box-shadows) and the outline do not
      expect(focusRingFadeProblems(input!, { field: true })).toEqual([]);
      expect(input).toHaveClass(FONT_SIZE_CLASS);
      expect(input).toHaveAttribute('data-size', 'sm'); // the size Button defaults to
      expect(input).toHaveClass('px-(--px)', 'py-(--py)'); // padding
      expect(input).toHaveClass('font-sans', 'font-normal'); // typography
      expect(input).toHaveClass('rounded-(--br-squircle)'); // rounded
      expect(input).toHaveAttribute('placeholder', 'Test input');
    });

    it('should render with default appearance classes', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Input />
        </ThemeProvider>
      );

      const input = container.querySelector('input');
      expect(input).toBeInTheDocument();
      expect(input).toHaveClass('bg-(--bg-color)'); // primary background
      expect(input).toHaveClass('text-(--text-color)'); // primary text
      // Note: border classes only appear when border prop is explicitly set
    });

    it('should render with ring classes by default (but not border)', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Input />
        </ThemeProvider>
      );

      const input = container.querySelector('input');
      expect(input).toBeInTheDocument();
      // Border is not enabled by default based on current theme defaults
      expect(input).not.toHaveClass(BORDER_WIDTH_CLASS);
      // Ring is enabled by default
      expect(input).toHaveClass(RING_WIDTH_CLASS, RING_INSET_CLASS); // ring enabled
      expect(input).toHaveClass('ring-(--ring-color)'); // ring color
    });

    it('should render with focus-visible support by default', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Input />
        </ThemeProvider>
      );

      const input = container.querySelector('input');
      expect(input).toBeInTheDocument();
      expect(input).toHaveClass('focus-visible:outline-2', 'focus-visible:outline-offset-2');
      expect(input).toHaveClass('focus-visible:outline-(--focus-color)');
    });

    it('carries the field focus marker by default, and noFocusVisible drops it with the outline', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Input />
        </ThemeProvider>
      );
      const {container: off} = render(
        <ThemeProvider theme={defaultTheme}>
          <Input noFocusVisible />
        </ThemeProvider>
      );

      // the unlayered FIELD FOCUS rule (focus border and halo) applies only to .vane-field-focus
      expect(container.querySelector('input')).toHaveClass('vane-field-focus');
      const el = off.querySelector('input');
      expect(el).not.toHaveClass('vane-field-focus');
      expect(el).not.toHaveClass('focus-visible:outline-2');
    });
  });

  describe('Input Appearances', () => {
    it('should render with primary appearance classes', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Input primary placeholder="Primary input" />
        </ThemeProvider>
      );

      const input = container.querySelector('input');
      expect(input).toBeInTheDocument();
      expect(input).toHaveClass('bg-(--bg-color)'); // primary background
      expect(input).toHaveClass('text-(--text-color)'); // primary text
      // Border classes only appear when border prop is set
      expect(input).toHaveClass('ring-(--ring-color)'); // primary ring
      expect(input).toHaveClass('focus-visible:outline-(--focus-color)'); // primary focus-visible
    });

    it('should render with secondary appearance classes', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Input secondary placeholder="Secondary input" />
        </ThemeProvider>
      );

      const input = container.querySelector('input');
      expect(input).toBeInTheDocument();
      expect(input).toHaveClass('bg-(--bg-color)'); // secondary background
      expect(input).toHaveClass('text-(--text-color)'); // secondary text
      // Border classes only appear when border prop is set
      expect(input).toHaveClass('ring-(--ring-color)'); // secondary ring
      expect(input).toHaveClass('focus-visible:outline-(--focus-color)'); // secondary focus-visible
    });

    it('should render with success appearance classes', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Input success placeholder="Success input" />
        </ThemeProvider>
      );

      const input = container.querySelector('input');
      expect(input).toBeInTheDocument();
      expect(input).toHaveClass('bg-(--bg-color)'); // success background
      expect(input).toHaveClass('text-(--text-color)'); // success text
      // Border classes only appear when border prop is set
      expect(input).toHaveClass('ring-(--ring-color)'); // success ring
      expect(input).toHaveClass('focus-visible:outline-(--focus-color)'); // success focus-visible
    });

    it('should render with danger appearance classes', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Input danger placeholder="Danger input" />
        </ThemeProvider>
      );

      const input = container.querySelector('input');
      expect(input).toBeInTheDocument();
      expect(input).toHaveClass('bg-(--bg-color)'); // danger background
      expect(input).toHaveClass('text-(--text-color)'); // danger text
      // Border classes only appear when border prop is set
      expect(input).toHaveClass('ring-(--ring-color)'); // danger ring
      expect(input).toHaveClass('focus-visible:outline-(--focus-color)'); // danger focus-visible
    });

    it('should render with warning appearance classes', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Input warning placeholder="Warning input" />
        </ThemeProvider>
      );

      const input = container.querySelector('input');
      expect(input).toBeInTheDocument();
      expect(input).toHaveClass('bg-(--bg-color)'); // warning background
      expect(input).toHaveClass('text-(--text-color)'); // warning text
      // Border classes only appear when border prop is set
      expect(input).toHaveClass('ring-(--ring-color)'); // warning ring
      expect(input).toHaveClass('focus-visible:outline-(--focus-color)'); // warning focus-visible
    });
  });

  describe('Input Sizes', () => {
    it('should render with xs size classes', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Input xs placeholder="Extra small input" />
        </ThemeProvider>
      );

      const input = container.querySelector('input');
      expect(input).toBeInTheDocument();
      expect(input).toHaveClass(FONT_SIZE_CLASS); // xs text size
      expect(input).toHaveAttribute('data-size', 'xs');
      expect(input).toHaveClass('px-(--px)', 'py-(--py)'); // xs padding
    });

    it('should render with sm size classes', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Input sm placeholder="Small input" />
        </ThemeProvider>
      );

      const input = container.querySelector('input');
      expect(input).toBeInTheDocument();
      expect(input).toHaveClass(FONT_SIZE_CLASS); // sm text size
      expect(input).toHaveAttribute('data-size', 'sm');
      expect(input).toHaveClass('px-(--px)', 'py-(--py)'); // sm padding
    });

    it('should render with lg size classes', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Input lg placeholder="Large input" />
        </ThemeProvider>
      );

      const input = container.querySelector('input');
      expect(input).toBeInTheDocument();
      expect(input).toHaveClass(FONT_SIZE_CLASS); // lg text size
      expect(input).toHaveAttribute('data-size', 'lg');
      expect(input).toHaveClass('px-(--px)', 'py-(--py)'); // lg padding
    });

    it('should render with xl size classes', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Input xl placeholder="Extra large input" />
        </ThemeProvider>
      );

      const input = container.querySelector('input');
      expect(input).toBeInTheDocument();
      expect(input).toHaveClass(FONT_SIZE_CLASS); // xl text size
      expect(input).toHaveAttribute('data-size', 'xl');
      expect(input).toHaveClass('px-(--px)', 'py-(--py)'); // xl padding
    });
  });

  describe('Input Variants', () => {
    it('should render with filled variant classes', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Input filled primary placeholder="Filled input" />
        </ThemeProvider>
      );

      const input = container.querySelector('input');
      expect(input).toBeInTheDocument();
      expect(input).toHaveClass('bg-(--bg-color)'); // filled background
      expect(input).toHaveClass('text-(--text-color)'); // filled text
      // Border classes only appear when border prop is set
      expect(input).toHaveClass('ring-(--ring-color)'); // filled ring
      expect(input).toHaveClass('focus-visible:outline-(--focus-color)'); // filled focus-visible
    });

    it('should render outline variant as default', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Input outline primary placeholder="Outline input" />
        </ThemeProvider>
      );

      const input = container.querySelector('input');
      expect(input).toBeInTheDocument();
      expect(input).toHaveClass('bg-(--bg-color)'); // outline background (not filled)
      expect(input).toHaveClass('text-(--text-color)'); // outline text
      // Border classes only appear when border prop is set
    });
  });

  describe('Input Border, Ring, and Focus Behavior', () => {
    it('should show border classes when border prop is enabled', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Input border primary placeholder="Border input" />
        </ThemeProvider>
      );

      const input = container.querySelector('input');
      expect(input).toBeInTheDocument();
      expect(input).toHaveClass(BORDER_WIDTH_CLASS); // border enabled
      expect(input).toHaveClass('border-(--border-color)'); // border color
    });

    it('should handle ring disabled state', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Input noInsetRing primary placeholder="No ring input" />
        </ThemeProvider>
      );

      const input = container.querySelector('input');
      expect(input).toBeInTheDocument();
      // Should not have ring classes when noRing is true
      expect(input).not.toHaveClass(RING_WIDTH_CLASS, RING_INSET_CLASS);
      expect(input).not.toHaveClass('ring-(--ring-color)');
    });

    it('should handle focus-visible disabled state', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Input noFocusVisible primary placeholder="No focus-visible input" />
        </ThemeProvider>
      );

      const input = container.querySelector('input');
      expect(input).toBeInTheDocument();
      // Should not have focus-visible layout classes when noFocusVisible is true
      expect(input).not.toHaveClass('focus-visible:outline-2', 'focus-visible:outline-offset-2');
      // Note: appearance-based focus-visible classes behavior depends on theme implementation
    });
  });

  describe('Input HTML Attributes', () => {
    it('should pass through standard input attributes', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Input 
            type="email"
            name="email"
            id="test-input"
            placeholder="Enter email"
            required
            disabled
            value="test@example.com"
            autoComplete="email"
          />
        </ThemeProvider>
      );

      const input = container.querySelector('input');
      expect(input).toBeInTheDocument();
      expect(input).toHaveAttribute('type', 'email');
      expect(input).toHaveAttribute('name', 'email');
      expect(input).toHaveAttribute('id', 'test-input');
      expect(input).toHaveAttribute('placeholder', 'Enter email');
      expect(input).toHaveAttribute('required');
      expect(input).toHaveAttribute('disabled');
      expect(input).toHaveAttribute('value', 'test@example.com');
      expect(input).toHaveAttribute('autoComplete', 'email');
    });

    it('should handle different input types', () => {
      const types = ['text', 'email', 'password', 'number', 'tel', 'url', 'search'];
      
      types.forEach(type => {
        const {container} = render(
          <ThemeProvider theme={defaultTheme}>
            <Input type={type as "text" | "email" | "password" | "number" | "tel" | "url" | "search"} placeholder={`${type} input`} />
          </ThemeProvider>
        );

        const input = container.querySelector('input');
        expect(input).toHaveAttribute('type', type);
      });
    });
  });

  describe('Input Custom Classes and Props', () => {
    it('should merge custom className with component classes', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Input className="custom-input-class" primary />
        </ThemeProvider>
      );

      const input = container.querySelector('input');
      expect(input).toBeInTheDocument();
      expect(input).toHaveClass('custom-input-class');
      expect(input).toHaveClass('w-full'); // still has component classes
      expect(focusRingFadeProblems(input!, { field: true })).toEqual([]);
      expect(input).toHaveClass('bg-(--bg-color)'); // still has primary classes
    });

    it('should support custom tag override', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Input tag="textarea" placeholder="Custom tag test" />
        </ThemeProvider>
      );

      const textarea = container.querySelector('textarea');
      const input = container.querySelector('input');
      
      expect(textarea).toBeInTheDocument();
      expect(input).not.toBeInTheDocument();
      expect(textarea).toHaveClass('w-full');
      expect(focusRingFadeProblems(textarea!, { field: true })).toEqual([]);
      expect(textarea).toHaveAttribute('placeholder', 'Custom tag test');
    });
  });

  describe('Input Combination Tests', () => {
    it('should handle multiple appearance and size combinations', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Input 
            success 
            lg 
            filled 
            className="combination-test"
            placeholder="Success large filled input"
          />
        </ThemeProvider>
      );

      const input = container.querySelector('input');
      expect(input).toBeInTheDocument();

      // Size classes
      expect(input).toHaveClass(FONT_SIZE_CLASS, 'px-(--px)', 'py-(--py)');
      expect(input).toHaveAttribute('data-size', 'lg');

      // Success filled appearance classes
      expect(input).toHaveClass('bg-(--bg-color)');
      expect(input).toHaveClass('text-(--text-color)');
      // Border classes only appear when border prop is set
      expect(input).toHaveClass('ring-(--ring-color)');
      expect(input).toHaveClass('focus-visible:outline-(--focus-color)');
      
      // Custom class
      expect(input).toHaveClass('combination-test');
    });

    it('should work with form-related props and accessibility', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Input 
            id="accessible-input"
            name="username"
            type="text"
            placeholder="Enter username"
            aria-label="Username input"
            aria-describedby="username-help"
            required
            danger
          />
        </ThemeProvider>
      );

      const input = container.querySelector('input');
      expect(input).toBeInTheDocument();
      expect(input).toHaveAttribute('id', 'accessible-input');
      expect(input).toHaveAttribute('name', 'username');
      expect(input).toHaveAttribute('aria-label', 'Username input');
      expect(input).toHaveAttribute('aria-describedby', 'username-help');
      expect(input).toHaveAttribute('required');
      expect(input).toHaveClass('bg-(--bg-color)'); // danger appearance
    });
  });

  describe('Read-only State', () => {
    it('should render with data-readonly attribute when readOnly is set', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Input readOnly />
        </ThemeProvider>
      );

      const input = container.querySelector('input');
      expect(input).toBeInTheDocument();
      expect(input).toHaveAttribute('data-readonly', 'true');
      // S5: also expose aria-readonly explicitly
      expect(input).toHaveAttribute('aria-readonly', 'true');
    });

    it('should pass readOnly through to native input element', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Input readOnly />
        </ThemeProvider>
      );

      const input = container.querySelector('input');
      expect(input).toHaveAttribute('readOnly');
    });

    it('should not have data-readonly when readOnly is not set', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Input />
        </ThemeProvider>
      );

      const input = container.querySelector('input');
      expect(input).not.toHaveAttribute('data-readonly');
    });

    it('should work alongside other props', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Input readOnly lg primary value="read only value" />
        </ThemeProvider>
      );

      const input = container.querySelector('input');
      expect(input).toHaveAttribute('data-readonly', 'true');
      expect(input).toHaveAttribute('readOnly');
      expect(input).toHaveAttribute('data-size', 'lg');
      expect(input).toHaveAttribute('data-appearance', 'primary');
      expect(input).toHaveAttribute('value', 'read only value');
    });

    it('takes the default cursor and is not dimmed: its value keeps full strength', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}><Input readOnly /></ThemeProvider>
      );
      const input = container.querySelector('input') as HTMLElement;
      // the cursor comes from ReadOnlyClassMapper; the tint is the [data-readonly] rule in rules.css
      expect(input).toHaveClass('cursor-default');
      expect(input.className).not.toMatch(/(^|\s)opacity-/);
    });

    it('has no read-only visual classes when not read-only', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}><Input /></ThemeProvider>
      );
      const input = container.querySelector('input') as HTMLElement;
      expect(input).not.toHaveClass('cursor-default');
      expect(input).not.toHaveAttribute('data-readonly');
    });
  });

  describe('Input Shadow Behavior', () => {
    it('should not have shadow classes by default (noShadow is default)', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Input primary />
        </ThemeProvider>
      );

      const input = container.querySelector('input');
      expect(input).toBeInTheDocument();
      // Should not have shadow classes since noShadow is default for inputs
      expect(input).not.toHaveClass('shadow-ui');
    });

    it('should add shadow classes when shadow prop is enabled', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Input shadow primary />
        </ThemeProvider>
      );

      const input = container.querySelector('input');
      expect(input).toBeInTheDocument();
      expect(input).toHaveAttribute('data-vane-type', 'ui'); // UI component type
      expect(input).toHaveClass('shadow-(--shadow-base)');
    });
  });

  describe('Width Props', () => {
    it('should apply wFull class for full width', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Input wFull placeholder="Full width" />
        </ThemeProvider>
      );

      const input = container.querySelector('input');
      expect(input).toHaveClass('w-full');
    });

    it('should apply wFit class for fit-content width', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Input wFit placeholder="Fit width" />
        </ThemeProvider>
      );

      const input = container.querySelector('input');
      expect(input).toHaveClass('w-fit');
    });

    it('should apply wAuto class for auto width', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Input wAuto placeholder="Auto width" />
        </ThemeProvider>
      );

      const input = container.querySelector('input');
      expect(input).toHaveClass('w-auto');
    });
  });

  describe('Height Props', () => {
    it('should apply hFull class for full height', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Input hFull />
        </ThemeProvider>
      );
      const el = container.querySelector('input');
      expect(el).toHaveClass('h-full');
    });

    it('should apply hFit class for fit-content height', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Input hFit />
        </ThemeProvider>
      );
      const el = container.querySelector('input');
      expect(el).toHaveClass('h-fit');
    });

    it('should apply hAuto class for auto height', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Input hAuto />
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
          <Input invalid placeholder="Error input" />
        </ThemeProvider>
      );

      const input = container.querySelector('input');
      expect(input).toBeInTheDocument();
      expect(input).toHaveClass('border-(--vane-danger-ink)');
      expect(input).toHaveClass('ring-(--vane-danger-ink)');
    });

    it('should not apply error classes when error is false', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Input placeholder="Normal input" />
        </ThemeProvider>
      );

      const input = container.querySelector('input');
      expect(input).not.toHaveClass('border-(--vane-danger-ink)');
      expect(input).not.toHaveClass('ring-(--vane-danger-ink)');
    });

    it('should work with other props alongside error', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Input invalid lg primary placeholder="Large error input" />
        </ThemeProvider>
      );

      const input = container.querySelector('input');
      expect(input).toHaveClass('border-(--vane-danger-ink)'); // error state
      expect(input).toHaveAttribute('data-size', 'lg'); // size prop
      expect(input).toHaveAttribute('data-appearance', 'primary'); // appearance
    });

    it('should emit aria-invalid and data-status when error is set (not color-only)', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Input invalid placeholder="Error input" />
        </ThemeProvider>
      );

      const input = container.querySelector('input');
      expect(input).toHaveAttribute('aria-invalid', 'true');
      expect(input).toHaveAttribute('data-status', 'error');
    });

    it('should not emit aria-invalid or data-status without error', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Input placeholder="Normal input" />
        </ThemeProvider>
      );

      const input = container.querySelector('input');
      expect(input).not.toHaveAttribute('aria-invalid');
      expect(input).not.toHaveAttribute('data-status');
    });

    it('should respect a consumer-supplied aria-invalid value', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Input invalid aria-invalid="grammar" placeholder="Custom aria-invalid" />
        </ThemeProvider>
      );

      const input = container.querySelector('input');
      expect(input).toHaveAttribute('aria-invalid', 'grammar');
      expect(input).toHaveAttribute('data-status', 'error');
    });
  });

  describe('Error icon (A5 — themed element, not a CSS background-image)', () => {
    it('renders a decorative, aria-hidden error-icon element when error is set', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <Input invalid placeholder="Error input" />
        </ThemeProvider>
      );
      const icon = container.querySelector('.vane-input-error-icon');
      expect(icon).toBeInTheDocument();
      expect(icon).toHaveAttribute('aria-hidden', 'true');
      expect(icon!.querySelector('svg')).toBeInTheDocument();
      // the void <input> is wrapped so the icon can overlay its trailing edge
      const wrapper = container.querySelector('.vane-input-wrapper');
      expect(wrapper).toBeInTheDocument();
      expect(wrapper!.querySelector('input.vane-input')).toBeInTheDocument();
    });

    it('does not render the error icon without error', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <Input placeholder="OK input" />
        </ThemeProvider>
      );
      expect(container.querySelector('.vane-input-error-icon')).not.toBeInTheDocument();
    });

    it('keeps the wrapper while valid, but as a box-less element (display: contents)', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <Input placeholder="OK input" />
        </ThemeProvider>
      );
      const wrapper = container.querySelector('.vane-input-wrapper') as HTMLElement;
      expect(wrapper).toBeInTheDocument();
      expect(wrapper.tagName).toBe('SPAN');
      // no box of its own, so the <input> lays out as a direct child of the wrapper's parent
      expect(wrapper).toHaveClass('contents');
      expect(wrapper).not.toHaveClass('flex');
      expect(wrapper.children).toHaveLength(1);
      expect(wrapper.firstElementChild).toBe(container.querySelector('input'));
    });

    it('switches the wrapper from contents to its themed box when invalid', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}><Input invalid placeholder="Error input" /></ThemeProvider>
      );
      const wrapper = container.querySelector('.vane-input-wrapper') as HTMLElement;
      expect(wrapper).not.toHaveClass('contents');
      expect(wrapper).toHaveClass('relative', 'flex', 'w-full');
    });

    it('sends className, style, width and hide props to the <input> while valid', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <Input className="w-64 custom" style={{ width: 200 }} wFit mobileHide data-testid="field" />
        </ThemeProvider>
      );
      const wrapper = container.querySelector('.vane-input-wrapper') as HTMLElement;
      const input = container.querySelector('input') as HTMLInputElement;
      expect(input).toHaveClass('custom', 'max-mobile:hidden');
      expect(input).toHaveStyle({ width: '200px' });
      expect(input).toHaveAttribute('data-testid', 'field');
      expect(wrapper).not.toHaveClass('custom');
      expect(wrapper).not.toHaveClass('max-mobile:hidden');
      expect(wrapper).not.toHaveAttribute('style');
      expect(wrapper).not.toHaveAttribute('data-testid');
    });

    // While invalid the wrapper is the box the error icon sits in. A width left on the <input>
    // narrowed it inside the full-width wrapper: the icon sat at the wrapper's far end, away from
    // the field, and a Button beside the field moved when the error appeared.
    it('moves className, the sizing style, width and hide props to the wrapper while invalid, like a section', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <Input invalid className="w-64 custom" style={{ width: 200, color: 'red' }} wFit mobileHide data-testid="field" />
        </ThemeProvider>
      );
      const wrapper = container.querySelector('.vane-input-wrapper') as HTMLElement;
      const input = container.querySelector('input') as HTMLInputElement;
      expect(wrapper).toHaveClass('custom', 'w-64', 'max-mobile:hidden');
      expect(wrapper).toHaveStyle({ width: '200px' });
      expect(input).not.toHaveClass('custom');
      expect(input).not.toHaveClass('max-mobile:hidden');
      expect(input.style.width).toBe('');
      // the rest of the style and every other attribute stay on the <input>
      expect(input).toHaveStyle({ color: 'rgb(255, 0, 0)' });
      expect(input).toHaveAttribute('data-testid', 'field');
      expect(wrapper).not.toHaveAttribute('data-testid');
    });

    it('forwards ref to the <input>, not the wrapper, in the error state', () => {
      let node: HTMLInputElement | null = null;
      render(
        <ThemeProvider theme={defaultTheme}>
          <Input invalid ref={(el) => { node = el; }} placeholder="Error input" />
        </ThemeProvider>
      );
      expect(node).toBeInstanceOf(HTMLInputElement);
    });

    it('lets a consumer swap the icon via themeOverride (customizable)', () => {
      const { container } = render(
        <ThemeProvider
          theme={defaultTheme}
          themeOverride={(t) => {
            t.inputErrorIcon.themes.errorIconElement = () => <svg data-testid="custom-error-icon" />;
            return t;
          }}
        >
          <Input invalid placeholder="Error input" />
        </ThemeProvider>
      );
      expect(container.querySelector('[data-testid="custom-error-icon"]')).toBeInTheDocument();
    });

    it('renders the wrapper as a themed element (relative/flex/w-full from props, not raw className)', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}><Input invalid placeholder="Error input" /></ThemeProvider>
      );
      const wrapper = container.querySelector('.vane-input-wrapper') as HTMLElement;
      expect(wrapper).toHaveClass('relative');
      expect(wrapper).toHaveClass('flex');
      expect(wrapper).toHaveClass('w-full');
      // it's a real ComponentTheme, so it emits data-vane-type like the others
      expect(wrapper).toHaveAttribute('data-vane-type', 'ui');
    });

    it('lets the wrapper be customized via theme.inputWrapper', () => {
      const { container } = render(
        <ThemeProvider
          theme={defaultTheme}
          themeOverride={(t) => {
            t.inputWrapper.defaults = { ...t.inputWrapper.defaults, wFull: false, wFit: true };
            return t;
          }}
        >
          <Input invalid placeholder="Error input" />
        </ThemeProvider>
      );
      const wrapper = container.querySelector('.vane-input-wrapper') as HTMLElement;
      expect(wrapper).toHaveClass('w-fit');
    });
  });

  // Live validation flips `invalid` while the user types. The <input> has to stay
  // the same DOM node through that, or the browser drops focus and the typed text.
  describe('Stable <input> node when validity changes', () => {
    const isEmail = (value: string) => value === '' || value.includes('@');

    function LiveValidatedInput() {
      const [value, setValue] = useState('');
      return (
        <Input
          aria-label="Email"
          value={value}
          invalid={!isEmail(value)}
          onChange={(event) => setValue(event.target.value)}
        />
      );
    }

    function LiveValidatedField({ selfRendered = false }: { selfRendered?: boolean }) {
      const [value, setValue] = useState('');
      const error = isEmail(value) ? undefined : 'Enter an email address';
      return selfRendered
        ? <Field type="email" label="Email" error={error} value={value} onChange={(event) => setValue((event.target as HTMLInputElement).value)} />
        : (
          <Field label="Email" error={error}>
            <Input value={value} onChange={(event) => setValue(event.target.value)} />
          </Field>
        );
    }

    const type = (input: HTMLInputElement, text: string) => {
      for (let i = 1; i <= text.length; i++) {
        fireEvent.change(input, { target: { value: text.slice(0, i) } });
      }
    };

    it('controlled: typing through valid -> invalid -> valid keeps node, focus and value', () => {
      const { container } = render(<ThemeProvider theme={defaultTheme}><LiveValidatedInput /></ThemeProvider>);
      const input = container.querySelector('input') as HTMLInputElement;
      input.focus();
      expect(document.activeElement).toBe(input);

      type(input, 'ab');
      expect(input).toHaveAttribute('aria-invalid', 'true');
      expect(container.querySelector('.vane-input-error-icon')).toBeInTheDocument();
      expect(container.querySelector('input')).toBe(input);
      expect(input.isConnected).toBe(true);
      expect(document.activeElement).toBe(input);
      expect(input.value).toBe('ab');

      type(input, 'ab@c');
      expect(input).not.toHaveAttribute('aria-invalid');
      expect(container.querySelector('.vane-input-error-icon')).not.toBeInTheDocument();
      expect(container.querySelector('input')).toBe(input);
      expect(input.isConnected).toBe(true);
      expect(document.activeElement).toBe(input);
      expect(input.value).toBe('ab@c');
    });

    it('uncontrolled: flipping invalid in both directions keeps node, focus and the typed value', () => {
      const ui = (invalid: boolean) => (
        <ThemeProvider theme={defaultTheme}><Input aria-label="Name" defaultValue="" invalid={invalid} /></ThemeProvider>
      );
      const { container, rerender } = render(ui(false));
      const input = container.querySelector('input') as HTMLInputElement;
      input.focus();
      // the DOM owns an uncontrolled value, so a replaced node would come back empty
      fireEvent.change(input, { target: { value: 'typed' } });

      rerender(ui(true));
      expect(container.querySelector('input')).toBe(input);
      expect(input.isConnected).toBe(true);
      expect(document.activeElement).toBe(input);
      expect(input.value).toBe('typed');
      expect(input).toHaveAttribute('aria-invalid', 'true');

      rerender(ui(false));
      expect(container.querySelector('input')).toBe(input);
      expect(input.isConnected).toBe(true);
      expect(document.activeElement).toBe(input);
      expect(input.value).toBe('typed');
      expect(input).not.toHaveAttribute('aria-invalid');
    });

    it('keeps the forwarded ref on the same <input> across the flip', () => {
      const seen: (HTMLInputElement | null)[] = [];
      const ref = (node: HTMLInputElement | null) => { seen.push(node); };
      const ui = (invalid: boolean) => (
        <ThemeProvider theme={defaultTheme}><Input ref={ref} aria-label="Name" invalid={invalid} /></ThemeProvider>
      );
      const { container, rerender } = render(ui(false));
      rerender(ui(true));
      rerender(ui(false));
      // attached once, never detached: a remount would report null and then a new node
      expect(seen).toEqual([container.querySelector('input')]);
    });

    it.each([
      ['a child Input', false],
      ['a self-rendered control', true],
    ])('through <Field error> with %s: typing keeps node, focus and value', (_name, selfRendered) => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}><LiveValidatedField selfRendered={selfRendered} /></ThemeProvider>
      );
      const input = container.querySelector('input') as HTMLInputElement;
      input.focus();

      type(input, 'abcd');
      expect(container.querySelector('.vane-field-error')).toHaveTextContent('Enter an email address');
      expect(container.querySelector('input')).toBe(input);
      expect(input.isConnected).toBe(true);
      expect(document.activeElement).toBe(input);
      expect(input.value).toBe('abcd');
      expect(input).toHaveAttribute('aria-invalid', 'true');

      type(input, 'abcd@e');
      expect(container.querySelector('.vane-field-error')).not.toBeInTheDocument();
      expect(container.querySelector('input')).toBe(input);
      expect(document.activeElement).toBe(input);
      expect(input.value).toBe('abcd@e');
      expect(input).not.toHaveAttribute('aria-invalid');
    });
  });
});
