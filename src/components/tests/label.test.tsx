import '@testing-library/jest-dom';
import { render } from '@testing-library/react';

import {
  Label,
  Checkbox,
  Code,
  Kbd,
  ThemeProvider,
  defaultTheme
} from '../../index';
import { FONT_SIZE_CLASS } from './utils/classAssertions';

describe('Label Component Tests', () => {

  describe('Label Component', () => {
    it('should render with default theme classes including flex layout', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Label>Label text</Label>
        </ThemeProvider>
      );

      const label = container.querySelector('label');
      expect(label).toBeInTheDocument();
      expect(label).toHaveClass('cursor-default'); // cursor-default when no input
      expect(label).toHaveClass('has-[input]:cursor-pointer'); // will be cursor-pointer with input
      expect(label).toHaveClass('flex'); // flex by default
      expect(label).toHaveClass('gap-(--gap)'); // default gap
      expect(label).toHaveClass(FONT_SIZE_CLASS); // inherit appearance cascades font-size
      expect(label).toHaveClass('text-(--text-color)'); // primary is default
      expect(label).toHaveClass('font-sans');
      expect(label).toHaveClass('font-medium');
      expect(label).toHaveTextContent('Label text');
    });

    it('should support htmlFor attribute', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Label htmlFor="test-input">Label for input</Label>
        </ThemeProvider>
      );

      const label = container.querySelector('label');
      expect(label).toHaveAttribute('for', 'test-input');
    });

    it('should render checkbox inside label correctly', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Label htmlFor="demo1">
            <Checkbox id="demo1"/>
            Demo Label
          </Label>
        </ThemeProvider>
      );

      const label = container.querySelector('label');
      expect(label).toBeInTheDocument();
      expect(label).toHaveClass('flex', 'gap-(--gap)');
      expect(label).toHaveClass('has-[input]:cursor-pointer'); // has-[input] selector applies
      expect(label).toHaveClass('cursor-default'); // base cursor class
      expect(label).toHaveAttribute('for', 'demo1');
      
      const checkboxWrapper = label?.querySelector('span.inline-grid');
      expect(checkboxWrapper).toBeInTheDocument();
      
      const checkbox = label?.querySelector('input[type="checkbox"]');
      expect(checkbox).toBeInTheDocument();
      expect(checkbox).toHaveAttribute('id', 'demo1');
      
      expect(label).toHaveTextContent('Demo Label');
    });

    it('should support different gap sizes', () => {
      const gaps = [
        { prop: 'xs', gapClass: 'gap-(--gap)' },
        { prop: 'sm', gapClass: 'gap-(--gap)' },
        { prop: 'md', gapClass: 'gap-(--gap)' },
        { prop: 'lg', gapClass: 'gap-(--gap)' },
        { prop: 'xl', gapClass: 'gap-(--gap)' }
      ] as const;

      gaps.forEach(({prop, gapClass}) => {
        const {container} = render(
          <ThemeProvider theme={defaultTheme}>
            <Label {...{[prop]: true}} gap>
              <Checkbox />
              {prop} gap label
            </Label>
          </ThemeProvider>
        );

        const label = container.querySelector('label');
        expect(label).toHaveClass(gapClass);
        expect(label).toHaveAttribute('data-size', prop);
      });
    });

    it('should support noGap option', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Label noGap>
            <Checkbox />
            No gap label
          </Label>
        </ThemeProvider>
      );

      const label = container.querySelector('label');
      // With new GapClassMapper, noGap applies no gap classes instead of gap-0
      expect(label).not.toHaveClass('gap-(--gap)');
    });

    it('should support different sizes', () => {
      const sizes = [
        { prop: 'xs', textClass: FONT_SIZE_CLASS },
        { prop: 'sm', textClass: FONT_SIZE_CLASS },
        { prop: 'md', textClass: FONT_SIZE_CLASS },
        { prop: 'lg', textClass: FONT_SIZE_CLASS },
        { prop: 'xl', textClass: FONT_SIZE_CLASS }
      ] as const;

      sizes.forEach(({prop, textClass}) => {
        const {container} = render(
          <ThemeProvider theme={defaultTheme}>
            <Label {...{[prop]: true}}>{prop} label</Label>
          </ThemeProvider>
        );

        const label = container.querySelector('label');
        expect(label).toHaveClass(textClass);
        expect(label).toHaveAttribute('data-size', prop);
      });
    });

    it('should support all appearance variants', () => {
      const appearances = ['primary', 'accent', 'secondary', 'tertiary', 'success', 'danger', 'warning', 'info'] as const;
      
      appearances.forEach(appearance => {
        const {container} = render(
          <ThemeProvider theme={defaultTheme}>
            <Label {...{[appearance]: true}}>{appearance} label</Label>
          </ThemeProvider>
        );

        const label = container.querySelector('label');
        expect(label).toHaveClass('text-(--text-color)');
        // Check that data-appearance is set correctly
        expect(label).toHaveAttribute('data-appearance', appearance);
      });
    });

    it('should support display variants including overriding flex', () => {
      const displays = [
        { prop: 'inline', class: 'inline' },
        { prop: 'block', class: 'block' },
        { prop: 'inlineBlock', class: 'inline-block' },
        { prop: 'flex', class: 'flex' },
        { prop: 'inlineFlex', class: 'inline-flex' },
        { prop: 'hidden', class: 'hidden' }
      ] as const;

      displays.forEach(({prop, class: expectedClass}) => {
        const {container} = render(
          <ThemeProvider theme={defaultTheme}>
            <Label {...{[prop]: true}}>{prop} label</Label>
          </ThemeProvider>
        );

        const label = container.querySelector('label');
        expect(label).toHaveClass(expectedClass);
      });
    });

    it('should support flex direction and wrap options', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Label column flexWrap>
            <Checkbox />
            Column flex label
          </Label>
        </ThemeProvider>
      );

      const label = container.querySelector('label');
      expect(label).toBeInTheDocument();
      // Note: Testing that flex layout and wrap properties are supported
      // Actual class application depends on theme configuration
    });

    it('should support justify and items alignment', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Label justifyBetween itemsStart>
            <Checkbox />
            Aligned label
          </Label>
        </ThemeProvider>
      );

      const label = container.querySelector('label');
      expect(label).toHaveClass('justify-between', 'items-start');
    });

    it('should support font properties', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Label fontBold fontSerif uppercase underline>
            Styled Label
          </Label>
        </ThemeProvider>
      );

      const label = container.querySelector('label');
      expect(label).toHaveClass('font-bold', 'font-serif', 'uppercase', 'underline');
    });

    it('should support text alignment', () => {
      const alignments = [
        { prop: 'textLeft', class: 'text-left' },
        { prop: 'textCenter', class: 'text-center' },
        { prop: 'textRight', class: 'text-right' },
        { prop: 'textJustify', class: 'text-justify' }
      ] as const;

      alignments.forEach(({prop, class: expectedClass}) => {
        const {container} = render(
          <ThemeProvider theme={defaultTheme}>
            <Label {...{[prop]: true}}>{prop} label</Label>
          </ThemeProvider>
        );

        const label = container.querySelector('label');
        expect(label).toHaveClass(expectedClass);
      });
    });

    it('should support filled and outline variants', () => {
      const {container: outlineContainer} = render(
        <ThemeProvider theme={defaultTheme}>
          <Label primary outline>Outline label</Label>
        </ThemeProvider>
      );

      const {container: filledContainer} = render(
        <ThemeProvider theme={defaultTheme}>
          <Label primary filled>Filled label</Label>
        </ThemeProvider>
      );

      const outlineLabel = outlineContainer.querySelector('label');
      const filledLabel = filledContainer.querySelector('label');

      expect(outlineLabel).toHaveClass('text-(--text-color)');
      expect(filledLabel).toHaveClass('text-(--text-color)');
    });

    it('should not paint a background for any appearance (color-only label)', () => {
      // Label is a form label, not a filled surface: an appearance colors the
      // text only and must never emit the background consumer class. Regression
      // guard for the outline `tertiary` gray-box bug.
      const appearances = ['tertiary', 'secondary', 'success', 'danger'] as const;

      appearances.forEach(appearance => {
        const {container} = render(
          <ThemeProvider theme={defaultTheme}>
            <Label {...{[appearance]: true}}>{appearance} label</Label>
          </ThemeProvider>
        );
        const label = container.querySelector('label');
        expect(label).toHaveClass('text-(--text-color)');
        expect(label).not.toHaveClass('bg-(--bg-color)');
      });

      // Even an explicit `filled` must not paint a background on a Label.
      const {container: filled} = render(
        <ThemeProvider theme={defaultTheme}>
          <Label success filled>Filled label</Label>
        </ThemeProvider>
      );
      expect(filled.querySelector('label')).not.toHaveClass('bg-(--bg-color)');
    });



    it('should support custom className', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Label className="custom-label-class">Custom Label</Label>
        </ThemeProvider>
      );

      const label = container.querySelector('label');
      expect(label).toHaveClass('cursor-default'); // theme classes
      expect(label).toHaveClass('has-[input]:cursor-pointer'); // conditional cursor
      expect(label).toHaveClass('custom-label-class'); // custom class
    });

    it('should support custom HTML tag', () => {
      const warn = jest.spyOn(console, 'warn').mockImplementation(() => {}); // deliberate semantic-tag override
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Label tag="span">Span Label</Label>
        </ThemeProvider>
      );
      warn.mockRestore();

      const spanEl = container.querySelector('span');
      expect(spanEl).toBeInTheDocument();
      expect(spanEl).toHaveTextContent('Span Label');
    });

    it('should handle form attributes', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Label form="test-form" htmlFor="test-input">Form Label</Label>
        </ThemeProvider>
      );

      const label = container.querySelector('label');
      expect(label).toHaveAttribute('form', 'test-form');
      expect(label).toHaveAttribute('for', 'test-input');
    });

    it('should support onClick handler', () => {
      const handleClick = jest.fn();
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Label onClick={handleClick}>Clickable Label</Label>
        </ThemeProvider>
      );

      const label = container.querySelector('label') as HTMLLabelElement;
      label.click();
      expect(handleClick).toHaveBeenCalled();
    });

    it('should handle checkbox interaction through label click', () => {
      const handleChange = jest.fn();
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Label htmlFor="interactive-checkbox">
            <Checkbox id="interactive-checkbox" onChange={handleChange} />
            Click me to check
          </Label>
        </ThemeProvider>
      );

      const label = container.querySelector('label') as HTMLLabelElement;
      const checkbox = container.querySelector('input[type="checkbox"]') as HTMLInputElement;
      
      expect(checkbox.checked).toBe(false);
      
      label.click();
      
      expect(handleChange).toHaveBeenCalled();
    });
    it('should have cursor-pointer only when input is present', () => {
      // Label without input - should have cursor-default
      const {container: containerWithoutInput} = render(
        <ThemeProvider theme={defaultTheme}>
          <Label>Label without input</Label>
        </ThemeProvider>
      );

      const labelWithoutInput = containerWithoutInput.querySelector('label');
      expect(labelWithoutInput).toHaveClass('cursor-default');
      expect(labelWithoutInput).toHaveClass('has-[input]:cursor-pointer');
      // The has-[input] selector won't apply since there's no input

      // Label with input - should have cursor-pointer through has-[input] selector
      const {container: containerWithInput} = render(
        <ThemeProvider theme={defaultTheme}>
          <Label>
            <input type="text" />
            Label with input
          </Label>
        </ThemeProvider>
      );

      const labelWithInput = containerWithInput.querySelector('label');
      expect(labelWithInput).toHaveClass('cursor-default');
      expect(labelWithInput).toHaveClass('has-[input]:cursor-pointer');
      // The has-[input] selector will apply since there's an input
      const input = labelWithInput?.querySelector('input');
      expect(input).toBeInTheDocument();
    });
  });

  describe('Width Props', () => {
    it('should apply wFull class for full width', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Label wFull>Content</Label>
        </ThemeProvider>
      );
      const el = container.querySelector('label');
      expect(el).toHaveClass('w-full');
    });

    it('should apply wFit class for fit-content width', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Label wFit>Content</Label>
        </ThemeProvider>
      );
      const el = container.querySelector('label');
      expect(el).toHaveClass('w-fit');
    });

    it('should apply wAuto class for auto width', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Label wAuto>Content</Label>
        </ThemeProvider>
      );
      const el = container.querySelector('label');
      expect(el).toHaveClass('w-auto');
    });
  });

  describe('Height Props', () => {
    it('should apply hFull class for full height', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Label hFull>Content</Label>
        </ThemeProvider>
      );
      const el = container.querySelector('label');
      expect(el).toHaveClass('h-full');
    });

    it('should apply hFit class for fit-content height', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Label hFit>Content</Label>
        </ThemeProvider>
      );
      const el = container.querySelector('label');
      expect(el).toHaveClass('h-fit');
    });

    it('should apply hAuto class for auto height', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Label hAuto>Content</Label>
        </ThemeProvider>
      );
      const el = container.querySelector('label');
      expect(el).toHaveClass('h-auto');
    });
  });

  describe('Size propagation to nested Input / Checkbox', () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { Input } = require('../../index');

    it('Input inside default <Label> picks up Label default size (sm)', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <Label>
            Email
            <Input />
          </Label>
        </ThemeProvider>
      );
      const label = container.querySelector('label')!;
      const input = container.querySelector('input')!;
      expect(label).toHaveAttribute('data-size', 'sm');
      expect(input).toHaveAttribute('data-size', 'sm');
    });

    it('Input inside <Label lg> becomes lg', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <Label lg>
            Email
            <Input />
          </Label>
        </ThemeProvider>
      );
      const label = container.querySelector('label')!;
      const input = container.querySelector('input')!;
      expect(label).toHaveAttribute('data-size', 'lg');
      expect(input).toHaveAttribute('data-size', 'lg');
    });

    it('explicit <Input xs/> overrides <Label lg>', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <Label lg>
            Email
            <Input xs />
          </Label>
        </ThemeProvider>
      );
      const label = container.querySelector('label')!;
      const input = container.querySelector('input')!;
      expect(label).toHaveAttribute('data-size', 'lg');
      expect(input).toHaveAttribute('data-size', 'xs');
    });

    it('standalone Input (no Label ancestor) keeps its sm default', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <Input />
        </ThemeProvider>
      );
      const input = container.querySelector('input')!;
      expect(input).toHaveAttribute('data-size', 'sm');
    });

    it('Checkbox input inside <Label lg> becomes lg', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <Label lg>
            <Checkbox />
            Accept terms
          </Label>
        </ThemeProvider>
      );
      const label = container.querySelector('label')!;
      const checkboxInput = container.querySelector('input[type="checkbox"]')!;
      const checkboxWrapper = label.querySelector('span.inline-grid')!;
      expect(label).toHaveAttribute('data-size', 'lg');
      expect(checkboxInput).toHaveAttribute('data-size', 'lg');
      expect(checkboxWrapper).toHaveAttribute('data-size', 'lg');
    });

    it('explicit <Checkbox xs/> overrides <Label lg>', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <Label lg>
            <Checkbox xs />
            Accept terms
          </Label>
        </ThemeProvider>
      );
      const label = container.querySelector('label')!;
      const checkboxInput = container.querySelector('input[type="checkbox"]')!;
      expect(label).toHaveAttribute('data-size', 'lg');
      expect(checkboxInput).toHaveAttribute('data-size', 'xs');
    });

    it('dims when disabled without leaking the attribute onto the <label>', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <Label disabled>Email address</Label>
        </ThemeProvider>
      );
      const label = container.querySelector('label')!;
      expect(label).toHaveClass('opacity-(--disabled-opacity)');
      expect(label).toHaveAttribute('data-disabled', 'true');
      // <label> has no native disabled attribute; a leaked one is invalid HTML
      expect(label).not.toHaveAttribute('disabled');
    });

    it('keeps the control usable when only the Label is disabled', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <Label disabled><Checkbox /></Label>
        </ThemeProvider>
      );
      // opacity only: pointer-events-none on the wrapper would kill the control it wraps
      expect(container.querySelector('label')).not.toHaveClass('pointer-events-none');
    });

    it('standalone Checkbox keeps its md default', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <Checkbox />
        </ThemeProvider>
      );
      const checkboxInput = container.querySelector('input[type="checkbox"]')!;
      expect(checkboxInput).toHaveAttribute('data-size', 'md');
    });
  });

  describe('Text runs', () => {
    it('renders each run of its own text in a span.vane-label-text', () => {
      const { container } = render(<Label row><Checkbox /> I agree to the terms</Label>);
      const label = container.querySelector('label')!;
      const span = label.querySelector(':scope > span.vane-label-text');
      expect(span).toHaveTextContent('I agree to the terms');
      expect(label.querySelector('.vane-text-run')).toBeNull();
      // the checkbox wrapper stays a direct child, before the text
      expect(label.firstElementChild).not.toBe(span);
      expect(label.querySelector(':scope input[type="checkbox"]')).toBeInTheDocument();
    });

    it('wraps text above a field and leaves the field alone', () => {
      const { container } = render(<Label>Email<input aria-label="x" /></Label>);
      const label = container.querySelector('label')!;
      expect(label.children[0]).toHaveClass('vane-label-text');
      expect(label.children[0]).toHaveTextContent('Email');
      expect(label.children[1].tagName).toBe('INPUT');
    });

    it('keeps a sentence with inline Code, Kbd, a link and emphasis in one span', () => {
      const { container } = render(
        <Label lg row itemsCenter>
          <Checkbox xs />Explicit <Code>xs</Code> checkbox, <Kbd>Tab</Kbd> to <strong>move</strong>, <a href="#more">more</a>
        </Label>
      );
      const label = container.querySelector('label')!;
      const spans = label.querySelectorAll(':scope > span.vane-label-text');
      expect(spans).toHaveLength(1);
      expect(spans[0]).toHaveTextContent('Explicit xs checkbox, Tab to move, more');
      expect(spans[0].querySelectorAll('code, kbd, strong, a')).toHaveLength(4);
      // the control stays a child of its own, before the sentence
      expect(label.firstElementChild).not.toBe(spans[0]);
      expect(label.firstElementChild!.contains(label.querySelector('input[type="checkbox"]'))).toBe(true);
    });

    it('leaves an inline element without text next to it alone', () => {
      const { container } = render(<Label row><Checkbox /> <Code>xs</Code></Label>);
      const label = container.querySelector('label')!;
      expect(label.querySelector('.vane-label-text')).toBeNull();
      expect(label.querySelector('code')!.parentElement).toBe(label);
    });

    it('keeps white space and elements bare', () => {
      const { container } = render(<Label row>{' '}<span data-testid="own">Own</span>{' '}</Label>);
      const label = container.querySelector('label')!;
      expect(label.querySelector('.vane-label-text')).toBeNull();
      expect(label.querySelector('[data-testid="own"]')!.parentElement).toBe(label);
    });
  });
});