import '@testing-library/jest-dom';
import { useRef, useState } from 'react';
import { render, act, fireEvent } from '@testing-library/react';
import {
  Popup, PopupTrigger, Menu, MenuItem, Tooltip, Button, Text, Checkbox, Accordion, AccordionItem,
  ThemeProvider, defaultTheme,
} from '../../index';

/*
 * State over time: what a component shows after the page around it changed while it was open or
 * after a click. Each case starts from a state, changes one thing a real app changes (an element
 * remounted by a new key, a list item removed, a controlled prop the browser changed on click), and
 * checks what the user sees next.
 */

/** The anchor names popups put on an element, without the stylesheet's own `var(...)` entry. */
const anchorNames = (el: HTMLElement) =>
  el.style.getPropertyValue('anchor-name').replace(/var\([^)]*\)/g, '')
    .split(',').map(s => s.trim()).filter(Boolean);
const positionAnchorOf = (el: HTMLElement) => el.style.getPropertyValue('position-anchor');
const nextFrame = () => act(async () => { await new Promise(r => setTimeout(r, 50)); });

describe('an anchor element replaced while its popup is open', () => {
  const originalCSS = (globalThis as { CSS?: unknown }).CSS;
  beforeAll(() => { (globalThis as { CSS?: unknown }).CSS = { supports: () => true }; });
  afterAll(() => { (globalThis as { CSS?: unknown }).CSS = originalCSS; });

  function Standalone({ k, open = true, hideWhenDetached }: { k: number; open?: boolean; hideWhenDetached?: boolean }) {
    const anchorRef = useRef<HTMLButtonElement>(null);
    return (
      <ThemeProvider theme={defaultTheme}>
        <button key={k} ref={anchorRef} data-testid="anchor">Anchor</button>
        <Popup open={open} anchorRef={anchorRef} hideWhenDetached={hideWhenDetached} noAnimation aria-label="P" data-testid="popup">
          One
        </Popup>
      </ThemeProvider>
    );
  }

  it('a Popup takes its anchor name to the new element', () => {
    const { getByTestId, rerender } = render(<Standalone k={0} />);
    const old = getByTestId('anchor');
    expect(anchorNames(old)).toEqual([positionAnchorOf(getByTestId('popup'))]);
    rerender(<Standalone k={1} />);
    const fresh = getByTestId('anchor');
    expect(fresh).not.toBe(old);
    expect(anchorNames(fresh)).toEqual([positionAnchorOf(getByTestId('popup'))]);
    expect(anchorNames(old)).toEqual([]);
  });

  it('a closed Popup takes its name off the new element too', () => {
    const { getByTestId, rerender } = render(<Standalone k={0} />);
    rerender(<Standalone k={1} />);
    rerender(<Standalone k={1} open={false} />);
    expect(anchorNames(getByTestId('anchor'))).toEqual([]);
  });

  it('PopupTrigger, Menu and Tooltip follow a trigger remounted by a new key', async () => {
    const All = ({ k }: { k: number }) => (
      <ThemeProvider theme={defaultTheme}>
        <PopupTrigger defaultOpen popup={<Text>P</Text>} popupProps={{ 'data-testid': 'pt-popup' } as object}>
          <Button key={k} data-testid="pt">PT</Button>
        </PopupTrigger>
        <Menu defaultOpen data-testid="menu-popup" trigger={<Button key={k} data-testid="menu">Menu</Button>}>
          <MenuItem>Item</MenuItem>
        </Menu>
        <Tooltip open content="Tip" popupProps={{ 'data-testid': 'tip-popup' } as object}>
          <Button key={k} data-testid="tip">Tip</Button>
        </Tooltip>
      </ThemeProvider>
    );
    const { getByTestId, rerender } = render(<All k={0} />);
    await nextFrame();
    const oldTrigger = getByTestId('menu');
    rerender(<All k={1} />);
    await nextFrame();
    expect(getByTestId('menu')).not.toBe(oldTrigger);
    for (const [trigger, popup] of [['pt', 'pt-popup'], ['menu', 'menu-popup'], ['tip', 'tip-popup']]) {
      expect(anchorNames(getByTestId(trigger))).toContain(positionAnchorOf(getByTestId(popup)));
    }
  });

  it('hideWhenDetached watches the new element, not the one that left the page', () => {
    const observed: Element[] = [];
    const disconnected: Element[][] = [];
    const original = (globalThis as { IntersectionObserver?: unknown }).IntersectionObserver;
    class FakeObserver {
      private targets: Element[] = [];
      observe(el: Element) { this.targets.push(el); observed.push(el); }
      disconnect() { disconnected.push(this.targets); this.targets = []; }
      unobserve() {}
      takeRecords() { return []; }
    }
    (globalThis as { IntersectionObserver?: unknown }).IntersectionObserver = FakeObserver;
    try {
      const { getByTestId, rerender } = render(<Standalone k={0} hideWhenDetached />);
      const old = getByTestId('anchor');
      rerender(<Standalone k={1} hideWhenDetached />);
      const fresh = getByTestId('anchor');
      expect(observed).toContain(old);
      expect(observed[observed.length - 1]).toBe(fresh);
      expect(disconnected.flat()).toContain(old);
    } finally {
      (globalThis as { IntersectionObserver?: unknown }).IntersectionObserver = original;
    }
  });
});

