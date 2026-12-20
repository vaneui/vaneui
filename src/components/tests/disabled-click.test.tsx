import '@testing-library/jest-dom';
import { forwardRef, type ReactElement, type HTMLAttributes } from 'react';
import { render, fireEvent, cleanup } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import {
  Accordion, AccordionItem, Badge, Button, Checkbox, Chip, Code, IconButton, Kbd, Label, Link, Mark, Menu, MenuItem, Modal,
  ModalCloseButton, ModalHeader, NavLink, Radio, Switch, Text, ThemeProvider, Title, defaultTheme,
} from '../../index';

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

// ── the other components that take `disabled` ───────────────────────────────────────────────────
// Chip, Badge, Code, Kbd, Mark and Link take `disabled` too, and ModalCloseButton is a Button. Held to the
// Button's rules, a disabled one keeps the pointer (for the not-allowed cursor and a Tooltip) and so
// must keep its onClick from running itself, in every form a page clicks it: a clickable Chip (a span
// with role="button"), a <button> through `tag` (native disabled), an element that cannot be
// disabled natively (the plain <span>, <code>, <kbd> or <mark> with an onClick, a <div> or a
// component of the consumer's through `tag`), and a link (rendered without its href). Until 2026-12
// they took `pointer-events: none` for `disabled`, which kept a real pointer's click off the plain
// elements in a browser (never in jsdom, which has no layout): with the pointer on, nothing else did.
// A Link is always an <a>, which cannot be disabled natively: one with an onClick and no href (an
// action that reads as a link, "Resend code") showed not-allowed at half strength in 2026-12 and a
// click still ran its onClick.

type FamilyCase = Case & {
  /** A link while on: off, it renders a placeholder link without its href. */
  link?: boolean;
};

const FAMILY_CASES: FamilyCase[] = [
  {
    name: '<Chip onClick disabled> (a clickable span, role="button")',
    draw: (onClick, off) => <Chip disabled={off} onClick={onClick} data-testid="control">Filter</Chip>,
    tagName: 'SPAN',
  },
  {
    name: '<Chip tag="button" disabled>',
    draw: (onClick, off) => <Chip tag="button" disabled={off} onClick={onClick} data-testid="control">Filter</Chip>,
    tagName: 'BUTTON',
  },
  {
    name: '<Chip tag="div" disabled>',
    draw: (onClick, off) => <Chip tag="div" disabled={off} onClick={onClick} data-testid="control">Filter</Chip>,
    tagName: 'DIV',
  },
  {
    name: '<Chip tag={DivBox} disabled> (a component of the consumer)',
    draw: (onClick, off) => <Chip tag={DivBox} disabled={off} onClick={onClick} data-testid="control">Filter</Chip>,
    tagName: 'DIV',
  },
  {
    name: '<Chip href disabled>',
    draw: (onClick, off) => <Chip href="#tags" disabled={off} onClick={onClick} data-testid="control">JavaScript</Chip>,
    tagName: 'A',
    link: true,
  },
  {
    name: '<Badge onClick disabled> (a span)',
    draw: (onClick, off) => <Badge disabled={off} onClick={onClick} data-testid="control">New</Badge>,
    tagName: 'SPAN',
  },
  {
    name: '<Badge tag="button" disabled>',
    draw: (onClick, off) => <Badge tag="button" disabled={off} onClick={onClick} data-testid="control">New</Badge>,
    tagName: 'BUTTON',
  },
  {
    name: '<Badge tag="div" disabled>',
    draw: (onClick, off) => <Badge tag="div" disabled={off} onClick={onClick} data-testid="control">New</Badge>,
    tagName: 'DIV',
  },
  {
    name: '<Badge href disabled>',
    draw: (onClick, off) => <Badge href="#beta" disabled={off} onClick={onClick} data-testid="control">Beta</Badge>,
    tagName: 'A',
    link: true,
  },
  {
    name: '<Code onClick disabled> (a code element)',
    draw: (onClick, off) => <Code disabled={off} onClick={onClick} data-testid="control">useTheme</Code>,
    tagName: 'CODE',
  },
  {
    name: '<Code tag="button" disabled>',
    draw: (onClick, off) => <Code tag="button" disabled={off} onClick={onClick} data-testid="control">npm run build</Code>,
    tagName: 'BUTTON',
  },
  {
    name: '<Code href disabled>',
    draw: (onClick, off) => <Code href="#use-theme" disabled={off} onClick={onClick} data-testid="control">useTheme</Code>,
    tagName: 'A',
    link: true,
  },
  {
    name: '<Kbd onClick disabled>',
    draw: (onClick, off) => <Kbd disabled={off} onClick={onClick} data-testid="control">Ctrl K</Kbd>,
    tagName: 'KBD',
  },
  {
    name: '<Mark onClick disabled>',
    draw: (onClick, off) => <Mark disabled={off} onClick={onClick} data-testid="control">highlighted</Mark>,
    tagName: 'MARK',
  },
  {
    name: '<ModalCloseButton disabled>',
    draw: (onClick, off) => <ModalCloseButton disabled={off} onClick={onClick} data-testid="control" />,
    tagName: 'BUTTON',
  },
  {
    name: '<Link onClick disabled> (an <a> without href)',
    draw: (onClick, off) => <Link disabled={off} onClick={onClick} data-testid="control">Resend code</Link>,
    tagName: 'A',
  },
  {
    name: '<Link href disabled>',
    draw: (onClick, off) => <Link href="#docs" disabled={off} onClick={onClick} data-testid="control">Read the docs</Link>,
    tagName: 'A',
    link: true,
  },
];

