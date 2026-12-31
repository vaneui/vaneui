import '@testing-library/jest-dom';
import type { ReactElement } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Button, Field, Input, Menu, MenuItem, PopupTrigger, Text, ThemeProvider, Tooltip } from '../../index';

// What the app gives a trigger or its popup is added to what the library needs there; neither replaces the other.

const wrap = (ui: ReactElement) => <ThemeProvider>{ui}</ThemeProvider>;
const wait = (ms: number) => act(() => new Promise<void>(resolve => setTimeout(resolve, ms)));

describe('the description of a trigger with a Tooltip', () => {
  const hint = <p id="delete-hint">This cannot be undone.</p>;
  const button = <Button aria-describedby="delete-hint">Delete</Button>;
  const tooltip = { popupProps: { noAnimation: true } } as const;

  const CASES: Record<string, (open: boolean) => ReactElement> = {
    'the child of a Tooltip': open => <Tooltip open={open} content="Moves it to the bin" {...tooltip}>{button}</Tooltip>,
    'the child of a PopupTrigger with a tooltip': open => (
      <PopupTrigger open={open} content="Moves it to the bin" popupProps={{ role: 'tooltip', noAnimation: true }}>{button}</PopupTrigger>
    ),
    'the trigger of a Menu under a Tooltip': open => (
      <Tooltip open={open} content="Moves it to the bin" {...tooltip}><Menu trigger={button}><MenuItem>Now</MenuItem></Menu></Tooltip>
    ),
  };

  it.each(Object.entries(CASES))('keeps the app\'s own and gains the tooltip while it is open, on %s', (_, draw) => {
    const { rerender } = render(wrap(<>{hint}{draw(false)}</>));
    const trigger = screen.getByRole('button', { name: 'Delete' });
    expect(trigger).toHaveAccessibleDescription('This cannot be undone.');

    rerender(wrap(<>{hint}{draw(true)}</>));
    expect(trigger).toHaveAccessibleDescription(expect.stringContaining('This cannot be undone.'));
    expect(trigger).toHaveAccessibleDescription(expect.stringContaining('Moves it to the bin'));

    rerender(wrap(<>{hint}{draw(false)}</>));
    expect(trigger).toHaveAccessibleDescription('This cannot be undone.');
  });

  it.each([
    ['is disabled', <Tooltip key="off" disabled content="Moves it to the bin">{button}</Tooltip>],
    ['has nothing to say', <Tooltip key="empty" content="">{button}</Tooltip>],
  ])('keeps the app\'s own when the tooltip %s', (_, ui) => {
    render(wrap(<>{hint}{ui}</>));
    expect(screen.getByRole('button', { name: 'Delete' })).toHaveAccessibleDescription('This cannot be undone.');
  });

  it('puts no aria-describedby on a trigger without one while the tooltip is closed', () => {
    render(wrap(<Tooltip content="Moves it to the bin"><Button>Delete</Button></Tooltip>));
    expect(screen.getByRole('button', { name: 'Delete' })).not.toHaveAttribute('aria-describedby');
  });

  it('is joined by the help text of a Field around a field with one of its own', () => {
    render(wrap(
      <>
        <p id="own">From your invoice.</p>
        <Field label="Number" description="Eight digits.">
          <Tooltip open content="On the first page" {...tooltip}><Input aria-describedby="own" /></Tooltip>
        </Field>
      </>,
    ));
    const field = screen.getByRole('textbox', { name: 'Number' });
    for (const text of ['From your invoice.', 'Eight digits.', 'On the first page']) {
      expect(field).toHaveAccessibleDescription(expect.stringContaining(text));
    }
  });
});

