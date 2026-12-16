import '@testing-library/jest-dom';
import { render } from '@testing-library/react';

import { Code } from '../ui/code';
import { RING_WIDTH_CLASS, RING_INSET_CLASS, FONT_SIZE_CLASS } from './utils/classAssertions';

describe('Code Component', () => {
  
  describe('Basic Rendering', () => {
    it('should render with default props', () => {
      const { container } = render(<Code>console.log('hello')</Code>);
      const codeElement = container.querySelector('code');
      
      expect(codeElement).toBeInTheDocument();
      expect(codeElement).toHaveTextContent("console.log('hello')");
    });

    it('should render as code element by default', () => {
      const { container } = render(<Code>const x = 1;</Code>);
      const codeElement = container.querySelector('code');
      
      expect(codeElement).toBeInTheDocument();
      expect(codeElement?.tagName).toBe('CODE');
    });

    it('should accept custom className', () => {
      const { container } = render(<Code className="custom-class">test</Code>);
      const codeElement = container.querySelector('code');
      
      expect(codeElement).toHaveClass('custom-class');
    });

    it('should allow custom tag override', () => {
      const { container } = render(<Code tag="span">test</Code>);
      const spanElement = container.querySelector('span');
      
      expect(spanElement).toBeInTheDocument();
      expect(spanElement?.tagName).toBe('SPAN');
    });
  });

  describe('Default Theme Application', () => {
    it('should have default theme classes applied', () => {
      const { container } = render(<Code>test</Code>);
      const codeElement = container.querySelector('code');

      expect(codeElement).toHaveClass('inline');
      expect(codeElement).toHaveClass(FONT_SIZE_CLASS);
      expect(codeElement).toHaveAttribute('data-size', 'md');
      expect(codeElement).toHaveClass('px-(--px)');
      expect(codeElement).toHaveClass('py-(--py)');
      expect(codeElement).toHaveClass('bg-(--bg-color)');
      expect(codeElement).toHaveClass('text-(--text-color)');
      expect(codeElement).toHaveClass('rounded-(--br-squircle)');
      expect(codeElement).toHaveClass('font-mono');
    });

    it('should have no ring or shadow by default', () => {
      const { container } = render(<Code>test</Code>);
      const codeElement = container.querySelector('code');

      expect(codeElement).not.toHaveClass('shadow-ui');
      expect(codeElement).not.toHaveClass(RING_WIDTH_CLASS);
    });
  });

  describe('Size Variants', () => {
    it('should apply xs size classes', () => {
      const { container } = render(<Code xs>test</Code>);
      const codeElement = container.querySelector('code');

      expect(codeElement).toHaveClass(FONT_SIZE_CLASS);
      expect(codeElement).toHaveAttribute('data-size', 'xs');
      expect(codeElement).toHaveClass('px-(--px)');
      expect(codeElement).toHaveClass('py-(--py)');
      expect(codeElement).toHaveClass('rounded-(--br-squircle)');
    });

    it('should apply md size classes', () => {
      const { container } = render(<Code md>test</Code>);
      const codeElement = container.querySelector('code');

      expect(codeElement).toHaveClass(FONT_SIZE_CLASS);
      expect(codeElement).toHaveAttribute('data-size', 'md');
      expect(codeElement).toHaveClass('px-(--px)');
      expect(codeElement).toHaveClass('py-(--py)');
      expect(codeElement).toHaveClass('rounded-(--br-squircle)');
    });

    it('should apply lg size classes', () => {
      const { container } = render(<Code lg>test</Code>);
      const codeElement = container.querySelector('code');

      expect(codeElement).toHaveClass(FONT_SIZE_CLASS);
      expect(codeElement).toHaveAttribute('data-size', 'lg');
      expect(codeElement).toHaveClass('px-(--px)');
      expect(codeElement).toHaveClass('py-(--py)');
      expect(codeElement).toHaveClass('rounded-(--br-squircle)');
    });

    it('should apply xl size classes', () => {
      const { container } = render(<Code xl>test</Code>);
      const codeElement = container.querySelector('code');

      expect(codeElement).toHaveClass(FONT_SIZE_CLASS);
      expect(codeElement).toHaveAttribute('data-size', 'xl');
      expect(codeElement).toHaveClass('px-(--px)');
      expect(codeElement).toHaveClass('py-(--py)');
      expect(codeElement).toHaveClass('rounded-(--br-squircle)');
    });
  });

  describe('Appearance Variants', () => {
    it('should apply primary appearance', () => {
      const { container } = render(<Code primary>test</Code>);
      const codeElement = container.querySelector('code');
      
      expect(codeElement).toHaveClass('bg-(--bg-color)');
      expect(codeElement).toHaveClass('text-(--text-color)');
      expect(codeElement).not.toHaveClass('ring-(--ring-color)');
    });

    it('should apply secondary appearance', () => {
      const { container } = render(<Code secondary>test</Code>);
      const codeElement = container.querySelector('code');
      
      expect(codeElement).toHaveClass('bg-(--bg-color)');
      expect(codeElement).toHaveClass('text-(--text-color)');
      expect(codeElement).not.toHaveClass('ring-(--ring-color)');
    });

    it('should apply success appearance', () => {
      const { container } = render(<Code success>test</Code>);
      const codeElement = container.querySelector('code');
      
      expect(codeElement).toHaveClass('bg-(--bg-color)');
      expect(codeElement).toHaveClass('text-(--text-color)');
      expect(codeElement).not.toHaveClass('ring-(--ring-color)');
    });

    it('should apply danger appearance', () => {
      const { container } = render(<Code danger>test</Code>);
      const codeElement = container.querySelector('code');
      
      expect(codeElement).toHaveClass('bg-(--bg-color)');
      expect(codeElement).toHaveClass('text-(--text-color)');
      expect(codeElement).not.toHaveClass('ring-(--ring-color)');
    });
  });

  describe('Variant Styles', () => {
    it('should emit consumer classes and data attributes by default', () => {
      const { container } = render(<Code>test</Code>);
      const codeElement = container.querySelector('code');

      // Default Code has non-inherit appearance → emits data attributes
      expect(codeElement).toHaveClass('bg-(--bg-color)');
      expect(codeElement).toHaveAttribute('data-appearance', 'secondary');
      expect(codeElement).toHaveAttribute('data-variant', 'outline');
    });

    it('should apply filled variant when specified', () => {
      const { container } = render(<Code filled>test</Code>);
      const codeElement = container.querySelector('code');
      
      expect(codeElement).toHaveClass('bg-(--bg-color)');
      expect(codeElement).toHaveClass('text-(--text-color)');
    });

    it('should apply filled variant with primary appearance', () => {
      const { container } = render(<Code filled primary>test</Code>);
      const codeElement = container.querySelector('code');
      
      expect(codeElement).toHaveClass('bg-(--bg-color)');
      expect(codeElement).toHaveClass('text-(--text-color)');
    });
  });

  describe('Typography Options', () => {
    it('should use monospace font by default', () => {
      const { container } = render(<Code>test</Code>);
      const codeElement = container.querySelector('code');
      
      expect(codeElement).toHaveClass('font-mono');
    });

    it('should allow sans font override', () => {
      const { container } = render(<Code fontSans>test</Code>);
      const codeElement = container.querySelector('code');
      
      expect(codeElement).toHaveClass('font-sans');
      expect(codeElement).not.toHaveClass('font-mono');
    });

    it('should allow serif font', () => {
      const { container } = render(<Code fontSerif>test</Code>);
      const codeElement = container.querySelector('code');
      
      expect(codeElement).toHaveClass('font-serif');
      expect(codeElement).not.toHaveClass('font-mono');
    });

    it('should apply font weight variants', () => {
      const { container: boldContainer } = render(<Code fontBold>test</Code>);
      const { container: semiboldContainer } = render(<Code fontSemibold>test</Code>);
      
      const boldElement = boldContainer.querySelector('code');
      const semiboldElement = semiboldContainer.querySelector('code');
      
      expect(boldElement).toHaveClass('font-bold');
      expect(semiboldElement).toHaveClass('font-semibold');
    });
  });

  describe('Layout Options', () => {
    it('should have inline display by default', () => {
      const { container } = render(<Code>test</Code>);
      const codeElement = container.querySelector('code');
      
      expect(codeElement).toHaveClass('inline');
    });

    it('should allow block display', () => {
      const { container } = render(<Code block>test</Code>);
      const codeElement = container.querySelector('code');
      
      expect(codeElement).toHaveClass('block');
      expect(codeElement).not.toHaveClass('inline');
    });

    it('should allow inline-flex display', () => {
      const { container } = render(<Code inlineFlex>test</Code>);
      const codeElement = container.querySelector('code');
      
      expect(codeElement).toHaveClass('inline-flex');
      expect(codeElement).not.toHaveClass('inline');
    });
  });

  describe('Shape and Border Options', () => {
    it('should apply rounded shape by default', () => {
      const { container } = render(<Code>test</Code>);
      const codeElement = container.querySelector('code');
      
      expect(codeElement).toHaveClass('rounded-(--br-squircle)');
    });

    it('should apply pill shape', () => {
      const { container } = render(<Code pill>test</Code>);
      const codeElement = container.querySelector('code');
      
      expect(codeElement).toHaveClass('rounded-full');
    });

    it('should apply sharp corners', () => {
      const { container } = render(<Code sharp>test</Code>);
      const codeElement = container.querySelector('code');
      
      expect(codeElement).toHaveClass('rounded-none');
    });
  });

  describe('Accessibility and Semantic', () => {
    it('should be accessible with proper semantics', () => {
      const { container } = render(<Code>const value = 42;</Code>);
      const codeElement = container.querySelector('code');
      
      expect(codeElement?.tagName).toBe('CODE');
      expect(codeElement).toHaveTextContent('const value = 42;');
    });

    it('should work with complex code content', () => {
      const codeContent = `function fibonacci(n) {
  if (n <= 1) return n;
  return fibonacci(n - 1) + fibonacci(n - 2);
}`;
      
      const { container } = render(<Code>{codeContent}</Code>);
      const codeElement = container.querySelector('code');
      
      expect(codeElement).toHaveTextContent('function fibonacci(n) { if (n <= 1) return n; return fibonacci(n - 1) + fibonacci(n - 2); }');
    });
  });

  describe('Comparison with Chip Component', () => {
    it('should have smaller paddings than Chip for same size', () => {
      const { container: codeContainer } = render(<Code md>test</Code>);
      const codeElement = codeContainer.querySelector('code');
      
      expect(codeElement).toHaveClass('px-(--px)');
      expect(codeElement).toHaveClass('py-(--py)');
    });

    it('should have same default size as Chip now', () => {
      const { container } = render(<Code>test</Code>);
      const codeElement = container.querySelector('code');

      expect(codeElement).toHaveClass(FONT_SIZE_CLASS);
      expect(codeElement).toHaveAttribute('data-size', 'md');
    });

    it('should have inline by default now', () => {
      const { container } = render(<Code>test</Code>);
      const codeElement = container.querySelector('code');
      
      expect(codeElement).toHaveClass('inline');
      expect(codeElement).not.toHaveClass('inline-flex');
    });

    it('should have no ring or shadow by default', () => {
      const { container } = render(<Code>test</Code>);
      const codeElement = container.querySelector('code');

      expect(codeElement).not.toHaveClass('shadow-ui');
      expect(codeElement).not.toHaveClass(RING_WIDTH_CLASS);
    });
  });

  describe('Edge Cases', () => {
    it('should handle empty content', () => {
      const { container } = render(<Code></Code>);
      const codeElement = container.querySelector('code');
      
      expect(codeElement).toBeInTheDocument();
      expect(codeElement).toHaveTextContent('');
    });

    it('should handle whitespace content', () => {
      const { container } = render(<Code>   </Code>);
      const codeElement = container.querySelector('code');
      
      expect(codeElement).toBeInTheDocument();
    });

    it('should handle special characters', () => {
      const specialCode = '<script>alert("test");</script>';
      const { container } = render(<Code>{specialCode}</Code>);
      const codeElement = container.querySelector('code');
      
      expect(codeElement).toHaveTextContent(specialCode);
    });

    it('should handle multiple props correctly', () => {
      const { container } = render(
        <Code xs primary filled pill fontMono fontBold className="custom">
          test
        </Code>
      );
      const codeElement = container.querySelector('code');

      expect(codeElement).toHaveClass(FONT_SIZE_CLASS);
      expect(codeElement).toHaveAttribute('data-size', 'xs');
      expect(codeElement).toHaveClass('bg-(--bg-color)');
      expect(codeElement).toHaveClass('rounded-full');
      expect(codeElement).toHaveClass('font-mono');
      expect(codeElement).toHaveClass('font-bold');
      expect(codeElement).toHaveClass('custom');
    });
  });

  describe('New defaults behavior', () => {
    it('should use default appearance when no appearance prop specified', () => {
      const { container } = render(<Code>test</Code>);
      const codeElement = container.querySelector('code');
      
      expect(codeElement).toHaveClass('bg-(--bg-color)');
      expect(codeElement).toHaveClass('text-(--text-color)');
    });

    it('should have no ring by default', () => {
      const { container } = render(<Code>test</Code>);
      const codeElement = container.querySelector('code');

      expect(codeElement).not.toHaveClass(RING_WIDTH_CLASS);
      expect(codeElement).not.toHaveClass(RING_INSET_CLASS);
    });

    it('should let the code wrap by default, and keep it on one line with whitespaceNowrap', () => {
      const { container, rerender } = render(<Code>import {'{'} Button {'}'} from "@vaneui/ui"</Code>);
      const codeElement = container.querySelector('code');
      expect(codeElement).not.toHaveClass('whitespace-nowrap');

      rerender(<Code whitespaceNowrap>import {'{'} Button {'}'} from "@vaneui/ui"</Code>);
      expect(container.querySelector('code')).toHaveClass('whitespace-nowrap');
    });

    it('should allow explicit inline prop', () => {
      const { container } = render(<Code inline>test</Code>);
      const codeElement = container.querySelector('code');
      
      expect(codeElement).toHaveClass('inline');
    });

    it('should allow explicit sm size', () => {
      const { container } = render(<Code sm>test</Code>);
      const codeElement = container.querySelector('code');

      expect(codeElement).toHaveClass(FONT_SIZE_CLASS);
      expect(codeElement).toHaveAttribute('data-size', 'sm');
      expect(codeElement).toHaveClass('px-(--px)');
      expect(codeElement).toHaveClass('py-(--py)');
    });
  });
});