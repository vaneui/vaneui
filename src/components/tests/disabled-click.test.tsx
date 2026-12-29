import '@testing-library/jest-dom';
import { cloneElement, forwardRef, useState, type ReactElement, type HTMLAttributes } from 'react';
import { render, fireEvent, cleanup } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import {
  Accordion, AccordionItem, Badge, Button, Checkbox, Chip, Code, Field, IconButton, Input, Kbd, Label, Link, Mark, Menu,
  MenuItem, Modal, ModalCloseButton, ModalHeader, NavLink, PopupTrigger, Radio, Row, SegmentedControl, SegmentedControlItem,
  Select, Switch, Text, Textarea, ThemeProvider, Title, defaultTheme,
} from '../../index';

// A control that is off keeps pointer events, so without a native `disabled` the component holds back the click.

const wrap = (ui: ReactElement) => <ThemeProvider theme={defaultTheme}>{ui}</ThemeProvider>;

/** A component of the app's passed as `tag`: every prop goes to a div, as a router's link does it. */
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
    // pointer events stay on, for the cursor and a Tooltip, so the check is off and the click is made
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

// Chip, Badge, Code, Kbd, Mark, Link and ModalCloseButton follow the Button's rules, in every form.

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

// A <details> cannot be disabled natively, so a click on a disabled row must not run its onClick.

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

// A browser toggles a disabled box on a click sent by a script, and React runs onChange, so it is cancelled.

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

// React holds back a click only by the `disabled` prop, not by a fieldset's, so the component has to.

type FieldsetCase = {
  name: string;
  /** Renders the control with the given onClick and no disabled prop; the test puts it in a fieldset. */
  draw: (onClick: () => void) => ReactElement;
  /** The tag the case renders: a native control the fieldset disables. */
  tagName: string;
};

type FieldControlCase = {
  name: string;
  /** Renders the field with the given onClick, its disabled prop set or not. */
  draw: (onClick: () => void, disabled: boolean) => ReactElement;
  /** The tag of the field the click lands on. */
  tagName: string;
};

const FIELD_CONTROL_CASES: FieldControlCase[] = [
  {
    name: '<Input>',
    draw: (onClick, d) => <Input aria-label="Name" disabled={d} onClick={onClick} data-testid="control" />,
    tagName: 'INPUT',
  },
  {
    name: '<Input startSection> (the field in a wrapper)',
    draw: (onClick, d) => <Input aria-label="Site" startSection="https://" disabled={d} onClick={onClick} data-testid="control" />,
    tagName: 'INPUT',
  },
  {
    name: '<Input endSection> (the field in a wrapper)',
    draw: (onClick, d) => <Input aria-label="Weight" type="number" endSection="kg" disabled={d} onClick={onClick} data-testid="control" />,
    tagName: 'INPUT',
  },
  {
    name: '<Input> one wrapper deeper, in a Label',
    draw: (onClick, d) => <Label>Name<Input disabled={d} onClick={onClick} data-testid="control" /></Label>,
    tagName: 'INPUT',
  },
  {
    name: '<Textarea>',
    draw: (onClick, d) => <Textarea aria-label="Notes" disabled={d} onClick={onClick} data-testid="control" />,
    tagName: 'TEXTAREA',
  },
  {
    name: '<Select>',
    draw: (onClick, d) => (
      <Select aria-label="Plan" disabled={d} onClick={onClick} data-testid="control">
        <option value="free">Free</option>
        <option value="pro">Pro</option>
      </Select>
    ),
    tagName: 'SELECT',
  },
  {
    name: '<Select startSection>',
    draw: (onClick, d) => (
      <Select aria-label="Currency" startSection="$" disabled={d} onClick={onClick} data-testid="control">
        <option value="usd">USD</option>
      </Select>
    ),
    tagName: 'SELECT',
  },
  {
    name: '<Field textInput> (the Input a Field renders)',
    draw: (onClick, d) => <Field label="Name" textInput disabled={d} onClick={onClick} data-testid="control" />,
    tagName: 'INPUT',
  },
  {
    name: '<Field type="url" startSection> (the sectioned Input a Field renders)',
    draw: (onClick, d) => <Field label="Homepage" type="url" startSection="https://" disabled={d} onClick={onClick} data-testid="control" />,
    tagName: 'INPUT',
  },
  {
    name: '<Field textarea> (the Textarea a Field renders)',
    draw: (onClick, d) => <Field label="Notes" textarea disabled={d} onClick={onClick} data-testid="control" />,
    tagName: 'TEXTAREA',
  },
  {
    name: '<Field select> (the Select a Field renders)',
    draw: (onClick, d) => (
      <Field label="Plan" select disabled={d} onClick={onClick} data-testid="control">
        <option value="free">Free</option>
        <option value="pro">Pro</option>
      </Field>
    ),
    tagName: 'SELECT',
  },
  {
    name: '<Input> in a <Field> (a child the Field wraps)',
    draw: (onClick, d) => <Field label="Email" disabled={d}><Input type="email" onClick={onClick} data-testid="control" /></Field>,
    tagName: 'INPUT',
  },
];