describe('the aria-controls of a trigger', () => {
  const button = <Button aria-controls="results">Filter</Button>;
  it.each<[string, (open: boolean) => ReactElement]>([
    ['a Menu', open => <Menu open={open} onOpenChange={() => {}} noAnimation trigger={button}><MenuItem>Paid</MenuItem></Menu>],
    ['a PopupTrigger', open => (
      <PopupTrigger open={open} onOpenChange={() => {}} content={<Text>Paid</Text>} popupProps={{ noAnimation: true }}>{button}</PopupTrigger>
    )],
  ])('keeps the app\'s own and gains the popup while it is open, for %s', (_, draw) => {
    const { rerender } = render(wrap(draw(false)));
    const trigger = screen.getByRole('button', { name: 'Filter' });
    expect(trigger).toHaveAttribute('aria-controls', 'results');
    rerender(wrap(draw(true)));
    const popup = document.querySelector('.vane-popup')!;
    expect(trigger.getAttribute('aria-controls')!.split(' ').sort()).toEqual([popup.id, 'results'].sort());
  });
});

describe('the handlers of a popup that opens on hover or focus', () => {
  const HOVER = ['onMouseEnter', 'onMouseLeave'] as const;
  const FOCUS = ['onFocus', 'onBlur'] as const;
  const card = <Button>Follow</Button>;

  /** Every popup prop alone, then all together, on a hover card and on a Tooltip. */
  const cases = (names: readonly string[]) => ['PopupTrigger', 'Tooltip'].flatMap(
    kind => [...names.map(name => [name]), [...names]].map(handlers => [kind, handlers.join(', '), handlers] as const),
  );

  function draw(kind: string, handlers: readonly string[], log: string[]) {
    const own = Object.fromEntries(handlers.map(name => [name, () => { log.push(name); }]));
    const props = { closeDelay: 100, openDelay: 0, popupProps: { noAnimation: true, 'aria-label': 'Card', ...own } };
    render(wrap(
      <>
        {kind === 'Tooltip'
          ? <Tooltip content={card} {...props}><Button>@ada</Button></Tooltip>
          : <PopupTrigger triggerOnHover content={card} {...props}><Button>@ada</Button></PopupTrigger>}
        <Button>Elsewhere</Button>
      </>,
    ));
  }
  const popup = () => document.querySelector<HTMLElement>('.vane-popup');

  beforeEach(() => { jest.useFakeTimers(); });
  afterEach(() => { jest.useRealTimers(); });
  const pass = (ms: number) => act(() => { jest.advanceTimersByTime(ms); });

  it.each(cases(HOVER))('keep a %s open while the pointer is in it, and are called too (%s)', (kind, _, handlers) => {
    const log: string[] = [];
    draw(kind, handlers, log);
    const trigger = screen.getByRole('button', { name: '@ada' });
    fireEvent.mouseEnter(trigger);
    pass(0);
    fireEvent.mouseLeave(trigger);
    fireEvent.mouseEnter(popup()!);
    pass(1000);
    expect(popup()).toBeInTheDocument();
    fireEvent.mouseLeave(popup()!);
    pass(1000);
    expect(popup()).not.toBeInTheDocument();
    expect(log).toEqual(handlers);
  });

  it.each(['PopupTrigger', 'Tooltip'])('keep a %s open when the focus enters it just after the pointer left', (kind) => {
    const log: string[] = [];
    draw(kind, FOCUS, log);
    fireEvent.mouseEnter(screen.getByRole('button', { name: '@ada' }));
    pass(0);
    fireEvent.mouseLeave(screen.getByRole('button', { name: '@ada' }));
    act(() => { popup()!.querySelector('button')!.focus(); });
    pass(1000);
    expect(popup()).toBeInTheDocument();
    expect(log).toEqual(['onFocus']);
  });

  it.each(cases(FOCUS))('keep a %s open while the focus is in it, and are called too (%s)', (kind, _, handlers) => {
    const log: string[] = [];
    draw(kind, handlers, log);
    act(() => { screen.getByRole('button', { name: '@ada' }).focus(); });
    pass(0);
    act(() => { popup()!.querySelector('button')!.focus(); });
    pass(1000);
    expect(popup()).toBeInTheDocument();
    act(() => { screen.getByRole('button', { name: 'Elsewhere' }).focus(); });
    pass(1000);
    expect(popup()).not.toBeInTheDocument();
    expect(log).toEqual(handlers);
  });
});

