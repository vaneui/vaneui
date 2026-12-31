import '@testing-library/jest-dom';
import { createRef, type ReactElement } from 'react';
import { act, render } from '@testing-library/react';
import { Button, Menu, MenuItem, Modal, Overlay, Popup, PopupTrigger, Text, ThemeProvider, Tooltip } from '../../index';

// A class of the app's is added to an overlay's own: it never shows one that is closed or whose anchor is gone.

/** The utilities as a stylesheet has them, so that a test asks what is seen and not which class does it. */
const UTILITIES = '.flex{display:flex}.grid{display:grid}.block{display:block}.hidden{display:none}.invisible{visibility:hidden}';

let style: HTMLStyleElement;
let observers: IntersectionObserverCallback[];
const realObserver = global.IntersectionObserver;

beforeEach(() => {
  style = document.head.appendChild(document.createElement('style'));
  style.textContent = UTILITIES;
  observers = [];
  global.IntersectionObserver = jest.fn((callback: IntersectionObserverCallback) => {
    observers.push(callback);
    return { observe() {}, unobserve() {}, disconnect() {}, takeRecords: () => [] };
  }) as unknown as typeof IntersectionObserver;
});
afterEach(() => {
  style.remove();
  global.IntersectionObserver = realObserver;
});

const scrollAnchor = (isIntersecting: boolean) => act(() => {
  for (const callback of observers) {
    callback([{ isIntersecting, boundingClientRect: new DOMRect() } as IntersectionObserverEntry], {} as IntersectionObserver);
  }
});

type Extra = { className?: string; keepMounted?: boolean; hideWhenDetached?: boolean };
type Draw = (open: boolean, extra: Extra) => ReactElement;

const anchorRef = createRef<HTMLButtonElement>();
const POPUPS: Record<string, Draw> = {
  Popup: (open, extra) => (
    <>
      <button ref={anchorRef}>Anchor</button>
      <Popup open={open} noAnimation anchorRef={anchorRef} aria-label="Panel" {...extra}><p>Content</p></Popup>
    </>
  ),
  Menu: (open, extra) => (
    <Menu open={open} onOpenChange={() => {}} noAnimation trigger={<Button>Open</Button>} {...extra}><MenuItem>Content</MenuItem></Menu>
  ),
  PopupTrigger: (open, extra) => (
    <PopupTrigger open={open} onOpenChange={() => {}} content={<Text>Content</Text>} popupProps={{ noAnimation: true, ...extra }}>
      <Button>Open</Button>
    </PopupTrigger>
  ),
  Tooltip: (open, extra) => (
    <Tooltip open={open} onOpenChange={() => {}} content="Content" popupProps={{ noAnimation: true, ...extra }}><Button>Open</Button></Tooltip>
  ),
};
const DIALOGS: Record<string, Draw> = {
  Overlay: (open, extra) => <Overlay open={open} noAnimation {...extra}><p>Content</p></Overlay>,
  'the overlay of a Modal': (open, { className, keepMounted }) => (
    <Modal open={open} noAnimation title="Title" keepMounted={keepMounted} overlayProps={{ className }}><p>Content</p></Modal>
  ),
};

const CLASSES: Array<[string, Extra]> = [
  ['a class of its own', { className: 'my-panel' }],
  ['a class that is undefined', { className: undefined }],
  ['a class that sets the display', { className: 'my-panel grid' }],
];
const each = (draws: Record<string, Draw>) =>
  Object.entries(draws).flatMap(([name, draw]) => CLASSES.map(([label, extra]) => [name, label, draw, extra] as const));

const content = () => Array.from(document.body.querySelectorAll<HTMLElement>('*')).filter(el => el.textContent === 'Content').pop()!;

describe('a closed overlay with keepMounted', () => {
  it.each(each({ ...POPUPS, ...DIALOGS }))('is not seen, for %s with %s', (_, __, draw, extra) => {
    const { rerender } = render(<ThemeProvider>{draw(false, { keepMounted: true, ...extra })}</ThemeProvider>);
    expect(content()).toBeInTheDocument();
    expect(content()).not.toBeVisible();

    rerender(<ThemeProvider>{draw(true, { keepMounted: true, ...extra })}</ThemeProvider>);
    expect(content()).toBeVisible();
    rerender(<ThemeProvider>{draw(false, { keepMounted: true, ...extra })}</ThemeProvider>);
    expect(content()).not.toBeVisible();
    if (extra.className) expect(content().closest('.my-panel')).not.toBeNull();
  });
});

describe('a popup with hideWhenDetached', () => {
  it.each(each(POPUPS))('is not seen while its anchor is scrolled away, for %s with %s', (_, __, draw, extra) => {
    render(<ThemeProvider>{draw(true, { hideWhenDetached: true, ...extra })}</ThemeProvider>);
    expect(content()).toBeVisible();
    scrollAnchor(false);
    expect(content()).not.toBeVisible();
    if (extra.className) expect(content().closest('.my-panel')).not.toBeNull();
    scrollAnchor(true);
    expect(content()).toBeVisible();
  });
});
