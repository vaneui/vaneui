import React, { useRef, useState } from 'react';
import { render, act, fireEvent } from '@testing-library/react';
import { createPortal } from 'react-dom';
import {
  Modal, Popup, Overlay, Menu, MenuItem, PopupTrigger, Tooltip, Button, Text, useOverlayRegistration,
} from '../../index';
import { resetStackCount } from '../utils/stackingContext';
import { resetOverlayStack } from '../utils/overlayStack';
import { resetEscapeStack } from '../utils/escapeStack';

// the Node build of the server renderer: the browser build that jsdom resolves needs MessageChannel
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { renderToString } = require('react-dom/server.node') as typeof import('react-dom/server');

// jsdom has no popover API: this stand-in keeps the top layer as a list, bottom to top, the way a
// browser paints it, and answers :popover-open from it.
let layer: HTMLElement[] = [];
const proto = HTMLElement.prototype as unknown as Record<string, unknown>;
const originalMatches = Element.prototype.matches;

function installPopoverApi() {
  proto.showPopover = function (this: HTMLElement) {
    if (!this.hasAttribute('popover')) throw new Error('not a popover');
    if (layer.includes(this)) throw new Error('already open');
    layer.push(this);
  };
  proto.hidePopover = function (this: HTMLElement) {
    layer = layer.filter((el) => el !== this);
  };
  Element.prototype.matches = function (this: Element, selector: string) {
    if (selector === ':popover-open') return layer.includes(this as HTMLElement);
    return originalMatches.call(this, selector);
  };
}

function removePopoverApi() {
  delete proto.showPopover;
  delete proto.hidePopover;
  Element.prototype.matches = originalMatches;
}

const order = () => layer.map((el) => el.getAttribute('data-testid'));
/** The z-index the stacking context gave an open element (its inline `--z-index`). */
const zOf = (el: HTMLElement) => Number(el.style.getPropertyValue('--z-index'));

function PopupIn(props: { open: boolean; testId: string; children?: React.ReactNode }) {
  const anchorRef = useRef<HTMLButtonElement>(null);
  return (
    <>
      <button ref={anchorRef}>anchor {props.testId}</button>
      <Popup anchorRef={anchorRef} open={props.open} onClose={() => {}} noAnimation aria-label={props.testId} data-testid={props.testId}>
        {props.children ?? 'content'}
      </Popup>
    </>
  );
}

