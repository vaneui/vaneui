import '@testing-library/jest-dom';
import { render, fireEvent, act, screen } from '@testing-library/react';

import { Tooltip, Button, PopupTrigger, Text, ThemeProvider, defaultTheme } from '../../index';
import { resetStackCount } from '../utils/stackingContext';
import { resetOverlayStack } from '../utils/overlayStack';
import { resetEscapeStack } from '../utils/escapeStack';

// A tooltip is for a hovering pointer and for keyboard focus. A tap (touch) does not open it, and
// keyboard focus shows it at once, so the trigger is described as focus lands.

const wrap = (ui: React.ReactElement) => <ThemeProvider theme={defaultTheme}>{ui}</ThemeProvider>;

// jsdom has no PointerEvent, so pointerType would be lost: a minimal one that keeps it
const hadPointerEvent = 'PointerEvent' in window;
beforeAll(() => {
  if (hadPointerEvent) return;
  class TestPointerEvent extends MouseEvent {
    pointerType: string;
    constructor(type: string, init: PointerEventInit = {}) {
      super(type, init);
      this.pointerType = init.pointerType ?? '';
    }
  }
  (window as unknown as { PointerEvent: typeof TestPointerEvent }).PointerEvent = TestPointerEvent;
});
afterAll(() => {
  if (!hadPointerEvent) delete (window as unknown as { PointerEvent?: unknown }).PointerEvent;
});

beforeEach(() => {
  jest.useFakeTimers();
  resetStackCount();
  resetOverlayStack();
  resetEscapeStack();
});

afterEach(() => {
  jest.useRealTimers();
});

const wait = (ms: number) => act(() => { jest.advanceTimersByTime(ms); });

const save = () => wrap(
  <Tooltip content="Save the draft">
    <Button>Save</Button>
  </Tooltip>
);

describe('Tooltip and touch', () => {
  it('should not open on a tap', () => {
    render(save());
    const trigger = screen.getByRole('button', { name: 'Save' });

    // what a tap fires: pointer events of type touch, then the compatibility mouse events and focus
    fireEvent.pointerEnter(trigger, { pointerType: 'touch' });
    fireEvent.pointerDown(trigger, { pointerType: 'touch' });
    fireEvent.mouseEnter(trigger);
    fireEvent.focus(trigger);
    wait(1000);

    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  it('should still open for a mouse that hovers after a tap elsewhere', () => {
    render(save());
    const trigger = screen.getByRole('button', { name: 'Save' });
    fireEvent.pointerDown(trigger, { pointerType: 'touch' });
    fireEvent.blur(trigger);

    fireEvent.pointerEnter(trigger, { pointerType: 'mouse' });
    fireEvent.mouseEnter(trigger);
    wait(400);

    expect(screen.getByRole('tooltip')).toBeInTheDocument();
  });

  it('should leave a hover PopupTrigger that is not a tooltip opening on a tap', () => {
    render(wrap(
      <PopupTrigger triggerOnHover popup={<Text>Profile card</Text>}>
        <Button>Ada</Button>
      </PopupTrigger>
    ));
    const trigger = screen.getByRole('button', { name: 'Ada' });
    fireEvent.pointerDown(trigger, { pointerType: 'touch' });
    fireEvent.mouseEnter(trigger);
    wait(400);

    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });
});

describe('Tooltip and keyboard focus', () => {
  it('should describe the trigger as soon as keyboard focus lands on it', () => {
    render(save());
    const trigger = screen.getByRole('button', { name: 'Save' });

    // jsdom has no input modality: treat the focus as keyboard focus
    const matches = Element.prototype.matches;
    const spy = jest.spyOn(Element.prototype, 'matches').mockImplementation(function (this: Element, selector: string) {
      return selector === ':focus-visible' ? this === trigger : matches.call(this, selector);
    });
    fireEvent.focus(trigger);
    spy.mockRestore();

    const tooltip = screen.getByRole('tooltip');
    expect(trigger).toHaveAttribute('aria-describedby', tooltip.id);
  });

  it('should keep the open delay for focus a pointer press gave', () => {
    render(save());
    const trigger = screen.getByRole('button', { name: 'Save' });
    fireEvent.focus(trigger);
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();

    wait(400);
    expect(screen.getByRole('tooltip')).toBeInTheDocument();
  });
});