describe('a controlled Checkbox keeps the mixed state its owner passes after a click', () => {
  // the browser clears `indeterminate` on every click; React only puts `checked` back
  it('shows the dash again when the owner keeps it (select all over rows that cannot all be selected)', async () => {
    function SelectAll() {
      const [rows, setRows] = useState({ a: true, b: false, locked: false });
      const all = Object.values(rows).every(Boolean);
      const some = Object.values(rows).some(Boolean);
      return (
        <Checkbox aria-label="Select all" checked={all} indeterminate={some && !all}
          onChange={() => setRows(r => ({ ...r, a: true, b: true }))} />
      );
    }
    const { getByLabelText } = render(<SelectAll />);
    const box = getByLabelText('Select all') as HTMLInputElement;
    expect(box.indeterminate).toBe(true);
    await act(async () => { fireEvent.click(box); });
    expect(box.checked).toBe(false);
    expect(box.indeterminate).toBe(true);
  });

  it('shows the dash again when the owner ignores the change', async () => {
    const { getByLabelText } = render(<Checkbox aria-label="Mixed" checked={false} indeterminate onChange={() => {}} />);
    const box = getByLabelText('Mixed') as HTMLInputElement;
    await act(async () => { fireEvent.click(box); });
    expect(box.checked).toBe(false);
    expect(box.indeterminate).toBe(true);
  });

  it('clears the dash when the owner clears it', async () => {
    function Owner() {
      const [checked, setChecked] = useState(false);
      return <Checkbox aria-label="Owner" checked={checked} indeterminate={!checked} onChange={e => setChecked(e.target.checked)} />;
    }
    const { getByLabelText } = render(<Owner />);
    const box = getByLabelText('Owner') as HTMLInputElement;
    await act(async () => { fireEvent.click(box); });
    expect(box.checked).toBe(true);
    expect(box.indeterminate).toBe(false);
  });

  it('leaves an uncontrolled checkbox to the browser', async () => {
    const { getByLabelText } = render(<Checkbox aria-label="Free" indeterminate />);
    const box = getByLabelText('Free') as HTMLInputElement;
    await act(async () => { fireEvent.click(box); });
    expect(box.checked).toBe(true);
    expect(box.indeterminate).toBe(false);
  });

  it('a read-only checkbox keeps its dash', async () => {
    // (jsdom flips `checked` again on a cancelled click instead of restoring it, so only the dash is read)
    const { getByLabelText } = render(<Checkbox aria-label="Locked" checked={false} indeterminate readOnly />);
    const box = getByLabelText('Locked') as HTMLInputElement;
    await act(async () => { fireEvent.click(box); });
    expect(box.indeterminate).toBe(true);
  });

  it('a controlled AccordionItem the owner keeps open is put back after a toggle', async () => {
    const { container } = render(
      <Accordion><AccordionItem title="Kept" open onOpenChange={() => {}}><Text>Body</Text></AccordionItem></Accordion>
    );
    const details = container.querySelector('details') as HTMLDetailsElement;
    await act(async () => {
      details.open = false;
      details.dispatchEvent(new Event('toggle'));
    });
    expect(details.open).toBe(true);
  });
});

