import '@testing-library/jest-dom';
import { StrictMode, createRef, version, type ReactElement, type Ref, type RefCallback } from 'react';
import { render } from '@testing-library/react';
import {
  Accordion, AccordionItem, Button, Card, Checkbox, Input, Menu, MenuItem, Modal, Overlay, Popup, PopupTrigger, Radio,
  SegmentedControl, SegmentedControlItem, Select, Switch, Text, ThemeProvider, Tooltip,
} from '../../index';

/** React 18 ignores what a ref callback returns and calls it with null instead. */
const RUNS_CLEANUP = Number(version.split('.')[0]) >= 19;
const LET_GO = RUNS_CLEANUP ? 'cleanup' : 'null';

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- one list for the refs of every element
type AnyRef = Ref<any>;

const anchorRef = createRef<HTMLButtonElement>();

/** Every component that shares its own ref with the app's. Button hands the ref straight to React. */
const COMPONENTS: Record<string, (ref: AnyRef) => ReactElement> = {
  Button: ref => <Button ref={ref}>Save</Button>,
  Checkbox: ref => <Checkbox ref={ref} aria-label="Agree" />,
  Radio: ref => <Radio ref={ref} aria-label="Monthly" />,
  Switch: ref => <Switch ref={ref} aria-label="Wi-Fi" />,
  Input: ref => <Input ref={ref} aria-label="Price" prefix="$" />,
  Select: ref => <Select ref={ref} aria-label="Plan"><option>Pro</option></Select>,
  Card: ref => <Card ref={ref}>Card</Card>,
  SegmentedControlItem: ref => (
    <SegmentedControl aria-label="View"><SegmentedControlItem ref={ref} value="list">List</SegmentedControlItem></SegmentedControl>
  ),
  AccordionItem: ref => <Accordion><AccordionItem ref={ref} title="Terms">Text</AccordionItem></Accordion>,
  Overlay: ref => <Overlay ref={ref} open noAnimation><Text>Overlay</Text></Overlay>,
  Modal: ref => <Modal ref={ref} open noAnimation title="Title"><Text>Modal</Text></Modal>,
  Popup: ref => <Popup ref={ref} open noAnimation aria-label="Popup" anchorRef={anchorRef}><Text>Popup</Text></Popup>,
  Tooltip: ref => <Tooltip ref={ref} content="Hint"><Button>Save</Button></Tooltip>,
};

/** The app's ref on the element that opens something, which the library clones. */
const TRIGGERS: Record<string, (ref: AnyRef) => ReactElement> = {
  'the trigger of a Menu': ref => <Menu trigger={<Button ref={ref}>Actions</Button>}><MenuItem>Edit</MenuItem></Menu>,
  'the trigger of a PopupTrigger': ref => <PopupTrigger content={<Text>Popup</Text>}><Button ref={ref}>Open</Button></PopupTrigger>,
  'the child of a Tooltip': ref => <Tooltip content="Hint"><Button ref={ref}>Save</Button></Tooltip>,
  'the child of a Tooltip around a Menu': ref => (
    <Tooltip content="Hint"><Menu trigger={<Button ref={ref}>Actions</Button>}><MenuItem>Edit</MenuItem></Menu></Tooltip>
  ),
  'a Checkbox under a Tooltip': ref => <Tooltip content="Hint"><Checkbox ref={ref} aria-label="Agree" /></Tooltip>,
};

const EVERY = Object.entries({ ...COMPONENTS, ...TRIGGERS });
const wrap = (ui: ReactElement) => <ThemeProvider>{ui}</ThemeProvider>;

/** A ref callback of the app's that writes down each call and hands back a cleanup. */
function loggingRef(log: string[]): RefCallback<HTMLElement> {
  return node => {
    log.push(node ? 'node' : 'null');
    return () => { log.push('cleanup'); };
  };
}

describe('a ref callback that returns a cleanup', () => {
  it.each(EVERY)('is attached once over the renders of %s and let go of once', (_, draw) => {
    const log: string[] = [];
    const ref = loggingRef(log);
    const { rerender, unmount } = render(wrap(draw(ref)));
    rerender(wrap(draw(ref)));
    rerender(wrap(draw(ref)));
    expect(log).toEqual(['node']);
    unmount();
    expect(log).toEqual(['node', LET_GO]);
  });

  it.each(EVERY)('is let go of when another ref takes its place on %s', (_, draw) => {
    const log: string[] = [];
    const next = createRef<HTMLElement>();
    const { rerender } = render(wrap(draw(loggingRef(log))));
    rerender(wrap(draw(next)));
    expect(log).toEqual(['node', LET_GO]);
    expect(next.current).toBeInstanceOf(HTMLElement);
  });

  it('is balanced in StrictMode, which attaches a ref twice on React 19', () => {
    const log: string[] = [];
    const ref = loggingRef(log);
    const { unmount } = render(<StrictMode>{wrap(<Checkbox ref={ref} aria-label="Agree" />)}</StrictMode>);
    unmount();
    expect(log.filter(entry => entry === 'node')).toHaveLength(log.filter(entry => entry === LET_GO).length);
    expect(log.filter(entry => entry !== 'node' && entry !== LET_GO)).toEqual([]);
  });
});

describe('a ref callback without a cleanup', () => {
  it.each(EVERY)('gets the element once and null at the end on %s', (_, draw) => {
    const calls: Array<HTMLElement | null> = [];
    const ref = (node: HTMLElement | null) => { calls.push(node); };
    const { rerender, unmount } = render(wrap(draw(ref)));
    rerender(wrap(draw(ref)));
    expect(calls).toEqual([expect.any(HTMLElement)]);
    unmount();
    expect(calls).toEqual([expect.any(HTMLElement), null]);
  });
});

describe('a ref object', () => {
  it.each(EVERY)('holds the element of %s and is emptied at the end', (_, draw) => {
    const ref = createRef<HTMLElement>();
    const { rerender, unmount } = render(wrap(draw(ref)));
    rerender(wrap(draw(ref)));
    expect(ref.current).toBeInstanceOf(HTMLElement);
    unmount();
    expect(ref.current).toBeNull();
  });
});

// The library's own ref on the element has to follow when the app's ref returns a cleanup.
it('places the focus on the current trigger after the app gave it another key', () => {
  const ref = loggingRef([]);
  const draw = (key: string, open: boolean) => wrap(
    <Menu open={open} onOpenChange={() => {}} noAnimation trigger={<Button key={key} ref={ref}>{key}</Button>}>
      <MenuItem>Edit</MenuItem>
    </Menu>,
  );
  const { rerender, getByRole } = render(draw('first', true));
  rerender(draw('second', true));
  rerender(draw('second', false));
  expect(getByRole('button', { name: 'second' })).toHaveFocus();
});
