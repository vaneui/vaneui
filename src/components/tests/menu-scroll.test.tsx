import '@testing-library/jest-dom';
import fs from 'fs';
import path from 'path';
import { useRef } from 'react';
import { render, fireEvent, act } from '@testing-library/react';

import { Menu, MenuItem, Popup, Button, ThemeProvider, defaultTheme } from '../../index';

// A menu with more items than fit beside its trigger scrolls inside itself. On the CSS anchor
// positioning path the popup lists capped @position-try options after its flips, and rules.css makes
// each one as tall as the room on its side of the trigger. jsdom has no CSS.supports, so the path is
// switched on for this whole file (the check is made once and remembered); jsdom has no layout
// either, so only the lists are checked here and the scrolling itself in the browser tests.

const originalCSS = (globalThis as { CSS?: unknown }).CSS;
(globalThis as { CSS?: unknown }).CSS = { supports: () => true };
afterAll(() => {
  (globalThis as { CSS?: unknown }).CSS = originalCSS;
});

const wrap = (ui: React.ReactElement) => <ThemeProvider theme={defaultTheme}>{ui}</ThemeProvider>;

const getMenu = () => document.body.querySelector('[role="menu"]') as HTMLElement;
const fallbacksOf = (el: HTMLElement) => el.style.getPropertyValue('position-try-fallbacks');
const capsOf = (el: HTMLElement) => fallbacksOf(el).split(', ').filter(option => option.startsWith('--'));

describe('Menu scrolling: the room a long menu may take', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  const renderMenu = (props: Record<string, unknown> = {}) =>
    render(wrap(
      <Menu defaultOpen trigger={<Button data-testid="trigger">Actions</Button>} {...props}>
        <MenuItem>Edit</MenuItem>
        <MenuItem>Delete</MenuItem>
      </Menu>
    ));

  it('should try the capped options only after the plain flips', () => {
    renderMenu();
    expect(fallbacksOf(getMenu())).toBe(
      'flip-block, flip-inline, flip-block flip-inline, --vane-popup-cap-y, --vane-popup-cap-y flip-inline'
    );
  });

  // a menu in a corner of the screen (the last row of a table) has room only above and to the other side
  it('should try the other side and the other edge together before capping', () => {
    renderMenu();
    const options = fallbacksOf(getMenu()).split(', ');
    expect(options.indexOf('flip-block flip-inline')).toBeGreaterThan(options.indexOf('flip-inline'));
    expect(options.indexOf('flip-block flip-inline')).toBeLessThan(options.findIndex(option => option.startsWith('--')));
  });

  // Chrome tries the first five options and never gets to the rest
  it('should list no more than five options for an edge-aligned popup', () => {
    const placements = ['placeBottomStart', 'placeBottomEnd', 'placeTopStart', 'placeTopEnd',
      'placeRightStart', 'placeRightEnd', 'placeLeftStart', 'placeLeftEnd'];
    for (const placement of placements) {
      const { unmount } = renderMenu({ [placement]: true });
      expect(fallbacksOf(getMenu()).split(', ')).toHaveLength(5);
      unmount();
    }
  });

  it('should cap a menu over or under its trigger by the roomier side, its own edge first', () => {
    const { unmount } = renderMenu({ placeTopStart: true });
    expect(capsOf(getMenu())).toEqual(['--vane-popup-cap-y', '--vane-popup-cap-y flip-inline']);
    unmount();

    // aligned to the trigger's end edge: the option's area is flipped to that edge first
    renderMenu({ placeBottomEnd: true });
    expect(capsOf(getMenu())).toEqual(['--vane-popup-cap-y flip-inline', '--vane-popup-cap-y']);
  });

  it('should cap a menu placed beside its trigger by the roomier side, its own side first', () => {
    const { unmount } = renderMenu({ placeRightStart: true });
    expect(capsOf(getMenu())).toEqual(['--vane-popup-cap-x', '--vane-popup-cap-x flip-inline']);
    unmount();

    renderMenu({ placeLeftEnd: true });
    expect(capsOf(getMenu())).toEqual(['--vane-popup-cap-x flip-inline', '--vane-popup-cap-x']);
  });

  it('should give a popup centred beside its anchor no capped option', () => {
    renderMenu({ placeRight: true });
    expect(fallbacksOf(getMenu())).toBe('flip-block, flip-inline');
  });

  it('should take the gap to the trigger, offset prop included, off the room', () => {
    const { unmount } = renderMenu();
    expect(getMenu().style.getPropertyValue('--popup-gap')).toBe('4px');
    unmount();

    renderMenu({ offset: 12 });
    expect(getMenu().style.getPropertyValue('--popup-gap')).toBe('12px');
  });

  it('should cap any Popup the same way, not only a menu', () => {
    function Harness() {
      const anchorRef = useRef<HTMLButtonElement>(null);
      return (
        <>
          <button ref={anchorRef}>Anchor</button>
          <Popup open anchorRef={anchorRef} aria-label="Panel" data-testid="panel">Content</Popup>
        </>
      );
    }
    render(wrap(<Harness />));
    const panel = document.body.querySelector('[data-testid="panel"]') as HTMLElement;
    // a centred popup under its anchor: edge-aligned areas first, then the capped options
    expect(fallbacksOf(panel)).toBe(
      'flip-block, bottom span-right, bottom span-left, top span-right, top span-left, '
      + '--vane-popup-cap-below, --vane-popup-cap-below flip-block'
    );
  });

  it('should keep the options across a re-render with a consumer style', () => {
    const ui = (label: string) => wrap(
      <Menu defaultOpen trigger={<Button data-testid="trigger">Actions</Button>} style={{ color: 'red' }}>
        <MenuItem>{label}</MenuItem>
      </Menu>
    );
    const { rerender } = render(ui('Edit'));
    rerender(ui('Rename'));
    expect(capsOf(getMenu())).toHaveLength(2);
    expect(getMenu().style.color).toBe('red');
  });

  it('should focus a hovered item without scrolling the menu to it', () => {
    renderMenu();
    const item = document.body.querySelectorAll<HTMLElement>('[role="menuitem"]')[1];
    const focus = jest.spyOn(item, 'focus');

    fireEvent.mouseEnter(item);

    expect(focus).toHaveBeenCalledWith({ preventScroll: true });
    expect(item).toHaveFocus();
  });
});

