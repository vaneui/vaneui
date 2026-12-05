import '@testing-library/jest-dom';
import * as fs from 'fs';
import * as path from 'path';
import { type ReactElement } from 'react';
import { render } from '@testing-library/react';

import { Mark, ThemeProvider, defaultTheme } from '../../index';

// Scroll-driven effects: each prop adds a marker class and the effect lives in rules.css, behind
// @supports for scroll timelines. jsdom runs no animations, so these tests check the classes, the
// DOM and the stylesheet; the browser tests (e2e/scroll-effects.spec.ts) check the effects.

const renderUi = (ui: ReactElement) =>
  render(<ThemeProvider theme={defaultTheme}>{ui}</ThemeProvider>);

const rulesCss = fs.readFileSync(path.resolve(__dirname, '../css/rules.css'), 'utf-8');

/** The body of the first block that starts with `marker`, braces balanced */
function blockOf(css: string, marker: string): string {
  const start = css.indexOf(marker);
  if (start === -1) return '';
  let depth = 0;
  for (let i = css.indexOf('{', start); i < css.length; i++) {
    if (css[i] === '{') depth++;
    if (css[i] === '}' && --depth === 0) return css.slice(start, i + 1);
  }
  return '';
}

describe('Mark scrollHighlight', () => {
  it('should mark the highlight and leak no prop', () => {
    const { container } = renderUi(<Mark scrollHighlight>key phrase</Mark>);
    const mark = container.querySelector('mark') as HTMLElement;
    expect(mark).toHaveClass('vane-mark', 'vane-scroll-highlight');
    expect(mark).not.toHaveAttribute('scrollHighlight');
    expect(mark).not.toHaveAttribute('scrollhighlight');
  });

  it('should keep its appearance and variant, so the sweep takes their color', () => {
    const { container } = renderUi(<Mark success filled scrollHighlight>done</Mark>);
    const mark = container.querySelector('mark') as HTMLElement;
    expect(mark).toHaveAttribute('data-appearance', 'success');
    expect(mark).toHaveAttribute('data-variant', 'filled');
    expect(mark).toHaveClass('bg-(--bg-color)');
  });

  it('should render a Mark without the prop as before', () => {
    const { container } = renderUi(<Mark>plain</Mark>);
    expect(container.querySelector('mark')).not.toHaveClass('vane-scroll-highlight');
  });

  it('should be settable through themeDefaults', () => {
    const { container } = render(
      <ThemeProvider themeDefaults={{ mark: { scrollHighlight: true } }}>
        <Mark>themed</Mark>
      </ThemeProvider>
    );
    expect(container.querySelector('mark')).toHaveClass('vane-scroll-highlight');
  });

  it('should sweep on a view() timeline, behind @supports and only without reduced motion', () => {
    const block = blockOf(rulesCss, '@supports (animation-timeline: view())');
    expect(block).toContain('@media (prefers-reduced-motion: no-preference)');
    expect(block).toMatch(/\.vane-scroll-highlight \{[^}]*animation-timeline: view\(\)/);
    expect(block).toContain('animation-range: entry 100% cover 55%');
    // the gradient is the Mark's own fill, drawn from the inline start
    expect(block).toContain('background-image: linear-gradient(var(--bg-color), var(--bg-color))');
    expect(block).toContain('background-position: var(--vane-start-side, left) center');
    expect(rulesCss).toMatch(/@keyframes vane-scroll-highlight \{\s*from \{ background-size: 0% 100%; \}\s*to \{ background-size: 100% 100%; \}/);
  });

  it('should take the start side from the nearest dir attribute', () => {
    expect(rulesCss).toContain('[dir="rtl"] { --vane-start-side: right; --vane-end-side: left; }');
    expect(rulesCss).toContain('[dir="ltr"] { --vane-start-side: left; --vane-end-side: right; }');
  });
});
