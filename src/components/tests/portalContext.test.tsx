import '@testing-library/jest-dom';
import { useState } from 'react';
import { render, fireEvent, act } from '@testing-library/react';

import { Button, Menu, MenuItem, Modal, Overlay, Popup, Tooltip } from '../../index';
import { readPortalContext } from '../utils/portalContext';

// A Modal, Menu, Popup, Tooltip or Overlay renders at the end of <body>, so it inherits from <body>
// and not from where it is rendered. It takes the direction, language and data-theme of that place
// (and the custom properties the docs let a wrapper set, checked in e2e/portal-context.spec.ts,
// since jsdom does not inherit custom properties).

describe('portaled overlays take the context of where they are opened', () => {
  it('a Menu opened in a right-to-left Arabic region lays out right to left, in Arabic', () => {
    const { getByText } = render(
      <div dir="rtl" lang="ar">
        <Menu noAnimation trigger={<Button>القائمة</Button>}>
          <MenuItem>جديد</MenuItem>
        </Menu>
      </div>
    );
    fireEvent.click(getByText('القائمة'));
    const menu = document.querySelector('[role="menu"]')!;
    expect(menu.closest('[dir]')).toHaveAttribute('dir', 'rtl');
    expect(menu.closest('[lang]')).toHaveAttribute('lang', 'ar');
  });

  it('a Tooltip shown from a dark region takes its data-theme', () => {
    const { getByText } = render(
      <div data-theme="dark">
        <Tooltip content="Saved" openDelay={0} defaultOpen>
          <Button>Save</Button>
        </Tooltip>
      </div>
    );
    act(() => { getByText('Save').focus(); });
    const tooltip = document.querySelector('[role="tooltip"]')!;
    expect(tooltip).toBeTruthy();
    expect(tooltip.closest('[data-theme]')).toHaveAttribute('data-theme', 'dark');
  });

  it('a Modal rendered open in a region takes it from a marker that is gone once read', () => {
    render(
      <div dir="rtl" data-theme="dark" data-testid="region">
        <Modal open noAnimation aria-label="Dialog">Body</Modal>
      </div>
    );
    const dialog = document.querySelector('[role="dialog"]')!;
    expect(dialog.closest('[dir]')).toHaveAttribute('dir', 'rtl');
    expect(dialog.closest('[data-theme]')).toHaveAttribute('data-theme', 'dark');
    // the dialog is not inside the region: it is at the end of <body>
    expect(document.querySelector('[data-testid="region"]')!.contains(dialog)).toBe(false);
    expect(document.querySelector('[data-vane-portal-source]')).toBeNull();
  });

  it('a Modal opened later takes the region it is rendered in at that time', () => {
    function Opener() {
      const [open, setOpen] = useState(false);
      return (
        <>
          <button onClick={() => setOpen(true)}>Open</button>
          <div dir="rtl" lang="he">
            <Modal open={open} onClose={() => setOpen(false)} noAnimation aria-label="Dialog">Body</Modal>
          </div>
        </>
      );
    }
    const { getByText } = render(<Opener />);
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    fireEvent.click(getByText('Open'));
    const dialog = document.querySelector('[role="dialog"]')!;
    expect(dialog.closest('[dir]')).toHaveAttribute('dir', 'rtl');
    expect(dialog.closest('[lang]')).toHaveAttribute('lang', 'he');
    expect(document.querySelector('[data-vane-portal-source]')).toBeNull();
  });

  it('an Overlay rendered in a right-to-left region takes its direction', () => {
    render(
      <div dir="rtl">
        <Overlay noAnimation data-testid="overlay" />
      </div>
    );
    expect(document.querySelector('[data-testid="overlay"]')).toHaveAttribute('dir', 'rtl');
  });

  it('adds nothing when the region matches <body>, and the consumer attributes win', () => {
    function Anchored({ dir }: { dir?: string }) {
      const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null);
      return (
        <>
          <button ref={setAnchor}>Anchor</button>
          {anchor && (
            <Popup anchorRef={{ current: anchor }} open noAnimation aria-label="Popup" dir={dir} data-testid="popup">
              Content
            </Popup>
          )}
        </>
      );
    }
    const { unmount } = render(<Anchored />);
    const plain = document.querySelector('[data-testid="popup"]')!;
    expect(plain).not.toHaveAttribute('dir');
    expect(plain).not.toHaveAttribute('lang');
    expect(plain).not.toHaveAttribute('data-theme');
    unmount();

    render(<div dir="rtl"><Anchored dir="ltr" /></div>);
    expect(document.querySelector('[data-testid="popup"]')).toHaveAttribute('dir', 'ltr');
  });

  it('readPortalContext keeps only what differs from the target', () => {
    const page = document.createElement('div');
    page.innerHTML = '<div lang="en"><div dir="rtl" lang="ar" data-theme="dark"><b></b></div><i></i></div>';
    document.body.append(page);
    const inside = page.querySelector('b')!;
    const outside = page.querySelector('i')!;
    expect(readPortalContext(inside, outside)).toEqual({ dir: 'rtl', lang: 'ar', 'data-theme': 'dark' });
    expect(readPortalContext(outside, outside)).toEqual({});
    page.remove();
  });
});