const FIELDSET_CASES: FieldsetCase[] = [
  {
    name: '<Button>',
    draw: (onClick) => <Button onClick={onClick} data-testid="control">Save</Button>,
    tagName: 'BUTTON',
  },
  {
    name: '<Button> one wrapper deeper, in a Row',
    draw: (onClick) => <Row><Button secondary type="button">Cancel</Button><Button onClick={onClick} data-testid="control">Save</Button></Row>,
    tagName: 'BUTTON',
  },
  {
    name: '<Button type="submit">',
    draw: (onClick) => <Button type="submit" onClick={onClick} data-testid="control">Save</Button>,
    tagName: 'BUTTON',
  },
  {
    name: '<IconButton>',
    draw: (onClick) => <IconButton onClick={onClick} aria-label="Settings" data-testid="control">S</IconButton>,
    tagName: 'BUTTON',
  },
  {
    name: '<Chip tag="button">',
    draw: (onClick) => <Chip tag="button" onClick={onClick} data-testid="control">Filter</Chip>,
    tagName: 'BUTTON',
  },
  {
    name: '<Badge tag="button">',
    draw: (onClick) => <Badge tag="button" onClick={onClick} data-testid="control">New</Badge>,
    tagName: 'BUTTON',
  },
  {
    name: '<Code tag="button">',
    draw: (onClick) => <Code tag="button" onClick={onClick} data-testid="control">npm run build</Code>,
    tagName: 'BUTTON',
  },
  {
    name: '<Kbd tag="button">',
    draw: (onClick) => <Kbd tag="button" onClick={onClick} data-testid="control">Ctrl K</Kbd>,
    tagName: 'BUTTON',
  },
  {
    name: '<Mark tag="button">',
    draw: (onClick) => <Mark tag="button" onClick={onClick} data-testid="control">highlighted</Mark>,
    tagName: 'BUTTON',
  },
  {
    name: '<NavLink> without href (a <button>)',
    draw: (onClick) => <NavLink onClick={onClick} data-testid="control">Billing</NavLink>,
    tagName: 'BUTTON',
  },
  {
    name: '<ModalCloseButton>',
    draw: (onClick) => <ModalCloseButton onClick={onClick} data-testid="control" />,
    tagName: 'BUTTON',
  },
  {
    // rendered in place, so its items sit inside the fieldset (a portaled menu would leave it)
    name: '<MenuItem> without href in an open Menu rendered in place',
    draw: (onClick) => (
      <Menu defaultOpen portal={false} trigger={<Button>Actions</Button>}>
        <MenuItem onClick={onClick} data-testid="control">Rename</MenuItem>
      </Menu>
    ),
    tagName: 'BUTTON',
  },
  ...FIELD_CONTROL_CASES.map(({ name, draw, tagName }) => ({
    name, tagName, draw: (onClick: () => void) => draw(onClick, false),
  })),
];