describe('top layer', () => {
  beforeEach(() => {
    resetStackCount();
    layer = [];
    installPopoverApi();
  });
  afterEach(() => {
    removePopoverApi();
  });

  it('shows an open Modal in the top layer as a manual popover', () => {
    render(
      <Modal open onClose={() => {}} noAnimation title="Settings" overlayProps={{ 'data-testid': 'modal' } as Record<string, unknown>}>
        Body
      </Modal>
    );
    expect(order()).toEqual(['modal']);
    expect(layer[0].getAttribute('popover')).toBe('manual');
  });

  it('shows an open Popup and Overlay in the top layer', () => {
    // opened in one render, the Overlay first in the markup: the Popup sits above it, as in 1.13.2
    const { getByTestId } = render(
      <>
        <Overlay open noAnimation data-testid="overlay" />
        <PopupIn open testId="popup" />
      </>
    );
    expect(order()).toEqual(['overlay', 'popup']);
    expect(zOf(getByTestId('popup'))).toBeGreaterThan(zOf(getByTestId('overlay')));
  });

  it('keeps a Popup opened after an Overlay above it', () => {
    const { rerender } = render(
      <>
        <Overlay open noAnimation data-testid="overlay" />
        <PopupIn open={false} testId="popup" />
      </>
    );
    rerender(
      <>
        <Overlay open noAnimation data-testid="overlay" />
        <PopupIn open testId="popup" />
      </>
    );
    expect(order()).toEqual(['overlay', 'popup']);
  });

  // U-5: in the top layer an absolute element is placed against the viewport, not its container
  it('keeps an Overlay rendered in place out of the top layer unless it is fixed', () => {
    const { getByTestId } = render(
      <div style={{ position: 'relative' }}>
        <Overlay open noAnimation portal={false} onClose={() => {}} style={{ position: 'absolute' }} data-testid="scoped">
          <PopupIn open testId="popup" />
        </Overlay>
        <Overlay open noAnimation portal={false} style={{ position: 'fixed' }} data-testid="in-place-fixed" />
      </div>
    );
    expect([...order()].sort()).toEqual(['in-place-fixed', 'popup']);
    const scoped = getByTestId('scoped');
    expect(scoped.hasAttribute('popover')).toBe(false);
    // it keeps its place in the stacking order: above the base layer, under the popup it opened
    const z = (id: string) => Number(getByTestId(id).style.getPropertyValue('--z-index'));
    expect(z('scoped')).toBeGreaterThan(200);
    expect(z('popup')).toBeGreaterThan(z('scoped'));
  });

  it('puts a popup opened inside a modal above the modal', () => {
    function Page(props: { popupOpen: boolean }) {
      return (
        <Modal open onClose={() => {}} noAnimation title="Dialog" overlayProps={{ 'data-testid': 'modal' } as Record<string, unknown>}>
          <PopupIn open={props.popupOpen} testId="menu" />
        </Modal>
      );
    }
    const { rerender } = render(<Page popupOpen={false} />);
    expect(order()).toEqual(['modal']);
    rerender(<Page popupOpen />);
    expect(order()).toEqual(['modal', 'menu']);
  });

  it('keeps a popup that opens with its modal above it, though its effects run first', () => {
    render(
      <Modal open onClose={() => {}} noAnimation portal={false} title="Dialog" overlayProps={{ 'data-testid': 'modal' } as Record<string, unknown>}>
        <PopupIn open testId="menu" />
      </Modal>
    );
    expect(order()).toEqual(['modal', 'menu']);
  });

  it('puts a modal opened after a popup above the popup', () => {
    function Page(props: { modalOpen: boolean }) {
      return (
        <>
          <PopupIn open testId="popup" />
          <Modal open={props.modalOpen} onClose={() => {}} noAnimation title="Dialog" overlayProps={{ 'data-testid': 'modal' } as Record<string, unknown>}>
            Body
          </Modal>
        </>
      );
    }
    const { rerender } = render(<Page modalOpen={false} />);
    rerender(<Page modalOpen />);
    expect(order()).toEqual(['popup', 'modal']);
  });

  it('moves a reopened kept-mounted modal back to the top', () => {
    function Page(props: { modalOpen: boolean; popupOpen: boolean }) {
      return (
        <>
          <Modal open={props.modalOpen} keepMounted onClose={() => {}} noAnimation title="Dialog" overlayProps={{ 'data-testid': 'modal' } as Record<string, unknown>}>
            Body
          </Modal>
          <PopupIn open={props.popupOpen} testId="popup" />
        </>
      );
    }
    const { rerender } = render(<Page modalOpen popupOpen={false} />);
    rerender(<Page modalOpen={false} popupOpen={false} />);
    rerender(<Page modalOpen={false} popupOpen />);
    expect(order()).toEqual(['modal', 'popup']);
    rerender(<Page modalOpen popupOpen />);
    expect(order()).toEqual(['popup', 'modal']);
  });

  it('leaves the top layer when the element unmounts', () => {
    const { rerender } = render(<PopupIn open testId="popup" />);
    expect(order()).toEqual(['popup']);
    rerender(<PopupIn open={false} testId="popup" />);
    // the browser drops a removed element from the top layer by itself; the next change prunes it
    act(() => {
      render(<Overlay open noAnimation data-testid="overlay" />);
    });
    expect(layer.filter((el) => el.isConnected).map((el) => el.getAttribute('data-testid'))).toEqual(['overlay']);
  });

  it('lifts the overlays the page marked or registered above an open modal, and lowers them after', () => {
    function Foreign() {
      const ref = useOverlayRegistration();
      return (
        <>
          {createPortal(<div data-vane-overlay="" data-testid="marked" style={{ position: 'fixed', top: 8 }}>Toast</div>, document.body)}
          {createPortal(
            <div data-testid="registered-root" style={{ position: 'fixed', top: 40 }}>
              <div ref={ref} data-testid="registered">Region</div>
            </div>,
            document.body
          )}
          {createPortal(<div data-testid="plain" style={{ position: 'fixed', top: 80 }}>Plain</div>, document.body)}
        </>
      );
    }
    function Page(props: { modalOpen: boolean }) {
      return (
        <>
          <Foreign />
          <Modal open={props.modalOpen} onClose={() => {}} noAnimation title="Dialog" overlayProps={{ 'data-testid': 'modal' } as Record<string, unknown>}>
            Body
          </Modal>
        </>
      );
    }
    const { rerender, getByTestId } = render(<Page modalOpen={false} />);
    expect(order()).toEqual([]);
    rerender(<Page modalOpen />);
    // the registered element is placed by its fixed container, so the container goes up
    expect(order()).toEqual(['modal', 'marked', 'registered-root']);
    expect(getByTestId('marked').getAttribute('popover')).toBe('manual');
    expect(getByTestId('plain').hasAttribute('popover')).toBe(false);
    rerender(<Page modalOpen={false} />);
    expect(order().filter((id) => id !== 'modal')).toEqual([]);
    expect(getByTestId('marked').hasAttribute('popover')).toBe(false);
    expect(getByTestId('registered-root').hasAttribute('data-vane-top-layer')).toBe(false);
  });

  it('leaves a popover of another library alone', () => {
    function Page() {
      return (
        <>
          {createPortal(<div data-vane-overlay="" popover="auto" data-testid="their-popover">Theirs</div>, document.body)}
          <Modal open onClose={() => {}} noAnimation title="Dialog" overlayProps={{ 'data-testid': 'modal' } as Record<string, unknown>}>
            Body
          </Modal>
        </>
      );
    }
    const { getByTestId } = render(<Page />);
    expect(order()).toEqual(['modal']);
    expect(getByTestId('their-popover').getAttribute('popover')).toBe('auto');
  });

  it('adds no popover attribute where the browser has no popover API', () => {
    removePopoverApi();
    const { getByTestId } = render(<PopupIn open testId="popup" />);
    expect(getByTestId('popup').hasAttribute('popover')).toBe(false);
    installPopoverApi();
  });
});

