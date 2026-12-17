import '@testing-library/jest-dom';
import React from 'react';
import { render, cleanup, fireEvent } from '@testing-library/react';
import axe from 'axe-core';

import {
  Avatar, Badge, Button, Card, Chip, Field, IconButton, Input, Label, Link, Menu, MenuItem, NavLink,
  PopupTrigger, Select, Text, Textarea, ThemeProvider, Tooltip,
} from '../../index';

// What a Menu, PopupTrigger or Tooltip adds to the element that opens it depends on what that
// element is, and for a component trigger that is the element it renders (an Input renders an
// <input>, a Badge a <span>), not the component. These tests run every kind of trigger through the
// axe rules for ARIA attributes, closed and open, and pin each fix of the family:
//  - aria-expanded / aria-haspopup only on an element that takes them (a button, a link, a menu
//    item, a combobox), never on a text field, a span, a div or an image
//  - aria-expanded on a combobox, where ARIA requires it
//  - aria-haspopup only with a value ARIA has (an alert dialog opens a "dialog")
//  - a popup opened from a field named by the field's label, not by its value
//  - a Tooltip around a Menu or PopupTrigger describing the button, not the menu
//  - aria-readonly never on a button-type input

const ARIA_RULES = [
  'aria-allowed-attr', 'aria-required-attr', 'aria-valid-attr-value', 'aria-valid-attr',
  'aria-prohibited-attr', 'aria-allowed-role', 'aria-dialog-name', 'aria-input-field-name',
  'aria-command-name', 'nested-interactive',
];

async function ariaViolations(): Promise<string[]> {
  const result = await axe.run(document.body, { runOnly: { type: 'rule', values: ARIA_RULES } });
  return result.violations.map(v => `${v.id}: ${v.nodes.map(n => n.html.slice(0, 120)).join(' | ')}`);
}

const byTestId = (id: string) => document.body.querySelector(`[data-testid="${id}"]`) as HTMLElement;
const wrap = (ui: React.ReactElement) => <ThemeProvider>{ui}</ThemeProvider>;

