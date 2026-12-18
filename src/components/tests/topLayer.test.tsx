import React, { useRef } from 'react';
import { render, act } from '@testing-library/react';
import { createPortal } from 'react-dom';
import { Modal, Popup, Overlay, useOverlayRegistration } from '../../index';
import { resetStackCount } from '../utils/stackingContext';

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
    // opened one after the other: a portaled Overlay opens in the render after the one that asks
    // for it (it first reads the region it is rendered in), so two opened in one render would
    // stack by that, not by their order in the markup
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
