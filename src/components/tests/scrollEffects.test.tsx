import '@testing-library/jest-dom';
import * as fs from 'fs';
import * as path from 'path';
import { type ReactElement } from 'react';
import { render } from '@testing-library/react';

import { Card, Col, Container, Mark, Menu, MenuItem, ModalBody, Popup, Progress, Row, Section, Stack, ThemeProvider, defaultTheme } from '../../index';
import type { GridProps, ProgressProps, SectionProps } from '../../index';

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
    // the rules may set more direction variables next to these two
    expect(rulesCss).toMatch(/\[dir="rtl"\] \{ --vane-start-side: right; --vane-end-side: left;[^}]*\}/);
    expect(rulesCss).toMatch(/\[dir="ltr"\] \{ --vane-start-side: left; --vane-end-side: right;[^}]*\}/);
  });
});

describe('Progress scrollProgress', () => {
  const track = (container: HTMLElement) => container.querySelector('.vane-progress') as HTMLElement;
  const fill = (container: HTMLElement) => container.querySelector('.vane-progress-fill') as HTMLElement;

  it('should mark the track and leak no prop', () => {
    const { container } = renderUi(<Progress scrollProgress />);
    expect(track(container)).toHaveClass('vane-progress', 'vane-progress-scroll');
    expect(track(container)).not.toHaveAttribute('scrollProgress');
    expect(track(container)).not.toHaveAttribute('scrollprogress');
    expect(fill(container)).toBeInTheDocument();
  });

  it('should be decorative: hidden from assistive tech, no role and no value', () => {
    const { container, queryByRole } = renderUi(<Progress scrollProgress aria-label="Reading progress" />);
    const bar = track(container);
    expect(bar).toHaveAttribute('aria-hidden', 'true');
    expect(bar).not.toHaveAttribute('role');
    expect(bar).not.toHaveAttribute('aria-valuenow');
    expect(bar).not.toHaveAttribute('aria-valuemin');
    expect(bar).not.toHaveAttribute('aria-valuemax');
    expect(queryByRole('progressbar')).toBeNull();
  });

  it('should leave the ratio to the stylesheet and ignore value and indeterminate', () => {
    const { container } = renderUi(<Progress scrollProgress value={40} indeterminate />);
    const bar = track(container);
    expect(bar.style.getPropertyValue('--progress')).toBe('');
    expect(bar).not.toHaveAttribute('data-indeterminate');
    expect(bar).not.toHaveAttribute('aria-valuenow');
  });

  it('should keep the style passed in', () => {
    const { container } = renderUi(<Progress scrollProgress style={{ top: 0 }} />);
    expect(track(container).style.top).toBe('0px');
  });

  it('should keep its appearance for the fill', () => {
    const { container } = renderUi(<Progress scrollProgress success />);
    expect(track(container)).toHaveAttribute('data-appearance', 'success');
    expect(fill(container)).toHaveAttribute('data-appearance', 'success');
  });

  it('should render a Progress without the prop as before', () => {
    const { container, getByRole } = renderUi(<Progress value={30} aria-label="Upload" />);
    const bar = getByRole('progressbar');
    expect(bar).toHaveAttribute('aria-valuenow', '30');
    expect(bar).not.toHaveAttribute('aria-hidden');
    expect(bar.style.getPropertyValue('--progress')).toBe('0.3');
    expect(track(container)).not.toHaveClass('vane-progress-scroll');
  });

  it('should turn on through themeDefaults, decorative there too, and off with scrollProgress={false}', () => {
    const { container } = render(
      <ThemeProvider themeDefaults={{ progress: { main: { scrollProgress: true } } }}>
        <Progress value={10} />
        <Progress value={10} scrollProgress={false} />
      </ThemeProvider>
    );
    const [themed, off] = Array.from(container.querySelectorAll('.vane-progress')) as HTMLElement[];
    expect(themed).toHaveClass('vane-progress-scroll');
    expect(themed).toHaveAttribute('aria-hidden', 'true');
    expect(themed).not.toHaveAttribute('aria-valuenow');
    expect(off).not.toHaveClass('vane-progress-scroll');
    expect(off).toHaveAttribute('role', 'progressbar');
    expect(off).toHaveAttribute('aria-valuenow', '10');
  });

  it('should not need a value with scrollProgress, and still need one without it', () => {
    const withScroll: ProgressProps = { scrollProgress: true };
    const withValue: ProgressProps = { value: 1 };
    const busy: ProgressProps = { indeterminate: true };
    // @ts-expect-error: a plain Progress needs a value
    const missing: ProgressProps = {};
    expect([withScroll, withValue, busy, missing]).toHaveLength(4);
  });

  it('should drive the fill from a registered number on a scroll(root block) timeline', () => {
    expect(rulesCss).toMatch(/@property --vane-scroll-progress \{\s*syntax: '<number>';\s*inherits: false;\s*initial-value: 0;/);
    expect(rulesCss).toMatch(/@keyframes vane-scroll-progress \{\s*from \{ --vane-scroll-progress: 0; \}\s*to \{ --vane-scroll-progress: 1; \}/);
    const block = blockOf(rulesCss, '@supports (animation-timeline: scroll())');
    expect(block).toMatch(/\.vane-progress-scroll > \.vane-progress-fill \{[^}]*--progress: var\(--vane-scroll-progress\)/);
    expect(block).toContain('animation-timeline: scroll(root block)');
    expect(block).toContain('animation-name: vane-scroll-progress');
    expect(block).toContain('transition-property: none');
  });

  it('should hide the bar without scroll timelines', () => {
    const block = blockOf(rulesCss, '@supports not (animation-timeline: scroll())');
    expect(block).toMatch(/\.vane-progress-scroll \{\s*display: none;/);
  });
});

describe('scrollShadow on layout components', () => {
  const cases = [
    ['Section', Section, 'vane-section'],
    ['Container', Container, 'vane-container'],
    ['Row', Row, 'vane-row'],
    ['Col', Col, 'vane-col'],
    ['Stack', Stack, 'vane-stack'],
    ['Card', Card, 'vane-card'],
  ] as const;

  it.each(cases)('%s should mark the box and leak no prop', (_name, Component, base) => {
    const { container } = renderUi(<Component sticky scrollShadow>content</Component>);
    const el = container.querySelector(`.${base}`) as HTMLElement;
    expect(el).toHaveClass('vane-scroll-shadow', 'sticky');
    expect(el).not.toHaveAttribute('scrollShadow');
    expect(el).not.toHaveAttribute('scrollshadow');
  });

  it.each(cases)('%s should render as before without the prop', (_name, Component, base) => {
    const { container } = renderUi(<Component sticky>content</Component>);
    expect(container.querySelector(`.${base}`)).not.toHaveClass('vane-scroll-shadow');
  });

  it('should be settable through themeDefaults', () => {
    const { container } = render(
      <ThemeProvider themeDefaults={{ row: { scrollShadow: true } }}>
        <Row>themed</Row>
      </ThemeProvider>
    );
    expect(container.querySelector('.vane-row')).toHaveClass('vane-scroll-shadow');
  });

  it('should not be a Grid prop', () => {
    // @ts-expect-error: Grid has no shadow, so no scroll shadow either
    const gridProps: GridProps = { scrollShadow: true };
    expect(gridProps).toBeDefined();
  });

  it('should fade the shadow in over the first 32px of the page scroll', () => {
    const keyframes = blockOf(rulesCss, '@keyframes vane-scroll-shadow');
    // no from keyframe: at the top the box keeps its own box-shadow
    expect(keyframes).not.toContain('from');
    expect(keyframes).toContain('var(--scroll-shadow, var(--shadow-layout-md))');
    // the ring and own shadow parts stay
    for (const part of ['--tw-inset-shadow', '--tw-inset-ring-shadow', '--tw-ring-offset-shadow', '--tw-ring-shadow', '--tw-shadow,']) {
      expect(keyframes).toContain(`var(${part}`);
    }
    const rule = blockOf(rulesCss, '    .vane-scroll-shadow {');
    expect(rule).toContain('animation-name: vane-scroll-shadow');
    expect(rule).toContain('animation-timeline: scroll(root block)');
    expect(rule).toContain('animation-range: 0px 32px');
    // only behind @supports: the rule sits in the first such block after the keyframes
    const after = rulesCss.slice(rulesCss.indexOf('@keyframes vane-scroll-shadow'));
    expect(blockOf(after, '@supports (animation-timeline: scroll())')).toContain('.vane-scroll-shadow {');
  });
});

describe('scrollFade on scroll boxes', () => {
  const cases = [
    ['Col', Col, 'vane-col'],
    ['Stack', Stack, 'vane-stack'],
    ['Card', Card, 'vane-card'],
    ['ModalBody', ModalBody, 'vane-modal-body'],
  ] as const;

  it.each(cases)('%s should fade along the block axis and leak no prop', (_name, Component, base) => {
    const { container } = renderUi(<Component scrollFade overflowYAuto>content</Component>);
    const el = container.querySelector(`.${base}`) as HTMLElement;
    expect(el).toHaveClass('vane-scroll-fade');
    expect(el).not.toHaveClass('vane-scroll-fade-inline');
    expect(el).not.toHaveAttribute('scrollFade');
    expect(el).not.toHaveAttribute('scrollfade');
  });

  it.each(cases)('%s should render as before without the prop', (_name, Component, base) => {
    const { container } = renderUi(<Component>content</Component>);
    expect(container.querySelector(`.${base}`)).not.toHaveClass('vane-scroll-fade');
  });

  it('should fade a Row along the inline axis', () => {
    const { container } = renderUi(<Row scrollFade overflowXAuto>items</Row>);
    expect(container.querySelector('.vane-row')).toHaveClass('vane-scroll-fade', 'vane-scroll-fade-inline');
  });

  it('should follow the flex direction: a Row stacked into a column, a Card laid out as a row', () => {
    const { container } = renderUi(
      <>
        <Row column scrollFade>stacked</Row>
        <Card row scrollFade>side by side</Card>
      </>
    );
    expect(container.querySelector('.vane-row')).not.toHaveClass('vane-scroll-fade-inline');
    expect(container.querySelector('.vane-card')).toHaveClass('vane-scroll-fade-inline');
  });

  it('should put the class on the Popup, whose stylesheet masks the inner scroll box', () => {
    const anchor = document.createElement('button');
    document.body.appendChild(anchor);
    renderUi(
      <Popup open anchorRef={{ current: anchor }} onClose={() => undefined} aria-label="Filters" scrollFade>
        <span>content</span>
      </Popup>
    );
    const popup = document.querySelector('.vane-popup') as HTMLElement;
    expect(popup).toHaveClass('vane-scroll-fade');
    expect(popup).not.toHaveAttribute('scrollfade');
    expect(popup.querySelector(':scope > .vane-popup-scroll')).toBeInTheDocument();
    anchor.remove();
  });

  it('should fade Menu dropdowns by default, and not with scrollFade={false} in the theme', () => {
    const { getByRole, unmount } = renderUi(
      <Menu open trigger={<button>Actions</button>}><MenuItem>Edit</MenuItem></Menu>
    );
    expect(getByRole('menu', { hidden: true }).closest('.vane-popup')).toHaveClass('vane-scroll-fade');
    unmount();
    render(
      <ThemeProvider themeDefaults={{ menu: { popup: { scrollFade: false } } }}>
        <Menu open trigger={<button>Actions</button>}><MenuItem>Edit</MenuItem></Menu>
      </ThemeProvider>
    );
    expect(document.querySelector('.vane-popup')).not.toHaveClass('vane-scroll-fade');
  });

  it('should not be a Section prop', () => {
    // @ts-expect-error: a Section is a page band, not a scroll box
    const sectionProps: SectionProps = { scrollFade: true };
    expect(sectionProps).toBeDefined();
  });

  it('should drive two registered numbers on the box own scroll timeline', () => {
    for (const name of ['--vane-fade-start', '--vane-fade-end']) {
      expect(rulesCss).toMatch(new RegExp(`@property ${name} \\{\\s*syntax: '<number>';\\s*inherits: false;\\s*initial-value: 0;`));
    }
    expect(rulesCss).toMatch(/@keyframes vane-scroll-fade-start \{\s*from \{ --vane-fade-start: 0; \}\s*to \{ --vane-fade-start: 1; \}/);
    expect(rulesCss).toMatch(/@keyframes vane-scroll-fade-end \{\s*from \{ --vane-fade-end: 1; \}\s*to \{ --vane-fade-end: 0; \}/);
    const after = rulesCss.slice(rulesCss.indexOf('@keyframes vane-scroll-fade-end'));
    const block = blockOf(after, '@supports (animation-timeline: scroll())');
    expect(block).toContain('.vane-scroll-fade:not(.vane-popup),');
    expect(block).toContain('.vane-popup.vane-scroll-fade > .vane-popup-scroll {');
    expect(block).toContain('animation-timeline: scroll(self block)');
    expect(block).toContain('animation-range: 0px var(--scroll-fade-size, 1.5rem), calc(100% - var(--scroll-fade-size, 1.5rem)) 100%');
    expect(block).toMatch(/\.vane-scroll-fade-inline:not\(\.vane-popup\) \{[^}]*animation-timeline: scroll\(self inline\)/);
    expect(block).toContain('--vane-fade-direction: to var(--vane-end-side, right)');
  });

  it('should keep the border and what lies outside the box: a three-layer mask', () => {
    const after = rulesCss.slice(rulesCss.indexOf('@keyframes vane-scroll-fade-end'));
    const block = blockOf(after, '@supports (animation-timeline: scroll())');
    expect(block).toContain('#000 calc(var(--vane-fade-start) * var(--scroll-fade-size, 1.5rem))');
    expect(block).toContain('#000 calc(100% - var(--vane-fade-end) * var(--scroll-fade-size, 1.5rem))');
    expect(block).toContain('mask-clip: padding-box, padding-box, no-clip');
    expect(block).toContain('mask-repeat: no-repeat, no-repeat, repeat');
    expect(block).toContain('mask-composite: add, exclude, add');
  });
});
