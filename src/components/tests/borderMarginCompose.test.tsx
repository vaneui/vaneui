import { render } from '@testing-library/react';
import { Card, Row, ThemeProvider, Title, type ThemeProviderProps } from '../..';

const renderWithTheme = (ui: React.ReactElement) =>
  render(<ThemeProvider>{ui}</ThemeProvider>);

describe('Border & margin composability (Tier 3)', () => {
  it('composes marginT + marginB into both side classes', () => {
    const { container } = renderWithTheme(<Card marginT marginB>Content</Card>);
    const el = container.firstChild as HTMLElement;
    expect(el.className).toContain('mt-(--margin)');
    expect(el.className).toContain('mb-(--margin)');
  });

  it('composes borderT + borderL into both side classes', () => {
    const { container } = renderWithTheme(<Card borderT borderL>Content</Card>);
    const el = container.firstChild as HTMLElement;
    expect(el.className).toContain('border-t-[length:var(--bw)]');
    expect(el.className).toContain('border-l-[length:var(--bw)]');
  });

  it('lets noMargin reset win over a side margin toggle', () => {
    // noMargin + marginT together also trip the reset-vs-toggle conflict warning; silence it here
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const { container } = renderWithTheme(<Card noMargin marginT>Content</Card>);
    warn.mockRestore();
    const el = container.firstChild as HTMLElement;
    expect(el.className).toContain('m-0');
    expect(el.className).not.toContain('mt-(--margin)');
  });

  it('composes borderX + borderT into both classes', () => {
    const { container } = renderWithTheme(<Card borderX borderT>Content</Card>);
    const el = container.firstChild as HTMLElement;
    expect(el.className).toContain('border-x-[length:var(--bw)]');
    expect(el.className).toContain('border-t-[length:var(--bw)]');
  });
});

const BORDER = /^border(-[a-z])?(-\[length:var\(--bw\)\])?$|^border-0$/;
const MARGIN = /^m[a-z]?-(\(--margin\)|0)$/;
const classesOf = (ui: React.ReactElement, like: RegExp) => {
  const { container, unmount } = render(ui);
  const found = [...container.querySelector('.vane-card, .vane-title, .vane-row')!.classList].filter(c => like.test(c)).sort();
  unmount();
  return found;
};
/** The same sides given as props: what those of a provider have to add up to. */
const asProps = (ui: React.ReactElement, like: RegExp) => classesOf(<ThemeProvider>{ui}</ThemeProvider>, like);