describe('a trigger that opens on focus and on click', () => {
  const popup = () => document.querySelector<HTMLElement>('.vane-popup');
  const draw = (trigger: ReactElement, onOpenChange?: (open: boolean) => void) => render(wrap(
    <>
      <Button>Before</Button>
      <PopupTrigger
        triggerOnFocus
        triggerOnClick
        onOpenChange={onOpenChange}
        content={<Button>Apply</Button>}
        popupProps={{ noAnimation: true }}
      >
        {trigger}
      </PopupTrigger>
      <Button>After</Button>
    </>,
  ));
  const TRIGGERS: Array<[string, () => ReactElement, () => HTMLElement]> = [
    ['a Button', () => <Button>Filter</Button>, () => screen.getByRole('button', { name: 'Filter' })],
    ['an Input', () => <Input aria-label="Filter" />, () => screen.getByRole('textbox', { name: 'Filter' })],
  ];

  it.each(TRIGGERS)('opens on the first click of the mouse and closes on the second, on %s', async (_, trigger, find) => {
    const user = userEvent.setup();
    const changes: boolean[] = [];
    draw(trigger(), open => { changes.push(open); });
    await user.click(find());
    await wait(50); // the popup takes the focus a frame later
    expect(popup()).toBeInTheDocument();
    await user.click(find());
    await wait(50);
    expect(popup()).not.toBeInTheDocument();
    await user.click(find());
    await wait(50);
    expect(popup()).toBeInTheDocument();
    expect(changes.filter((open, index) => open !== changes[index - 1])).toEqual([true, false, true]);
  });

  it('opens on the first tap', async () => {
    const user = userEvent.setup();
    draw(<Button>Filter</Button>);
    await user.pointer({ keys: '[TouchA]', target: screen.getByRole('button', { name: 'Filter' }) });
    await wait(50);
    expect(popup()).toBeInTheDocument();
  });

  it('opens when the keyboard brings the focus, and closes on the click after it', async () => {
    const user = userEvent.setup();
    draw(<Button>Filter</Button>);
    await user.tab();
    await user.tab();
    await wait(50);
    expect(popup()).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Filter' }));
    await wait(50);
    expect(popup()).not.toBeInTheDocument();
  });

  it('counts no click when the press ended somewhere else: the next click still toggles it', async () => {
    const user = userEvent.setup();
    draw(<Button>Filter</Button>);
    const trigger = screen.getByRole('button', { name: 'Filter' });
    await user.pointer([{ keys: '[MouseLeft>]', target: trigger }, { target: screen.getByRole('button', { name: 'After' }) }, '[/MouseLeft]']);
    await wait(50);
    const wasOpen = popup() !== null;
    await user.click(trigger);
    await wait(50);
    expect(popup() !== null).toBe(!wasOpen);
  });

  it('is toggled by a click without a pointer, as Enter and a screen reader send it', async () => {
    draw(<Button>Filter</Button>);
    const trigger = screen.getByRole('button', { name: 'Filter' });
    act(() => { trigger.focus(); });
    expect(popup()).toBeInTheDocument();
    fireEvent.click(trigger, { detail: 0 });
    expect(popup()).not.toBeInTheDocument();
    fireEvent.click(trigger, { detail: 0 });
    expect(popup()).toBeInTheDocument();
  });

});

// The focus goes back to the trigger as the popup closes, and that focus must not open it again.
it.each([
  ['focus and click', { triggerOnFocus: true, triggerOnClick: true }],
  ['hover and click', { triggerOnHover: true, triggerOnClick: true }],
  ['focus', { triggerOnFocus: true }],
  ['hover', { triggerOnHover: true }],
])('Escape in a popup that opens on %s leaves it closed', async (_, triggers) => {
  const user = userEvent.setup();
  render(wrap(
    <PopupTrigger {...triggers} content={<Button>Apply</Button>} popupProps={{ noAnimation: true }}><Button>Filter</Button></PopupTrigger>,
  ));
  const trigger = screen.getByRole('button', { name: 'Filter' });
  await user.tab();
  await wait(50);
  act(() => { screen.getByRole('button', { name: 'Apply' }).focus(); });
  await user.keyboard('{Escape}');
  await wait(300);
  expect(document.querySelector('.vane-popup')).not.toBeInTheDocument();
  expect(trigger).toHaveFocus();
});
