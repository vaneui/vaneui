import '@testing-library/jest-dom';
import { render } from '@testing-library/react';

import {
  Grid2,
  Grid3,
  Grid4,
  Grid5,
  Grid6,
  ThemeProvider,
  defaultTheme
} from '../../index';

describe('Grid Components Tests', () => {

  describe('Grid2 Component', () => {
    it('should render with 2-column grid classes', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Grid2>Grid2 content</Grid2>
        </ThemeProvider>
      );

      const grid = container.querySelector('div');
      expect(grid).toBeInTheDocument();
      expect(grid).toHaveClass('grid-cols-2'); // desktop/laptop: 2 columns
      expect(grid).toHaveClass('max-mobile:grid-cols-1'); // collapses to 1 column on mobile (≤768px)
      expect(grid).toHaveClass('grid');
      expect(grid).toHaveClass('gap-(--gap)'); // default md gap
      expect(grid).toHaveTextContent('Grid2 content');
    });

    it('should have no default appearance classes', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Grid2>Grid2 without appearance</Grid2>
        </ThemeProvider>
      );

      const grid = container.querySelector('div');
      // Layout components should not have appearance classes by default
      expect(grid).not.toHaveClass('bg-(--bg-color)');
      expect(grid).not.toHaveClass('text-(--text-color)');
      expect(grid).not.toHaveClass('border-(--border-color)');
      expect(grid).not.toHaveAttribute('data-appearance');
    });
  });

  describe('Grid3 Component', () => {
    it('should render with default theme classes', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Grid3>Grid3 content</Grid3>
        </ThemeProvider>
      );

      const grid = container.querySelector('div');
      expect(grid).toBeInTheDocument();
      expect(grid).toHaveClass('grid-cols-3', 'max-tablet:grid-cols-2', 'max-mobile:grid-cols-1', 'gap-(--gap)', 'grid');
    });

    it('should have no default appearance classes', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Grid3>Grid3 without appearance</Grid3>
        </ThemeProvider>
      );

      const grid = container.querySelector('div');
      // Layout components should not have appearance classes by default
      expect(grid).not.toHaveClass('bg-(--bg-color)');
      expect(grid).not.toHaveClass('text-(--text-color)');
      expect(grid).not.toHaveClass('border-(--border-color)');
      expect(grid).not.toHaveAttribute('data-appearance');
    });

    it('should render consistently', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Grid3>Grid3 with multiple children</Grid3>
        </ThemeProvider>
      );

      const grid = container.querySelector('div');
      expect(grid).toBeInTheDocument();
      expect(grid).toHaveTextContent('Grid3 with multiple children');
    });

    it('should support no gap option', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Grid3 noGap>
            No Gap Grid3
          </Grid3>
        </ThemeProvider>
      );

      const grid = container.querySelector('div');
      expect(grid).not.toHaveClass('gap-(--gap)');
      // With new GapClassMapper, noGap applies no gap classes instead of gap-0
      expect(grid).not.toHaveClass('gap-(--gap)');
    });

    it('should support flex properties for grid items', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Grid3 itemsCenter justifyBetween>
            Aligned Grid3
          </Grid3>
        </ThemeProvider>
      );

      const grid = container.querySelector('div');
      expect(grid).toHaveClass('items-center', 'justify-between');
    });

    it('should support appearance variants for text color', () => {
      const appearances = ['primary', 'secondary', 'accent', 'success', 'danger', 'warning', 'info'] as const;
      
      appearances.forEach(appearance => {
        const {container} = render(
          <ThemeProvider theme={defaultTheme}>
            <Grid3 {...{[appearance]: true}}>
              {appearance} grid3
            </Grid3>
          </ThemeProvider>
        );

        const grid = container.querySelector('div');
        expect(grid).toHaveClass('text-(--text-color)');
      });
    });

    it('should support filled and outline variants for text and background colors', () => {
      const {container: outlineContainer} = render(
        <ThemeProvider theme={defaultTheme}>
          <Grid3 primary outline>Outline grid3</Grid3>
        </ThemeProvider>
      );

      const {container: filledContainer} = render(
        <ThemeProvider theme={defaultTheme}>
          <Grid3 primary filled>Filled grid3</Grid3>
        </ThemeProvider>
      );

      const outlineGrid = outlineContainer.querySelector('div');
      const filledGrid = filledContainer.querySelector('div');

      // Text colors
      expect(outlineGrid).toHaveClass('text-(--text-color)');
      expect(filledGrid).toHaveClass('text-(--text-color)');
      
      // Background colors
      expect(outlineGrid).toHaveClass('bg-(--bg-color)');
      expect(filledGrid).toHaveClass('bg-(--bg-color)');
    });
    it('should support shape variants', () => {
      const {container: roundedContainer} = render(
        <ThemeProvider theme={defaultTheme}>
          <Grid3 rounded>Rounded Grid3</Grid3>
        </ThemeProvider>
      );
      
      const {container: pillContainer} = render(
        <ThemeProvider theme={defaultTheme}>
          <Grid3 pill>Pill Grid3</Grid3>
        </ThemeProvider>
      );
      
      const {container: sharpContainer} = render(
        <ThemeProvider theme={defaultTheme}>
          <Grid3 sharp>Sharp Grid3</Grid3>
        </ThemeProvider>
      );

      const roundedGrid = roundedContainer.querySelector('div');
      const pillGrid = pillContainer.querySelector('div');
      const sharpGrid = sharpContainer.querySelector('div');

      expect(roundedGrid).toHaveClass('rounded-(--br)');
      expect(pillGrid).toHaveClass('rounded-full');
      expect(sharpGrid).toHaveClass('rounded-none');
    });


    it('should support custom className', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Grid3 className="custom-grid3-class">
            Custom Grid3
          </Grid3>
        </ThemeProvider>
      );

      const grid = container.querySelector('div');
      expect(grid).toHaveClass('grid-cols-3', 'max-tablet:grid-cols-2', 'max-mobile:grid-cols-1', 'gap-(--gap)', 'grid'); // theme classes
      expect(grid).toHaveClass('custom-grid3-class'); // custom class
    });

    it('should support custom HTML tag', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Grid3 tag="section">
            Section Grid3
          </Grid3>
        </ThemeProvider>
      );

      const sectionEl = container.querySelector('section');
      expect(sectionEl).toBeInTheDocument();
      expect(sectionEl).toHaveTextContent('Section Grid3');
    });
  });

  describe('Grid4 Component', () => {
    it('should render with default theme classes', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Grid4>Grid4 content</Grid4>
        </ThemeProvider>
      );

      const grid = container.querySelector('div');
      expect(grid).toBeInTheDocument();
      expect(grid).toHaveClass('grid-cols-4', 'max-tablet:grid-cols-2', 'gap-(--gap)', 'grid');
    });

    it('should have no default appearance classes', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Grid4>Grid4 without appearance</Grid4>
        </ThemeProvider>
      );

      const grid = container.querySelector('div');
      // Layout components should not have appearance classes by default
      expect(grid).not.toHaveClass('bg-(--bg-color)');
      expect(grid).not.toHaveClass('text-(--text-color)');
      expect(grid).not.toHaveClass('border-(--border-color)');
      expect(grid).not.toHaveAttribute('data-appearance');
    });

    it('should render consistently', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Grid4>Grid4 with multiple children</Grid4>
        </ThemeProvider>
      );

      const grid = container.querySelector('div');
      expect(grid).toBeInTheDocument();
      expect(grid).toHaveTextContent('Grid4 with multiple children');
    });

    it('should support no gap option', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Grid4 noGap>
            No Gap Grid4
          </Grid4>
        </ThemeProvider>
      );

      const grid = container.querySelector('div');
      expect(grid).not.toHaveClass('gap-(--gap)');
      // With new GapClassMapper, noGap applies no gap classes instead of gap-0
      expect(grid).not.toHaveClass('gap-(--gap)');
    });

    it('should support flex properties for grid items', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Grid4 itemsStart justifyEvenly>
            Aligned Grid4
          </Grid4>
        </ThemeProvider>
      );

      const grid = container.querySelector('div');
      expect(grid).toHaveClass('items-start', 'justify-evenly');
    });

    it('should support layout positioning', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Grid4 relative>
            Positioned Grid4
          </Grid4>
        </ThemeProvider>
      );

      const grid = container.querySelector('div');
      expect(grid).toHaveClass('relative');
    });

    it('should support overflow properties', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Grid4 overflowHidden>
            Hidden Overflow Grid4
          </Grid4>
        </ThemeProvider>
      );

      const grid = container.querySelector('div');
      expect(grid).toHaveClass('overflow-hidden');
    });

    it('should support appearance variants for text color', () => {
      const appearances = ['primary', 'secondary', 'accent', 'success', 'danger', 'warning', 'info'] as const;
      
      appearances.forEach(appearance => {
        const {container} = render(
          <ThemeProvider theme={defaultTheme}>
            <Grid4 {...{[appearance]: true}}>
              {appearance} grid4
            </Grid4>
          </ThemeProvider>
        );

        const grid = container.querySelector('div');
        expect(grid).toHaveClass('text-(--text-color)');
      });
    });

    it('should support filled and outline variants for text and background colors', () => {
      const {container: outlineContainer} = render(
        <ThemeProvider theme={defaultTheme}>
          <Grid4 primary outline>Outline grid4</Grid4>
        </ThemeProvider>
      );

      const {container: filledContainer} = render(
        <ThemeProvider theme={defaultTheme}>
          <Grid4 primary filled>Filled grid4</Grid4>
        </ThemeProvider>
      );

      const outlineGrid = outlineContainer.querySelector('div');
      const filledGrid = filledContainer.querySelector('div');

      // Text colors
      expect(outlineGrid).toHaveClass('text-(--text-color)');
      expect(filledGrid).toHaveClass('text-(--text-color)');
      
      // Background colors
      expect(outlineGrid).toHaveClass('bg-(--bg-color)');
      expect(filledGrid).toHaveClass('bg-(--bg-color)');
    });

    it('should support custom className', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Grid4 className="custom-grid4-class">
            Custom Grid4
          </Grid4>
        </ThemeProvider>
      );

      const grid = container.querySelector('div');
      expect(grid).toHaveClass('grid-cols-4', 'max-tablet:grid-cols-2', 'gap-(--gap)', 'grid'); // theme classes
      expect(grid).toHaveClass('custom-grid4-class'); // custom class
    });

    it('should support custom HTML tag', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Grid4 tag="article">
            Article Grid4
          </Grid4>
        </ThemeProvider>
      );

      const articleEl = container.querySelector('article');
      expect(articleEl).toBeInTheDocument();
      expect(articleEl).toHaveTextContent('Article Grid4');
    });
  });

  describe('Grid Components Comparison', () => {
    it('should render different grid column counts', () => {
      const {container: container3} = render(
        <ThemeProvider theme={defaultTheme}>
          <Grid3>Grid3</Grid3>
        </ThemeProvider>
      );

      const {container: container4} = render(
        <ThemeProvider theme={defaultTheme}>
          <Grid4>Grid4</Grid4>
        </ThemeProvider>
      );

      const grid3 = container3.querySelector('div');
      const grid4 = container4.querySelector('div');

      expect(grid3).toHaveClass('grid-cols-3');
      expect(grid4).toHaveClass('grid-cols-4');

      // Both should share common grid properties
      expect(grid3).toHaveClass('grid', 'gap-(--gap)');
      expect(grid4).toHaveClass('grid', 'gap-(--gap)');
    });
  });

  describe('Grid Padding Tests', () => {
    it('should have no padding by default for all grid components', () => {
      const gridComponents = [
        { Component: Grid2, name: 'Grid2' },
        { Component: Grid3, name: 'Grid3' },
        { Component: Grid4, name: 'Grid4' },
        { Component: Grid5, name: 'Grid5' },
        { Component: Grid6, name: 'Grid6' },
      ];

      gridComponents.forEach(({ Component, name }) => {
        const {container} = render(
          <ThemeProvider theme={defaultTheme}>
            <Component>{name} without padding</Component>
          </ThemeProvider>
        );

        const grid = container.querySelector('div');
        // Grid should not have padding by default (noPadding: true in defaults)
        expect(grid).not.toHaveClass('px-(--px)');
        expect(grid).not.toHaveClass('py-(--py)');
      });
    });

    it('should support padding prop for all grid components', () => {
      const gridComponents = [
        { Component: Grid2, name: 'Grid2' },
        { Component: Grid3, name: 'Grid3' },
        { Component: Grid4, name: 'Grid4' },
        { Component: Grid5, name: 'Grid5' },
        { Component: Grid6, name: 'Grid6' },
      ];

      gridComponents.forEach(({ Component, name }) => {
        const {container} = render(
          <ThemeProvider theme={defaultTheme}>
            <Component padding>{name} with padding</Component>
          </ThemeProvider>
        );

        const grid = container.querySelector('div');
        expect(grid).toHaveClass('px-(--px)');
        expect(grid).toHaveClass('py-(--py)');
      });
    });

    it('should support noPadding prop to explicitly disable padding', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Grid3 noPadding>
            Grid3 with no padding
          </Grid3>
        </ThemeProvider>
      );

      const grid = container.querySelector('div');
      expect(grid).not.toHaveClass('px-(--px)');
      expect(grid).not.toHaveClass('py-(--py)');
    });

    it('should apply correct padding classes for different sizes', () => {
      const sizes = ['xs', 'sm', 'md', 'lg', 'xl'] as const;

      sizes.forEach(size => {
        const {container} = render(
          <ThemeProvider theme={defaultTheme}>
            <Grid3 {...{[size]: true}} padding>
              {size} grid with padding
            </Grid3>
          </ThemeProvider>
        );

        const grid = container.querySelector('div');
        expect(grid).toHaveClass('px-(--px)');
        expect(grid).toHaveClass('py-(--py)');
        expect(grid).toHaveAttribute('data-size', size);
      });
    });
  });

  describe('Width Props', () => {
    it('should apply wFull class for full width', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Grid3 wFull>Content</Grid3>
        </ThemeProvider>
      );
      const el = container.querySelector('div');
      expect(el).toHaveClass('w-full');
    });

    it('should apply wFit class for fit-content width', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Grid3 wFit>Content</Grid3>
        </ThemeProvider>
      );
      const el = container.querySelector('div');
      expect(el).toHaveClass('w-fit');
    });

    it('should apply wAuto class for auto width', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Grid3 wAuto>Content</Grid3>
        </ThemeProvider>
      );
      const el = container.querySelector('div');
      expect(el).toHaveClass('w-auto');
    });
  });

  describe('Height Props', () => {
    it('should apply hFull class for full height', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Grid3 hFull>Content</Grid3>
        </ThemeProvider>
      );
      const el = container.querySelector('div');
      expect(el).toHaveClass('h-full');
    });

    it('should apply hFit class for fit-content height', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Grid3 hFit>Content</Grid3>
        </ThemeProvider>
      );
      const el = container.querySelector('div');
      expect(el).toHaveClass('h-fit');
    });

    it('should apply hAuto class for auto height', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Grid3 hAuto>Content</Grid3>
        </ThemeProvider>
      );
      const el = container.querySelector('div');
      expect(el).toHaveClass('h-auto');
    });
  });

  describe('Column count across widths', () => {
    const grids = [
      ['Grid2', Grid2], ['Grid3', Grid3], ['Grid4', Grid4], ['Grid5', Grid5], ['Grid6', Grid6],
    ] as const;

    it.each(grids)('%s noCollapse keeps its own count below 1024px and 768px', (_name, Grid) => {
      const { container } = render(<Grid noCollapse>Content</Grid>);
      const el = container.firstChild as HTMLElement;
      expect(el).toHaveClass('max-tablet:grid-cols-(--vane-grid-all)', 'max-mobile:grid-cols-(--vane-grid-all)');
      // the theme's drop to fewer columns is gone, the desktop count stays
      expect(el.className).not.toMatch(/max-(tablet|mobile):grid-cols-\d/);
      expect(el.className).toMatch(/(^| )grid-cols-\d( |$)/);
      expect(el).not.toHaveAttribute('noCollapse');
      expect(el).not.toHaveAttribute('nocollapse');
    });

    it.each(grids)('%s autoFit fits the columns to its own width at every width', (_name, Grid) => {
      const { container } = render(<Grid autoFit>Content</Grid>);
      const el = container.firstChild as HTMLElement;
      expect(el).toHaveClass('grid-cols-(--vane-grid-fit)', 'max-tablet:grid-cols-(--vane-grid-fit)', 'max-mobile:grid-cols-(--vane-grid-fit)');
      expect(el.className).not.toMatch(/grid-cols-\d/);
      expect(el).not.toHaveAttribute('autoFit');
      expect(el).not.toHaveAttribute('autofit');
    });

    it('keeps a column class from className over noCollapse', () => {
      const { container } = render(<Grid4 noCollapse className="max-mobile:grid-cols-1">Content</Grid4>);
      const el = container.firstChild as HTMLElement;
      expect(el).toHaveClass('max-tablet:grid-cols-(--vane-grid-all)', 'max-mobile:grid-cols-1');
      expect(el).not.toHaveClass('max-mobile:grid-cols-(--vane-grid-all)');
    });

    it('takes autoFit from ThemeProvider defaults', () => {
      const { container } = render(
        <ThemeProvider themeDefaults={{ grid3: { autoFit: true } }}>
          <Grid3>Content</Grid3>
        </ThemeProvider>
      );
      expect(container.querySelector('.vane-grid')).toHaveClass('grid-cols-(--vane-grid-fit)');
    });

    it('Grid4 drops to 2 columns below 1024px and keeps them below 768px', () => {
      const { container } = render(<Grid4>Content</Grid4>);
      const el = container.firstChild as HTMLElement;
      expect(el).toHaveClass('grid-cols-4', 'max-tablet:grid-cols-2');
      expect(el.className).not.toMatch(/max-mobile:grid-cols/);
    });
  });
});