describe.each(FAMILY_CASES)('$name', ({ draw, tagName, link }) => {
  it('renders the tag the case is about', () => {
    render(wrap(draw(() => {}, true)));
    expect(control().tagName).toBe(tagName);
  });

  it('runs no onClick on a dispatched click while disabled', () => {
    const onClick = jest.fn();
    render(wrap(draw(onClick, true)));
    fireEvent.click(control());
    expect(onClick).not.toHaveBeenCalled();
  });

  it('runs no onClick on a pointer click while disabled', async () => {
    const onClick = jest.fn();
    render(wrap(draw(onClick, true)));
    await userEvent.setup({ pointerEventsCheck: 0 }).click(control());
    expect(onClick).not.toHaveBeenCalled();
  });

  it('runs its onClick on both kinds of click when enabled (the enabled twin)', async () => {
    const onClick = jest.fn();
    render(wrap(draw(onClick, false)));
    fireEvent.click(control());
    expect(onClick).toHaveBeenCalledTimes(1);
    await userEvent.setup({ pointerEventsCheck: 0 }).click(control());
    expect(onClick).toHaveBeenCalledTimes(2);
  });

  if (link) {
    it('renders without its href while disabled, and keeps it while enabled', () => {
      const { unmount } = render(wrap(draw(() => {}, true)));
      expect(control()).not.toHaveAttribute('href');
      expect(control()).toHaveAttribute('aria-disabled', 'true');
      unmount();
      render(wrap(draw(() => {}, false)));
      expect(control()).toHaveAttribute('href');
    });
  }
});

describe('a disabled clickable Chip and the keyboard', () => {
  it('stays in the Tab order with aria-disabled, and Enter and Space run no onClick', async () => {
    const onClick = jest.fn();
    render(wrap(<><button type="button">Before</button><Chip disabled onClick={onClick} data-testid="control">Filter</Chip></>));
    const user = userEvent.setup();
    await user.tab();
    await user.tab();
    expect(control()).toHaveFocus();
    expect(control()).toHaveAttribute('role', 'button');
    expect(control()).toHaveAttribute('aria-disabled', 'true');
    await user.keyboard('{Enter}');
    await user.keyboard(' ');
    expect(onClick).not.toHaveBeenCalled();
  });

  it('runs its onClick on Enter and Space when enabled (the enabled twin)', async () => {
    const onClick = jest.fn();
    render(wrap(<Chip onClick={onClick} data-testid="control">Filter</Chip>));
    const user = userEvent.setup();
    await user.tab();
    expect(control()).toHaveFocus();
    await user.keyboard('{Enter}');
    await user.keyboard(' ');
    expect(onClick).toHaveBeenCalledTimes(2);
  });
});

