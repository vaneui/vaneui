import '@testing-library/jest-dom';
import React, { Profiler, StrictMode, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import {
  Button, Field, IconButton, Input, Label, Link, Menu, MenuItem, Modal, Overlay, Popup, PopupTrigger, Select, Text, Textarea, ThemeProvider, Tooltip,
} from '../../index';
import { resetEscapeStack } from '../utils/escapeStack';
import { resetOverlayStack } from '../utils/overlayStack';
import { resetStackCount } from '../utils/stackingContext';

// The ARIA of each kind of trigger is in trigger-aria.test.tsx; here it is what a closed overlay does on its first render.

// the Node build of the server renderer: the browser build that jsdom resolves needs MessageChannel
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { renderToString } = require('react-dom/server.node') as typeof import('react-dom/server');

const noop = () => undefined;

// React 18 says it for every layout effect, since the library sees jsdom's window and does not take this for a server
const isServerRenderInJsdom = (message: string) => message.startsWith('Warning: useLayoutEffect does nothing on the server');

let errors: jest.SpyInstance;
let warnings: jest.SpyInstance;
beforeEach(() => {
  resetStackCount();
  resetOverlayStack();
  resetEscapeStack();
  errors = jest.spyOn(console, 'error').mockImplementation(noop);
  warnings = jest.spyOn(console, 'warn').mockImplementation(noop);
});
afterEach(() => {
  const reported = errors.mock.calls.map(call => String(call[0])).filter(message => !isServerRenderInJsdom(message));
  errors.mockRestore();
  warnings.mockRestore();
  jest.useRealTimers();
  document.body.innerHTML = '';
  // a mismatch between the server's markup and the first render comes as an error
  expect(reported).toEqual([]);
});

/** Renders the page on the server, puts the markup in the document and takes it over. */
function hydrate(page: React.ReactElement) {
  const container = document.createElement('div');
  document.body.appendChild(container);
  container.innerHTML = renderToString(page);
  return render(page, { container, hydrate: true });
}

const DRAW = { 'on the client': (page: React.ReactElement) => render(page), 'over server markup': hydrate };
const WAYS = Object.keys(DRAW) as (keyof typeof DRAW)[];

/** How often React commits something of `page` until it is at rest. */
function commitsOf(page: React.ReactElement, draw: (page: React.ReactElement) => unknown): string[] {
  const phases: string[] = [];
  draw(<Profiler id="page" onRender={(_id, phase) => phases.push(phase)}>{page}</Profiler>);
  return phases;
}

const TRIGGERS: Record<string, React.ReactElement> = {
  'a Button': <Button>Open</Button>,
  'an IconButton': <IconButton aria-label="Open"><svg /></IconButton>,
  'a link': <Link href="#a">Open</Link>,
  'a Button that is a link': <Button href="#a">Open</Button>,
  'an Input': <Input aria-label="Search" />,
  'an Input with an icon': <Input aria-label="Search" prefix={<svg />} />,
  'a Textarea with a placeholder': <Textarea placeholder="Notes" />,
  'a Select': <Select aria-label="Rows"><option>10</option></Select>,
  'a plain button': <button type="button">Open</button>,
};

function ClosedPopup({ keepMounted, portal }: { keepMounted?: boolean; portal?: boolean }) {
  const anchorRef = useRef<HTMLButtonElement>(null);
  return (
    <>
      <button ref={anchorRef}>anchor</button>
      <Popup open={false} onClose={noop} anchorRef={anchorRef} aria-label="Popup" keepMounted={keepMounted} portal={portal}><Text>Kept</Text></Popup>
    </>
  );
}

describe.each(WAYS)('a closed overlay is done in one commit, %s', (way) => {
  const CLOSED: [string, React.ReactElement][] = [
    ...Object.entries(TRIGGERS).flatMap(([name, trigger]): [string, React.ReactElement][] => [
      [`PopupTrigger around ${name}`, <PopupTrigger content={<Text>Popup</Text>}>{trigger}</PopupTrigger>],
      [`Tooltip around ${name}`, <Tooltip content="Hint">{trigger}</Tooltip>],
      [`Menu from ${name}`, <Menu trigger={trigger}><MenuItem>Edit</MenuItem></Menu>],
    ]),
    ['Tooltip around a Menu', <Tooltip content="Hint"><Menu trigger={<Button>Open</Button>}><MenuItem>Edit</MenuItem></Menu></Tooltip>],
    ['Popup', <ClosedPopup />],
    ['Popup in place', <ClosedPopup portal={false} />],
    ['Modal', <Modal open={false} onClose={noop} title="Title"><Text>Body</Text></Modal>],
    ['Modal in place', <Modal open={false} portal={false} onClose={noop} title="Title"><Text>Body</Text></Modal>],
    ['Overlay', <Overlay open={false} onClose={noop} />],
    ['Overlay in place', <Overlay open={false} portal={false} onClose={noop} />],
    ['a page of them', (
      <ThemeProvider themeDefaults={{ popup: { lg: true } }}>
        {Array.from({ length: 5 }, (_, i) => <Tooltip key={i} content="Hint"><IconButton aria-label={`Open ${i}`}><svg /></IconButton></Tooltip>)}
        <Menu trigger={<Button>Open</Button>}><MenuItem>Edit</MenuItem></Menu>
        <Modal open={false} onClose={noop} title="Title"><Text>Body</Text></Modal>
      </ThemeProvider>
    )],
  ];

  it('the triggers alone are, too', () => {
    const more = Object.keys(TRIGGERS).filter(name => commitsOf(TRIGGERS[name], DRAW[way]).join() !== 'mount');
    expect(more).toEqual([]);
  });

  it.each(CLOSED)('%s', (_name, page) => {
    expect(commitsOf(page, DRAW[way])).toEqual(['mount']);
  });
});

type Kind = 'button' | 'input' | 'div' | 'combobox' | null;
/** A component of an app: the library cannot tell from outside what it renders. */
const AppTrigger = React.forwardRef<HTMLElement, { kind: Kind } & Record<string, unknown>>(function AppTrigger({ kind, ...props }, ref) {
  if (kind === null) return null;
  if (kind === 'input') return <input ref={ref as React.Ref<HTMLInputElement>} aria-label="Search" data-trigger="" {...props} />;
  if (kind === 'combobox') return <input ref={ref as React.Ref<HTMLInputElement>} role="combobox" aria-label="Search" data-trigger="" {...props} />;
  if (kind === 'div') return <div ref={ref as React.Ref<HTMLDivElement>} data-trigger="" {...props}>Open</div>;
  return <button ref={ref as React.Ref<HTMLButtonElement>} data-trigger="" {...props}>Open</button>;
});

const ariaOf = (element: Element) => ['aria-expanded', 'aria-haspopup'].filter(name => element.hasAttribute(name))
  .map(name => `${name}=${element.getAttribute(name)}`).join(' ');
const ARIA = {
  PopupTrigger: { button: 'aria-expanded=false aria-haspopup=dialog', combobox: 'aria-expanded=false aria-haspopup=dialog', input: '', div: '' },
  Menu: { button: 'aria-expanded=false aria-haspopup=menu', combobox: 'aria-expanded=false aria-haspopup=menu', input: '', div: '' },
};
const AROUND = {
  PopupTrigger: (trigger: React.ReactElement) => <PopupTrigger content={<Text>Popup</Text>}>{trigger}</PopupTrigger>,
  Menu: (trigger: React.ReactElement) => <Menu trigger={trigger}><MenuItem>Edit</MenuItem></Menu>,
};
const PARTS = ['PopupTrigger', 'Menu'] as const;
const trigger = () => document.querySelector('[data-trigger]')!;

describe.each(PARTS)('%s: the ARIA of a trigger only its element can tell', (part) => {
  const page = (kind: Kind) => AROUND[part](<AppTrigger kind={kind} />);

  it.each(WAYS)('is right after the first render, %s', (way) => {
    for (const kind of ['button', 'input', 'div', 'combobox'] as const) {
      const { unmount } = DRAW[way](page(kind));
      expect([kind, ariaOf(trigger())]).toEqual([kind, ARIA[part][kind]]);
      unmount();
    }
  });

  it('follows the element when it changes later, goes away and comes back', () => {
    const { rerender } = render(page('button'));
    for (const kind of ['input', 'button', 'div', 'combobox', 'button', null, 'input', null, 'button', 'input', 'input', null, 'div', 'button'] as const) {
      rerender(page(kind));
      if (kind) expect([kind, ariaOf(trigger())]).toEqual([kind, ARIA[part][kind]]);
      else expect(trigger()).toBeNull();
    }
  });

  it('is right for one that is not there on the first render', () => {
    const { rerender } = render(page(null));
    rerender(page('input'));
    expect(ariaOf(trigger())).toBe('');
    rerender(page('button'));
    expect(ariaOf(trigger())).toBe(ARIA[part].button);
  });

  it('is right once opened, when the component changed its element by itself', () => {
    let become: (kind: Kind) => void = noop;
    const Changing = React.forwardRef<HTMLElement, Record<string, unknown>>(function Changing(props, ref) {
      const [kind, setKind] = useState<Kind>('button');
      become = setKind;
      return <AppTrigger ref={ref} kind={kind} {...props} />;
    });
    render(AROUND[part](<Changing />));
    act(() => become('input'));
    fireEvent.click(trigger());
    expect(ariaOf(trigger())).toBe('');
    expect(trigger()).toHaveAttribute('aria-controls', document.querySelector('.vane-popup')!.id);
  });

  it('a component that swaps for another one takes the ARIA of the new element', () => {
    const { rerender } = render(AROUND[part](<Input aria-label="Search" data-trigger="" />));
    expect(ariaOf(trigger())).toBe('');
    rerender(AROUND[part](<Button data-trigger="">Open</Button>));
    expect(ariaOf(trigger())).toBe(ARIA[part].button);
    rerender(AROUND[part](<AppTrigger kind="div" />));
    expect(ariaOf(trigger())).toBe('');
    rerender(AROUND[part](<Input type="submit" data-trigger="" />));
    expect(ariaOf(trigger())).toBe(ARIA[part].button);
  });

  it('still tells the developer once about one that is no button, also when it turns into one later', () => {
    const { rerender } = render(page('button'));
    expect(warnings).not.toHaveBeenCalled();
    rerender(page('div'));
    rerender(page('div'));
    expect(warnings.mock.calls.map(call => String(call[0]))).toEqual([expect.stringContaining(`the trigger of <${part}> renders <div>`)]);
  });
});

describe('a popup that was closed on the first render is named by its trigger', () => {
  const name = () => {
    const popup = document.querySelector('.vane-popup')!;
    const ids = popup.getAttribute('aria-labelledby');
    return ids ? ids.split(' ').map(id => document.getElementById(id)?.textContent).join(' ') : popup.getAttribute('aria-label');
  };
  const NAMED: Record<string, [React.ReactElement, string]> = {
    'a Button': [<Button data-trigger="">Filters</Button>, 'Filters'],
    'a Button with an id': [<Button data-trigger="" id="mine">Filters</Button>, 'Filters'],
    'an Input with an aria-label': [<Input data-trigger="" aria-label="Search" />, 'Search'],
    'an Input with a placeholder': [<Input data-trigger="" placeholder="Find" />, 'Find'],
    'a component that renders an input': [<AppTrigger kind="input" />, 'Search'],
    'a component that renders a div': [<AppTrigger kind="div" />, 'Open'],
  };

  it.each(WAYS.flatMap(way => Object.keys(NAMED).map(trigger => [trigger, way] as const)))('%s, %s', (key, way) => {
    const [element, expected] = NAMED[key];
    for (const part of PARTS) {
      const { unmount } = DRAW[way](AROUND[part](element));
      fireEvent.click(trigger());
      expect([part, name()]).toEqual([part, expected]);
      unmount();
    }
  });

  it('by the label around the field, and by one that changed while it was closed', () => {
    const page = (label: string) => AROUND.PopupTrigger(<Input data-trigger="" aria-label={label} />);
    const { rerender, unmount } = render(page('First'));
    rerender(page('Second'));
    fireEvent.click(trigger());
    expect(name()).toBe('Second');
    unmount();

    render(<Label>Country{AROUND.PopupTrigger(<Input data-trigger="" />)}</Label>);
    fireEvent.click(trigger());
    expect(name()).toContain('Country');
  });

  it('a Tooltip describes its trigger, whatever the trigger is', () => {
    for (const element of [TRIGGERS['a Button'], TRIGGERS['an Input'], <AppTrigger key="div" kind="div" />]) {
      const page = (open: boolean) => <Tooltip content="Hint" open={open}>{element}</Tooltip>;
      const { rerender, unmount } = render(page(false));
      expect(document.querySelector('[aria-describedby]')).toBeNull();
      rerender(page(true));
      expect(document.querySelector('[aria-describedby]')).toHaveAttribute('aria-describedby', screen.getByRole('tooltip').id);
      unmount();
    }
  });
});

/** Every kind of overlay, open or not, `id` on the part that is stacked. */
const OVERLAYS: Record<string, (open: boolean, id: string, props?: { keepMounted?: boolean; noAnimation?: boolean; onEnterComplete?: () => void }) => React.ReactNode> = {
  Tooltip: (open, id, props) => (
    <Tooltip open={open} onOpenChange={noop} content={`text ${id}`} popupProps={{ 'data-testid': id, ...props } as object}><Button>Save</Button></Tooltip>
  ),
  Menu: (open, id, props) => (
    <Menu open={open} onOpenChange={noop} trigger={<Button>Actions</Button>} data-testid={id} {...props}><MenuItem>{`text ${id}`}</MenuItem></Menu>
  ),
  PopupTrigger: (open, id, props) => (
    <PopupTrigger open={open} onOpenChange={noop} content={`text ${id}`} popupProps={{ 'data-testid': id, ...props } as object}><Button>Open</Button></PopupTrigger>
  ),
  Popup: (open, id, props) => <Anchored>{ref => <Popup open={open} onClose={noop} anchorRef={ref} aria-label="Popup" data-testid={id} {...props}>{`text ${id}`}</Popup>}</Anchored>,
  Modal: (open, id, props) => (
    <Modal open={open} onClose={noop} aria-label="Modal" overlayProps={{ 'data-testid': id } as object} {...props}>{`text ${id}`}</Modal>
  ),
  Overlay: (open, id, props) => <Overlay open={open} onClose={noop} data-testid={id} {...props}>{`text ${id}`}</Overlay>,
};
const KINDS = Object.keys(OVERLAYS);

function Anchored({ children }: { children: (ref: React.RefObject<HTMLButtonElement | null>) => React.ReactNode }) {
  const ref = useRef<HTMLButtonElement>(null);
  return <><button ref={ref}>anchor</button>{children(ref)}</>;
}

/** Opens what it holds as soon as it is on the page, in the effect a test asks for. */
function OpensItself({ kind, id = 'it', effect }: { kind: string; id?: string; effect: typeof useEffect }) {
  const [open, setOpen] = useState(false);
  effect(() => setOpen(true), []);
  return <>{OVERLAYS[kind](open, id, { noAnimation: true })}</>;
}

describe.each(KINDS)('%s: opened early, it opens as one opened later', (kind) => {
  const expectOpen = () => {
    const overlay = screen.getByTestId('it');
    expect(overlay).toHaveTextContent('text it');
    expect(overlay).not.toHaveAttribute('aria-hidden');
    expect(overlay.closest('body > *')).toBe(kind === 'Modal' || kind === 'Overlay' ? overlay : overlay.closest('.vane-popup'));
  };

  it.each(WAYS)('open on the first render, %s', (way) => {
    DRAW[way](<>{OVERLAYS[kind](true, 'it', { noAnimation: true })}</>);
    expectOpen();
  });

  it.each(WAYS.flatMap(way => [['a layout effect', useLayoutEffect, way], ['an effect', useEffect, way]] as const))(
    'by %s of its parent (%s), %s', (_name, effect, way) => {
      DRAW[way](<OpensItself kind={kind} effect={effect as typeof useEffect} />);
      expectOpen();
    }
  );

  it('in StrictMode, by the first render and by an effect', () => {
    const { unmount } = render(<StrictMode>{OVERLAYS[kind](true, 'it', { noAnimation: true })}</StrictMode>);
    expectOpen();
    unmount();
    expect(screen.queryByTestId('it')).toBeNull();
    render(<StrictMode><OpensItself kind={kind} effect={useEffect} /></StrictMode>);
    expectOpen();
  });

  it('in a part of the page that is taken over later than the rest', async () => {
    let arrive: () => void = noop;
    let waiting = false;
    const arrived = new Promise<void>(resolve => { arrive = () => { waiting = false; resolve(); }; });
    function Late({ children }: { children: React.ReactNode }) {
      if (waiting) throw arrived;
      return <>{children}</>;
    }
    const page = (open: boolean) => (
      <div><Text>Page</Text><Suspense fallback={<Text>Wait</Text>}><Late>{OVERLAYS[kind](open, 'it', { noAnimation: true })}</Late></Suspense></div>
    );
    const container = document.createElement('div');
    document.body.appendChild(container);
    container.innerHTML = renderToString(page(true));
    waiting = true;
    render(page(true), { container, hydrate: true });
    expect(screen.queryByTestId('it')).toBeNull();
    await act(async () => { arrive(); await arrived; });
    expectOpen();
  });

  it('with its opening animation, and one call when it is over', () => {
    jest.useFakeTimers();
    const entered = jest.fn();
    render(<>{OVERLAYS[kind](true, 'it', { onEnterComplete: entered })}</>);
    const stateful = () => {
      const overlay = screen.getByTestId('it');
      return overlay.hasAttribute('data-state') ? overlay : overlay.querySelector('[data-state]')!;
    };
    expect(stateful()).toHaveAttribute('data-state', 'entering');
    expect(entered).not.toHaveBeenCalled();
    act(() => { jest.advanceTimersByTime(1000); });
    expect(stateful()).toHaveAttribute('data-state', 'entered');
    expect(entered).toHaveBeenCalledTimes(1);
  });
});

describe('closed content that is kept on the page', () => {
  it.each(['Popup', 'Modal', 'Overlay'].flatMap(kind => WAYS.map(way => [kind, way] as const)))(
    '%s: is in <body>, hidden, after the first render, %s', (kind, way) => {
      DRAW[way](<>{OVERLAYS[kind](false, 'it', { keepMounted: true })}</>);
      const kept = screen.getByTestId('it');
      expect(kept).toHaveTextContent('text it');
      expect(kept).toHaveAttribute('aria-hidden', 'true');
      expect(kept.parentElement).toBe(document.body);
    }
  );

  it.each(['Popup', 'Modal', 'Overlay'])('%s: is the same element once it opens', (kind) => {
    const { rerender } = render(<>{OVERLAYS[kind](false, 'it', { keepMounted: true })}</>);
    const kept = screen.getByTestId('it');
    rerender(<>{OVERLAYS[kind](true, 'it', { keepMounted: true })}</>);
    expect(screen.getByTestId('it')).toBe(kept);
    expect(kept).not.toHaveAttribute('aria-hidden');
  });
});

// Opened by one click they are in topLayer.test.tsx; here one or both open before the page has settled.
describe('two overlays that open together keep the order of the page', () => {
  const place = (id: string) => Number(screen.getByTestId(id).style.getPropertyValue('--z-index'));
  const pairs = KINDS.flatMap(first => KINDS.map(second => [first, second] as const));

  function OpensTogether({ first, second, effect }: { first: string; second: string; effect?: typeof useEffect }) {
    const [open, setOpen] = useState(!effect);
    (effect ?? useEffect)(() => setOpen(true), []);
    return <>{OVERLAYS[first](open, 'one', { noAnimation: true })}{OVERLAYS[second](open, 'two', { noAnimation: true })}</>;
  }

  function OneBeforeBoth({ first, second, usedBefore }: { first: string; second: string; usedBefore: 'one' | 'two' }) {
    const [both, setBoth] = useState(false);
    const [one, setOne] = useState(false);
    return (
      <>
        <button onClick={() => setOne(on => !on)}>one</button>
        <button onClick={() => setBoth(on => !on)}>both</button>
        {OVERLAYS[first](both || (one && usedBefore === 'one'), 'one', { noAnimation: true })}
        {OVERLAYS[second](both || (one && usedBefore === 'two'), 'two', { noAnimation: true })}
      </>
    );
  }

  it.each(pairs)('%s, then %s: open on the first render, or by an effect of it', (first, second) => {
    for (const effect of [undefined, useLayoutEffect, useEffect] as const) {
      const { unmount } = render(<OpensTogether first={first} second={second} effect={effect} />);
      expect(place('one')).toBeGreaterThan(0);
      expect(place('two')).toBeGreaterThan(place('one'));
      unmount();
    }
  });

  it.each(pairs)('%s, then %s: one has been open before, the other never', (first, second) => {
    for (const usedBefore of ['one', 'two'] as const) {
      const { unmount } = render(<OneBeforeBoth first={first} second={second} usedBefore={usedBefore} />);
      const press = (name: string) => fireEvent.click(screen.getByText(name));
      press('one');
      expect(screen.getByTestId(usedBefore)).toBeInTheDocument();
      press('one');
      expect(screen.queryByTestId(usedBefore)).toBeNull();
      press('both');
      expect([usedBefore, place('two') > place('one')]).toEqual([usedBefore, true]);
      unmount();
    }
  });
});

it('a field in a Field opens a popup named by its label', () => {
  render(<Field label="City"><PopupTrigger content={<Text>Popup</Text>}><Input data-trigger="" /></PopupTrigger></Field>);
  fireEvent.click(trigger());
  const ids = document.querySelector('.vane-popup')!.getAttribute('aria-labelledby')!;
  expect(document.getElementById(ids)).toHaveTextContent('City');
});