// A scroll box must hold something the Tab key can reach. Menu items are focused by the arrow keys,
// so the item focused last is made the menu's one tab stop.
describe('Menu scrolling: one tab stop among the items', () => {
  // a submenu is portaled out of its parent, so a menu element holds its own items only
  const items = (menu: Element) => Array.from(menu.querySelectorAll<HTMLElement>('[data-menu-item]'));
  const tabIndexes = (menu: Element) => items(menu).map((item) => item.getAttribute('tabindex'));

  const renderMenu = (extra?: React.ReactNode) =>
    render(wrap(
      <Menu defaultOpen trigger={<Button data-testid="trigger">Actions</Button>} data-testid="root-menu">
        <MenuItem>Edit</MenuItem>
        <MenuItem>Duplicate</MenuItem>
        <MenuItem disabled>Archive</MenuItem>
        <MenuItem>Delete</MenuItem>
        {extra}
      </Menu>
    ));

  it('should leave every item out of the tab order until one is focused', () => {
    renderMenu();
    expect(tabIndexes(getMenu())).toEqual(['-1', '-1', '-1', '-1']);
  });

  it('should make the focused item the tab stop', () => {
    renderMenu();
    const menu = getMenu();
    act(() => items(menu)[0].focus());
    expect(tabIndexes(menu)).toEqual(['0', '-1', '-1', '-1']);
  });

  it('should move the tab stop with the arrow keys', () => {
    renderMenu();
    const menu = getMenu();
    act(() => items(menu)[0].focus());

    fireEvent.keyDown(items(menu)[0], { key: 'ArrowDown' });
    expect(items(menu)[1]).toHaveFocus();
    expect(tabIndexes(menu)).toEqual(['-1', '0', '-1', '-1']);

    // the disabled item is skipped and never becomes the tab stop
    fireEvent.keyDown(items(menu)[1], { key: 'ArrowDown' });
    expect(items(menu)[3]).toHaveFocus();
    expect(tabIndexes(menu)).toEqual(['-1', '-1', '-1', '0']);
  });

  it('should move the tab stop to an item the pointer enters', () => {
    renderMenu();
    const menu = getMenu();
    act(() => items(menu)[0].focus());

    fireEvent.mouseEnter(items(menu)[3]);
    expect(tabIndexes(menu)).toEqual(['-1', '-1', '-1', '0']);
  });

  it('should keep the tab stop on the item that had focus when focus leaves the menu', () => {
    const { getByTestId } = renderMenu();
    const menu = getMenu();
    act(() => items(menu)[1].focus());
    act(() => getByTestId('trigger').focus());
    expect(tabIndexes(menu)).toEqual(['-1', '0', '-1', '-1']);
  });

  it('should still call an onFocus handler passed to the item', () => {
    const onFocus = jest.fn();
    render(wrap(
      <Menu defaultOpen trigger={<Button>Actions</Button>}>
        <MenuItem onFocus={onFocus}>Edit</MenuItem>
      </Menu>
    ));
    act(() => items(getMenu())[0].focus());
    expect(onFocus).toHaveBeenCalledTimes(1);
  });

  it('should count a submenu trigger as an item of the parent menu', () => {
    renderMenu(
      <Menu defaultOpen trigger={<MenuItem>More</MenuItem>} data-testid="sub-menu">
        <MenuItem>Rename</MenuItem>
        <MenuItem>Move</MenuItem>
      </Menu>
    );
    const root = document.body.querySelector('[data-testid="root-menu"]') as HTMLElement;
    const sub = document.body.querySelector('[data-testid="sub-menu"]') as HTMLElement;
    expect(items(root)).toHaveLength(5);

    // from a plain item to the submenu trigger: one tab stop in the parent, and it moved
    act(() => items(root)[0].focus());
    act(() => items(root)[4].focus());
    expect(tabIndexes(root)).toEqual(['-1', '-1', '-1', '-1', '0']);

    // into the submenu: each menu keeps its own tab stop
    act(() => items(sub)[1].focus());
    expect(tabIndexes(sub)).toEqual(['-1', '0']);
    expect(tabIndexes(root)).toEqual(['-1', '-1', '-1', '-1', '0']);
  });

  it('should keep the tab stop when the menu re-renders', () => {
    const ui = (label: string) => wrap(
      <Menu defaultOpen trigger={<Button>Actions</Button>}>
        <MenuItem>{label}</MenuItem>
        <MenuItem>Delete</MenuItem>
      </Menu>
    );
    const { rerender } = render(ui('Edit'));
    act(() => items(getMenu())[1].focus());

    rerender(ui('Rename'));
    expect(tabIndexes(getMenu())).toEqual(['-1', '0']);
  });
});