describe('a Menu item removed while it has focus', () => {
  const Recent = ({ items, wrap }: { items: string[]; wrap?: boolean }) => (
    <Menu defaultOpen closeOnItemClick={false} trigger={<Button>Recent</Button>}>
      {items.map(i => wrap
        ? <div key={i} role="none"><MenuItem>{i}</MenuItem></div>
        : <MenuItem key={i}>{i}</MenuItem>)}
    </Menu>
  );
  const item = (getByRole: (role: string, opts: { name: string }) => HTMLElement, name: string) =>
    getByRole('menuitem', { name });

  it('moves focus to the item that took its place', async () => {
    const { getByRole, rerender } = render(<Recent items={['Alpha', 'Bravo', 'Charlie']} />);
    await nextFrame();
    act(() => { item(getByRole, 'Bravo').focus(); });
    rerender(<Recent items={['Alpha', 'Charlie']} />);
    await nextFrame();
    expect(document.activeElement).toBe(item(getByRole, 'Charlie'));
    // the arrow keys work again from there
    fireEvent.keyDown(document.activeElement as HTMLElement, { key: 'ArrowUp' });
    expect(document.activeElement).toBe(item(getByRole, 'Alpha'));
  });

  it('moves focus to the new last item when the last one goes', async () => {
    const { getByRole, rerender } = render(<Recent items={['Alpha', 'Bravo']} />);
    await nextFrame();
    act(() => { item(getByRole, 'Bravo').focus(); });
    rerender(<Recent items={['Alpha']} />);
    await nextFrame();
    expect(document.activeElement).toBe(item(getByRole, 'Alpha'));
  });

  it('finds the next item when an earlier one went first', async () => {
    const { getByRole, rerender } = render(<Recent items={['Alpha', 'Bravo', 'Charlie', 'Delta']} />);
    await nextFrame();
    act(() => { item(getByRole, 'Charlie').focus(); });
    rerender(<Recent items={['Bravo', 'Charlie', 'Delta']} />);
    await nextFrame();
    expect(document.activeElement).toBe(item(getByRole, 'Charlie'));
    rerender(<Recent items={['Bravo', 'Delta']} />);
    await nextFrame();
    expect(document.activeElement).toBe(item(getByRole, 'Delta'));
  });

  it('works for items inside wrappers', async () => {
    const { getByRole, rerender } = render(<Recent wrap items={['Alpha', 'Bravo', 'Charlie']} />);
    await nextFrame();
    act(() => { item(getByRole, 'Bravo').focus(); });
    rerender(<Recent wrap items={['Alpha', 'Charlie']} />);
    await nextFrame();
    expect(document.activeElement).toBe(item(getByRole, 'Charlie'));
  });

  it('leaves focus alone when another item is removed', async () => {
    const { getByRole, rerender } = render(<Recent items={['Alpha', 'Bravo', 'Charlie']} />);
    await nextFrame();
    act(() => { item(getByRole, 'Charlie').focus(); });
    rerender(<Recent items={['Alpha', 'Charlie']} />);
    await nextFrame();
    expect(document.activeElement).toBe(item(getByRole, 'Charlie'));
  });

  it('leaves focus where the app put it', async () => {
    function Rename() {
      const [items, setItems] = useState(['Alpha', 'Bravo']);
      const [editing, setEditing] = useState(false);
      return (
        <>
          <Recent items={items} />
          <input aria-label="Name" data-editing={editing} />
          <button onClick={() => { setEditing(true); (document.querySelector('input[aria-label="Name"]') as HTMLInputElement).focus(); setItems(['Alpha']); }}>
            Go
          </button>
        </>
      );
    }
    const { getByRole, getByLabelText } = render(<Rename />);
    await nextFrame();
    act(() => { item(getByRole, 'Bravo').focus(); });
    await act(async () => { fireEvent.click(getByRole('button', { name: 'Go' })); });
    await nextFrame();
    expect(document.activeElement).toBe(getByLabelText('Name'));
  });
});
