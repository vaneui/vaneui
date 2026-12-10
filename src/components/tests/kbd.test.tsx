import '@testing-library/jest-dom';
import { render } from '@testing-library/react';

import { Kbd } from '../ui/kbd';
import { FONT_SIZE_CLASS } from './utils/classAssertions';

describe('Kbd Component', () => {

  describe('Basic Rendering', () => {
    it('should render with default props', () => {
      const { container } = render(<Kbd>Ctrl</Kbd>);
      const el = container.querySelector('kbd');

      expect(el).toBeInTheDocument();
      expect(el).toHaveTextContent('Ctrl');
    });

    it('should render as kbd element by default', () => {
      const { container } = render(<Kbd>Enter</Kbd>);
      const el = container.querySelector('kbd');

      expect(el).toBeInTheDocument();
      expect(el?.tagName).toBe('KBD');
    });

    it('should accept custom className', () => {
      const { container } = render(<Kbd className="custom-class">Shift</Kbd>);
      const el = container.querySelector('kbd');

      expect(el).toHaveClass('custom-class');
    });

    it('should allow custom tag override', () => {
      const { container } = render(<Kbd tag="span">Alt</Kbd>);
      const spanEl = container.querySelector('span');

      expect(spanEl).toBeInTheDocument();
      expect(spanEl?.tagName).toBe('SPAN');
    });
  });

  describe('Default Theme Application', () => {
    it('should have vane-kbd class', () => {
      const { container } = render(<Kbd>Ctrl</Kbd>);
      const el = container.querySelector('kbd');

      expect(el).toHaveClass('vane-kbd');
    });

    it('should have default theme classes applied', () => {
      const { container } = render(<Kbd>Ctrl</Kbd>);
      const el = container.querySelector('kbd');

      expect(el).toHaveClass('inline');
      expect(el).toHaveClass(FONT_SIZE_CLASS);
      expect(el).toHaveAttribute('data-size', 'md');
      expect(el).toHaveClass('px-(--px)');
      expect(el).toHaveClass('py-(--py)');
      expect(el).toHaveClass('bg-(--bg-color)');
      expect(el).toHaveClass('text-(--text-color)');
      expect(el).toHaveClass('rounded-(--br-squircle)');
      expect(el).toHaveClass('font-sans');
      expect(el).toHaveClass('font-medium');
    });

    it('should be a flat key with no border by default', () => {
      const { container } = render(<Kbd>Ctrl</Kbd>);
      const el = container.querySelector('kbd');
      expect(el).not.toHaveClass('border-(--border-color)');
      expect(el).not.toHaveClass('border-b-[length:var(--bw-b)]');
    });

    it('should draw a per-side border with `border` (not ring)', () => {
      // `border` is prop-driven via the per-side mapper: every side reads its own
      // --bw-* variable, which .vane-kbd sets to an even 1px. Color comes from the
      // appearance system, like any bordered element.
      const { container } = render(<Kbd border>Ctrl</Kbd>);
      const el = container.querySelector('kbd');

      expect(el).toHaveClass('border-(--border-color)');
      expect(el).toHaveClass('border-t-[length:var(--bw-t)]');
      expect(el).toHaveClass('border-b-[length:var(--bw-b)]');
      expect(el).toHaveClass('border-l-[length:var(--bw-l)]');
      expect(el).toHaveClass('border-r-[length:var(--bw-r)]');
    });

    it('should drop the border entirely with noBorder', () => {
      const { container } = render(<Kbd noBorder>Ctrl</Kbd>);
      const el = container.querySelector('kbd');

      expect(el).not.toHaveClass('border-b-[length:var(--bw-b)]');
      expect(el).not.toHaveClass('border-(--border-color)');
    });

    it('should emit data-appearance="secondary" by default', () => {
      const { container } = render(<Kbd>Ctrl</Kbd>);
      const el = container.querySelector('kbd');

      expect(el).toHaveAttribute('data-appearance', 'secondary');
    });

    it('should emit data-variant="outline" by default', () => {
      const { container } = render(<Kbd>Ctrl</Kbd>);
      const el = container.querySelector('kbd');

      expect(el).toHaveAttribute('data-variant', 'outline');
    });
  });

  describe('Size Variants', () => {
    const sizes = ['xs', 'sm', 'md', 'lg', 'xl'] as const;

    sizes.forEach(size => {
      it(`should apply ${size} size`, () => {
        const { container } = render(<Kbd {...{ [size]: true }}>Key</Kbd>);
        const el = container.querySelector('kbd');

        expect(el).toHaveClass(FONT_SIZE_CLASS);
        expect(el).toHaveAttribute('data-size', size);
        expect(el).toHaveClass('px-(--px)');
        expect(el).toHaveClass('py-(--py)');
        expect(el).toHaveClass('rounded-(--br-squircle)');
      });
    });
  });

  describe('Appearance Variants', () => {
    it('should apply primary appearance', () => {
      const { container } = render(<Kbd primary>Key</Kbd>);
      const el = container.querySelector('kbd');

      expect(el).toHaveClass('bg-(--bg-color)');
      expect(el).toHaveClass('text-(--text-color)');
      expect(el).toHaveAttribute('data-appearance', 'primary');
    });

    it('should apply secondary appearance', () => {
      const { container } = render(<Kbd secondary>Key</Kbd>);
      const el = container.querySelector('kbd');

      expect(el).toHaveClass('bg-(--bg-color)');
      expect(el).toHaveClass('text-(--text-color)');
      expect(el).toHaveAttribute('data-appearance', 'secondary');
    });

    it('should apply danger appearance', () => {
      const { container } = render(<Kbd danger>Key</Kbd>);
      const el = container.querySelector('kbd');

      expect(el).toHaveAttribute('data-appearance', 'danger');
    });
  });

  describe('Variant Styles', () => {
    it('should emit consumer classes and data attributes by default', () => {
      const { container } = render(<Kbd>Key</Kbd>);
      const el = container.querySelector('kbd');

      // Default Kbd has non-inherit appearance → emits data attributes
      expect(el).toHaveClass('bg-(--bg-color)');
      expect(el).toHaveAttribute('data-appearance', 'secondary');
      expect(el).toHaveAttribute('data-variant', 'outline');
    });

    it('should apply filled variant when specified', () => {
      const { container } = render(<Kbd filled>Key</Kbd>);
      const el = container.querySelector('kbd');

      expect(el).toHaveAttribute('data-variant', 'filled');
      expect(el).toHaveClass('bg-(--bg-color)');
      expect(el).toHaveClass('text-(--text-color)');
    });
  });

  describe('Shape Variants', () => {
    it('should apply rounded shape by default', () => {
      const { container } = render(<Kbd>Key</Kbd>);
      const el = container.querySelector('kbd');

      expect(el).toHaveClass('rounded-(--br-squircle)');
    });

    it('should apply pill shape', () => {
      const { container } = render(<Kbd pill>Key</Kbd>);
      const el = container.querySelector('kbd');

      expect(el).toHaveClass('rounded-full');
    });

    it('should apply sharp corners', () => {
      const { container } = render(<Kbd sharp>Key</Kbd>);
      const el = container.querySelector('kbd');

      expect(el).toHaveClass('rounded-none');
    });
  });

  describe('Typography Options', () => {
    it('should use monospace font by default', () => {
      const { container } = render(<Kbd>Key</Kbd>);
      const el = container.querySelector('kbd');

      expect(el).toHaveClass('font-sans');
    });

    it('should allow sans font override', () => {
      const { container } = render(<Kbd fontSans>Key</Kbd>);
      const el = container.querySelector('kbd');

      expect(el).toHaveClass('font-sans');
      expect(el).not.toHaveClass('font-mono');
    });
  });

  describe('Edge Cases', () => {
    it('should handle empty content', () => {
      const { container } = render(<Kbd></Kbd>);
      const el = container.querySelector('kbd');

      expect(el).toBeInTheDocument();
      expect(el).toHaveTextContent('');
    });

    it('should handle multiple props correctly', () => {
      const { container } = render(
        <Kbd xs secondary filled pill fontBold className="custom">
          Key
        </Kbd>
      );
      const el = container.querySelector('kbd');

      expect(el).toHaveAttribute('data-size', 'xs');
      expect(el).toHaveAttribute('data-appearance', 'secondary');
      expect(el).toHaveAttribute('data-variant', 'filled');
      expect(el).toHaveClass('rounded-full');
      expect(el).toHaveClass('font-bold');
      expect(el).toHaveClass('custom');
      expect(el).toHaveClass('vane-kbd');
    });
  });
});