describe('a disabled ModalCloseButton in an open Modal', () => {
  const dialog = (onClose: () => void, off: boolean) => (
    <Modal open onClose={onClose} aria-label="Rename">
      <ModalHeader><Title>Rename</Title><ModalCloseButton disabled={off} data-testid="control" /></ModalHeader>
    </Modal>
  );

  it('does not close the Modal on a dispatched or a pointer click', async () => {
    const onClose = jest.fn();
    render(wrap(dialog(onClose, true)));
    fireEvent.click(control());
    await userEvent.setup({ pointerEventsCheck: 0 }).click(control());
    expect(onClose).not.toHaveBeenCalled();
  });

  it('closes it when enabled (the enabled twin)', async () => {
    const onClose = jest.fn();
    render(wrap(dialog(onClose, false)));
    await userEvent.setup({ pointerEventsCheck: 0 }).click(control());
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

// ── a disabled AccordionItem ────────────────────────────────────────────────────────────────────
// A disabled item stays closed and its row takes no click (the summary cancels it). The item is a
// <details>, which cannot be disabled natively, and an onClick on it ran on a click on its row: the
// row of a disabled item ran the handler of a control that is off.

describe('a disabled AccordionItem', () => {
  const draw = (onClick: () => void, off: boolean) => (
    <Accordion>
      <AccordionItem title="Billing" disabled={off} onClick={onClick} data-testid="control">
        <Text>Plans and invoices</Text>
      </AccordionItem>
    </Accordion>
  );
  const row = () => {
    const summary = control().querySelector('summary');
    if (!summary) throw new Error('the item has no summary');
    return summary;
  };

  it('renders a <details> (which cannot be disabled natively)', () => {
    render(wrap(draw(() => {}, true)));
    expect(control().tagName).toBe('DETAILS');
  });

  it('runs no onClick and stays closed on a dispatched click on its row', () => {
    const onClick = jest.fn();
    render(wrap(draw(onClick, true)));
    fireEvent.click(row());
    expect(onClick).not.toHaveBeenCalled();
    expect(control()).not.toHaveAttribute('open');
  });

  it('runs no onClick and stays closed on a pointer click on its row', async () => {
    const onClick = jest.fn();
    render(wrap(draw(onClick, true)));
    await userEvent.setup({ pointerEventsCheck: 0 }).click(row());
    expect(onClick).not.toHaveBeenCalled();
    expect(control()).not.toHaveAttribute('open');
  });

  it('runs its onClick on both kinds of click on its row when enabled (the enabled twin)', async () => {
    const onClick = jest.fn();
    render(wrap(draw(onClick, false)));
    fireEvent.click(row());
    expect(onClick).toHaveBeenCalledTimes(1);
    await userEvent.setup({ pointerEventsCheck: 0 }).click(row());
    expect(onClick).toHaveBeenCalledTimes(2);
  });
});

// ── a disabled Checkbox, Radio or Switch ─────────────────────────────────────────────────────────
// A disabled toggle's <input> keeps the pointer (the main session's decision of 2026-12-20), as a
// disabled <button> does, so a Tooltip around it opens on hover. A click still changes nothing and
// runs no handler, by its prop, by a <fieldset disabled> around it and by both: a pointer click, and
// a click a script dispatches (a test, an automation). A browser toggles a disabled box or radio on
// a dispatched click event, and React runs its onChange (and, under a fieldset, its onClick too),
// so the component has to cancel it itself.

type Handlers = { onChange: () => void; onClick: () => void };

type ToggleCase = {
  name: string;
  /** Renders the toggle with the given handlers, its disabled prop set or not. */
  draw: (handlers: Handlers, disabled: boolean) => ReactElement;
};

const TOGGLE_CASES: ToggleCase[] = [
  { name: 'Checkbox', draw: (h, d) => <Checkbox disabled={d} aria-label="Public" {...h} /> },
  { name: 'Checkbox in a Label', draw: (h, d) => <Label row><Checkbox disabled={d} {...h} />Make the project public</Label> },
  { name: 'Radio', draw: (h, d) => <Radio disabled={d} aria-label="Yearly" name="period" value="yearly" {...h} /> },
  { name: 'Switch', draw: (h, d) => <Switch disabled={d} aria-label="Wi-Fi" {...h} /> },
];

/** The ways a toggle is turned off: its prop, a <fieldset disabled> around it, both. */
const WAYS: Array<{ way: string; draw: (c: ToggleCase, h: Handlers) => ReactElement }> = [
  { way: 'by its prop', draw: (c, h) => c.draw(h, true) },
  { way: 'by a <fieldset disabled>', draw: (c, h) => <fieldset disabled>{c.draw(h, false)}</fieldset> },
  { way: 'by its prop and a <fieldset disabled>', draw: (c, h) => <fieldset disabled>{c.draw(h, true)}</fieldset> },
];

const toggle = () => {
  const el = document.querySelector<HTMLInputElement>('input');
  if (!el) throw new Error('the toggle did not render');
  return el;
};

describe.each(TOGGLE_CASES)('a disabled $name', (toggleCase) => {
  describe.each(WAYS)('$way', ({ draw }) => {
    it('is disabled, and a pointer click changes nothing and runs no onChange or onClick', async () => {
      const handlers = { onChange: jest.fn(), onClick: jest.fn() };
      render(wrap(draw(toggleCase, handlers)));
      expect(toggle()).toBeDisabled();
      await userEvent.setup({ pointerEventsCheck: 0 }).click(toggle());
      expect(toggle()).not.toBeChecked();
      expect(handlers.onChange).not.toHaveBeenCalled();
      expect(handlers.onClick).not.toHaveBeenCalled();
    });

    it('a dispatched click changes nothing and runs no onChange or onClick', () => {
      const handlers = { onChange: jest.fn(), onClick: jest.fn() };
      render(wrap(draw(toggleCase, handlers)));
      fireEvent.click(toggle());
      expect(toggle()).not.toBeChecked();
      expect(handlers.onChange).not.toHaveBeenCalled();
      expect(handlers.onClick).not.toHaveBeenCalled();
    });
  });

  it('toggles and runs onChange and onClick on a dispatched and on a pointer click when enabled (the enabled twin)', async () => {
    for (const click of [(el: HTMLElement) => { fireEvent.click(el); }, (el: HTMLElement) => userEvent.setup({ pointerEventsCheck: 0 }).click(el)]) {
      const handlers = { onChange: jest.fn(), onClick: jest.fn() };
      const { unmount } = render(wrap(toggleCase.draw(handlers, false)));
      await click(toggle());
      expect(toggle()).toBeChecked();
      expect(handlers.onChange).toHaveBeenCalledTimes(1);
      expect(handlers.onClick).toHaveBeenCalledTimes(1);
      unmount();
    }
  });
});