describe('Menu scrolling: the stylesheet', () => {
  const rulesCss = fs.readFileSync(path.resolve(__dirname, '../css/rules.css'), 'utf-8');
  const menuScrollRule = rulesCss.match(/\.vane-popup\[data-menu-dropdown\] > \.vane-popup-scroll \{([^}]*)\}/)?.[1] ?? '';
  const positionTry = (name: string) => rulesCss.match(new RegExp(`@position-try ${name} \\{([^}]*)\\}`))?.[1] ?? '';

  it('should let the menu scroll box shrink with the popup instead of capping it itself', () => {
    expect(menuScrollRule).toContain('max-height: none');
    expect(rulesCss).not.toContain('--popup-scroll-max-height');
  });

  it('should make each capped option as tall as the room on its side, less the gap', () => {
    for (const name of ['--vane-popup-cap-below', '--vane-popup-cap-above']) {
      // height, not max-height: Chrome 148 ignores a max-height from an option on an auto-height box
      expect(positionTry(name)).toMatch(/(^|[^-])height: calc\(100% - var\(--popup-gap, 0px\)\)/);
    }
    // the edge-aligned options are as tall as the room on the roomier side, by an explicit height:
    // WebKit does not stretch an anchored box between its insets, and kept a long menu as tall as its items
    expect(positionTry('--vane-popup-cap-y')).toMatch(
      /(^|[^-])height: calc\(max\(100%, 100dvh - 100% - anchor-size\(height\)\) - var\(--popup-gap, 0px\)\);/);
    expect(positionTry('--vane-popup-cap-x')).toMatch(/(^|[^-])height: max\(100%, 100dvh - 100% \+ anchor-size\(height\)\);/);
    expect(positionTry('--vane-popup-cap-y')).toContain('position-area: bottom span-right');
    expect(positionTry('--vane-popup-cap-x')).toContain('position-area: right span-bottom');
  });

  it('should take all the room from a capped option when the other side has more', () => {
    expect(positionTry('--vane-popup-cap-below')).toContain('top: clamp(0px, calc((anchor(top) + 100vh - 200%) * 1000), 100%)');
    expect(positionTry('--vane-popup-cap-above')).toContain('bottom: clamp(0px, calc((anchor(bottom) + 100vh - 200%) * 1000), 100%)');
  });

  it('should move an edge-aligned capped option to the roomier side only', () => {
    // under the anchor when there is more room below, over it (up to the top of the screen) when there
    // is more above
    expect(positionTry('--vane-popup-cap-y')).toContain(
      'top: clamp(calc(100% - 100dvh), calc((100% * 2 + anchor-size(height) - 100dvh) * 1000), var(--popup-gap, 0px))');
    // hanging down from the anchor's top edge, or standing on its bottom edge
    expect(positionTry('--vane-popup-cap-x')).toContain(
      'top: clamp(calc(100% - 100dvh), calc((100% * 2 - anchor-size(height) - 100dvh) * 1000), 0px)');
    for (const name of ['--vane-popup-cap-y', '--vane-popup-cap-x']) {
      expect(positionTry(name)).toContain('bottom: auto');
      // WebKit resolves anchor() in an option's insets to 0
      expect(positionTry(name)).not.toMatch(/(^|[^-])anchor\(/);
    }
  });

  // shrinking into a narrow room right of the trigger would wrap the items; the other edge has room
  it('should keep a popup of its own width at the width of its content, up to half the screen', () => {
    expect(rulesCss).toContain('@supports (anchor-name: --a) and (min-width: calc-size(max-content, size))');
    expect(rulesCss).toContain(
      '.vane-popup.w-fit:not([data-tooltip]):not([data-own-width]) > .vane-popup-scroll { min-width: calc-size(max-content, min(size, 50vw - 1rem)); }');
    // without calc-size(), at least the size's minimum width, so a sliver still sends it to the other side
    expect(rulesCss).toContain(
      '.vane-popup.w-fit:not([data-tooltip]):not([data-own-width]) > .vane-popup-scroll { min-width: min(var(--popup-min-w), 50vw - 1rem); }');
    // a popup given its own width (matchWidth, a width or max-width) is never pushed past it
    for (const rule of rulesCss.match(/[^{}]*\.vane-popup-scroll\s*\{[^}]*min-width[^}]*\}/g) ?? []) {
      if (rule.includes('.w-fit')) expect(rule).toContain(':not([data-own-width])');
    }
  });

  it('should scroll the menu vertically instead of letting items spill', () => {
    expect(menuScrollRule).toContain('overflow-y: auto');
    expect(menuScrollRule).not.toContain('overflow: visible');
  });

  it('should keep room for the focus outline without moving the items', () => {
    expect(menuScrollRule).toContain('padding: 4px');
    expect(menuScrollRule).toContain('margin: -4px');
  });
});
