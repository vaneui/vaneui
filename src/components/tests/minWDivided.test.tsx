import '@testing-library/jest-dom';
import { type ReactElement } from 'react';
import { render } from '@testing-library/react';

import { Card, Row, Col, Stack, Grid2, Section, Container, ThemeProvider, defaultTheme } from '../../index';
import { ComponentKeys } from '../ui/props/keys';
import { COL_CATEGORIES } from '../ui/col/ColCategories';
import { ROW_CATEGORIES, STACK_CATEGORIES, GRID_CATEGORIES } from '../ui/props/categoryBuilders';

const renderEl = (ui: ReactElement) =>
  render(<ThemeProvider theme={defaultTheme}>{ui}</ThemeProvider>).container.firstElementChild as HTMLElement;

const items = (
  <>
    <div>A</div>
    <div>B</div>
    <div>C</div>
  </>
);

describe('minW0', () => {
  it('is a category of its own with one value', () => {
    expect(ComponentKeys.minW).toEqual(['minW0']);
  });

  it.each([
    ['Row', <Row key="r" minW0>{items}</Row>],
    ['Col', <Col key="c" minW0>{items}</Col>],
    ['Stack', <Stack key="s" minW0>{items}</Stack>],
    ['Card', <Card key="k" minW0>{items}</Card>],
    ['Grid2', <Grid2 key="g" minW0>{items}</Grid2>],
    ['Section', <Section key="x" minW0>{items}</Section>],
    ['Container', <Container key="o" minW0>{items}</Container>],
  ])('%s emits min-w-0 and does not leak the prop', (_name, ui) => {
    const el = renderEl(ui);
    expect(el).toHaveClass('min-w-0');
    expect(el).not.toHaveAttribute('minW0');
  });

  it('adds no min-width class without the prop', () => {
    expect(renderEl(<Row>{items}</Row>).className).not.toContain('min-w-');
    expect(renderEl(<Card>{items}</Card>).className).not.toContain('min-w-');
  });
});

describe('divided on Row, Col and Stack', () => {
  const colorClass = '[--divided-color:var(--divider-color)]';

  it('is on Row, Col, Stack and Grid', () => {
    for (const categories of [ROW_CATEGORIES, COL_CATEGORIES, STACK_CATEGORIES, GRID_CATEGORIES]) {
      expect(categories).toContain('divided');
    }
  });

  it.each([
    ['Col', <Col key="c" divided>{items}</Col>],
    ['Stack', <Stack key="s" divided>{items}</Stack>],
  ])('%s draws a top line on every child after the first, instead of the gap', (_name, ui) => {
    const el = renderEl(ui);
    expect(el).toHaveClass(colorClass, '*:not-first:border-t', '*:not-first:border-t-(--divided-color)');
    expect(el.className).not.toMatch(/(^|\s)gap-/);
    expect(el.className).not.toContain('border-s');
    expect(el).not.toHaveAttribute('divided');
  });

  it('Row draws an inline-start line on every child after the first, instead of the gap', () => {
    const el = renderEl(<Row divided>{items}</Row>);
    expect(el).toHaveClass(colorClass, '*:not-first:border-s', '*:not-first:border-s-(--divided-color)');
    expect(el.className).not.toMatch(/(^|\s)gap-/);
    expect(el.className).not.toContain('border-t');
    expect(el).not.toHaveAttribute('divided');
  });

  it('draws on the far side of each child in a reversed row or column', () => {
    expect(renderEl(<Row divided rowReverse>{items}</Row>)).toHaveClass('*:not-first:border-e');
    expect(renderEl(<Col divided columnReverse>{items}</Col>)).toHaveClass('*:not-first:border-b');
  });

  it.each([
    ['mobileStack', 'mobile'],
    ['tabletStack', 'tablet'],
    ['desktopStack', 'desktop'],
  ] as const)('a Row with %s draws start lines from that width up and top lines below it', (stack, bp) => {
    const el = renderEl(<Row divided {...{ [stack]: true }}>{items}</Row>);
    expect(el).toHaveClass(
      `${bp}:*:not-first:border-s`,
      `${bp}:*:not-first:border-s-(--divided-color)`,
      `max-${bp}:*:not-first:border-t`,
      `max-${bp}:*:not-first:border-t-(--divided-color)`,
    );
    expect(el).not.toHaveClass('*:not-first:border-s');
  });

  it('keeps the gap and adds no line classes without the prop', () => {
    const el = renderEl(<Col>{items}</Col>);
    expect(el).toHaveClass('gap-(--gap)');
    expect(el.className).not.toContain('not-first');
  });

  it('takes divided from the theme defaults', () => {
    const { container } = render(
      <ThemeProvider themeDefaults={{ col: { divided: true } }}>
        <Col>{items}</Col>
      </ThemeProvider>
    );
    expect(container.firstElementChild).toHaveClass('*:not-first:border-t');
  });
});
