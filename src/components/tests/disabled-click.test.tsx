import '@testing-library/jest-dom';
import { forwardRef, type ReactElement, type HTMLAttributes } from 'react';
import { render, fireEvent, cleanup } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { Button, IconButton, Menu, MenuItem, NavLink, ThemeProvider, defaultTheme } from '../../index';

// A disabled or loading Button, IconButton, NavLink or MenuItem keeps pointer events, so it shows
// the not-allowed cursor and a Tooltip around it opens on hover. A native <button> takes no click
// while disabled, and a disabled link renders without its href. An element rendered through `tag`
// that cannot be disabled natively (a span, a div, a component of the consumer's) has neither, so
// nothing but the component itself keeps its onClick from running: before pointer events stayed on,
// `pointer-events: none` did that. Each case is clicked the two ways a test (and a user) clicks, a
// dispatched click and a full pointer sequence, and its enabled twin shows the click does arrive.

const wrap = (ui: ReactElement) => <ThemeProvider theme={defaultTheme}>{ui}</ThemeProvider>;

/** A consumer's own element passed as `tag`: forwards every prop to a div, as a router or motion
 *  component does. */
const DivBox = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(function DivBox(props, ref) {
  return <div ref={ref} {...props} />;
});

type Case = {
  name: string;
  /** Renders the control with the given onClick, off (disabled or loading) or on. */
  draw: (onClick: () => void, off: boolean) => ReactElement;
  /** The tag the case renders, checked so a case cannot quietly fall back to a native <button>. */
  tagName: string;
};

const CASES: Case[] = [
  {
    name: '<Button tag="span" disabled>',
    draw: (onClick, off) => <Button tag="span" disabled={off} onClick={onClick} data-testid="control">Save</Button>,
    tagName: 'SPAN',
  },
  {
    name: '<Button tag="div" disabled>',
    draw: (onClick, off) => <Button tag="div" disabled={off} onClick={onClick} data-testid="control">Save</Button>,
    tagName: 'DIV',
  },
  {
    name: '<Button tag="div" loading>',
    draw: (onClick, off) => <Button tag="div" loading={off} onClick={onClick} data-testid="control">Save</Button>,
    tagName: 'DIV',
  },
  {
    name: '<Button tag="span" loading>',
    draw: (onClick, off) => <Button tag="span" loading={off} onClick={onClick} data-testid="control">Save</Button>,
    tagName: 'SPAN',
  },
  {
    name: '<Button tag={DivBox} disabled> (a component of the consumer)',
    draw: (onClick, off) => <Button tag={DivBox} disabled={off} onClick={onClick} data-testid="control">Save</Button>,
    tagName: 'DIV',
  },
  {
    name: '<IconButton tag="span" disabled>',
    draw: (onClick, off) => <IconButton tag="span" disabled={off} onClick={onClick} aria-label="Settings" data-testid="control">S</IconButton>,
    tagName: 'SPAN',
  },
  {
    name: '<IconButton tag="div" loading>',
    draw: (onClick, off) => <IconButton tag="div" loading={off} onClick={onClick} aria-label="Settings" data-testid="control">S</IconButton>,
    tagName: 'DIV',
  },
  {
    name: '<NavLink tag="span" disabled>',
    draw: (onClick, off) => <NavLink tag="span" disabled={off} onClick={onClick} data-testid="control">Billing</NavLink>,
    tagName: 'SPAN',
  },
  {
    name: '<NavLink tag="div" disabled>',
    draw: (onClick, off) => <NavLink tag="div" disabled={off} onClick={onClick} data-testid="control">Billing</NavLink>,
    tagName: 'DIV',
  },
  {
    name: '<MenuItem tag="span" disabled> in an open Menu',
    draw: (onClick, off) => (
      <Menu defaultOpen trigger={<Button>Actions</Button>}>
        <MenuItem tag="span" disabled={off} onClick={onClick} data-testid="control">Rename</MenuItem>
      </Menu>
    ),
    tagName: 'SPAN',
  },
  {
    name: '<MenuItem tag="div" disabled> in an open Menu',
    draw: (onClick, off) => (
      <Menu defaultOpen trigger={<Button>Actions</Button>}>
        <MenuItem tag="div" disabled={off} onClick={onClick} data-testid="control">Rename</MenuItem>
      </Menu>
    ),
    tagName: 'DIV',
  },
];

/** The rendered control: a Menu's items are portaled, so it is looked up in the document. */
const control = () => {
  const el = document.querySelector<HTMLElement>('[data-testid="control"]');
  if (!el) throw new Error('the control did not render');
  return el;
};

afterEach(cleanup);

describe.each(CASES)('$name', ({ draw, tagName }) => {
  it('renders the non-native tag (the case would prove nothing on a <button>)', () => {
    render(wrap(draw(() => {}, true)));
    expect(control().tagName).toBe(tagName);
  });

  it('runs no onClick on a dispatched click while off', () => {
    const onClick = jest.fn();
    render(wrap(draw(onClick, true)));
    fireEvent.click(control());
    expect(onClick).not.toHaveBeenCalled();
  });

  it('runs no onClick on a pointer click while off', async () => {
    const onClick = jest.fn();
    render(wrap(draw(onClick, true)));
    // the pointer reaches it (pointer events stay on, for the cursor and a Tooltip): the check is
    // off so the click is made, as a browser makes it
    await userEvent.setup({ pointerEventsCheck: 0 }).click(control());
    expect(onClick).not.toHaveBeenCalled();
  });

  it('runs its onClick on both kinds of click when on (the enabled twin)', async () => {
    const onClick = jest.fn();
    render(wrap(draw(onClick, false)));
    fireEvent.click(control());
    expect(onClick).toHaveBeenCalledTimes(1);
    await userEvent.setup({ pointerEventsCheck: 0 }).click(control());
    expect(onClick).toHaveBeenCalledTimes(2);
  });
});
