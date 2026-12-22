import '@testing-library/jest-dom';
import { render, fireEvent } from '@testing-library/react';

import {
  Chip,
  ThemeProvider,
  defaultTheme
} from '../../index';
import { RING_WIDTH_CLASS, RING_INSET_CLASS, FONT_SIZE_CLASS } from './utils/classAssertions';

describe('Chip Component Tests', () => {

  describe('Chip Component', () => {
    it('should render with default theme classes', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Chip>Chip</Chip>
        </ThemeProvider>
      );

      const chip = container.querySelector('span');
      expect(chip).toBeInTheDocument();
      expect(chip).toHaveClass('w-fit', 'h-fit', 'whitespace-nowrap');
      expect(chip).toHaveClass(FONT_SIZE_CLASS); // md size
      expect(chip).toHaveAttribute('data-size', 'md');
      expect(chip).toHaveClass('text-(--text-color)'); // secondary appearance (default for chip)
      expect(chip).toHaveClass('font-sans'); // sans font — tags read as labels, not code
      expect(chip).toHaveClass('font-medium'); // medium weight, like the Badge and every other token
      expect(chip).toHaveClass('inline-flex', 'items-center', 'rounded-(--br-squircle)');
    });
  });

  describe('Chip Variants', () => {
    it('Chip with primary variant should have primary classes', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Chip primary>Primary Chip</Chip>
        </ThemeProvider>
      );

      const chip = container.querySelector('span');
      expect(chip).toBeInTheDocument();
      expect(chip).toHaveClass('text-(--text-color)'); // primary color
      expect(chip).toHaveClass('bg-(--bg-color)'); // primary background
    });

    it('Chip with primary variant should have primary classes', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Chip primary>Primary Chip</Chip>
        </ThemeProvider>
      );

      const chip = container.querySelector('span');
      expect(chip).toBeInTheDocument();
      expect(chip).toHaveClass('text-(--text-color)'); // primary color
      expect(chip).toHaveClass('bg-(--bg-color)'); // primary background
    });

    it('Chip with success variant should have success classes', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Chip success>Success Chip</Chip>
        </ThemeProvider>
      );

      const chip = container.querySelector('span');
      expect(chip).toBeInTheDocument();
      expect(chip).toHaveClass('text-(--text-color)'); // success color
      expect(chip).toHaveClass('bg-(--bg-color)'); // success background
    });

    it('Chip with danger variant should have danger classes', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Chip danger>Danger Chip</Chip>
        </ThemeProvider>
      );

      const chip = container.querySelector('span');
      expect(chip).toBeInTheDocument();
      expect(chip).toHaveClass('text-(--text-color)'); // danger color
      expect(chip).toHaveClass('bg-(--bg-color)'); // danger background
    });
  });

  describe('Chip Sizes', () => {
    it('should render with xs size classes', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Chip xs>XS Chip</Chip>
        </ThemeProvider>
      );

      const chip = container.querySelector('span');
      expect(chip).toHaveClass(FONT_SIZE_CLASS, 'px-(--px)', 'py-(--py)', 'gap-(--gap)');
      expect(chip).toHaveAttribute('data-size', 'xs');
    });

    it('should render with lg size classes', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Chip lg>Large Chip</Chip>
        </ThemeProvider>
      );

      const chip = container.querySelector('span');
      expect(chip).toHaveClass(FONT_SIZE_CLASS, 'px-(--px)', 'py-(--py)', 'gap-(--gap)');
      expect(chip).toHaveAttribute('data-size', 'lg');
    });

    it('should render with xl size classes', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Chip xl>XL Chip</Chip>
        </ThemeProvider>
      );

      const chip = container.querySelector('span');
      expect(chip).toHaveClass(FONT_SIZE_CLASS, 'px-(--px)', 'py-(--py)', 'gap-(--gap)');
      expect(chip).toHaveAttribute('data-size', 'xl');
    });
  });

  describe('Chip Shape and Border', () => {
    it('should render with rounded corners by default', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Chip>Rounded Chip</Chip>
        </ThemeProvider>
      );

      const chip = container.querySelector('span');
      expect(chip).toHaveClass('rounded-(--br-squircle)'); // default rounded
    });

    it('should render with sharp corners when sharp prop is true', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Chip sharp>Sharp Chip</Chip>
        </ThemeProvider>
      );

      const chip = container.querySelector('span');
      expect(chip).toHaveClass('rounded-none'); // sharp corners
    });

    it('should render with pill shape when pill prop is true', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Chip pill>Pill Chip</Chip>
        </ThemeProvider>
      );

      const chip = container.querySelector('span');
      expect(chip).toHaveClass('rounded-full'); // pill shape
    });
  });

  describe('Chip Border, Ring, and Shadow Behavior', () => {
    it('should preserve borders, rings, and shadows for appearance variants', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Chip id="chip-default">Default</Chip>
          <Chip id="chip-primary" primary>Primary</Chip>
          <Chip id="chip-secondary" secondary>Secondary</Chip>
        </ThemeProvider>
      );

      const chipDefault = container.querySelector('#chip-default');
      const chipPrimary = container.querySelector('#chip-primary');
      const chipSecondary = container.querySelector('#chip-secondary');

      // Chips should not have shadows by default (noShadow: true in defaults)
      [chipDefault, chipPrimary, chipSecondary].forEach(chip => {
        expect(chip).not.toHaveClass('shadow-ui');
      });
    });

    it('should demonstrate ring functionality works for chips when ring prop is enabled', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Chip id="chip-default-ring" insetRing primary>Default with Ring</Chip>
          <Chip id="chip-secondary-ring" insetRing secondary>Secondary with Ring</Chip>
        </ThemeProvider>
      );

      const chipDefaultRing = container.querySelector('#chip-default-ring');
      const chipSecondaryRing = container.querySelector('#chip-secondary-ring');

      // Chips with ring should show ring classes
      expect(chipDefaultRing).toHaveClass('ring-(--ring-color)');
      expect(chipSecondaryRing).toHaveClass('ring-(--ring-color)');
    });
  });

  describe('Chip Variants', () => {
    it('should render with primary variant correctly', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Chip primary>Primary Chip</Chip>
        </ThemeProvider>
      );

      const chip = container.querySelector('span');
      expect(chip).toBeInTheDocument();
      expect(chip).toHaveClass('text-(--text-color)'); // primary color
    });

    it('should render with outline variant correctly', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Chip outline>Outline Chip</Chip>
        </ThemeProvider>
      );

      const chip = container.querySelector('span');
      expect(chip).toBeInTheDocument();
      expect(chip).toHaveClass(RING_WIDTH_CLASS, RING_INSET_CLASS); // outline variant shows ring
    });
  });

  describe('Chip Font Properties', () => {
    it('should render with sans font by default', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Chip>Sans Chip</Chip>
        </ThemeProvider>
      );

      const chip = container.querySelector('span');
      expect(chip).toHaveClass('font-sans'); // sans font family — tags read as labels
    });

    it('should allow mono font override', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Chip fontMono>Mono Chip</Chip>
        </ThemeProvider>
      );

      const chip = container.querySelector('span');
      expect(chip).toHaveClass('font-mono');
    });

    it('should render with different font weights', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Chip fontSemibold>Semibold Chip</Chip>
        </ThemeProvider>
      );

      const chip = container.querySelector('span');
      expect(chip).toHaveClass('font-semibold');
    });

    it('should render with different font families', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Chip fontSans>Sans Chip</Chip>
        </ThemeProvider>
      );

      const chip = container.querySelector('span');
      expect(chip).toHaveClass('font-sans');
    });
  });

  describe('Custom className override', () => {
    it('should merge custom className with theme classes', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Chip className="custom-chip-class">Custom Chip</Chip>
        </ThemeProvider>
      );

      const chip = container.querySelector('span');
      expect(chip).toBeInTheDocument();
      expect(chip).toHaveClass('w-fit', 'h-fit', 'whitespace-nowrap'); // theme classes
      expect(chip).toHaveClass('custom-chip-class'); // custom class
    });
  });

  describe('CSS Variable Classes Based on Size', () => {
    describe('Border Radius Variables', () => {
      it('should apply correct --br-unit for xs size', () => {
        const {container} = render(
          <ThemeProvider theme={defaultTheme}>
            <Chip xs>XS Chip</Chip>
          </ThemeProvider>
        );

        const chip = container.querySelector('span');
        expect(chip).toHaveClass('rounded-(--br-squircle)');
        expect(chip).toHaveAttribute('data-size', 'xs');
      });

      it('should apply correct --br-unit for lg size', () => {
        const {container} = render(
          <ThemeProvider theme={defaultTheme}>
            <Chip lg>LG Chip</Chip>
          </ThemeProvider>
        );

        const chip = container.querySelector('span');
        expect(chip).toHaveClass('rounded-(--br-squircle)');
        expect(chip).toHaveAttribute('data-size', 'lg');
      });
    });

    describe('Padding Variables', () => {
      it('should apply correct aspect-ratio and --py-unit for xs size', () => {
        const {container} = render(
          <ThemeProvider theme={defaultTheme}>
            <Chip xs>XS Chip</Chip>
          </ThemeProvider>
        );

        const chip = container.querySelector('span');
        expect(chip).toHaveClass('px-(--px)');
        expect(chip).toHaveClass('py-(--py)');
        expect(chip).toHaveAttribute('data-size', 'xs');
      });
    });

    describe('Gap Variables', () => {
      it('should apply correct --gap-unit for xs size', () => {
        const {container} = render(
          <ThemeProvider theme={defaultTheme}>
            <Chip xs gap>XS Chip</Chip>
          </ThemeProvider>
        );

        const chip = container.querySelector('span');
        expect(chip).toHaveClass('gap-(--gap)');
        expect(chip).toHaveAttribute('data-size', 'xs');
      });
    });
  });

  describe('Width Props', () => {
    it('should apply wFull class for full width', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Chip wFull>Full Width Chip</Chip>
        </ThemeProvider>
      );

      const chip = container.querySelector('span');
      expect(chip).toHaveClass('w-full');
    });

    it('should apply wFit class for fit-content width', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Chip wFit>Fit Width Chip</Chip>
        </ThemeProvider>
      );

      const chip = container.querySelector('span');
      expect(chip).toHaveClass('w-fit');
    });

    it('should apply wAuto class for auto width', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Chip wAuto>Auto Width Chip</Chip>
        </ThemeProvider>
      );

      const chip = container.querySelector('span');
      expect(chip).toHaveClass('w-auto');
    });
  });

  describe('SVG Protection Classes', () => {
    it('should include SVG pointer-events-none class', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <Chip>Chip</Chip>
        </ThemeProvider>
      );

      const chip = container.querySelector('span');
      expect(chip).toHaveClass('[&_svg]:pointer-events-none');
    });

    it('should include SVG shrink-0 class', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <Chip>Chip</Chip>
        </ThemeProvider>
      );

      const chip = container.querySelector('span');
      expect(chip).toHaveClass('[&_svg]:shrink-0');
    });
  });
});
describe('Clickable Chip keyboard access', () => {
  const renderChip = (ui: React.ReactElement) =>
    render(<ThemeProvider theme={defaultTheme}>{ui}</ThemeProvider>).container.firstElementChild as HTMLElement;

  it('should give a clickable span chip button semantics and a tab stop', () => {
    const chip = renderChip(<Chip onClick={() => {}}>Filter</Chip>);
    expect(chip.tagName).toBe('SPAN');
    expect(chip).toHaveAttribute('role', 'button');
    expect(chip).toHaveAttribute('tabindex', '0');
  });

  it('should activate on Enter and on Space (on key up, like a button)', () => {
    const onClick = jest.fn();
    const chip = renderChip(<Chip onClick={onClick}>Filter</Chip>);
    fireEvent.keyDown(chip, { key: 'Enter' });
    expect(onClick).toHaveBeenCalledTimes(1);
    const spaceDown = fireEvent.keyDown(chip, { key: ' ' });
    // Space must not scroll the page
    expect(spaceDown).toBe(false);
    expect(onClick).toHaveBeenCalledTimes(1);
    fireEvent.keyUp(chip, { key: ' ' });
    expect(onClick).toHaveBeenCalledTimes(2);
  });

  it('should run the consumer\'s own key handlers and respect preventDefault', () => {
    const onClick = jest.fn();
    const onKeyDown = jest.fn((event: React.KeyboardEvent) => event.preventDefault());
    const chip = renderChip(<Chip onClick={onClick} onKeyDown={onKeyDown}>Filter</Chip>);
    fireEvent.keyDown(chip, { key: 'Enter' });
    expect(onKeyDown).toHaveBeenCalledTimes(1);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('should stay focusable but inert when disabled', () => {
    const onClick = jest.fn();
    const chip = renderChip(<Chip onClick={onClick} disabled>Filter</Chip>);
    expect(chip).toHaveAttribute('aria-disabled', 'true');
    expect(chip).toHaveAttribute('tabindex', '0');
    fireEvent.keyDown(chip, { key: 'Enter' });
    fireEvent.keyUp(chip, { key: ' ' });
    fireEvent.click(chip);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('should let a passed role and tabIndex win', () => {
    const chip = renderChip(<Chip onClick={() => {}} role="switch" tabIndex={-1}>Filter</Chip>);
    expect(chip).toHaveAttribute('role', 'switch');
    expect(chip).toHaveAttribute('tabindex', '-1');
  });

  it('should leave a plain chip, a link chip and a button chip alone', () => {
    const plain = renderChip(<Chip>Tag</Chip>);
    expect(plain).not.toHaveAttribute('role');
    expect(plain).not.toHaveAttribute('tabindex');

    const link = renderChip(<Chip href="/tags/js" onClick={() => {}}>JS</Chip>);
    expect(link.tagName).toBe('A');
    expect(link).not.toHaveAttribute('role');

    const button = renderChip(<Chip tag="button" onClick={() => {}}>Filter</Chip>);
    expect(button.tagName).toBe('BUTTON');
    expect(button).not.toHaveAttribute('role');
    expect(button).not.toHaveAttribute('tabindex');
  });
});
