import '@testing-library/jest-dom';
import { render, screen, fireEvent, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import {
  Button,
  Col,
  Input,
  Link,
  Menu,
  MenuItem,
  Modal,
  PopupTrigger,
  Text,
  ThemeProvider,
  Tooltip,
  defaultTheme,
} from '../../index';
import { resetStackCount } from '../utils/stackingContext';
import { resetOverlayStack } from '../utils/overlayStack';
import { resetEscapeStack } from '../utils/escapeStack';
import { getTabSequence } from '../utils/focusTrap';

// Keyboard and focus model of the popups, over time: where focus goes when a popup opens and closes
// from the pointer, from focus and from the keyboard, and the order Tab walks with a popup open.
// jsdom has no showPopover, so the popup Tab order here is the library's own (the one engines
// without showPopover({ source }) get); e2e/popup-keyboard.spec.ts walks both in a browser.

const wrap = (ui: React.ReactElement) => render(<ThemeProvider theme={defaultTheme}>{ui}</ThemeProvider>);
const sleep = (ms: number) => act(() => new Promise<void>((r) => setTimeout(r, ms)));
const testIds = (els: HTMLElement[]) => els.map((el) => el.getAttribute('data-testid') ?? el.className);

let offsetParent: PropertyDescriptor | undefined;
beforeEach(() => {
  resetStackCount();
  resetOverlayStack();
  resetEscapeStack();
  // jsdom has no layout, so every element reports offsetParent === null and counts as not
  // focusable; report a parent instead (an element in a hidden popup still reports none)
  offsetParent = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetParent');
  Object.defineProperty(HTMLElement.prototype, 'offsetParent', {
    configurable: true,
    get(this: HTMLElement) { return this.closest('.hidden') ? null : this.parentNode; },
  });
});
afterEach(() => {
  if (offsetParent) Object.defineProperty(HTMLElement.prototype, 'offsetParent', offsetParent);
});

describe('a pointer passing over a hover trigger does not move focus', () => {
  it('leaves focus where it was when a hovered Tooltip closes', async () => {
    wrap(<Tooltip content="Save the file" openDelay={0} closeDelay={0}><Button>Save</Button></Tooltip>);
    const button = screen.getByRole('button', { name: 'Save' });
    await act(async () => { fireEvent.mouseEnter(button); });
    expect(screen.getByRole('tooltip')).toBeInTheDocument();
    await act(async () => { fireEvent.mouseLeave(button); });
    await sleep(400);
    expect(document.querySelector('[role="tooltip"]')).toBeNull();
    expect(document.activeElement).toBe(document.body);
  });

  it('does not focus a hovered Input trigger, where the next key would type', async () => {
    wrap(<Tooltip content="Your full name" openDelay={0} closeDelay={0}><Input aria-label="Name" /></Tooltip>);
    const input = screen.getByRole('textbox', { name: 'Name' });
    await act(async () => { fireEvent.mouseEnter(input); });
    await act(async () => { fireEvent.mouseLeave(input); });
    await sleep(400);
    expect(input).not.toHaveFocus();
  });

  it('leaves focus where it was when Escape closes a tooltip shown by the pointer', async () => {
    wrap(
      <>
        <Button data-testid="elsewhere">Elsewhere</Button>
        <Tooltip content="Save the file" openDelay={0} closeDelay={0}><Button>Save</Button></Tooltip>
      </>,
    );
    const elsewhere = screen.getByTestId('elsewhere');
    act(() => { elsewhere.focus(); });
    await act(async () => { fireEvent.mouseEnter(screen.getByRole('button', { name: 'Save' })); });
    expect(screen.getByRole('tooltip')).toBeInTheDocument();
    await act(async () => { fireEvent.keyDown(document.body, { key: 'Escape' }); });
    await sleep(400);
    expect(document.querySelector('[role="tooltip"]')).toBeNull();
    expect(elsewhere).toHaveFocus();
  });

  it('leaves focus where it was when a hover card the pointer passed over closes', async () => {
    wrap(
      <PopupTrigger triggerOnHover closeDelay={0} popup={<Col><Text>Ada</Text><Button>Follow</Button></Col>}>
        <Button>@ada</Button>
      </PopupTrigger>,
    );
    const trigger = screen.getByRole('button', { name: '@ada' });
    await act(async () => { fireEvent.mouseEnter(trigger); });
    expect(screen.getByRole('button', { name: 'Follow' })).toBeInTheDocument();
    await act(async () => { fireEvent.mouseLeave(trigger); });
    await sleep(400);
    expect(trigger).not.toHaveFocus();
  });
});

describe('focus that moves on is not sent back', () => {
  // What a Tab press does in a browser: focusout with the next control as relatedTarget, while
  // document.activeElement is already <body>; React runs the close and its effects inside that
  // event, before focus lands on the next control. jsdom keeps the field focused, so the test
  // reports <body> for the duration of the event and watches for a call to focus() on the field.
  const tabOut = (from: HTMLElement, to: HTMLElement | null) => {
    const activeElement = jest.spyOn(document, 'activeElement', 'get').mockReturnValue(document.body);
    fireEvent.focusOut(from, { relatedTarget: to });
    activeElement.mockRestore();
  };

  it('does not send focus back to a field with a focus popup when Tab moves on', async () => {
    wrap(
      <>
        <PopupTrigger triggerOnFocus popup={<Text>Suggestions</Text>}>
          <Input aria-label="Search" />
        </PopupTrigger>
        <Button>After</Button>
      </>,
    );
    const input = screen.getByRole('textbox', { name: 'Search' });
    await act(async () => { input.focus(); });
    expect(screen.getByText('Suggestions')).toBeInTheDocument();
    const focusSpy = jest.spyOn(input, 'focus');
    tabOut(input, screen.getByRole('button', { name: 'After' }));
    expect(focusSpy).not.toHaveBeenCalled();
  });

  it('does not send focus back to the field when a press on the page takes it', async () => {
    wrap(
      <PopupTrigger triggerOnFocus popup={<Text>Suggestions</Text>}>
        <Input aria-label="Search" />
      </PopupTrigger>,
    );
    const input = screen.getByRole('textbox', { name: 'Search' });
    await act(async () => { input.focus(); });
    const focusSpy = jest.spyOn(input, 'focus');
    tabOut(input, null);
    expect(focusSpy).not.toHaveBeenCalled();
  });

  it('does not send focus back to the trigger when Tab leaves a hover card from its last control', async () => {
    wrap(
      <>
        <PopupTrigger triggerOnHover closeDelay={0} popup={<Col><Button>Follow</Button></Col>}>
          <Button>@ada</Button>
        </PopupTrigger>
        <Button>After</Button>
      </>,
    );
    const trigger = screen.getByRole('button', { name: '@ada' });
    await act(async () => { trigger.focus(); });
    const follow = screen.getByRole('button', { name: 'Follow' });
    await act(async () => { follow.focus(); });
    const focusSpy = jest.spyOn(trigger, 'focus');
    tabOut(follow, screen.getByRole('button', { name: 'After' }));
    expect(focusSpy).not.toHaveBeenCalled();
  });

  it('still sends focus back to the trigger when focus in a click popup drops to the body', async () => {
    jest.useFakeTimers();
    try {
      wrap(
        <PopupTrigger popup={<Col><Button>Open only</Button></Col>}>
          <Button>Filters</Button>
        </PopupTrigger>,
      );
      const trigger = screen.getByRole('button', { name: 'Filters' });
      fireEvent.click(trigger);
      act(() => { jest.advanceTimersByTime(50); });
      const inside = screen.getByRole('button', { name: 'Open only' });
      expect(inside).toHaveFocus();
      // a press on something that takes no focus: focus drops to the body, the popup closes
      act(() => { inside.blur(); });
      act(() => { fireEvent.mouseDown(document.body); jest.advanceTimersByTime(400); });
      expect(trigger).toHaveFocus();
    } finally {
      jest.useRealTimers();
    }
  });

  it('does not send focus back to a click popup trigger after Tab has left the popup', async () => {
    jest.useFakeTimers();
    try {
      wrap(
        <>
          <PopupTrigger popup={<Col><Button>Open only</Button></Col>}>
            <Button>Filters</Button>
          </PopupTrigger>
          <Button>After</Button>
        </>,
      );
      const trigger = screen.getByRole('button', { name: 'Filters' });
      fireEvent.click(trigger);
      act(() => { jest.advanceTimersByTime(50); });
      const inside = screen.getByRole('button', { name: 'Open only' });
      const after = screen.getByRole('button', { name: 'After' });
      // Tab moved on to After; then a press on the page closes the popup
      act(() => { after.focus(); });
      act(() => { after.blur(); });
      const focusSpy = jest.spyOn(trigger, 'focus');
      act(() => { fireEvent.mouseDown(document.body); });
      act(() => { jest.advanceTimersByTime(400); });
      expect(inside).not.toBeInTheDocument();
      expect(focusSpy).not.toHaveBeenCalled();
    } finally {
      jest.useRealTimers();
    }
  });
});

describe('popup Tab order', () => {
  it('puts a popup\'s content right after its trigger', async () => {
    wrap(
      <>
        <Button data-testid="before">Before</Button>
        <PopupTrigger popup={<Col><Button data-testid="in1">One</Button><Button data-testid="in2">Two</Button></Col>}>
          <Button data-testid="trigger">Filters</Button>
        </PopupTrigger>
        <Button data-testid="after">After</Button>
      </>,
    );
    await act(async () => { fireEvent.click(screen.getByTestId('trigger')); });
    expect(testIds(getTabSequence(document.body))).toEqual(['before', 'trigger', 'in1', 'in2', 'after']);
  });

  it('walks Tab and Shift+Tab into, through and out of a click popup', async () => {
    const user = userEvent.setup();
    wrap(
      <>
        <Button data-testid="before">Before</Button>
        <PopupTrigger popup={<Col><Button data-testid="in1">One</Button><Button data-testid="in2">Two</Button></Col>}>
          <Button data-testid="trigger">Filters</Button>
        </PopupTrigger>
        <Button data-testid="after">After</Button>
      </>,
    );
    await user.click(screen.getByTestId('trigger'));
    await sleep(50);
    expect(screen.getByTestId('in1')).toHaveFocus();
    await user.tab();
    expect(screen.getByTestId('in2')).toHaveFocus();
    await user.tab();
    expect(screen.getByTestId('after')).toHaveFocus();
    await user.tab({ shift: true });
    expect(screen.getByTestId('in2')).toHaveFocus();
    await user.tab({ shift: true });
    await user.tab({ shift: true });
    expect(screen.getByTestId('trigger')).toHaveFocus();
    await user.tab({ shift: true });
    expect(screen.getByTestId('before')).toHaveFocus();
  });

  it('reaches the controls of a hover card from its trigger', async () => {
    const user = userEvent.setup();
    wrap(
      <>
        <Button data-testid="before">Before</Button>
        <PopupTrigger triggerOnHover popup={<Col><Text>Ada</Text><Link href="#p" data-testid="in1">Profile</Link></Col>}>
          <Button data-testid="trigger">@ada</Button>
        </PopupTrigger>
        <Button data-testid="after">After</Button>
      </>,
    );
    act(() => { screen.getByTestId('before').focus(); });
    await user.tab();
    expect(screen.getByTestId('trigger')).toHaveFocus();
    await user.tab();
    expect(screen.getByTestId('in1')).toHaveFocus();
    await user.tab();
    expect(screen.getByTestId('after')).toHaveFocus();
  });

  it('places a popup opened from inside a popup after its own trigger', async () => {
    wrap(
      <>
        <PopupTrigger
          popup={(
            <Col>
              <Button data-testid="in1">Sort</Button>
              <PopupTrigger popup={<Col><Button data-testid="inner">Newest</Button></Col>}>
                <Button data-testid="in2">Order</Button>
              </PopupTrigger>
              <Button data-testid="in3">Reset</Button>
            </Col>
          )}
        >
          <Button data-testid="trigger">View</Button>
        </PopupTrigger>
        <Button data-testid="after">After</Button>
      </>,
    );
    await act(async () => { fireEvent.click(screen.getByTestId('trigger')); });
    await act(async () => { fireEvent.click(screen.getByTestId('in2')); });
    expect(testIds(getTabSequence(document.body))).toEqual(['trigger', 'in1', 'in2', 'inner', 'in3', 'after']);
  });

  it('counts a popup opened from a dialog as part of the dialog, after its trigger', async () => {
    wrap(
      <Modal open onClose={() => {}} aria-label="Report" noAnimation data-testid="modal">
        <Button data-testid="first">Refresh</Button>
        <PopupTrigger popup={<Col><Button data-testid="in1">CSV</Button></Col>}>
          <Button data-testid="trigger">Export</Button>
        </PopupTrigger>
      </Modal>,
    );
    await act(async () => { fireEvent.click(screen.getByTestId('trigger')); });
    const dialog = screen.getByRole('dialog', { name: 'Report' });
    expect(testIds(getTabSequence(dialog)).filter((id) => !id.includes('vane-'))).toEqual(['first', 'trigger', 'in1']);
  });

  it('takes a closing popup out of the Tab order while it animates out', async () => {
    wrap(
      <PopupTrigger popup={<Col><Button>One</Button></Col>} popupProps={{ 'data-testid': 'popup' } as Record<string, unknown>}>
        <Button>Filters</Button>
      </PopupTrigger>,
    );
    const trigger = screen.getByRole('button', { name: 'Filters' });
    await act(async () => { fireEvent.click(trigger); });
    expect(screen.getByTestId('popup')).not.toHaveAttribute('inert');
    await act(async () => { fireEvent.click(trigger); });
    // still in the document for its exit animation, but inert
    expect(screen.getByTestId('popup')).toHaveAttribute('inert');
    await sleep(300);
    expect(screen.queryByTestId('popup')).toBeNull();
  });
});

describe('the scroll box of a popup', () => {
  const sizes = (scrollHeight: number, clientHeight: number) => {
    const s = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'scrollHeight');
    const c = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'clientHeight');
    Object.defineProperty(HTMLElement.prototype, 'scrollHeight', { configurable: true, get: () => scrollHeight });
    Object.defineProperty(HTMLElement.prototype, 'clientHeight', { configurable: true, get: () => clientHeight });
    return () => {
      if (s) Object.defineProperty(HTMLElement.prototype, 'scrollHeight', s);
      if (c) Object.defineProperty(HTMLElement.prototype, 'clientHeight', c);
    };
  };
  const scrollBox = () => document.querySelector('.vane-popup-scroll') as HTMLElement;

  it('is not a Tab stop when its content fits', async () => {
    wrap(<PopupTrigger open popup={<Text>Short</Text>}><Button>Open</Button></PopupTrigger>);
    await act(async () => {});
    expect(scrollBox()).not.toHaveAttribute('tabindex');
  });

  it('is a Tab stop when its content overflows and has no control to scroll it', async () => {
    const restore = sizes(800, 300);
    try {
      wrap(<PopupTrigger open popup={<Text>Long notes</Text>}><Button>Open</Button></PopupTrigger>);
      await act(async () => {});
      expect(scrollBox()).toHaveAttribute('tabindex', '0');
    } finally {
      restore();
    }
  });

  it('is not a Tab stop when the content that overflows has controls of its own', async () => {
    const restore = sizes(800, 300);
    try {
      wrap(<PopupTrigger open popup={<Col><Text>Long notes</Text><Button>Reply</Button></Col>}><Button>Open</Button></PopupTrigger>);
      await act(async () => {});
      expect(scrollBox()).not.toHaveAttribute('tabindex');
    } finally {
      restore();
    }
  });

  it('is never a Tab stop in a menu or a tooltip', async () => {
    const restore = sizes(800, 300);
    try {
      wrap(
        <>
          <Menu trigger={<Button>Actions</Button>} defaultOpen><MenuItem>Rename</MenuItem></Menu>
          <Tooltip content="Long hint" open><Button>Hint</Button></Tooltip>
        </>,
      );
      await act(async () => {});
      for (const box of Array.from(document.querySelectorAll('.vane-popup-scroll'))) {
        expect(box).not.toHaveAttribute('tabindex');
      }
    } finally {
      restore();
    }
  });
});
