import React, { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import * as library from '../../index';
import { draw, type UntypedProps } from './utils/everyComponent';

// The new prop names where a component reads the prop itself: `as` (was `tag`), `prefix` and
// `suffix` (were `startSection` and `endSection`), PopupTrigger's `content` (was `popup`) and
// Field's `radioGroup` (was `radiogroup`). propAliases.test.tsx holds what every component shares.

// the Node build of the server renderer: the browser build that jsdom resolves needs MessageChannel
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { renderToStaticMarkup } = require('react-dom/server.node') as typeof import('react-dom/server');

// The components, taking any prop: what TypeScript lets through is propAliasTypes.test.tsx.
const untyped = library as unknown as Record<string, React.ComponentType<UntypedProps>>;
const {
  Avatar, Badge, Blockquote, Button, Card, Checkbox, Chip, Field, Input, Label, List, ListItem, Menu, MenuItem, Modal, NavLink,
  PopupTrigger, Radio, Row, SegmentedControl, SegmentedControlItem, Select, Table, Tbody, Td, Text, Textarea, ThemeProvider, Tooltip, Tr,
} = untyped;

const Router = ({ children, ...props }: { children?: React.ReactNode }) => <a data-router="" {...props}>{children}</a>;

/** Two elements that must come out the same on the page and say the same in the console. */
const expectSame = (now: React.ReactElement, old: React.ReactElement) => {
  const expected = draw(old);
  const got = draw(now);
  expect(got.html).toBe(expected.html);
  expect(got.warnings.map(w => w.replace(/ as="/g, ' tag="'))).toEqual(expected.warnings);
};

let warn: jest.SpyInstance;
beforeEach(() => { warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined); });
afterEach(() => warn.mockRestore());
const warnings = () => warn.mock.calls.map(args => String(args[0]));

describe('as, where a component decides by the element it renders', () => {
  it('a Chip is a keyboard button on a <span>, and a real button on a <button>', () => {
    const onClick = jest.fn();
    render(<><Chip as="span" onClick={onClick}>Span</Chip><Chip as="button" onClick={onClick}>Button</Chip></>);
    const span = screen.getByRole('button', { name: 'Span' });
    expect(span.tagName).toBe('SPAN');
    expect(span).toHaveAttribute('tabindex', '0');
    fireEvent.keyDown(span, { key: 'Enter' });
    expect(onClick).toHaveBeenCalledTimes(1);
    const button = screen.getByRole('button', { name: 'Button' });
    expect(button.tagName).toBe('BUTTON');
    expect(button).not.toHaveAttribute('role');
    expect(button).not.toHaveAttribute('tabindex');
    // the browser turns Enter into a click on a real button, so the Chip must not add its own
    fireEvent.keyDown(button, { key: 'Enter' });
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['as="button"', { as: 'button' }, { tag: 'button' }],
    ['as="button" with a handler', { as: 'button', onClick() {} }, { tag: 'button', onClick() {} }],
    ['as="a" with a handler', { as: 'a', onClick() {} }, { tag: 'a', onClick() {} }],
    ['as="button" over tag="span"', { as: 'button', tag: 'span', onClick() {} }, { tag: 'button', onClick() {} }],
    ['as="span" over tag="button"', { as: 'span', tag: 'button', onClick() {} }, { tag: 'span', onClick() {} }],
    ['as="button" disabled', { as: 'button', disabled: true }, { tag: 'button', disabled: true }],
  ])('a Chip has the focus ring and role of its element: %s', (_, now, old) => {
    expectSame(<Chip {...now}>React</Chip>, <Chip {...old}>React</Chip>);
  });

  it.each([
    ['Label', 'div', 'label'],
    ['List', 'div', 'ol'],
    ['Blockquote', 'div', 'blockquote'],
  ])('%s warns when as drops its meaning, and only then', (name, wrong, right) => {
    const Component = untyped[name];
    const drops = (props: UntypedProps) => {
      warn.mockClear();
      render(<Component {...props}><li>Text</li></Component>).unmount();
      return warnings().filter(w => w.includes(`<${name} `) && w.includes('semantic element'));
    };
    expect(drops({ as: wrong })).toHaveLength(1);
    expect(drops({ as: wrong })[0]).toContain(`="${wrong}"`);
    expect(drops({ as: wrong, tag: right })).toHaveLength(1);
    expect(drops({ as: right })).toEqual([]);
    expect(drops({ as: right, tag: wrong })).toEqual([]);
  });

  it('a Field puts as on its wrapper, not on the control it renders or wraps', () => {
    const { container } = render(
      <>
        <Field as="section" type="email" label="Email" />
        <Field as="section" tag="article" label="Site"><Input /></Field>
      </>,
    );
    const wrappers = container.querySelectorAll('section');
    expect(wrappers).toHaveLength(2);
    expect(wrappers[0].querySelector('input[type="email"]')).not.toBeNull();
    expect(wrappers[1].querySelector('input')).not.toBeNull();
    expect(container.querySelector('article, [as], [tag]')).toBeNull();
    for (const control of ['textInput', 'textarea', 'select', 'checkbox', 'switch', 'radiogroup']) {
      expectSame(<Field as="section" {...{ [control]: true }} label="Label" />, <Field tag="section" {...{ [control]: true }} label="Label" />);
    }
  });

  it('a disabled link is a plain <a> without href, not the router link as names', () => {
    const { container } = render(
      <>
        <Button as={Router} href="/x" disabled>Button</Button>
        <NavLink as={Router} href="/x" disabled>NavLink</NavLink>
        <MenuItem as={Router} href="/x" disabled>MenuItem</MenuItem>
        <Button as="span" href="/x" disabled>Span</Button>
        <Button as={Router} tag="span" href="/x" loading disabled>Loading</Button>
      </>,
    );
    expect(container.querySelector('[data-router], [href], [as]')).toBeNull();
    const links = Array.from(container.querySelectorAll('a'));
    expect(links.map(a => a.textContent)).toEqual(['Button', 'NavLink', 'MenuItem', 'Span', 'Loading']);
    for (const link of links) expect(link).toHaveAttribute('aria-disabled', 'true');
  });

  it('an enabled one hands href to the component as names', () => {
    const { container } = render(
      <>
        <Button as={Router} href="/a">Button</Button>
        <NavLink as={Router} href="/b" active>NavLink</NavLink>
        <Card as={Router} href="/c">Card</Card>
      </>,
    );
    expect(Array.from(container.querySelectorAll('[data-router]')).map(a => a.getAttribute('href'))).toEqual(['/a', '/b', '/c']);
    expect(container.querySelector('[href="/b"]')).toHaveAttribute('aria-current', 'page');
  });

  it('disabled is a native attribute only on an element that has one', () => {
    const onClick = jest.fn();
    render(
      <>
        <Button as="span" disabled onClick={onClick}>Span</Button>
        <Badge as="button" disabled onClick={onClick}>Button</Badge>
      </>,
    );
    const span = screen.getByText('Span').closest('.vane-button') as HTMLElement;
    expect(span.tagName).toBe('SPAN');
    expect(span).not.toHaveAttribute('disabled');
    const button = screen.getByRole('button', { name: 'Button' });
    expect(button).toHaveAttribute('disabled');
    fireEvent.click(span);
    fireEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('a segment renders its <label> as the element, and stays a radio button', () => {
    const { container } = render(
      <SegmentedControl aria-label="Status">
        <SegmentedControlItem as="span" value="open">Open</SegmentedControlItem>
        <SegmentedControlItem value="closed">Closed</SegmentedControlItem>
      </SegmentedControl>,
    );
    const radio = container.querySelector('input[value="open"]') as HTMLInputElement;
    expect(radio).not.toHaveAttribute('as');
    expect(container.querySelectorAll('label')).toHaveLength(1);
    expect(radio.closest('span')).not.toBeNull();
    fireEvent.click(radio);
    expect(radio.checked).toBe(true);
  });

  it('the dialog of a Modal and the root of an Avatar and a table part are the element', () => {
    render(
      <Modal open noAnimation title="Rename" as="form">
        <Avatar name="Ada Lovelace" as="figure" />
        <Table as="div"><Tbody as="div"><Tr as="div"><Td as="div">Cell</Td></Tr></Tbody></Table>
      </Modal>,
    );
    const dialog = screen.getByRole('dialog', { name: 'Rename' });
    expect(dialog.tagName).toBe('FORM');
    expect(dialog.querySelector('figure.vane-avatar')).not.toBeNull();
    expect(dialog.querySelector('table, tbody, tr, td')).toBeNull();
    expect(screen.getByText('Cell').tagName).toBe('DIV');
  });

  it('a trigger is told what it opens by the element as gives it', () => {
    expectSame(
      <PopupTrigger open popup={<Text>Popup</Text>} popupProps={{ noAnimation: true }}><Badge as="button">New</Badge></PopupTrigger>,
      <PopupTrigger open popup={<Text>Popup</Text>} popupProps={{ noAnimation: true }}><Badge tag="button">New</Badge></PopupTrigger>,
    );
  });
});

const input = (container: HTMLElement) => container.querySelector('input') as HTMLInputElement;
const sections = (container: ParentNode) =>
  Array.from(container.querySelectorAll('.vane-input-section')).map(el => [el.getAttribute('data-side'), el.textContent]);
const Icon = () => <svg data-testid="icon" />;

describe('prefix and suffix', () => {
  it('an Input shows both, a Select its prefix', () => {
    const { container } = render(<Input aria-label="Price" prefix="$" suffix="USD" />);
    expect(sections(container)).toEqual([['start', '$'], ['end', 'USD']]);
    const select = render(<Select aria-label="Size" prefix={<Icon />}><option>S</option></Select>).container;
    expect(sections(select)).toEqual([['start', '']]);
    expect(select.querySelector('.vane-input-section [data-testid="icon"]')).not.toBeNull();
  });

  const inputCases: [string, UntypedProps, UntypedProps][] = [
    ['a text prefix', { prefix: 'https://' }, { startSection: 'https://' }],
    ['text on both sides', { prefix: '$', suffix: 'kg' }, { startSection: '$', endSection: 'kg' }],
    ['numbers', { prefix: 0, suffix: 12 }, { startSection: 0, endSection: 12 }],
    ['an element', { prefix: <Icon /> }, { startSection: <Icon /> }],
    ['a suffix with an invalid field', { suffix: 'kg', invalid: true }, { endSection: 'kg', invalid: true }],
    ['a disabled field', { prefix: '$', disabled: true }, { startSection: '$', disabled: true }],
    ['a size and a font', { prefix: '$', lg: true, fontMono: true }, { startSection: '$', lg: true, fontMono: true }],
    ['autosize', { suffix: 'kg', autosize: true }, { endSection: 'kg', autosize: true }],
    ['props that go to the box around the field', { prefix: '$', className: 'mine', style: { width: 200, color: 'red' }, laptopWFull: true, laptopHide: true }, { startSection: '$', className: 'mine', style: { width: 200, color: 'red' }, desktopWFull: true, desktopHide: true }],
    ['laptopShow and an invalid field', { invalid: true, laptopShow: true }, { invalid: true, desktopShow: true }],
    ['nothing to show', { prefix: '', suffix: false }, { startSection: '', endSection: false }],
    ['one of each name', { prefix: '$', endSection: 'kg' }, { startSection: '$', endSection: 'kg' }],
    ['both names', { prefix: '$', startSection: '€', suffix: 'kg', endSection: 'lb' }, { startSection: '$', endSection: 'kg' }],
    ['undefined, which is not given', { prefix: undefined, startSection: '€', suffix: undefined, endSection: 'lb' }, { startSection: '€', endSection: 'lb' }],
    ['null, which is given and shows nothing', { prefix: null, startSection: '€', suffix: null, endSection: 'lb' }, {}],
  ];
  it.each(inputCases)('an Input draws them as it draws startSection and endSection: %s', (_, now, old) => {
    expectSame(<Input aria-label="Amount" {...now} />, <Input aria-label="Amount" {...old} />);
    // the server's markup has the estimated width of a text section, so nothing shifts on hydration
    expect(renderToStaticMarkup(<Input aria-label="Amount" {...now} />)).toBe(renderToStaticMarkup(<Input aria-label="Amount" {...old} />));
  });

  it.each(inputCases.filter(([, now]) => !('suffix' in now) && !('endSection' in now)))('a Select draws its prefix as its startSection: %s', (_, now, old) => {
    const options = <option>One</option>;
    expectSame(<Select aria-label="Amount" {...now}>{options}</Select>, <Select aria-label="Amount" {...old}>{options}</Select>);
    expect(renderToStaticMarkup(<Select aria-label="Amount" {...now}>{options}</Select>))
      .toBe(renderToStaticMarkup(<Select aria-label="Amount" {...old}>{options}</Select>));
  });

  it('reserves room for a text prefix and suffix in the server\'s markup', () => {
    const html = renderToStaticMarkup(<Input aria-label="Site" prefix="https://" suffix=".com" />);
    expect(html).toContain('--field-start-text:8ch');
    expect(html).toContain('--field-end-text:4ch');
  });

  it('neither reaches an element as an attribute', () => {
    for (const element of [
      <Input key="1" aria-label="A" prefix="$" suffix="kg" />,
      <Input key="2" aria-label="A" prefix="$" startSection="€" suffix="kg" endSection="lb" invalid />,
      <Select key="3" aria-label="A" prefix="$"><option>One</option></Select>,
      <Field key="4" type="text" label="A" prefix="$" suffix="kg" />,
      <Field key="5" select label="A" prefix="$" suffix="kg"><option>One</option></Field>,
    ]) {
      expect(draw(element).html).not.toMatch(/\s(?:prefix|suffix|startsection|endsection)=/i);
    }
  });

  it('the same <input> keeps focus and text while a section comes, goes and changes its name', () => {
    let show: (props: UntypedProps) => void = () => {};
    function Live({ inField }: { inField?: boolean }) {
      const [props, setProps] = useState<UntypedProps>({});
      show = setProps;
      return inField ? <Field type="text" label="Search" {...props} /> : <Input aria-label="Search" {...props} />;
    }
    for (const inField of [false, true]) {
      const { container, unmount } = render(<Live inField={inField} />);
      const field = input(container);
      field.focus();
      fireEvent.change(field, { target: { value: 'vane' } });
      const steps: [UntypedProps, unknown[]][] = [
        [{ prefix: '$' }, [['start', '$']]],
        [{ startSection: '$' }, [['start', '$']]],
        [{ prefix: '€', suffix: 'kg' }, [['start', '€'], ['end', 'kg']]],
        [{ suffix: 'kg', invalid: true }, [['end', 'kg']]],
        [{ endSection: 'kg' }, [['end', 'kg']]],
        [{}, []],
        [{ suffix: <Icon /> }, [['end', '']]],
      ];
      for (const [props, expected] of steps) {
        React.act(() => show(props));
        expect(sections(container)).toEqual(expected);
        expect(input(container)).toBe(field);
        expect(document.activeElement).toBe(field);
        expect(field.value).toBe('vane');
      }
      unmount();
    }
  });
});

describe('a Field with the new names', () => {
  const controls = ['textInput', 'textarea', 'select', 'checkbox', 'switch', 'radiogroup'];
  const content = (control: string) => (control === 'select' ? <option>One</option> : control === 'radiogroup' ? <Label row><Radio value="a" />A</Label> : undefined);

  it.each(controls)('passes prefix and suffix to a %s it renders as it passes the old names', (control) => {
    const field = (props: UntypedProps) => <Field label="Label" {...{ [control]: true }} {...props}>{content(control)}</Field>;
    const both = draw(field({ prefix: '$', suffix: 'kg' }));
    expect(both.html).toBe(draw(field({ startSection: '$', endSection: 'kg' })).html);
    expect(both.html.includes('>$<')).toBe(control === 'textInput' || control === 'select');
    expect(both.html.includes('>kg<')).toBe(control === 'textInput');
    expect(both.html).not.toMatch(/\s(?:prefix|suffix)=/);
    // the new name wins here too, and an undefined one leaves the old
    expect(draw(field({ prefix: '$', startSection: '€' })).html).toBe(draw(field({ startSection: '$' })).html);
    expect(draw(field({ prefix: undefined, startSection: '€' })).html).toBe(draw(field({ startSection: '€' })).html);
  });

  it.each(['email', 'url', 'number', 'select', 'textarea', 'checkbox', 'switch'])('and with type="%s"', (type) => {
    expectSame(<Field type={type} label="Label" prefix="$" suffix="kg" />, <Field type={type} label="Label" startSection="$" endSection="kg" />);
  });

  it('around its own control it drops them and says so', () => {
    const { container } = render(<Field label="Price" prefix="$" suffix="kg"><Input /></Field>);
    expect(sections(container)).toEqual([]);
    expect(container.querySelector('[prefix], [suffix]')).toBeNull();
    const dropped = warnings().filter(w => w.includes('children mode'));
    expect(dropped).toHaveLength(1);
    expect(dropped[0]).toMatch(/\bprefix\b.*\bsuffix\b/);
  });

  const radios = [<Label row key="a"><Radio value="a" />A</Label>, <Label row key="b"><Radio value="b" />B</Label>];

  it.each([
    ['radioGroup', { radioGroup: true }],
    ['type="radioGroup"', { type: 'radioGroup' }],
    ['type="radiogroup"', { type: 'radiogroup' }],
    ['radioGroup next to radiogroup', { radioGroup: true, radiogroup: true }],
    ['type="radioGroup" next to radiogroup', { type: 'radioGroup', radiogroup: true }],
    ['type="radiogroup" next to radioGroup', { type: 'radiogroup', radioGroup: true }],
  ])('renders a RadioGroup named by its label for %s, without a word in the console', (_, props) => {
    const field = (given: UntypedProps) => <Field label="Plan" description="Change it any time." defaultValue="b" {...given}>{radios}</Field>;
    const { container, unmount } = render(field(props));
    const group = screen.getByRole('radiogroup', { name: 'Plan' });
    expect(group).toHaveAccessibleDescription('Change it any time.');
    // a group is not labelable: the label names it by reference and points at nothing with `for`
    expect(container.querySelector('label[for]')).toBeNull();
    expect((container.querySelector('input[value="b"]') as HTMLInputElement).checked).toBe(true);
    expect(warnings()).toEqual([]);
    unmount();
    expectSame(field(props), field({ radiogroup: true }));
  });

  it('still warns about two different controls', () => {
    const conflicts = (props: UntypedProps) => {
      warn.mockClear();
      render(<Field label="Plan" {...props} />).unmount();
      return warnings();
    };
    for (const name of ['radioGroup', 'radiogroup']) {
      expect(conflicts({ [name]: true, select: true }).filter(w => w.includes('conflicting control props'))).toHaveLength(1);
      expect(conflicts({ type: 'email', [name]: true }).filter(w => w.includes('type="email" wins'))).toHaveLength(1);
    }
    expect(conflicts({ type: 'radioGroup', select: true }).filter(w => w.includes('type="radioGroup" wins'))).toHaveLength(1);
  });

  it('takes the control from a ThemeProvider in either name, and false in either name undoes it', () => {
    const field = (provided: string, props: UntypedProps = {}) => draw(
      <ThemeProvider themeDefaults={{ field: { main: { [provided]: true } } }}><Field label="Plan" {...props}>{radios}</Field></ThemeProvider>,
    ).html;
    const wrapping = draw(<Field label="Plan">{radios}</Field>).html;
    expect(field('radiogroup')).toContain('role="radiogroup"');
    expect(wrapping).not.toContain('role="radiogroup"');
    for (const provided of ['radiogroup', 'radioGroup']) {
      expect(field(provided)).toBe(field('radiogroup'));
      for (const name of ['radiogroup', 'radioGroup']) expect(field(provided, { [name]: false })).toBe(wrapping);
    }
  });
});

describe('PopupTrigger content', () => {
  const trigger = (props: UntypedProps) => <PopupTrigger open popupProps={{ noAnimation: true }} {...props}><Button>Filters</Button></PopupTrigger>;

  it('is what it opens, exactly as popup is', () => {
    const { baseElement, unmount } = render(trigger({ content: 'Saved filters' }));
    expect(screen.getByRole('dialog', { name: 'Filters' })).toHaveTextContent('Saved filters');
    expect(baseElement.querySelector('[content]')).toBeNull();
    unmount();
    expectSame(trigger({ content: <Text>Saved filters</Text> }), trigger({ popup: <Text>Saved filters</Text> }));
    expectSame(trigger({ content: 'Saved filters' }), trigger({ popup: 'Saved filters' }));
  });

  it('wins over popup, which counts when content is undefined', () => {
    expectSame(trigger({ content: 'New', popup: 'Old' }), trigger({ popup: 'New' }));
    expectSame(trigger({ content: undefined, popup: 'Old' }), trigger({ popup: 'Old' }));
    expectSame(trigger({ content: null, popup: 'Old' }), trigger({ popup: null }));
  });

  it('opens and closes on a click, and takes a new content while open', () => {
    const view = (content: string) => <PopupTrigger content={<Text>{content}</Text>} popupProps={{ noAnimation: true }}><Button>Filters</Button></PopupTrigger>;
    const { rerender } = render(view('One'));
    const button = screen.getByRole('button', { name: 'Filters' });
    expect(screen.queryByText('One')).toBeNull();
    fireEvent.click(button);
    expect(screen.getByText('One')).toBeInTheDocument();
    rerender(view('Two'));
    expect(screen.getByText('Two')).toBeInTheDocument();
    fireEvent.click(button);
    expect(screen.queryByText('Two')).toBeNull();
  });

  it('a Tooltip around it describes the trigger and leaves its content alone', () => {
    const view = (props: UntypedProps) => (
      <Tooltip content="More actions" open noAnimation>
        <PopupTrigger open popupProps={{ noAnimation: true }} {...props}><Button>Filters</Button></PopupTrigger>
      </Tooltip>
    );
    render(view({ content: <Text>Saved filters</Text> }));
    const button = screen.getByText('Filters').closest('button') as HTMLElement;
    expect(button).toHaveAccessibleDescription('More actions');
    expect(screen.getByRole('dialog')).toHaveTextContent('Saved filters');
    expect(screen.getByRole('dialog')).not.toHaveTextContent('More actions');
    expect(screen.getByRole('tooltip')).toHaveTextContent('More actions');
    expectSame(view({ content: 'Saved filters' }), view({ popup: 'Saved filters' }));
  });

  it('a Tooltip and a Menu, which are built on it, show their own content', () => {
    render(
      <>
        <Tooltip content="Save the file" open noAnimation><Button as="span">Save</Button></Tooltip>
        <Menu open noAnimation trigger={<Button as="a" href="#menu">Actions</Button>}><MenuItem as="a" href="/edit">Edit</MenuItem></Menu>
      </>,
    );
    expect(screen.getByRole('tooltip')).toHaveTextContent('Save the file');
    expect(screen.getByRole('menu')).toHaveTextContent('Edit');
    expect(screen.getByText('Actions').closest('a')).toHaveAttribute('aria-haspopup', 'menu');
  });
});

describe('nested in the components that pass props on', () => {
  it('a Label, a Field and a table cell hold components that use the new names', () => {
    const page = (names: { as: string; prefix: string; hide: string }) => (
      <Table><Tbody><Tr><Td>
        <Row>
          <Label row {...{ [names.as]: 'label' }}><Checkbox />Agree</Label>
          <Field label="Price"><Input {...{ [names.prefix]: '$', [names.hide]: true }} /></Field>
          <List {...{ [names.as]: 'ol' }}><ListItem {...{ [names.as]: 'li' }}>One</ListItem></List>
          <Blockquote {...{ [names.as]: 'blockquote' }}>Quote</Blockquote>
          <Textarea aria-label="Notes" {...{ [names.hide]: true }} />
        </Row>
      </Td></Tr></Tbody></Table>
    );
    expectSame(page({ as: 'as', prefix: 'prefix', hide: 'laptopHide' }), page({ as: 'tag', prefix: 'startSection', hide: 'desktopHide' }));
  });
});