describe('border and margin sides set through a ThemeProvider add up as they do as props', () => {
  const card = (...sides: string[]) => ({ card: { main: Object.fromEntries(sides.map(side => [side, true])) } }) as ThemeProviderProps['themeDefaults'];

  it.each([
    [['borderT', 'borderB']],
    [['borderB', 'borderT']],
    [['borderX', 'borderT']],
    [['borderT', 'borderB', 'borderStart']],
  ])('themeDefaults %j', (sides) => {
    const expected = asProps(<Card {...Object.fromEntries(sides.map(side => [side, true]))}>x</Card>, BORDER);
    expect(expected).toHaveLength(sides.length);
    expect(classesOf(<ThemeProvider themeDefaults={card(...sides)}><Card>x</Card></ThemeProvider>, BORDER)).toEqual(expected);
  });

  it.each([[['marginT', 'marginB']], [['marginB', 'marginT']]])('themeDefaults %j on a Title, whose own default is noMargin', (sides) => {
    const title = Object.fromEntries(sides.map(side => [side, true]));
    expect(classesOf(<ThemeProvider themeDefaults={{ title }}><Title>x</Title></ThemeProvider>, MARGIN)).toEqual(['mb-(--margin)', 'mt-(--margin)']);
  });

  it.each([
    ['written over the defaults', (defaults: object) => ({ ...defaults, borderT: true, borderB: true })],
    ['written over the defaults, B first', (defaults: object) => ({ ...defaults, borderB: true, borderT: true })],
  ])('themeOverride, %s', (_, sides) => {
    const el = (
      <ThemeProvider themeOverride={(t) => { t.card.main.defaults = sides(t.card.main.defaults); return t; }}><Card>x</Card></ThemeProvider>
    );
    expect(classesOf(el, BORDER)).toEqual(asProps(<Card borderT borderB>x</Card>, BORDER));
  });

  it('a nested provider that sets two sides gets both, in place of the side the outer one set', () => {
    const el = (
      <ThemeProvider themeDefaults={card('borderL')}>
        <ThemeProvider themeDefaults={card('borderT', 'borderB')}><Card>x</Card></ThemeProvider>
      </ThemeProvider>
    );
    expect(classesOf(el, BORDER)).toEqual(asProps(<Card borderT borderB>x</Card>, BORDER));
  });

  it('two sides of a provider pass a nested provider that sets something else', () => {
    const el = (
      <ThemeProvider themeDefaults={card('borderT', 'borderB')}>
        <ThemeProvider themeDefaults={card('lg')}><Card>x</Card></ThemeProvider>
      </ThemeProvider>
    );
    expect(classesOf(el, BORDER)).toEqual(asProps(<Card borderT borderB>x</Card>, BORDER));
  });

  it('a side still turns the whole border of a Card and the noBorder of a Row off', () => {
    expect(classesOf(<ThemeProvider themeDefaults={card('borderT')}><Card>x</Card></ThemeProvider>, BORDER)).toEqual(asProps(<Card borderT>x</Card>, BORDER));
    expect(classesOf(<ThemeProvider themeDefaults={{ row: { borderT: true, borderB: true } }}><Row>x</Row></ThemeProvider>, BORDER))
      .toEqual(asProps(<Row borderT borderB>x</Row>, BORDER));
  });

  it('noBorder as a prop still wins over two sides of the provider', () => {
    expect(classesOf(<ThemeProvider themeDefaults={card('borderT', 'borderB')}><Card noBorder>x</Card></ThemeProvider>, BORDER))
      .toEqual(asProps(<Card noBorder>x</Card>, BORDER));
  });

  it('a group that holds one value keeps one: the last size a provider names', () => {
    const { container } = render(<ThemeProvider themeDefaults={card('lg', 'xl')}><Card>x</Card></ThemeProvider>);
    expect(container.querySelector('.vane-card')).toHaveAttribute('data-size', 'xl');
  });
});

describe('the extraClasses of a border or margin side', () => {
  const EXTRA = {
    card: { main: { borderT: 'my-border-t', borderB: 'my-border-b', marginT: 'my-margin-t', marginB: 'my-margin-b' } },
    title: { marginT: 'my-margin-t', marginB: 'my-margin-b' },
  };
  const mine = (ui: React.ReactElement, themeDefaults?: ThemeProviderProps['themeDefaults']) =>
    classesOf(<ThemeProvider extraClasses={EXTRA} themeDefaults={themeDefaults}>{ui}</ThemeProvider>, /^my-/);

  it.each([
    ['one border side', <Card key="a" borderT>x</Card>, ['my-border-t']],
    ['two border sides', <Card key="b" borderT borderB>x</Card>, ['my-border-b', 'my-border-t']],
    ['a side with classes and one without', <Card key="c" borderT borderL>x</Card>, ['my-border-t']],
    ['two margin sides', <Card key="d" marginT marginB>x</Card>, ['my-margin-b', 'my-margin-t']],
    ['two margin sides of a Title', <Title key="e" marginT marginB>x</Title>, ['my-margin-b', 'my-margin-t']],
    ['two sides of each', <Card key="f" borderT borderB marginT marginB>x</Card>, ['my-border-b', 'my-border-t', 'my-margin-b', 'my-margin-t']],
    ['no side', <Card key="g" noBorder>x</Card>, []],
  ])('are there with %s', (_, ui, expected) => {
    expect(mine(ui)).toEqual(expected);
  });

  it('are there for the sides that a provider sets', () => {
    expect(mine(<Card>x</Card>, { card: { main: { borderT: true, borderB: true } } })).toEqual(['my-border-b', 'my-border-t']);
  });
});
