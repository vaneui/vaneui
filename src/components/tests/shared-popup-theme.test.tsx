import '@testing-library/jest-dom';
import React, { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import {
  Badge, Button, Divider, Menu, MenuItem, MenuLabel, Text, ThemeProvider, Tooltip, defaultTheme, useTheme, type ThemeProps, type ThemeProviderProps,
} from '../../index';

// What a Tooltip's or Menu's copy of the theme holds is in themeProvider-structural-sharing.test.tsx.

let seen: Record<string, ThemeProps | null> = {};
beforeEach(() => { seen = {}; });

/** How many theme objects these parts of the page got; `null` (no provider) is the default theme. */
const themesOf = (...ids: string[]) => new Set(ids.map(id => seen[id] ?? defaultTheme)).size;

function Probe({ id }: { id: string }) {
  seen[id] = useTheme();
  return <span data-testid={id} />;
}

const Tip = ({ id, children, ...props }: { id: string; children?: React.ReactNode; [prop: string]: unknown }) => (
  <Tooltip open content={<><Probe id={id} />{children}</>} popupProps={{ noAnimation: true }} {...props}><Button>Save</Button></Tooltip>
);
const List = ({ id, children, ...props }: { id: string; children?: React.ReactNode; [prop: string]: unknown }) => (
  <Menu open onOpenChange={() => undefined} noAnimation trigger={<Button>Actions</Button>} data-testid={`menu-${id}`} {...props}>
    <Probe id={id} />{children}
  </Menu>
);

const PROVIDERS: [string, Omit<ThemeProviderProps, 'children'> | null][] = [
  ['without a provider', null],
  ['under a provider that changes nothing', {}],
  ['under a provider with its own popup, tooltip and menu', {
    themeDefaults: { popup: { lg: true }, tooltip: { danger: true }, menu: { popup: { xl: true }, item: { lg: true } } },
    extraClasses: { popup: { filled: 'app-popup' } },
  }],
];
const under = (props: Omit<ThemeProviderProps, 'children'> | null, page: React.ReactNode) =>
  render(props ? <ThemeProvider {...props}>{page}</ThemeProvider> : <>{page}</>);

describe.each(PROVIDERS)('%s', (_name, provider) => {
  it('the open Tooltips share one theme object', () => {
    under(provider, <><Tip id="a" /><Tip id="b" lg placeBottom /><div><Tip id="c" danger /></div></>);
    expect(themesOf('a', 'b', 'c')).toBe(1);
  });

  it('so do the open Menus without a size, and those of one size', () => {
    under(provider, <><List id="a" /><List id="b" placeTop /><List id="lg-1" lg /><List id="lg-2" lg danger /><List id="xs" xs /></>);
    expect([themesOf('a', 'b'), themesOf('lg-1', 'lg-2'), themesOf('a', 'lg-1', 'xs')]).toEqual([1, 1, 3]);
  });

  it('a Tooltip and a Menu each have their own, and neither is the one around them', () => {
    under(provider, <><Probe id="page" /><Tip id="tooltip" /><List id="menu" /></>);
    expect(themesOf('page', 'tooltip', 'menu')).toBe(3);
    const parent = seen.page ?? defaultTheme;
    expect(seen.tooltip!.popup.defaults).toEqual({ ...parent.popup.defaults, ...seen.tooltip!.popup.defaults });
    expect(seen.tooltip!.popup.extraClasses).toEqual(parent.popup.extraClasses);
    expect(seen.menu!.popup.defaults).not.toEqual(seen.tooltip!.popup.defaults);
    expect(seen.menu!.badge === parent.badge).toBe(true);
  });
});

describe('the shared theme is the right one', () => {
  const popupOf = (id: string) => screen.getByTestId(id).closest('.vane-popup')!;

  it('for each of two providers, also with equal content', () => {
    render(
      <>
        <ThemeProvider themeDefaults={{ tooltip: { danger: true } }}><Tip id="danger" /></ThemeProvider>
        <ThemeProvider themeDefaults={{ tooltip: { success: true } }}><Tip id="success" /></ThemeProvider>
        <ThemeProvider themeDefaults={{ badge: { danger: true } }}><Tip id="badge"><Badge>New</Badge></Tip></ThemeProvider>
        <Tip id="plain"><Badge>New</Badge></Tip>
      </>
    );
    expect(themesOf('danger', 'success', 'badge', 'plain')).toBe(4);
    expect(popupOf('danger')).toHaveAttribute('data-appearance', 'danger');
    expect(popupOf('success')).toHaveAttribute('data-appearance', 'success');
    expect(popupOf('badge').querySelector('.vane-badge')).toHaveAttribute('data-appearance', 'danger');
    expect(popupOf('plain').querySelector('.vane-badge')).toHaveAttribute('data-appearance', 'secondary');
    expect(popupOf('plain')).toHaveAttribute('data-appearance', 'primary');
  });

  it('for the size of each Menu, on its items, labels and dividers', () => {
    render(
      <ThemeProvider themeDefaults={{ menu: { item: { xl: true } } }}>
        {['none', 'xs', 'sm', 'lg'].map(size => (
          <List key={size} id={size} {...(size === 'none' ? {} : { [size]: true })}><MenuLabel>Label</MenuLabel><MenuItem>Edit</MenuItem><Divider /></List>
        ))}
      </ThemeProvider>
    );
    const sizes = (id: string) => ['.vane-menu-item', '.vane-menu-label'].map(part => popupOf(id).querySelector(part)!.getAttribute('data-size'));
    expect(sizes('none')).toEqual(['xl', 'sm']);
    expect(sizes('xs')).toEqual(['xs', 'xs']);
    expect(sizes('sm')).toEqual(['sm', 'sm']);
    expect(sizes('lg')).toEqual(['lg', 'lg']);
  });

  it('after the provider changed: at once, for every open one, and shared again', () => {
    const page = (appearance: 'danger' | 'success') => (
      <ThemeProvider themeDefaults={{ tooltip: { [appearance]: true }, menu: { popup: { [appearance]: true } } }}>
        <Tip id="a" /><Tip id="b" /><List id="c" /><List id="d" />
      </ThemeProvider>
    );
    const { rerender } = render(page('danger'));
    const before = { ...seen };
    rerender(page('success'));
    for (const id of ['a', 'b', 'c', 'd']) expect(popupOf(id)).toHaveAttribute('data-appearance', 'success');
    expect([before.a === seen.a, before.c === seen.c]).toEqual([false, false]);
    expect([themesOf('a', 'b'), themesOf('c', 'd')]).toEqual([1, 1]);
    rerender(page('danger'));
    for (const id of ['a', 'b', 'c', 'd']) expect(popupOf(id)).toHaveAttribute('data-appearance', 'danger');
  });

  it('for a Menu that changes its size while it is open', () => {
    function Resizing() {
      const [large, setLarge] = useState(false);
      return <><button onClick={() => setLarge(on => !on)}>resize</button><List id="it" lg={large}><MenuItem>Edit</MenuItem></List><List id="other" /></>;
    }
    render(<Resizing />);
    const itemSize = () => popupOf('it').querySelector('.vane-menu-item')!.getAttribute('data-size');
    expect(itemSize()).toBe('sm');
    fireEvent.click(screen.getByText('resize'));
    expect(itemSize()).toBe('lg');
    expect(themesOf('it', 'other')).toBe(2);
    fireEvent.click(screen.getByText('resize'));
    expect(itemSize()).toBe('sm');
    expect(themesOf('it', 'other')).toBe(1);
  });

  it('inside another floating part: a Tooltip in a Menu keeps the Menu around it', () => {
    render(
      <>
        <List id="menu" lg><Tip id="in-menu"><Divider data-testid="divider" /><Badge>New</Badge></Tip></List>
        <Tip id="on-page" />
      </>
    );
    expect(themesOf('in-menu', 'on-page', 'menu')).toBe(3);
    expect(seen['in-menu']!.divider === seen.menu!.divider).toBe(true);
    expect(seen['in-menu']!.popup.defaults).not.toEqual(seen.menu!.popup.defaults);
    expect(seen['on-page']!.divider === defaultTheme.divider).toBe(true);
  });

  it('the element beside a Tooltip keeps the theme of the page', () => {
    render(<ThemeProvider themeDefaults={{ badge: { danger: true } }}><Probe id="page" /><Tip id="tip" /><Badge data-testid="after">New</Badge></ThemeProvider>);
    expect(seen.page!.popup === defaultTheme.popup).toBe(true);
    expect(screen.getByTestId('after')).toHaveAttribute('data-appearance', 'danger');
  });
});

describe('a themeOverride in one of them', () => {
  const mark = (theme: ThemeProps) => {
    theme.badge.base += ' app-marked';
    theme.badge.defaults = { ...theme.badge.defaults, danger: true };
    (theme.badge.extraClasses as Record<string, string>).pill = 'app-extra';
    (theme.popup.defaults as Record<string, boolean>).success = true;
    return theme;
  };
  const Marked = () => <ThemeProvider themeOverride={mark}><Badge data-testid="marked">New</Badge></ThemeProvider>;

  it.each([['Tooltip', Tip], ['Menu', List]] as const)('%s: does not reach its neighbours, nor one opened later', (_name, Part) => {
    const page = (later: boolean) => (
      <>
        <Part id="before"><Badge data-testid="before-badge">New</Badge></Part>
        <Part id="with"><Marked /></Part>
        <Part id="after"><Badge data-testid="after-badge">New</Badge></Part>
        {later && <Part id="later"><Badge data-testid="later-badge">New</Badge></Part>}
      </>
    );
    const { rerender } = render(page(false));
    rerender(page(true));
    expect(screen.getByTestId('marked')).toHaveClass('app-marked', 'app-extra');
    expect(screen.getByTestId('marked')).toHaveAttribute('data-appearance', 'danger');
    for (const id of ['before', 'after', 'later']) {
      expect(screen.getByTestId(`${id}-badge`)).not.toHaveClass('app-marked');
      expect(screen.getByTestId(`${id}-badge`)).not.toHaveClass('app-extra');
      expect(screen.getByTestId(`${id}-badge`)).toHaveAttribute('data-appearance', 'secondary');
      expect(screen.getByTestId(id).closest('.vane-popup')).not.toHaveAttribute('data-appearance', 'success');
    }
    expect(defaultTheme.badge.base).not.toContain('app-marked');
  });

  it('around them, with a new function on each render, is taken each time', () => {
    const page = (appearance: 'danger' | 'success') => (
      <ThemeProvider themeOverride={theme => { theme.tooltip.defaults = { ...theme.tooltip.defaults, [appearance]: true }; return theme; }}>
        <Tip id="a" /><Tip id="b"><Text>Hint</Text></Tip>
      </ThemeProvider>
    );
    const { rerender } = render(page('danger'));
    expect(themesOf('a', 'b')).toBe(1);
    rerender(page('success'));
    expect(themesOf('a', 'b')).toBe(1);
    for (const id of ['a', 'b']) expect(screen.getByTestId(id).closest('.vane-popup')).toHaveAttribute('data-appearance', 'success');
  });
});