// Overlays asked to open in one update (one click, one render, the first client commit after
// hydration) stack by their order in the markup, as in 1.13.2: one rendered earlier sits below one
// rendered later, in z-index and in the top layer, whichever kind each is. A portaled Overlay or
// Modal reads the region it is rendered in before it opens (portalContext.ts); that read must not
// move it above a Popup, Menu or Tooltip opened with it, or a scrim opened with a dropdown sheet
// covers the sheet and takes its clicks.
describe('overlays opened in one update', () => {
  beforeEach(() => {
    resetStackCount();
    resetOverlayStack();
    resetEscapeStack();
    layer = [];
    installPopoverApi();
  });
  afterEach(() => {
    removePopoverApi();
  });

  const zById = (id: string) => zOf(document.querySelector(`[data-testid="${id}"]`) as HTMLElement);

  /** Every kind of floating element, drawn open or closed with `data-testid={id}` on the element that goes to the top layer. */
  interface Kind {
    name: string;
    render: (open: boolean, id: string) => React.ReactNode;
  }

  function AnchoredPopup({ open, id }: { open: boolean; id: string }) {
    const anchorRef = useRef<HTMLButtonElement>(null);
    return (
      <>
        <button ref={anchorRef}>anchor {id}</button>
        <Popup anchorRef={anchorRef} open={open} onClose={() => {}} noAnimation aria-label={id} data-testid={id}>
          <Button>Action {id}</Button>
        </Popup>
      </>
    );
  }

  const KINDS: Kind[] = [
    {
      name: 'a portaled Overlay',
      render: (open, id) => <Overlay open={open} onClose={() => {}} noAnimation data-testid={id} />,
    },
    {
      name: 'a portaled Modal',
      render: (open, id) => (
        <Modal open={open} onClose={() => {}} noAnimation title={`Dialog ${id}`} overlayProps={{ 'data-testid': id } as Record<string, unknown>}>
          Body
        </Modal>
      ),
    },
    {
      name: 'a Popup',
      render: (open, id) => <AnchoredPopup open={open} id={id} />,
    },
    {
      name: 'a Menu',
      render: (open, id) => (
        <Menu open={open} onOpenChange={() => {}} noAnimation trigger={<Button>Menu {id}</Button>} data-testid={id}>
          <MenuItem>Rename</MenuItem>
        </Menu>
      ),
    },
    {
      name: 'a PopupTrigger',
      render: (open, id) => (
        <PopupTrigger
          open={open}
          onOpenChange={() => {}}
          popup={<Text>Saved filters</Text>}
          popupProps={{ noAnimation: true, 'aria-label': id, 'data-testid': id } as Record<string, unknown>}
        >
          <Button>Filters {id}</Button>
        </PopupTrigger>
      ),
    },
    {
      name: 'a Tooltip',
      render: (open, id) => (
        <Tooltip open={open} onOpenChange={() => {}} content="Saved" popupProps={{ noAnimation: true, 'data-testid': id } as Record<string, unknown>}>
          <Button>Save {id}</Button>
        </Tooltip>
      ),
    },
    {
      // fixed, as the stylesheet makes it: it covers the screen from the top layer
      name: 'an Overlay rendered in place',
      render: (open, id) => <Overlay open={open} onClose={() => {}} portal={false} noAnimation style={{ position: 'fixed' }} data-testid={id} />,
    },
    {
      name: 'a Modal rendered in place',
      render: (open, id) => (
        <Modal open={open} onClose={() => {}} portal={false} noAnimation title={`Dialog ${id}`} overlayProps={{ 'data-testid': id } as Record<string, unknown>}>
          Body
        </Modal>
      ),
    },
  ];

  /** One click opens both: `first` is rendered before `second` in the markup. */
  function OneClick({ first, second }: { first: Kind; second: Kind }) {
    const [open, setOpen] = useState(false);
    return (
      <>
        <button data-testid="open-both" onClick={() => setOpen(true)}>Open both</button>
        {first.render(open, 'first')}
        {second.render(open, 'second')}
      </>
    );
  }

  const pairs = KINDS.flatMap((first) => KINDS.filter((second) => second !== first).map((second) => [first, second] as const));

  it.each(pairs.map(([first, second]) => [first.name, second.name, first, second] as const))(
    '%s and %s opened by one click stack in markup order',
    (_a, _b, first, second) => {
      const { getByTestId } = render(<OneClick first={first} second={second} />);
      expect(order()).toEqual([]);
      fireEvent.click(getByTestId('open-both'));
      expect(order()).toEqual(['first', 'second']);
      expect(zById('second')).toBeGreaterThan(zById('first'));
    }
  );

  // the reviewer's case: a scrim behind a dropdown sheet, opened by one click
  it('puts a Popup opened with a portaled Overlay rendered before it above the Overlay', () => {
    function Page() {
      const [open, setOpen] = useState(false);
      const anchorRef = useRef<HTMLButtonElement>(null);
      return (
        <>
          <Button ref={anchorRef} data-testid="open" onClick={() => setOpen(true)}>Choose</Button>
          <Overlay open={open} onClose={() => setOpen(false)} noAnimation data-testid="scrim" />
          <Popup anchorRef={anchorRef} open={open} onClose={() => setOpen(false)} noAnimation aria-label="Sheet" data-testid="sheet">
            <Button>Pick</Button>
          </Popup>
        </>
      );
    }
    const { getByTestId } = render(<Page />);
    fireEvent.click(getByTestId('open'));
    expect(order()).toEqual(['scrim', 'sheet']);
    expect(zById('sheet')).toBeGreaterThan(zById('scrim'));
  });

  it('puts a Popup opened with a portaled Modal rendered before it above the Modal', () => {
    function Page() {
      const [open, setOpen] = useState(false);
      const anchorRef = useRef<HTMLButtonElement>(null);
      return (
        <>
          <Button ref={anchorRef} data-testid="open" onClick={() => setOpen(true)}>Start the tour</Button>
          <Modal open={open} onClose={() => setOpen(false)} noAnimation title="Welcome" overlayProps={{ 'data-testid': 'modal' } as Record<string, unknown>}>
            Body
          </Modal>
          <Popup anchorRef={anchorRef} open={open} onClose={() => setOpen(false)} noAnimation aria-label="Tip" data-testid="tip">
            <Button>Next tip</Button>
          </Popup>
        </>
      );
    }
    const { getByTestId } = render(<Page />);
    fireEvent.click(getByTestId('open'));
    expect(order()).toEqual(['modal', 'tip']);
    expect(zById('tip')).toBeGreaterThan(zById('modal'));
    // the dialog makes the page inert, not the tip opened with it
    expect(getByTestId('tip').closest('[inert]')).toBeNull();
  });

  it('puts a Popup rendered open with a portaled Modal before it above the Modal', () => {
    render(
      <>
        <Modal open onClose={() => {}} noAnimation title="Welcome" overlayProps={{ 'data-testid': 'modal' } as Record<string, unknown>}>
          Body
        </Modal>
        <PopupIn open testId="tip" />
      </>
    );
    expect(order()).toEqual(['modal', 'tip']);
    expect(zById('tip')).toBeGreaterThan(zById('modal'));
  });

  it('closes the Popup on top first on Escape, then the Overlay under it', () => {
    const closed: string[] = [];
    function Page() {
      const [scrim, setScrim] = useState(false);
      const [sheet, setSheet] = useState(false);
      const anchorRef = useRef<HTMLButtonElement>(null);
      return (
        <>
          <Button ref={anchorRef} data-testid="open" onClick={() => { setScrim(true); setSheet(true); }}>Choose</Button>
          <Overlay open={scrim} onClose={() => { closed.push('scrim'); setScrim(false); }} noAnimation data-testid="scrim" />
          <Popup anchorRef={anchorRef} open={sheet} onClose={() => { closed.push('sheet'); setSheet(false); }} noAnimation aria-label="Sheet" data-testid="sheet">
            <Button>Pick</Button>
          </Popup>
        </>
      );
    }
    const { getByTestId } = render(<Page />);
    fireEvent.click(getByTestId('open'));
    fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(closed).toEqual(['sheet']);
    fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(closed).toEqual(['sheet', 'scrim']);
  });

  it('closes the Popup on top first on Escape, then the Modal under it', () => {
    const closed: string[] = [];
    function Page() {
      const [modal, setModal] = useState(false);
      const [tip, setTip] = useState(false);
      const anchorRef = useRef<HTMLButtonElement>(null);
      return (
        <>
          <Button ref={anchorRef} data-testid="open" onClick={() => { setModal(true); setTip(true); }}>Start the tour</Button>
          <Modal open={modal} onClose={() => { closed.push('modal'); setModal(false); }} noAnimation title="Welcome">
            Body
          </Modal>
          <Popup anchorRef={anchorRef} open={tip} onClose={() => { closed.push('tip'); setTip(false); }} noAnimation aria-label="Tip" data-testid="tip">
            <Button>Next tip</Button>
          </Popup>
        </>
      );
    }
    const { getByTestId } = render(<Page />);
    fireEvent.click(getByTestId('open'));
    fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(closed).toEqual(['tip']);
    fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(closed).toEqual(['tip', 'modal']);
  });

  it('still takes the region of a portaled Overlay or Modal opened with a Popup, and leaves no marker', () => {
    function Page() {
      const [open, setOpen] = useState(false);
      const anchorRef = useRef<HTMLButtonElement>(null);
      return (
        <>
          <Button ref={anchorRef} data-testid="open" onClick={() => setOpen(true)}>Open</Button>
          <div dir="rtl" lang="ar" data-theme="dark" data-testid="region">
            <Overlay open={open} onClose={() => {}} noAnimation data-testid="scrim" />
            <Modal open={open} onClose={() => {}} noAnimation title="Dialog" overlayProps={{ 'data-testid': 'modal' } as Record<string, unknown>}>
              Body
            </Modal>
          </div>
          <Popup anchorRef={anchorRef} open={open} onClose={() => {}} noAnimation aria-label="Sheet" data-testid="sheet">
            <Button>Pick</Button>
          </Popup>
        </>
      );
    }
    const { getByTestId } = render(<Page />);
    fireEvent.click(getByTestId('open'));
    for (const id of ['scrim', 'modal']) {
      const el = getByTestId(id);
      expect(getByTestId('region').contains(el)).toBe(false);
      expect(el.getAttribute('dir')).toBe('rtl');
      expect(el.getAttribute('lang')).toBe('ar');
      expect(el.getAttribute('data-theme')).toBe('dark');
    }
    // the Popup's anchor is outside the region: it keeps the page's own
    expect(getByTestId('sheet').hasAttribute('dir')).toBe(false);
    expect(document.querySelector('[data-vane-portal-source]')).toBeNull();
    expect(order()).toEqual(['scrim', 'modal', 'sheet']);
  });

  // the first client commit opens every overlay the server markup had open
  it('stacks overlays open in the server markup in markup order once hydrated', () => {
    function Page() {
      return (
        <>
          <Overlay open onClose={() => {}} noAnimation data-testid="scrim" />
          <PopupIn open testId="sheet" />
        </>
      );
    }
    const container = document.createElement('div');
    container.innerHTML = renderToString(<Page />);
    document.body.append(container);
    render(<Page />, { container, hydrate: true });
    expect(order()).toEqual(['scrim', 'sheet']);
    expect(zById('sheet')).toBeGreaterThan(zById('scrim'));
  });

  // what this must not undo: an overlay opened later goes on top, wherever it is in the markup
  it('puts a Modal opened later from a button in an open Popup above the Popup, though the Modal comes first in the markup', () => {
    function Page() {
      const [modal, setModal] = useState(false);
      const anchorRef = useRef<HTMLButtonElement>(null);
      return (
        <>
          <Modal open={modal} onClose={() => setModal(false)} noAnimation title="Rename" overlayProps={{ 'data-testid': 'modal' } as Record<string, unknown>}>
            Body
          </Modal>
          <button ref={anchorRef}>anchor</button>
          <Popup anchorRef={anchorRef} open onClose={() => {}} noAnimation aria-label="Actions" data-testid="popup">
            <Button data-testid="rename" onClick={() => setModal(true)}>Rename</Button>
          </Popup>
        </>
      );
    }
    const { getByTestId } = render(<Page />);
    expect(order()).toEqual(['popup']);
    fireEvent.click(getByTestId('rename'));
    expect(order()).toEqual(['popup', 'modal']);
    expect(zById('modal')).toBeGreaterThan(zById('popup'));
  });

  it('puts a Popup opened inside a portaled Modal in the same update above the Modal', () => {
    function Page() {
      const [open, setOpen] = useState(false);
      return (
        <>
          <button data-testid="open" onClick={() => setOpen(true)}>Open</button>
          <Modal open={open} onClose={() => setOpen(false)} noAnimation title="Dialog" overlayProps={{ 'data-testid': 'modal' } as Record<string, unknown>}>
            <PopupIn open={open} testId="menu" />
          </Modal>
        </>
      );
    }
    const { getByTestId } = render(<Page />);
    fireEvent.click(getByTestId('open'));
    expect(order()).toEqual(['modal', 'menu']);
    expect(zById('menu')).toBeGreaterThan(zById('modal'));
  });
});