const inFieldset = (disabled: boolean, ui: ReactElement) => <fieldset disabled={disabled}>{ui}</fieldset>;

describe.each(FIELDSET_CASES)('$name in a <fieldset disabled>, with no disabled prop', ({ draw, tagName }) => {
  it('renders a native control that the fieldset disables', () => {
    render(wrap(inFieldset(true, draw(() => {}))));
    expect(control().tagName).toBe(tagName);
    expect(control()).not.toHaveAttribute('disabled');
    expect(control().closest('fieldset')).toBeDisabled();
    expect(control()).toBeDisabled();
  });

  it('runs no onClick on a dispatched click', () => {
    const onClick = jest.fn();
    render(wrap(inFieldset(true, draw(onClick))));
    fireEvent.click(control());
    control().dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    expect(onClick).not.toHaveBeenCalled();
  });

  it('runs no onClick on a pointer click', async () => {
    const onClick = jest.fn();
    render(wrap(inFieldset(true, draw(onClick))));
    await userEvent.setup({ pointerEventsCheck: 0 }).click(control());
    expect(onClick).not.toHaveBeenCalled();
  });

  it('runs its onClick on both kinds of click in an enabled fieldset (the enabled twin)', async () => {
    const onClick = jest.fn();
    render(wrap(inFieldset(false, draw(onClick))));
    expect(control()).toBeEnabled();
    fireEvent.click(control());
    expect(onClick).toHaveBeenCalledTimes(1);
    await userEvent.setup({ pointerEventsCheck: 0 }).click(control());
    expect(onClick).toHaveBeenCalledTimes(2);
  });

  it('takes no dispatched click once its fieldset turns disabled after mount, and takes one again once it turns enabled', () => {
    const onClick = jest.fn();
    const { rerender } = render(wrap(inFieldset(false, draw(onClick))));
    rerender(wrap(inFieldset(true, draw(onClick))));
    fireEvent.click(control());
    expect(onClick).not.toHaveBeenCalled();
    rerender(wrap(inFieldset(false, draw(onClick))));
    fireEvent.click(control());
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});

// The same fields with their own `disabled` prop: the rule holds by the prop as by the fieldset.
describe.each(FIELD_CONTROL_CASES)('$name with its disabled prop', ({ draw, tagName }) => {
  it('renders the native control with its disabled attribute', () => {
    render(wrap(draw(() => {}, true)));
    expect(control().tagName).toBe(tagName);
    expect(control()).toHaveAttribute('disabled');
    expect(control()).toBeDisabled();
  });

  it('runs no onClick on a dispatched click', () => {
    const onClick = jest.fn();
    render(wrap(draw(onClick, true)));
    fireEvent.click(control());
    control().dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    expect(onClick).not.toHaveBeenCalled();
  });

  it('runs no onClick on a pointer click', async () => {
    const onClick = jest.fn();
    render(wrap(draw(onClick, true)));
    await userEvent.setup({ pointerEventsCheck: 0 }).click(control());
    expect(onClick).not.toHaveBeenCalled();
  });

  it('runs its onClick on both kinds of click without the prop (the enabled twin)', async () => {
    const onClick = jest.fn();
    render(wrap(draw(onClick, false)));
    fireEvent.click(control());
    expect(onClick).toHaveBeenCalledTimes(1);
    await userEvent.setup({ pointerEventsCheck: 0 }).click(control());
    expect(onClick).toHaveBeenCalledTimes(2);
  });
});

// A Menu or PopupTrigger opens on its trigger's click, so a field that is off must not pass one on.
type TriggerCase = { name: string; trigger: ReactElement; tagName: string };

const TRIGGER_CASES: TriggerCase[] = [
  { name: '<Button>', trigger: <Button data-testid="control">Filters</Button>, tagName: 'BUTTON' },
  { name: '<Input>', trigger: <Input aria-label="Search" data-testid="control" />, tagName: 'INPUT' },
  {
    name: '<Input startSection>',
    trigger: <Input aria-label="Search" startSection="#" data-testid="control" />,
    tagName: 'INPUT',
  },
  { name: '<Textarea>', trigger: <Textarea aria-label="Message" data-testid="control" />, tagName: 'TEXTAREA' },
  {
    name: '<Select>',
    trigger: <Select aria-label="Plan" data-testid="control"><option value="free">Free</option></Select>,
    tagName: 'SELECT',
  },
];

/** The trigger with the disabled prop: cloned, so the case lists each trigger once. */
const withDisabledProp = (trigger: ReactElement) => cloneElement(trigger as ReactElement<{ disabled?: boolean }>, { disabled: true });

describe.each(TRIGGER_CASES)('a PopupTrigger (click) around a $name', ({ trigger, tagName }) => {
  const draw = (fieldsetDisabled: boolean, ui: ReactElement = trigger) => inFieldset(fieldsetDisabled, (
    <PopupTrigger popup={<Text>Saved filters</Text>}>{ui}</PopupTrigger>
  ));
  const popupOpen = () => document.querySelector('.vane-popup') !== null;

  it('keeps its popup closed on a dispatched click while a <fieldset disabled> turns the trigger off', () => {
    render(wrap(draw(true)));
    expect(control().tagName).toBe(tagName);
    expect(control()).toBeDisabled();
    fireEvent.click(control());
    expect(popupOpen()).toBe(false);
    control().dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    expect(popupOpen()).toBe(false);
  });

  it('keeps its popup closed on a dispatched click while the trigger has its disabled prop', () => {
    render(wrap(draw(false, withDisabledProp(trigger))));
    expect(control()).toBeDisabled();
    fireEvent.click(control());
    expect(popupOpen()).toBe(false);
  });

  it('keeps its popup closed once the fieldset turns disabled after mount', () => {
    const { rerender } = render(wrap(draw(false)));
    rerender(wrap(draw(true)));
    fireEvent.click(control());
    expect(popupOpen()).toBe(false);
  });

  it('opens its popup on a dispatched click in an enabled fieldset (the enabled twin)', () => {
    render(wrap(draw(false)));
    fireEvent.click(control());
    expect(popupOpen()).toBe(true);
  });
});

describe.each(TRIGGER_CASES)('a Menu around a $name', ({ trigger }) => {
  const draw = (fieldsetDisabled: boolean) => inFieldset(fieldsetDisabled, (
    <Menu trigger={trigger}><MenuItem>Rename</MenuItem></Menu>
  ));
  const menuOpen = () => document.querySelector('[role="menu"]') !== null;

  it('stays closed on a dispatched click while a <fieldset disabled> turns the trigger off', () => {
    render(wrap(draw(true)));
    expect(control()).toBeDisabled();
    fireEvent.click(control());
    expect(menuOpen()).toBe(false);
  });

  it('opens on a dispatched click in an enabled fieldset (the enabled twin)', () => {
    render(wrap(draw(false)));
    fireEvent.click(control());
    expect(menuOpen()).toBe(true);
  });
});

describe('a <fieldset disabled> around a form that saves', () => {
  it('leaves a Button in its first <legend> enabled: a dispatched click runs its onClick', () => {
    // the browser does not disable the controls of a disabled fieldset's first legend
    const onClick = jest.fn();
    render(wrap(
      <fieldset disabled>
        <legend><Button onClick={onClick} data-testid="control">Edit</Button></legend>
        <Button>Save</Button>
      </fieldset>,
    ));
    expect(control()).toBeEnabled();
    fireEvent.click(control());
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('runs neither its onSubmit nor the Button\'s onClick on a dispatched click on its submit Button', () => {
    const onClick = jest.fn();
    const onSubmit = jest.fn((e: { preventDefault: () => void }) => e.preventDefault());
    render(wrap(
      <form onSubmit={onSubmit}>
        <fieldset disabled>
          <Row><Button type="submit" onClick={onClick} data-testid="control">Save</Button></Row>
        </fieldset>
      </form>,
    ));
    fireEvent.click(control());
    expect(onClick).not.toHaveBeenCalled();
    expect(onSubmit).not.toHaveBeenCalled();
  });
});

// A segment is a native radio, so a fieldset disables it like the toggles above.
describe('a SegmentedControlItem in a <fieldset disabled>, with no disabled prop', () => {
  const draw = (h: Handlers, fieldsetDisabled: boolean) => (
    <fieldset disabled={fieldsetDisabled}>
      <SegmentedControl aria-label="Status" defaultValue="open" onChange={h.onChange}>
        <SegmentedControlItem value="open">Open</SegmentedControlItem>
        <SegmentedControlItem value="closed" onClick={h.onClick} data-testid="control">Closed</SegmentedControlItem>
      </SegmentedControl>
    </fieldset>
  );
  const segment = () => control() as HTMLInputElement;

  it('renders a radio that the fieldset disables', () => {
    render(wrap(draw({ onChange: () => {}, onClick: () => {} }, true)));
    expect(segment()).toHaveAttribute('type', 'radio');
    expect(segment()).not.toHaveAttribute('disabled');
    expect(segment()).toBeDisabled();
  });

  it('a dispatched click selects nothing and runs no onChange or onClick', () => {
    const handlers = { onChange: jest.fn(), onClick: jest.fn() };
    render(wrap(draw(handlers, true)));
    fireEvent.click(segment());
    expect(segment()).not.toBeChecked();
    expect(handlers.onChange).not.toHaveBeenCalled();
    expect(handlers.onClick).not.toHaveBeenCalled();
  });

  it('a pointer click selects nothing and runs no onChange or onClick', async () => {
    const handlers = { onChange: jest.fn(), onClick: jest.fn() };
    render(wrap(draw(handlers, true)));
    await userEvent.setup({ pointerEventsCheck: 0 }).click(segment());
    expect(segment()).not.toBeChecked();
    expect(handlers.onChange).not.toHaveBeenCalled();
    expect(handlers.onClick).not.toHaveBeenCalled();
  });

  it('a dispatched click selects nothing once the fieldset turns disabled after mount', () => {
    const handlers = { onChange: jest.fn(), onClick: jest.fn() };
    const { rerender } = render(wrap(draw(handlers, false)));
    rerender(wrap(draw(handlers, true)));
    fireEvent.click(segment());
    expect(segment()).not.toBeChecked();
    expect(handlers.onChange).not.toHaveBeenCalled();
    expect(handlers.onClick).not.toHaveBeenCalled();
  });

  it('is selected and runs onChange and onClick on a dispatched and on a pointer click in an enabled fieldset (the enabled twin)', async () => {
    for (const click of [(el: HTMLElement) => { fireEvent.click(el); }, (el: HTMLElement) => userEvent.setup({ pointerEventsCheck: 0 }).click(el)]) {
      const handlers = { onChange: jest.fn(), onClick: jest.fn() };
      const { unmount } = render(wrap(draw(handlers, false)));
      await click(segment());
      expect(segment()).toBeChecked();
      expect(handlers.onChange).toHaveBeenCalledTimes(1);
      expect(handlers.onClick).toHaveBeenCalledTimes(1);
      unmount();
    }
  });
});

// Cancelled only in React's onClick, a click counts as a change, and the next real one would report none.

type ReEnableProps = { controlled: boolean; disabled: boolean; onChange: () => void };

function CheckboxHarness({ controlled, disabled, onChange }: ReEnableProps) {
  const [checked, setChecked] = useState(false);
  return controlled
    ? <Checkbox aria-label="Public" disabled={disabled} checked={checked} onChange={(e) => { onChange(); setChecked(e.target.checked); }} data-testid="control" />
    : <Checkbox aria-label="Public" disabled={disabled} onChange={onChange} data-testid="control" />;
}

function RadioHarness({ controlled, disabled, onChange }: ReEnableProps) {
  const [checked, setChecked] = useState(false);
  return controlled
    ? <Radio aria-label="Yearly" name="period" value="yearly" disabled={disabled} checked={checked} onChange={(e) => { onChange(); setChecked(e.target.checked); }} data-testid="control" />
    : <Radio aria-label="Yearly" name="period" value="yearly" disabled={disabled} onChange={onChange} data-testid="control" />;
}

function SwitchHarness({ controlled, disabled, onChange }: ReEnableProps) {
  const [checked, setChecked] = useState(false);
  return controlled
    ? <Switch aria-label="Wi-Fi" disabled={disabled} checked={checked} onChange={(e) => { onChange(); setChecked(e.target.checked); }} data-testid="control" />
    : <Switch aria-label="Wi-Fi" disabled={disabled} onChange={onChange} data-testid="control" />;
}

function SegmentHarness({ controlled, disabled, onChange }: ReEnableProps) {
  const [value, setValue] = useState('open');
  const segments = (
    <>
      <SegmentedControlItem value="open">Open</SegmentedControlItem>
      <SegmentedControlItem value="closed" disabled={disabled} data-testid="control">Closed</SegmentedControlItem>
    </>
  );
  return controlled
    ? <SegmentedControl aria-label="Status" value={value} onChange={(e) => { onChange(); setValue(e.target.value); }}>{segments}</SegmentedControl>
    : <SegmentedControl aria-label="Status" defaultValue="open" onChange={onChange}>{segments}</SegmentedControl>;
}

const RE_ENABLE_CASES: Array<{ name: string; Harness: (props: ReEnableProps) => ReactElement }> = [
  { name: 'Checkbox', Harness: CheckboxHarness },
  { name: 'Radio', Harness: RadioHarness },
  { name: 'Switch', Harness: SwitchHarness },
  { name: 'SegmentedControlItem', Harness: SegmentHarness },
];

/** Off by its prop, or by a fieldset around it: the tree keeps its shape, so state survives a rerender. */
const RE_ENABLE_WAYS: Array<{ way: string; draw: (h: (props: ReEnableProps) => ReactElement, p: Omit<ReEnableProps, 'disabled'>, off: boolean) => ReactElement }> = [
  { way: 'by its prop', draw: (Harness, p, off) => <Harness {...p} disabled={off} /> },
  { way: 'by a <fieldset disabled>', draw: (Harness, p, off) => <fieldset disabled={off}><Harness {...p} disabled={false} /></fieldset> },
];

const CLICKS: Array<{ kind: string; click: (el: HTMLElement) => Promise<void> | void }> = [
  { kind: 'a dispatched click', click: (el) => { fireEvent.click(el); } },
  { kind: 'a pointer click', click: (el) => userEvent.setup({ pointerEventsCheck: 0 }).click(el) },
];

const reEnabled = () => control() as HTMLInputElement;

describe.each(RE_ENABLE_CASES)('a $name turned on again', ({ Harness }) => {
  describe.each(RE_ENABLE_WAYS)('after it was off $way', ({ draw }) => {
    describe.each([{ state: 'uncontrolled', controlled: false }, { state: 'controlled', controlled: true }])('$state', ({ controlled }) => {
      it.each(CLICKS)('is checked by $kind and runs onChange exactly once', async ({ click }) => {
        const onChange = jest.fn();
        const { rerender } = render(wrap(draw(Harness, { controlled, onChange }, true)));
        expect(reEnabled()).toBeDisabled();
        fireEvent.click(reEnabled());
        expect(reEnabled()).not.toBeChecked();
        expect(onChange).not.toHaveBeenCalled();

        rerender(wrap(draw(Harness, { controlled, onChange }, false)));
        expect(reEnabled()).toBeEnabled();
        expect(reEnabled()).not.toBeChecked();
        await click(reEnabled());
        expect(reEnabled()).toBeChecked();
        expect(onChange).toHaveBeenCalledTimes(1);
      });
    });
  });
});
