import '@testing-library/jest-dom';
import { type ReactElement } from 'react';
import { render } from '@testing-library/react';

import { Col, NavLink, Row, ThemeProvider, defaultTheme } from '../../index';
import { ComponentKeys } from '../ui/props/keys';
import { COL_CATEGORIES } from '../ui/col/ColCategories';
import { ROW_CATEGORIES, STACK_CATEGORIES } from '../ui/props/categoryBuilders';

const renderUi = (ui: ReactElement) =>
  render(<ThemeProvider theme={defaultTheme}>{ui}</ThemeProvider>);

const links = (
  <>
    <NavLink href="#a" active>A</NavLink>
    <NavLink href="#b">B</NavLink>
  </>
);

describe('glide on Row and Col', () => {
  it('is a category of its own with one value, on Row and Col only', () => {
    expect(ComponentKeys.glide).toEqual(['glide']);
    expect(ROW_CATEGORIES).toContain('glide');
    expect(COL_CATEGORIES).toContain('glide');
    expect(STACK_CATEGORIES).not.toContain('glide');
  });

  it.each([['Row', Row], ['Col', Col]] as const)('should mark a %s with glide and not leak the prop', (_name, Component) => {
    const { container } = renderUi(<Component glide tag="nav">{links}</Component>);
    const el = container.firstElementChild as HTMLElement;
    expect(el).toHaveClass('vane-glide');
    expect(el).not.toHaveAttribute('glide');
    expect(el.tagName).toBe('NAV');
    // the links render as before: the pill is drawn by the stylesheet
    for (const link of Array.from(el.querySelectorAll('.vane-nav-link'))) {
      expect(link).not.toHaveClass('vane-glide');
      expect(link).not.toHaveAttribute('style');
    }
  });

  it.each([['Row', Row], ['Col', Col]] as const)('should add no class to a %s without glide', (_name, Component) => {
    const { container } = renderUi(<Component>{links}</Component>);
    expect(container.firstElementChild).not.toHaveClass('vane-glide');
  });

  it('should keep the other classes of the container', () => {
    const { container } = renderUi(<Row glide noGap borderB className="custom">{links}</Row>);
    const el = container.firstElementChild as HTMLElement;
    expect(el).toHaveClass('vane-glide', 'vane-row', 'custom', 'flex', 'flex-row');
  });

  it('should take glide from the theme defaults, and extra classes for it', () => {
    const { container } = render(
      <ThemeProvider themeDefaults={{ col: { glide: true } }} extraClasses={{ col: { glide: 'my-glide' } }}>
        <Col>{links}</Col>
      </ThemeProvider>
    );
    expect(container.firstElementChild).toHaveClass('vane-glide', 'my-glide');
  });
});