beforeEach(() => {
  // the non-button triggers below are mistakes on purpose; the warning has its own test
  jest.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => {
  cleanup();
  jest.restoreAllMocks();
});

/** Every kind of element a popup can open from. `field` ones open on focus. */
const TRIGGERS: { name: string; field?: boolean; el: () => React.ReactElement }[] = [
  { name: 'Button', el: () => <Button data-testid="t">Filters</Button> },
  { name: 'IconButton', el: () => <IconButton data-testid="t" aria-label="More">+</IconButton> },
  { name: 'NavLink', el: () => <NavLink data-testid="t">Products</NavLink> },
  { name: 'NavLink with href', el: () => <NavLink data-testid="t" href="#p">Products</NavLink> },
  { name: 'Link', el: () => <Link data-testid="t" href="#p">Preview</Link> },
  { name: 'Chip', el: () => <Chip data-testid="t">Tag</Chip> },
  { name: 'Tooltip around a Button', el: () => <Tooltip content="Saved"><Button data-testid="t">Filters</Button></Tooltip> },
  { name: 'Input', field: true, el: () => <Input data-testid="t" aria-label="Search" /> },
  { name: 'Input with a section', field: true, el: () => <Input data-testid="t" aria-label="Amount" startSection="$" /> },
  { name: 'Textarea', field: true, el: () => <Textarea data-testid="t" aria-label="Comment" /> },
  { name: 'Select', el: () => <Select data-testid="t" aria-label="Sort"><option>Newest</option></Select> },
  { name: 'Input with role combobox', field: true, el: () => <Input data-testid="t" role="combobox" aria-label="Country" /> },
  { name: 'input with role combobox', field: true, el: () => <input data-testid="t" role="combobox" aria-label="Language" /> },
  { name: 'Badge', el: () => <Badge data-testid="t">3 new</Badge> },
  { name: 'Avatar', el: () => <Avatar data-testid="t" name="Ada Lovelace" /> },
  { name: 'Card', el: () => <Card data-testid="t">Card</Card> },
  { name: 'Text', el: () => <Text data-testid="t">Details</Text> },
  { name: 'a without href', el: () => <a data-testid="t">Details</a> },
];

describe('trigger ARIA: axe finds nothing on any kind of trigger', () => {
  for (const trigger of TRIGGERS) {
    for (const open of [false, true]) {
      const state = open ? 'open' : 'closed';

      it(`PopupTrigger around ${trigger.name}, ${state}`, async () => {
        render(wrap(
          <PopupTrigger defaultOpen={open} triggerOnFocus={trigger.field} popup={<Text>Content</Text>}>
            {trigger.el()}
          </PopupTrigger>
        ));
        expect(await ariaViolations()).toEqual([]);
      });

      it(`Menu around ${trigger.name}, ${state}`, async () => {
        render(wrap(
          <Menu defaultOpen={open} aria-label="Actions" trigger={trigger.el()}>
            <MenuItem>Edit</MenuItem>
          </Menu>
        ));
        expect(await ariaViolations()).toEqual([]);
      });
    }
  }
});

describe('trigger ARIA: the attributes each kind of trigger gets', () => {
  it('gives a button aria-expanded, aria-haspopup and, while open, aria-controls', () => {
    render(wrap(
      <PopupTrigger popup={<Text>Content</Text>}>
        <Button data-testid="t">Filters</Button>
      </PopupTrigger>
    ));
    const t = byTestId('t');
    expect(t).toHaveAttribute('aria-expanded', 'false');
    expect(t).toHaveAttribute('aria-haspopup', 'dialog');
    expect(t).not.toHaveAttribute('aria-controls');
    fireEvent.click(t);
    expect(t).toHaveAttribute('aria-expanded', 'true');
    expect(document.getElementById(t.getAttribute('aria-controls')!)).toBeInTheDocument();
  });

  it.each([
    ['Input', () => <Input data-testid="t" aria-label="Search" />],
    ['Textarea', () => <Textarea data-testid="t" aria-label="Comment" />],
    ['Select', () => <Select data-testid="t" aria-label="Sort"><option>Newest</option></Select>],
  ])('gives a %s only aria-controls, while open', (_name, el) => {
    render(wrap(
      <PopupTrigger triggerOnFocus popup={<Text>Content</Text>}>{el()}</PopupTrigger>
    ));
    const t = byTestId('t');
    expect(t).not.toHaveAttribute('aria-expanded');
    expect(t).not.toHaveAttribute('aria-haspopup');
    fireEvent.focus(t);
    expect(t).not.toHaveAttribute('aria-expanded');
    expect(t).not.toHaveAttribute('aria-haspopup');
    expect(document.getElementById(t.getAttribute('aria-controls')!)).toBeInTheDocument();
  });

  it.each([
    ['an Input', () => <Input data-testid="t" role="combobox" aria-label="Country" />],
    ['an <input>', () => <input data-testid="t" role="combobox" aria-label="Country" />],
  ])('gives %s with role="combobox" aria-expanded, which a combobox requires', (_name, el) => {
    render(wrap(
      <PopupTrigger triggerOnFocus popup={<Text>Content</Text>}>{el()}</PopupTrigger>
    ));
    const t = byTestId('t');
    expect(t).toHaveAttribute('aria-expanded', 'false');
    expect(t).toHaveAttribute('aria-haspopup', 'dialog');
    fireEvent.focus(t);
    expect(t).toHaveAttribute('aria-expanded', 'true');
    expect(t).toHaveAttribute('aria-controls');
  });

  it('keeps aria-expanded="false" on a disabled combobox', () => {
    render(wrap(
      <PopupTrigger disabled triggerOnFocus popup={<Text>Content</Text>}>
        <input data-testid="t" role="combobox" aria-label="Country" />
      </PopupTrigger>
    ));
    expect(byTestId('t')).toHaveAttribute('aria-expanded', 'false');
  });

  it.each([
    ['dialog', 'dialog'],
    ['alertdialog', 'dialog'],
    ['menu', 'menu'],
    ['listbox', 'listbox'],
    ['tree', 'tree'],
    ['grid', 'grid'],
    ['treegrid', 'grid'],
    ['region', null],
    ['group', null],
  ])('gives the trigger of a %s popup aria-haspopup=%s', (role, value) => {
    render(wrap(
      <PopupTrigger popup={<Text>Content</Text>} popupProps={{ role } as Record<string, unknown>}>
        <Button data-testid="t">Open</Button>
      </PopupTrigger>
    ));
    const t = byTestId('t');
    if (value) expect(t).toHaveAttribute('aria-haspopup', value);
    else expect(t).not.toHaveAttribute('aria-haspopup');
    // still a disclosure button
    expect(t).toHaveAttribute('aria-expanded', 'false');
  });

  it.each([
    ['Badge', () => <Badge data-testid="t">Draft</Badge>],
    ['Avatar', () => <Avatar data-testid="t" name="Ada Lovelace" />],
    ['Card', () => <Card data-testid="t">Card</Card>],
  ])('gives a Menu around a %s no aria-haspopup or aria-expanded, and says to use a button', (_name, el) => {
    const warn = console.warn as jest.Mock;
    render(wrap(<Menu aria-label="Actions" trigger={el()}><MenuItem>Edit</MenuItem></Menu>));
    const t = byTestId('t');
    expect(t).not.toHaveAttribute('aria-haspopup');
    expect(t).not.toHaveAttribute('aria-expanded');
    expect(warn.mock.calls.map(c => String(c[0])).join('\n')).toMatch(/trigger of <Menu> renders <(span|div)[^>]*>, which is not a button/);
  });

  it('does not warn about a button, a field or a menu item trigger', () => {
    const warn = console.warn as jest.Mock;
    render(wrap(
      <>
        <Menu trigger={<IconButton aria-label="More">+</IconButton>}>
          <Menu trigger={<MenuItem>Share</MenuItem>}><MenuItem>Link</MenuItem></Menu>
        </Menu>
        <PopupTrigger triggerOnFocus popup={<Text>Content</Text>}><Input aria-label="Search" /></PopupTrigger>
        <Tooltip content="Help"><Badge>3</Badge></Tooltip>
      </>
    ));
    expect(warn.mock.calls.map(c => String(c[0])).filter(m => m.includes('not a button'))).toEqual([]);
  });

  it('gives a submenu trigger, a menu item, the full set', () => {
    render(wrap(
      <Menu defaultOpen trigger={<Button>Actions</Button>}>
        <Menu trigger={<MenuItem data-testid="t">Share</MenuItem>}><MenuItem>Link</MenuItem></Menu>
      </Menu>
    ));
    expect(byTestId('t')).toHaveAttribute('aria-haspopup', 'menu');
    expect(byTestId('t')).toHaveAttribute('aria-expanded', 'false');
  });
});

describe('trigger ARIA: a popup opened from a field is named by the field, not by its value', () => {
  const popup = () => document.body.querySelector('[role="dialog"]') as HTMLElement;

  it('takes the aria-label of an Input', () => {
    render(wrap(
      <PopupTrigger defaultOpen triggerOnFocus popup={<Text>Content</Text>}>
        <Input aria-label="Search" defaultValue="shoes" />
      </PopupTrigger>
    ));
    expect(popup()).toHaveAccessibleName('Search');
  });

  it('takes the label of a Field', () => {
    render(wrap(
      <Field label="City">
        <PopupTrigger defaultOpen triggerOnFocus popup={<Text>Content</Text>}>
          <Input defaultValue="Oslo" />
        </PopupTrigger>
      </Field>
    ));
    expect(popup()).toHaveAccessibleName('City');
  });

  it('takes a Label around the field, giving the label an id', () => {
    render(wrap(
      <Label>
        Email
        <PopupTrigger defaultOpen triggerOnFocus popup={<Text>Content</Text>}>
          <Input />
        </PopupTrigger>
      </Label>
    ));
    const label = document.querySelector('label') as HTMLElement;
    expect(label.id).not.toBe('');
    expect(popup()).toHaveAttribute('aria-labelledby', label.id);
    expect(popup()).toHaveAccessibleName(expect.stringContaining('Email'));
  });

  it('takes the aria-labelledby of the field', () => {
    render(wrap(
      <>
        <span id="search-heading">Find a product</span>
        <PopupTrigger defaultOpen triggerOnFocus popup={<Text>Content</Text>}>
          <Input aria-labelledby="search-heading" />
        </PopupTrigger>
      </>
    ));
    expect(popup()).toHaveAttribute('aria-labelledby', 'search-heading');
    expect(popup()).toHaveAccessibleName('Find a product');
  });

  it('falls back to the placeholder of an unlabelled field', () => {
    render(wrap(
      <PopupTrigger defaultOpen triggerOnFocus popup={<Text>Content</Text>}>
        <input placeholder="Search docs" />
      </PopupTrigger>
    ));
    expect(popup()).toHaveAccessibleName('Search docs');
  });

  it('takes the label of a combobox', () => {
    render(wrap(
      <PopupTrigger defaultOpen triggerOnFocus popup={<Text>Content</Text>}>
        <Input role="combobox" aria-label="Country" defaultValue="Nor" />
      </PopupTrigger>
    ));
    expect(popup()).toHaveAccessibleName('Country');
  });

  it('still names a menu after its button', () => {
    render(wrap(
      <Menu defaultOpen trigger={<Button>Actions</Button>}><MenuItem>Edit</MenuItem></Menu>
    ));
    expect(document.body.querySelector('[role="menu"]')).toHaveAccessibleName('Actions');
  });
});

describe('trigger ARIA: a Tooltip one wrapper away describes the button', () => {
  it('moves a Tooltip around a Menu onto the menu button', () => {
    render(wrap(
      <Tooltip content="More actions" defaultOpen>
        <Menu data-testid="menu" trigger={<IconButton data-testid="t" aria-label="More">+</IconButton>}>
          <MenuItem>Rename</MenuItem>
        </Menu>
      </Tooltip>
    ));
    const t = byTestId('t');
    expect(t).toHaveAccessibleDescription('More actions');
    expect(t).toHaveAttribute('aria-haspopup', 'menu');
    // the menu opens from the button, and the tooltip's attributes stay off it
    fireEvent.click(t);
    expect(byTestId('menu')).toHaveAttribute('role', 'menu');
    expect(byTestId('menu')).not.toHaveAttribute('aria-describedby');
  });

  it('moves a Tooltip around a PopupTrigger onto its button', () => {
    render(wrap(
      <Tooltip content="Saved filters" defaultOpen>
        <PopupTrigger popup={<Text>Content</Text>}>
          <Button data-testid="t">Filters</Button>
        </PopupTrigger>
      </Tooltip>
    ));
    const t = byTestId('t');
    expect(t).toHaveAccessibleDescription('Saved filters');
    expect(t).toHaveAttribute('aria-haspopup', 'dialog');
  });

  it('passes the ref of a Tooltip around a Menu to the button', () => {
    const ref = React.createRef<HTMLElement>();
    render(wrap(
      <Tooltip ref={ref} content="More actions">
        <Menu trigger={<IconButton data-testid="t" aria-label="More">+</IconButton>}>
          <MenuItem>Rename</MenuItem>
        </Menu>
      </Tooltip>
    ));
    expect(ref.current).toBe(byTestId('t'));
  });
});

describe('aria-readonly only where ARIA takes it', () => {
  it.each(['button', 'submit', 'reset', 'image'])('leaves it off a readOnly Input of type %s', (type) => {
    render(<Input data-testid="t" type={type} aria-label="Go" readOnly />);
    expect(byTestId('t')).not.toHaveAttribute('aria-readonly');
    expect(byTestId('t')).toHaveAttribute('data-readonly', 'true');
  });

  it.each(['text', 'email', 'number', 'checkbox'])('sets it on a readOnly Input of type %s', (type) => {
    render(<Input data-testid="t" type={type} aria-label="Value" readOnly />);
    expect(byTestId('t')).toHaveAttribute('aria-readonly', 'true');
  });

  it('passes axe on readOnly button-type inputs', async () => {
    render(
      <>
        <Input type="submit" value="Save" readOnly />
        <Input type="button" value="Cancel" readOnly />
      </>
    );
    expect(await ariaViolations()).toEqual([]);
  });
});
