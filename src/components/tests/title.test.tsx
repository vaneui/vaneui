import '@testing-library/jest-dom';
import { render } from '@testing-library/react';

import {
  Title,
  PageTitle,
  SectionTitle,
  ThemeProvider,
  defaultTheme
} from '../../index';
import { FONT_SIZE_CLASS } from './utils/classAssertions';

describe('Title Components Tests', () => {

  describe('Title Component', () => {
    it('should render with default theme classes', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Title>Title content</Title>
        </ThemeProvider>
      );

      const title = container.querySelector('h3');
      expect(title).toBeInTheDocument();
      expect(title).toHaveClass('text-balance', 'w-fit');
      expect(title).toHaveClass('text-(length:--fs-desktop)'); // CSS variable font size
      expect(title).toHaveClass('text-(--text-color)'); // primary is default
      expect(title).toHaveClass('font-heading');
      expect(title).toHaveClass('font-semibold');
    });

    it('should render as anchor when href prop is provided', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Title href="/title-link">Clickable Title</Title>
        </ThemeProvider>
      );

      const anchor = container.querySelector('a');
      const heading = container.querySelector('h3');
      
      expect(anchor).toBeInTheDocument();
      expect(anchor).toHaveAttribute('href', '/title-link');
      expect(anchor).toHaveTextContent('Clickable Title');
      expect(heading).not.toBeInTheDocument();
    });

    it('should apply position layout props correctly', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Title relative>Title with relative position</Title>
        </ThemeProvider>
      );

      const title = container.querySelector('h3');
      expect(title).toHaveClass('relative');
    });

    it('should support grid display', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Title grid>Grid title</Title>
        </ThemeProvider>
      );

      const title = container.querySelector('h3');
      expect(title).toHaveClass('grid');
    });

    it('should support different sizes', () => {
      const sizes = [
        { prop: 'xs', textClass: 'text-(length:--fs-desktop)' },
        { prop: 'sm', textClass: 'text-(length:--fs-desktop)' },
        { prop: 'md', textClass: 'text-(length:--fs-desktop)' },
        { prop: 'lg', textClass: 'text-(length:--fs-desktop)' },
        { prop: 'xl', textClass: 'text-(length:--fs-desktop)' }
      ] as const;

      sizes.forEach(({prop, textClass}) => {
        const {container} = render(
          <ThemeProvider theme={defaultTheme}>
            <Title {...{[prop]: true}}>{prop} title</Title>
          </ThemeProvider>
        );

        const title = container.querySelector('h3');
        expect(title).toHaveClass(textClass);
        expect(title).toHaveAttribute('data-size', prop);
      });
    });

    it('should support appearance variants', () => {
      const appearances = ['primary', 'secondary', 'accent', 'success', 'danger'] as const;
      
      appearances.forEach(appearance => {
        const {container} = render(
          <ThemeProvider theme={defaultTheme}>
            <Title {...{[appearance]: true}}>{appearance} title</Title>
          </ThemeProvider>
        );

        const title = container.querySelector('h3');
        // CSS-based approach: consumer class + data attribute
        expect(title).toHaveClass('text-(--text-color)');
        expect(title).toHaveAttribute('data-appearance', appearance);
      });
    });

    it('should support filled and outline variants', () => {
      const {container: outlineContainer} = render(
        <ThemeProvider theme={defaultTheme}>
          <Title primary outline>Outline title</Title>
        </ThemeProvider>
      );

      const {container: filledContainer} = render(
        <ThemeProvider theme={defaultTheme}>
          <Title primary filled>Filled title</Title>
        </ThemeProvider>
      );

      const outlineTitle = outlineContainer.querySelector('h3');
      const filledTitle = filledContainer.querySelector('h3');

      expect(outlineTitle).toHaveClass('text-(--text-color)');
      expect(filledTitle).toHaveClass('text-(--text-color)');
    });

    it('should support flex and alignment props', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Title flex itemsCenter justifyBetween>
            Flex Title
          </Title>
        </ThemeProvider>
      );

      const title = container.querySelector('h3');
      expect(title).toHaveClass('flex', 'items-center', 'justify-between');
    });

    it('should support custom className', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Title className="custom-title-class">Custom Title</Title>
        </ThemeProvider>
      );

      const title = container.querySelector('h3');
      expect(title).toHaveClass('text-(length:--fs-desktop)', 'font-semibold'); // theme classes with responsive sizing
      expect(title).toHaveClass('custom-title-class'); // custom class
    });

    it('should support custom HTML tag', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Title tag="h4">H4 Title</Title>
        </ThemeProvider>
      );

      const h4El = container.querySelector('h4');
      expect(h4El).toBeInTheDocument();
      expect(h4El).toHaveTextContent('H4 Title');
    });
  });

  describe('PageTitle Component', () => {
    it('should render with default theme classes', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <PageTitle>Page Title</PageTitle>
        </ThemeProvider>
      );

      const pageTitle = container.querySelector('h1');
      expect(pageTitle).toBeInTheDocument();
      expect(pageTitle).toHaveClass('text-balance', 'tracking-tight', 'w-fit');
      expect(pageTitle).toHaveClass('text-(length:--fs-desktop)'); // CSS variable font size
      expect(pageTitle).toHaveClass('text-(--text-color)'); // primary is default
      expect(pageTitle).toHaveClass('font-heading');
      expect(pageTitle).toHaveClass('font-semibold');
    });

    it('should apply flex items alignment props correctly', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <PageTitle flex itemsCenter>Page Title with items center</PageTitle>
        </ThemeProvider>
      );

      const pageTitle = container.querySelector('h1');
      expect(pageTitle).toHaveClass('flex', 'items-center');
    });

    it('should support different sizes', () => {
      const sizes = [
        { prop: 'xs', textClass: 'text-(length:--fs-desktop)' },
        { prop: 'sm', textClass: 'text-(length:--fs-desktop)' },
        { prop: 'md', textClass: 'text-(length:--fs-desktop)' },
        { prop: 'lg', textClass: 'text-(length:--fs-desktop)' },
        { prop: 'xl', textClass: 'text-(length:--fs-desktop)' }
      ] as const;

      sizes.forEach(({prop, textClass}) => {
        const {container} = render(
          <ThemeProvider theme={defaultTheme}>
            <PageTitle {...{[prop]: true}}>{prop} page title</PageTitle>
          </ThemeProvider>
        );

        const pageTitle = container.querySelector('h1');
        expect(pageTitle).toHaveClass(textClass);
        expect(pageTitle).toHaveAttribute('data-size', prop);
      });
    });

    it('should support appearance variants', () => {
      const appearances = ['primary', 'secondary', 'accent', 'success', 'danger'] as const;
      
      appearances.forEach(appearance => {
        const {container} = render(
          <ThemeProvider theme={defaultTheme}>
            <PageTitle {...{[appearance]: true}}>{appearance} page title</PageTitle>
          </ThemeProvider>
        );

        const pageTitle = container.querySelector('h1');
        // CSS-based approach: consumer class + data attribute
        expect(pageTitle).toHaveClass('text-(--text-color)');
        expect(pageTitle).toHaveAttribute('data-appearance', appearance);
      });
    });

    it('should support filled and outline variants for PageTitle', () => {
      const {container: outlineContainer} = render(
        <ThemeProvider theme={defaultTheme}>
          <PageTitle primary outline>Outline page title</PageTitle>
        </ThemeProvider>
      );

      const {container: filledContainer} = render(
        <ThemeProvider theme={defaultTheme}>
          <PageTitle primary filled>Filled page title</PageTitle>
        </ThemeProvider>
      );

      const outlineTitle = outlineContainer.querySelector('h1');
      const filledTitle = filledContainer.querySelector('h1');

      expect(outlineTitle).toHaveClass('text-(--text-color)');
      expect(filledTitle).toHaveClass('text-(--text-color)');
    });

    it('should support layout positioning', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <PageTitle relative>Positioned Page Title</PageTitle>
        </ThemeProvider>
      );

      const pageTitle = container.querySelector('h1');
      expect(pageTitle).toHaveClass('relative');
    });

    it('should support custom className', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <PageTitle className="custom-page-title-class">Custom Page Title</PageTitle>
        </ThemeProvider>
      );

      const pageTitle = container.querySelector('h1');
      expect(pageTitle).toHaveClass('text-(length:--fs-desktop)', 'font-semibold', 'tracking-tight'); // theme classes with responsive sizing
      expect(pageTitle).toHaveClass('custom-page-title-class'); // custom class
    });

    it('should support custom HTML tag', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <PageTitle tag="h2">H2 Page Title</PageTitle>
        </ThemeProvider>
      );

      const h2El = container.querySelector('h2');
      expect(h2El).toBeInTheDocument();
      expect(h2El).toHaveTextContent('H2 Page Title');
    });
  });

  describe('SectionTitle Component', () => {
    it('should render with default theme classes', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <SectionTitle>Section Title</SectionTitle>
        </ThemeProvider>
      );

      const sectionTitle = container.querySelector('h2');
      expect(sectionTitle).toBeInTheDocument();
      expect(sectionTitle).toHaveClass('text-balance', 'w-fit');
      expect(sectionTitle).toHaveClass('text-(length:--fs-desktop)'); // CSS variable font size
      expect(sectionTitle).toHaveClass('text-(--text-color)'); // primary is default
      expect(sectionTitle).toHaveClass('font-heading');
      expect(sectionTitle).toHaveClass('font-semibold');
    });

    it('should apply justify content props correctly', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <SectionTitle flex justifyCenter>Section Title with justify center</SectionTitle>
        </ThemeProvider>
      );

      const sectionTitle = container.querySelector('h2');
      expect(sectionTitle).toHaveClass('flex', 'justify-center');
    });

    it('should support different sizes', () => {
      const sizes = [
        { prop: 'xs', textClass: 'text-(length:--fs-desktop)' },
        { prop: 'sm', textClass: 'text-(length:--fs-desktop)' },
        { prop: 'md', textClass: 'text-(length:--fs-desktop)' },
        { prop: 'lg', textClass: 'text-(length:--fs-desktop)' },
        { prop: 'xl', textClass: 'text-(length:--fs-desktop)' }
      ] as const;

      sizes.forEach(({prop, textClass}) => {
        const {container} = render(
          <ThemeProvider theme={defaultTheme}>
            <SectionTitle {...{[prop]: true}}>{prop} section title</SectionTitle>
          </ThemeProvider>
        );

        const sectionTitle = container.querySelector('h2');
        expect(sectionTitle).toHaveClass(textClass);
        expect(sectionTitle).toHaveAttribute('data-size', prop);
      });
    });

    it('should support appearance variants', () => {
      const appearances = ['primary', 'secondary', 'accent', 'warning', 'info'] as const;
      
      appearances.forEach(appearance => {
        const {container} = render(
          <ThemeProvider theme={defaultTheme}>
            <SectionTitle {...{[appearance]: true}}>{appearance} section title</SectionTitle>
          </ThemeProvider>
        );

        const sectionTitle = container.querySelector('h2');
        // CSS-based approach: consumer class + data attribute
        expect(sectionTitle).toHaveClass('text-(--text-color)');
        expect(sectionTitle).toHaveAttribute('data-appearance', appearance);
      });
    });

    it('should support filled and outline variants for SectionTitle', () => {
      const {container: outlineContainer} = render(
        <ThemeProvider theme={defaultTheme}>
          <SectionTitle primary outline>Outline section title</SectionTitle>
        </ThemeProvider>
      );

      const {container: filledContainer} = render(
        <ThemeProvider theme={defaultTheme}>
          <SectionTitle primary filled>Filled section title</SectionTitle>
        </ThemeProvider>
      );

      const outlineTitle = outlineContainer.querySelector('h2');
      const filledTitle = filledContainer.querySelector('h2');

      expect(outlineTitle).toHaveClass('text-(--text-color)');
      expect(filledTitle).toHaveClass('text-(--text-color)');
    });

    it('should support all justify variants', () => {
      const justifyOptions = [
        { prop: 'justifyStart', class: 'justify-start' },
        { prop: 'justifyEnd', class: 'justify-end' },
        { prop: 'justifyCenter', class: 'justify-center' },
        { prop: 'justifyBetween', class: 'justify-between' },
        { prop: 'justifyAround', class: 'justify-around' },
        { prop: 'justifyEvenly', class: 'justify-evenly' }
      ] as const;

      justifyOptions.forEach(({prop, class: expectedClass}) => {
        const {container} = render(
          <ThemeProvider theme={defaultTheme}>
            <SectionTitle flex {...{[prop]: true}}>{prop} section title</SectionTitle>
          </ThemeProvider>
        );

        const sectionTitle = container.querySelector('h2');
        expect(sectionTitle).toHaveClass('flex', expectedClass);
      });
    });

    it('should support display variants', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <SectionTitle grid>Grid Section Title</SectionTitle>
        </ThemeProvider>
      );

      const sectionTitle = container.querySelector('h2');
      expect(sectionTitle).toHaveClass('grid');
    });

    it('should support custom className', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <SectionTitle className="custom-section-title-class">Custom Section Title</SectionTitle>
        </ThemeProvider>
      );

      const sectionTitle = container.querySelector('h2');
      expect(sectionTitle).toHaveClass('text-(length:--fs-desktop)', 'font-semibold'); // theme classes with responsive sizing
      expect(sectionTitle).toHaveClass('custom-section-title-class'); // custom class
    });

    it('should support custom HTML tag', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <SectionTitle tag="h3">H3 Section Title</SectionTitle>
        </ThemeProvider>
      );

      const h3El = container.querySelector('h3');
      expect(h3El).toBeInTheDocument();
      expect(h3El).toHaveTextContent('H3 Section Title');
    });

    it('should apply correct line height based on text size for Title', () => {
      const sizes = [
        { prop: 'xs', fontSizeClass: 'text-(length:--fs-desktop)', lineHeightClass: 'leading-(--lh)' },
        { prop: 'sm', fontSizeClass: 'text-(length:--fs-desktop)', lineHeightClass: 'leading-(--lh)' },
        { prop: 'md', fontSizeClass: 'text-(length:--fs-desktop)', lineHeightClass: 'leading-(--lh)' },
        { prop: 'lg', fontSizeClass: 'text-(length:--fs-desktop)', lineHeightClass: 'leading-(--lh)' },
        { prop: 'xl', fontSizeClass: 'text-(length:--fs-desktop)', lineHeightClass: 'leading-(--lh)' }
      ] as const;

      sizes.forEach(({prop, fontSizeClass, lineHeightClass}) => {
        const {container} = render(
          <ThemeProvider theme={defaultTheme}>
            <Title {...(prop === 'md' ? {} : {[prop]: true})}>
              {prop} title with line height
            </Title>
          </ThemeProvider>
        );

        const title = container.querySelector('h3');
        expect(title).toHaveClass(fontSizeClass);
        expect(title).toHaveClass(lineHeightClass);
      });
    });
  });
  describe('Responsive Breakpoint Classes', () => {
    it('Title should have all responsive font size breakpoint classes by default', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <Title>Responsive Title</Title>
        </ThemeProvider>
      );

      const title = container.querySelector('h3');
      // Title is responsive by default, should have all breakpoint classes for font size
      expect(title).toHaveClass('text-(length:--fs-desktop)');
      expect(title).toHaveClass('max-tablet:text-(length:--fs-tablet)');
      expect(title).toHaveClass('max-mobile:text-(length:--fs-mobile)');
    });

    it('PageTitle should have all responsive font size breakpoint classes by default', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <PageTitle>Responsive Page Title</PageTitle>
        </ThemeProvider>
      );

      const pageTitle = container.querySelector('h1');
      // PageTitle is responsive by default, should have all breakpoint classes for font size
      expect(pageTitle).toHaveClass('text-(length:--fs-desktop)');
      expect(pageTitle).toHaveClass('max-tablet:text-(length:--fs-tablet)');
      expect(pageTitle).toHaveClass('max-mobile:text-(length:--fs-mobile)');
    });

    it('SectionTitle should have all responsive font size breakpoint classes by default', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <SectionTitle>Responsive Section Title</SectionTitle>
        </ThemeProvider>
      );

      const sectionTitle = container.querySelector('h2');
      // SectionTitle is responsive by default, should have all breakpoint classes for font size
      expect(sectionTitle).toHaveClass('text-(length:--fs-desktop)');
      expect(sectionTitle).toHaveClass('max-tablet:text-(length:--fs-tablet)');
      expect(sectionTitle).toHaveClass('max-mobile:text-(length:--fs-mobile)');
    });

    it('Title should have responsive classes for all sizes', () => {
      const sizes = ['xs', 'sm', 'md', 'lg', 'xl'] as const;

      sizes.forEach((size) => {
        const { container } = render(
          <ThemeProvider theme={defaultTheme}>
            <Title {...{[size]: true}}>{size} Title</Title>
          </ThemeProvider>
        );

        const title = container.querySelector('h3');
        expect(title).toHaveClass('text-(length:--fs-desktop)');
        expect(title).toHaveClass('max-tablet:text-(length:--fs-tablet)');
        expect(title).toHaveClass('max-mobile:text-(length:--fs-mobile)');
        expect(title).toHaveAttribute('data-size', size);
      });
    });

    it('PageTitle should have responsive classes for all sizes', () => {
      const sizes = ['xs', 'sm', 'md', 'lg', 'xl'] as const;

      sizes.forEach((size) => {
        const { container } = render(
          <ThemeProvider theme={defaultTheme}>
            <PageTitle {...{[size]: true}}>{size} Page Title</PageTitle>
          </ThemeProvider>
        );

        const pageTitle = container.querySelector('h1');
        expect(pageTitle).toHaveClass('text-(length:--fs-desktop)');
        expect(pageTitle).toHaveClass('max-tablet:text-(length:--fs-tablet)');
        expect(pageTitle).toHaveClass('max-mobile:text-(length:--fs-mobile)');
        expect(pageTitle).toHaveAttribute('data-size', size);
      });
    });

    it('SectionTitle should have responsive classes for all sizes', () => {
      const sizes = ['xs', 'sm', 'md', 'lg', 'xl'] as const;

      sizes.forEach((size) => {
        const { container } = render(
          <ThemeProvider theme={defaultTheme}>
            <SectionTitle {...{[size]: true}}>{size} Section Title</SectionTitle>
          </ThemeProvider>
        );

        const sectionTitle = container.querySelector('h2');
        expect(sectionTitle).toHaveClass('text-(length:--fs-desktop)');
        expect(sectionTitle).toHaveClass('max-tablet:text-(length:--fs-tablet)');
        expect(sectionTitle).toHaveClass('max-mobile:text-(length:--fs-mobile)');
        expect(sectionTitle).toHaveAttribute('data-size', size);
      });
    });

    it('Title should use base class when responsive is explicitly disabled', () => {
      const { container } = render(
        <ThemeProvider
          themeDefaults={{ title: { responsiveSizing: false } }}
        >
          <Title>Non-responsive Title</Title>
        </ThemeProvider>
      );

      const title = container.querySelector('h3');
      // With responsive=false and no explicit inheritSize, Title uses base font-size class
      expect(title).toHaveClass(FONT_SIZE_CLASS);
      expect(title).not.toHaveClass('text-(length:--fs-desktop)');
      expect(title).not.toHaveClass('max-tablet:text-(length:--fs-tablet)');
      expect(title).not.toHaveClass('max-mobile:text-(length:--fs-mobile)');
    });

    it('PageTitle should use base font-size when responsive is explicitly disabled', () => {
      const { container } = render(
        <ThemeProvider
          themeDefaults={{ pageTitle: { responsiveSizing: false } }}
        >
          <PageTitle>Non-responsive Page Title</PageTitle>
        </ThemeProvider>
      );

      const pageTitle = container.querySelector('h1');
      expect(pageTitle).toHaveClass(FONT_SIZE_CLASS);
      expect(pageTitle).not.toHaveClass('text-(length:--fs-desktop)');
    });

    it('SectionTitle should use base font-size when responsive is explicitly disabled', () => {
      const { container } = render(
        <ThemeProvider
          themeDefaults={{ sectionTitle: { responsiveSizing: false } }}
        >
          <SectionTitle>Non-responsive Section Title</SectionTitle>
        </ThemeProvider>
      );

      const sectionTitle = container.querySelector('h2');
      expect(sectionTitle).toHaveClass(FONT_SIZE_CLASS);
      expect(sectionTitle).not.toHaveClass('text-(length:--fs-desktop)');
    });
  });

  describe('Heading Font Family', () => {
    it('Title should default to font-heading', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <Title>Heading font title</Title>
        </ThemeProvider>
      );
      const title = container.querySelector('h3');
      expect(title).toHaveClass('font-heading');
      expect(title).not.toHaveClass('font-sans');
    });

    it('PageTitle should default to font-heading', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <PageTitle>Heading font page title</PageTitle>
        </ThemeProvider>
      );
      const el = container.querySelector('h1');
      expect(el).toHaveClass('font-heading');
      expect(el).not.toHaveClass('font-sans');
    });

    it('SectionTitle should default to font-heading', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <SectionTitle>Heading font section title</SectionTitle>
        </ThemeProvider>
      );
      const el = container.querySelector('h2');
      expect(el).toHaveClass('font-heading');
      expect(el).not.toHaveClass('font-sans');
    });

    it('Title should allow overriding font-heading with sans', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <Title fontSans>Sans title</Title>
        </ThemeProvider>
      );
      const title = container.querySelector('h3');
      expect(title).toHaveClass('font-sans');
      expect(title).not.toHaveClass('font-heading');
    });

    it('Title should allow overriding font-heading with serif', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <Title fontSerif>Serif title</Title>
        </ThemeProvider>
      );
      const title = container.querySelector('h3');
      expect(title).toHaveClass('font-serif');
      expect(title).not.toHaveClass('font-heading');
    });

    it('Title should allow overriding font-heading with mono', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <Title fontMono>Mono title</Title>
        </ThemeProvider>
      );
      const title = container.querySelector('h3');
      expect(title).toHaveClass('font-mono');
      expect(title).not.toHaveClass('font-heading');
    });

    it('should allow overriding heading font via ThemeProvider themeDefaults', () => {
      const { container } = render(
        <ThemeProvider themeDefaults={{ title: { fontHeading: false, fontSerif: true } }}>
          <Title>Serif title via theme</Title>
        </ThemeProvider>
      );
      const title = container.querySelector('h3');
      expect(title).toHaveClass('font-serif');
      expect(title).not.toHaveClass('font-heading');
    });
  });

  // text-balance (base class of the titles) resets the wrap mode that truncate turns off, so a
  // truncated title wrapped instead of ending in an ellipsis when it came later in the stylesheet
  describe.each([
    ['Title', Title, 'h3'],
    ['SectionTitle', SectionTitle, 'h2'],
    ['PageTitle', PageTitle, 'h1'],
  ] as const)('%s truncate', (_name, Component, tag) => {
    it('stays on one line: no text-balance next to truncate', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <Component wFull truncate>A heading long enough to need an ellipsis</Component>
        </ThemeProvider>
      );
      const heading = container.querySelector(tag);
      expect(heading).toHaveClass('truncate', 'text-nowrap');
      expect(heading).not.toHaveClass('text-balance');
    });

    it('keeps text-balance without truncate and with a line clamp', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <Component>Plain</Component>
          <Component lineClamp2>Clamped</Component>
        </ThemeProvider>
      );
      for (const heading of Array.from(container.querySelectorAll(tag))) {
        expect(heading).toHaveClass('text-balance');
        expect(heading).not.toHaveClass('text-nowrap');
      }
    });
  });

  describe('Width Props', () => {
    it('should apply wFull class for full width', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Title wFull>Content</Title>
        </ThemeProvider>
      );
      const el = container.querySelector('h3');
      expect(el).toHaveClass('w-full');
    });

    it('should apply wFit class for fit-content width', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Title wFit>Content</Title>
        </ThemeProvider>
      );
      const el = container.querySelector('h3');
      expect(el).toHaveClass('w-fit');
    });

    it('should apply wAuto class for auto width', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Title wAuto>Content</Title>
        </ThemeProvider>
      );
      const el = container.querySelector('h3');
      expect(el).toHaveClass('w-auto');
    });
  });

  describe('Height Props', () => {
    it('should apply hFull class for full height', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Title hFull>Content</Title>
        </ThemeProvider>
      );
      const el = container.querySelector('h3');
      expect(el).toHaveClass('h-full');
    });

    it('should apply hFit class for fit-content height', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Title hFit>Content</Title>
        </ThemeProvider>
      );
      const el = container.querySelector('h3');
      expect(el).toHaveClass('h-fit');
    });

    it('should apply hAuto class for auto height', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Title hAuto>Content</Title>
        </ThemeProvider>
      );
      const el = container.querySelector('h3');
      expect(el).toHaveClass('h-auto');
    });
  });

});