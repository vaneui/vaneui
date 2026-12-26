import React, { useRef, useState } from 'react';
import {
  Accordion,
  AccordionItem,
  Alert,
  Avatar,
  Badge,
  Breadcrumb,
  BreadcrumbItem,
  Button,
  Card,
  Checkbox,
  Chip,
  Col,
  Container,
  Divider,
  Field,
  Grid2,
  IconButton,
  Input,
  Label,
  Link,
  Menu,
  MenuItem,
  Modal,
  ModalBody,
  ModalHeader,
  NavLink,
  Popup,
  PopupTrigger,
  Progress,
  Radio,
  Row,
  Section,
  SegmentedControl,
  SegmentedControlItem,
  Select,
  Skeleton,
  Spinner,
  Stack,
  Switch,
  Table,
  Tbody,
  Td,
  Text,
  Textarea,
  Th,
  Thead,
  Title,
  Tooltip,
  Tr,
} from '../../src';
import { namedInUrl } from './sections';

/* User preferences that replace or drop the page's colors: forced colors (a Windows contrast
   theme), print, and the non-text contrast of state fills on the surfaces they sit on. Each
   fixture renders on a light page and on a dark one (data-theme="dark"). */

const SCHEMES = ['light', 'dark'] as const;
type Scheme = typeof SCHEMES[number];

const APPEARANCES = ['primary', 'accent', 'secondary', 'tertiary', 'success', 'danger', 'warning', 'info'] as const;

/** A page of the given scheme: a Section with the page surface, in a dark wrapper for `dark`. */
function Page({ scheme, testid, children }: { scheme: Scheme; testid: string; children: React.ReactNode }) {
  return (
    <div {...(scheme === 'dark' ? { 'data-theme': 'dark' } : undefined)}>
      <Section primary sm data-testid={testid}>{children}</Section>
    </div>
  );
}

/** One cell of the forced-colors grid: same width for both states of a pair, with room around the
 *  component for an outline drawn outside it. */
function Cell({ id, children, width = 220 }: { id: string; children: React.ReactNode; width?: number }) {
  return (
    <div data-testid={id} style={{ width, padding: 6, boxSizing: 'border-box', display: 'flex', alignItems: 'flex-start' }}>
      {children}
    </div>
  );
}

const noop = () => {};

const Segments = ({ value, ...look }: { value: string } & Record<string, unknown>) => (
  <SegmentedControl aria-label="View" value={value} onChange={noop} {...look}>
    <SegmentedControlItem value="a">Alpha</SegmentedControlItem>
    <SegmentedControlItem value="b">Beta</SegmentedControlItem>
  </SegmentedControl>
);

const Tabs = ({ selected, ...look }: { selected: string } & Record<string, unknown>) => (
  <Row role="tablist" aria-label="Sections" noGap>
    {['Overview', 'Reviews'].map(tab => (
      <NavLink key={tab} role="tab" tag="button" aria-selected={tab === selected} wFit {...look}>{tab}</NavLink>
    ))}
  </Row>
);

/** The two states of each component with state, with the same content, so a pair that looks the
 *  same in forced colors has lost its state. Keyed by pair name: [on, off]. */
function statePairs(scheme: Scheme): Record<string, [React.ReactNode, React.ReactNode]> {
  const n = (name: string) => `${scheme} ${name}`;
  return {
    'checkbox': [<Checkbox aria-label={n('checked')} checked onChange={noop} />, <Checkbox aria-label={n('unchecked')} checked={false} onChange={noop} />],
    'checkbox-indeterminate': [<Checkbox aria-label={n('mixed')} indeterminate checked={false} onChange={noop} />, <Checkbox aria-label={n('not mixed')} checked={false} onChange={noop} />],
    'checkbox-outline': [<Checkbox outline aria-label={n('outline checked')} checked onChange={noop} />, <Checkbox outline aria-label={n('outline unchecked')} checked={false} onChange={noop} />],
    'radio': [<Radio aria-label={n('radio on')} name={n('radio-on')} checked onChange={noop} />, <Radio aria-label={n('radio off')} name={n('radio-off')} checked={false} onChange={noop} />],
    'switch': [<Switch aria-label={n('switch on')} checked onChange={noop} />, <Switch aria-label={n('switch off')} checked={false} onChange={noop} />],
    'switch-outline': [<Switch outline aria-label={n('outline switch on')} checked onChange={noop} />, <Switch outline aria-label={n('outline switch off')} checked={false} onChange={noop} />],
    'switch-ghost': [<Switch ghost aria-label={n('ghost switch on')} checked onChange={noop} />, <Switch ghost aria-label={n('ghost switch off')} checked={false} onChange={noop} />],
    'segmented': [<Segments value="a" />, <Segments value="b" />],
    'segmented-filled': [<Segments value="a" accent filled />, <Segments value="b" accent filled />],
    'segmented-ghost': [<Segments value="a" ghost />, <Segments value="b" ghost />],
    'navlink': [<Col noGap wFull><NavLink href="#fc" active>Team</NavLink></Col>, <Col noGap wFull><NavLink href="#fc">Team</NavLink></Col>],
    'navlink-ghost': [<Col noGap wFull><NavLink href="#fc" ghost active>Team</NavLink></Col>, <Col noGap wFull><NavLink href="#fc" ghost>Team</NavLink></Col>],
    'navlink-indicator-start': [<Col noGap wFull><NavLink href="#fc" indicatorStart active>Team</NavLink></Col>, <Col noGap wFull><NavLink href="#fc" indicatorStart>Team</NavLink></Col>],
    'navlink-indicator-start-sharp': [<Col noGap wFull><NavLink href="#fc" indicatorStart ghost sharp active>Team</NavLink></Col>, <Col noGap wFull><NavLink href="#fc" indicatorStart ghost sharp>Team</NavLink></Col>],
    'navlink-indicator-bottom': [<Row noGap><NavLink href="#fc" indicatorBottom ghost active wFit>Docs</NavLink></Row>, <Row noGap><NavLink href="#fc" indicatorBottom ghost wFit>Docs</NavLink></Row>],
    'navlink-indicator-bottom-sharp': [<Row noGap><NavLink href="#fc" indicatorBottom ghost sharp active wFit>Docs</NavLink></Row>, <Row noGap><NavLink href="#fc" indicatorBottom ghost sharp wFit>Docs</NavLink></Row>],
    'tabs': [<Tabs selected="Overview" />, <Tabs selected="Reviews" />],
    'tabs-bar': [<Tabs selected="Overview" indicatorBottom ghost sharp />, <Tabs selected="Reviews" indicatorBottom ghost sharp />],
    'glide': [
      <Col tag="nav" aria-label={n('glide one')} noGap glide wFull><NavLink href="#fc" active>Profile</NavLink><NavLink href="#fc">Billing</NavLink></Col>,
      <Col tag="nav" aria-label={n('glide two')} noGap glide wFull><NavLink href="#fc">Profile</NavLink><NavLink href="#fc" active>Billing</NavLink></Col>,
    ],
    'menuitem-current': [
      <Col role="menu" aria-label={n('menu current')} noGap wFull><MenuItem href="#fc" aria-current="page">Pricing</MenuItem></Col>,
      <Col role="menu" aria-label={n('menu other')} noGap wFull><MenuItem href="#fc">Pricing</MenuItem></Col>,
    ],
    'menuitem-selected': [
      <Col role="listbox" aria-label={n('options one')} noGap wFull><MenuItem role="option" aria-selected="true">Apple</MenuItem></Col>,
      <Col role="listbox" aria-label={n('options two')} noGap wFull><MenuItem role="option" aria-selected="false">Apple</MenuItem></Col>,
    ],
    // toggle buttons as consumers write them: filled when pressed, outline or ghost when not
    'button-pressed': [<Button aria-pressed="true" filled>Bold</Button>, <Button aria-pressed="false">Bold</Button>],
    'button-pressed-ghost': [<Button aria-pressed="true" ghost>Bold</Button>, <Button aria-pressed="false" ghost>Bold</Button>],
    'icon-button-pressed': [<IconButton aria-pressed="true" filled aria-label={n('pin on')}>B</IconButton>, <IconButton aria-pressed="false" aria-label={n('pin off')}>B</IconButton>],
    'chip-pressed': [<Chip tag="button" aria-pressed="true" filled>All 84</Chip>, <Chip tag="button" aria-pressed="false">All 84</Chip>],
    'button-disabled': [<Button>Save</Button>, <Button disabled>Save</Button>],
    'progress': [<Progress aria-label={n('progress 20')} value={20} />, <Progress aria-label={n('progress 80')} value={80} />],
    'progress-success': [<Progress success aria-label={n('success 20')} value={20} />, <Progress success aria-label={n('success 80')} value={80} />],
    'accordion': [
      <Accordion wFull><AccordionItem title="Shipping" open onOpenChange={noop}><Text>Two days.</Text></AccordionItem></Accordion>,
      <Accordion wFull><AccordionItem title="Shipping" open={false} onOpenChange={noop}><Text>Two days.</Text></AccordionItem></Accordion>,
    ],
    'breadcrumb-current': [
      <Breadcrumb><BreadcrumbItem href="#fc" current>Docs</BreadcrumbItem></Breadcrumb>,
      <Breadcrumb><BreadcrumbItem href="#fc" current={false}>Docs</BreadcrumbItem></Breadcrumb>,
    ],
  };
}

/** Controls whose edge is the only thing that shows where they are. */
function edgeControls(scheme: Scheme): Record<string, React.ReactNode> {
  const n = (name: string) => `${scheme} ${name}`;
  return {
    'input': <Input aria-label={n('empty input')} data-fc-target />,
    'input-filled': <Input filled aria-label={n('filled input')} data-fc-target />,
    'select': <Select aria-label={n('select')} data-fc-target><option>One</option></Select>,
    'textarea': <Textarea aria-label={n('textarea')} rows={2} data-fc-target />,
    'button': <Button data-fc-target>Save</Button>,
    'button-filled': <Button filled data-fc-target>Save</Button>,
    'button-ghost': <Button ghost data-fc-target>Save</Button>,
    'button-secondary': <Button secondary data-fc-target>Save</Button>,
    'icon-button': <IconButton aria-label={n('close')} data-fc-target>X</IconButton>,
    'chip': <Chip data-fc-target>Tag</Chip>,
    'chip-filled': <Chip filled data-fc-target>Tag</Chip>,
    'segmented': <SegmentedControl aria-label={n('track')} defaultValue="a" data-fc-target><SegmentedControlItem value="a">Alpha</SegmentedControlItem><SegmentedControlItem value="b">Beta</SegmentedControlItem></SegmentedControl>,
    'checkbox': <Checkbox aria-label={n('edge checkbox')} data-fc-target />,
    'radio': <Radio aria-label={n('edge radio')} name={n('edge-radio')} data-fc-target />,
    'switch': <Switch aria-label={n('edge switch')} data-fc-target />,
    'progress': <Progress aria-label={n('edge progress')} value={0} data-fc-target />,
    'card': <Card data-fc-target><Text>Card</Text></Card>,
    'alert': <Alert data-fc-target><Text>Saved</Text></Alert>,
    'alert-danger': <Alert danger data-fc-target><Text>Not saved</Text></Alert>,
  };
}

/** Controls that keyboard focus reaches; the one marked data-fc-focus (or the first focusable in it)
 *  is the target. */
function focusControls(scheme: Scheme): Record<string, React.ReactNode> {
  const n = (name: string) => `${scheme} ${name}`;
  return {
    'input': <Input aria-label={n('focus input')} data-fc-focus />,
    'input-invalid': <Input aria-label={n('focus invalid input')} invalid data-fc-focus />,
    'select': <Select aria-label={n('focus select')} data-fc-focus><option>One</option></Select>,
    'textarea': <Textarea aria-label={n('focus textarea')} rows={2} data-fc-focus />,
    'field': <Field label="City"><Input data-fc-focus /></Field>,
    'button': <Button data-fc-focus>Save</Button>,
    'button-filled': <Button filled data-fc-focus>Save</Button>,
    'icon-button': <IconButton aria-label={n('focus close')} data-fc-focus>X</IconButton>,
    'chip-link': <Chip href="#fc" data-fc-focus>Tag</Chip>,
    'segmented': <SegmentedControl aria-label={n('focus view')} defaultValue="a"><SegmentedControlItem value="a" data-fc-focus>Alpha</SegmentedControlItem><SegmentedControlItem value="b">Beta</SegmentedControlItem></SegmentedControl>,
    'checkbox': <Checkbox aria-label={n('focus checkbox')} data-fc-focus />,
    'radio': <Radio aria-label={n('focus radio')} name={n('focus-radio')} data-fc-focus />,
    'switch': <Switch aria-label={n('focus switch')} data-fc-focus />,
    'navlink': <Col noGap wFull><NavLink href="#fc" data-fc-focus>Team</NavLink></Col>,
    'navlink-glide': <Col tag="nav" aria-label={n('focus glide')} noGap glide wFull><NavLink href="#fc" active>Profile</NavLink><NavLink href="#fc" data-fc-focus>Billing</NavLink></Col>,
    'link': <Link href="#fc" data-fc-focus>Docs</Link>,
    'card-link': <Card href="#fc" data-fc-focus>Card link</Card>,
    'accordion': <Accordion wFull><AccordionItem title="Shipping" data-fc-focus><Text>Two days.</Text></AccordionItem></Accordion>,
    'badge-link': <Badge href="#fc" data-fc-focus>New</Badge>,
    'breadcrumb': <Breadcrumb><BreadcrumbItem href="#fc" data-fc-focus>Home</BreadcrumbItem><BreadcrumbItem>Page</BreadcrumbItem></Breadcrumb>,
  };
}

function ForcedColorPage({ scheme }: { scheme: Scheme }) {
  const grid = { display: 'grid', gridTemplateColumns: 'repeat(4, 220px)', alignItems: 'start', gap: 4 } as const;
  return (
    <Page scheme={scheme} testid={`fc-page-${scheme}`}>
      <div style={grid}>
        {Object.entries(statePairs(scheme)).map(([name, [on, off]]) => (
          <React.Fragment key={name}>
            <Cell id={`fc-${scheme}-pair-${name}-on`}>{on}</Cell>
            <Cell id={`fc-${scheme}-pair-${name}-off`}>{off}</Cell>
          </React.Fragment>
        ))}
      </div>
      <div style={grid}>
        {Object.entries(edgeControls(scheme)).map(([name, control]) => (
          <Cell key={name} id={`fc-${scheme}-edge-${name}`}>{control}</Cell>
        ))}
      </div>
      <div style={grid}>
        {Object.entries(focusControls(scheme)).map(([name, control]) => (
          <Cell key={name} id={`fc-${scheme}-focus-${name}`}>{control}</Cell>
        ))}
      </div>
      {/* marks drawn as a background or a border side */}
      <div style={grid}>
        <Cell id={`fc-${scheme}-ink-badge-dot`}><Badge success dot data-fc-target>Online</Badge></Cell>
        <Cell id={`fc-${scheme}-ink-badge-dot-only`}><Badge danger dot aria-label="Offline" data-fc-target /></Cell>
        <Cell id={`fc-${scheme}-ink-divider`}><Col wFull><Divider data-fc-target /></Col></Cell>
        <Cell id={`fc-${scheme}-ink-spinner`}><Spinner lg aria-label="Loading" data-fc-target /></Cell>
        <Cell id={`fc-${scheme}-ink-button-loading`}><Button loading data-fc-target>Save</Button></Cell>
        <Cell id={`fc-${scheme}-ink-progress`}><Progress aria-label="Half" value={50} data-fc-target /></Cell>
        <Cell id={`fc-${scheme}-ink-progress-indeterminate`}><Progress aria-label="Working" indeterminate data-fc-target /></Cell>
        <Cell id={`fc-${scheme}-ink-skeleton-button`}><Button skeleton filled data-fc-target>Follow</Button></Cell>
        <Cell id={`fc-${scheme}-ink-skeleton-box`}><Col wFull><Skeleton data-fc-target /></Col></Cell>
        <Cell id={`fc-${scheme}-ink-skeleton-avatar`}><Avatar skeleton name="Ada Lovelace" data-fc-target /></Cell>
        {/* a text with nothing in it yet draws one bar */}
        <Cell id={`fc-${scheme}-ink-skeleton-empty-text`}><Col wFull><Text skeleton data-fc-target /></Col></Cell>
        {/* the same skeleton bar over letters that rise above it and letters that hang below it */}
        <Cell id={`fc-${scheme}-skeleton-text-high`}><Text skeleton fontMono data-fc-target>HlhlHkdbl</Text></Cell>
        <Cell id={`fc-${scheme}-skeleton-text-low`}><Text skeleton fontMono data-fc-target>gpqyjgpqy</Text></Cell>
      </div>
      <OverlayFixtures scheme={scheme} />
      <Row>
        <Text>The keyboard option of an open list:</Text>
        <Select aria-label={`${scheme} fruit`} data-testid={`fc-${scheme}-select-list`} defaultValue="apple">
          <option value="apple">Apple</option>
          <option value="pear">Pear</option>
          <option value="plum">Plum</option>
        </Select>
      </Row>
    </Page>
  );
}

/** Floating surfaces opened on demand: a Modal, a Tooltip, a Popup and a Menu. */
function OverlayFixtures({ scheme }: { scheme: Scheme }) {
  const [modal, setModal] = useState(false);
  return (
    <Row flexWrap itemsStart style={{ paddingBottom: 160 }}>
      <Button data-testid={`fc-${scheme}-modal-open`} onClick={() => setModal(true)}>Open dialog</Button>
      <Modal open={modal} onClose={() => setModal(false)} noAnimation data-testid={`fc-${scheme}-modal`}>
        <ModalHeader><Title>Rename file</Title></ModalHeader>
        <ModalBody><Text>The new name shows in every shared link.</Text></ModalBody>
      </Modal>
      <Tooltip content="Copies the link to your clipboard" noAnimation openDelay={0} data-testid={`fc-${scheme}-tooltip`}>
        <Button data-testid={`fc-${scheme}-tooltip-anchor`}>Copy link</Button>
      </Tooltip>
      <PopupTrigger popup={<Text>Saved filters</Text>} popupProps={{ placeBottomStart: true, noAnimation: true, 'data-testid': `fc-${scheme}-popup` } as Record<string, unknown>}>
        <Button data-testid={`fc-${scheme}-popup-anchor`}>Filters</Button>
      </PopupTrigger>
      <Menu trigger={<Button data-testid={`fc-${scheme}-menu-anchor`}>Actions</Button>} data-testid={`fc-${scheme}-menu`}>
        <MenuItem>Rename</MenuItem>
        <MenuItem>Duplicate</MenuItem>
      </Menu>
    </Row>
  );
}

/**
 * Forced colors (a Windows contrast theme): `forced-colors.spec.ts` emulates `forced-colors:
 * active` with a light and a dark system palette and checks that each state stays visible, every
 * control keeps its edge and its focus, and the marks drawn as backgrounds keep their ink.
 * A new component with a state goes in `statePairs`, a control in `edgeControls` and
 * `focusControls`.
 */
export function ForcedColorFixtures() {
  return (
    <section data-testid="forced-color-section">
      {SCHEMES.map(scheme => <ForcedColorPage key={scheme} scheme={scheme} />)}
    </section>
  );
}

/** A form and a report as a page prints them: text, a table, answers in toggles, a progress value
 *  and filled components, on a light and on a dark page. */
function PrintPage({ scheme }: { scheme: Scheme }) {
  const p = (name: string) => `print-${scheme}-${name}`;
  return (
    <Page scheme={scheme} testid={p('page')}>
      <Title data-testid={p('title')}>Invoice 2041</Title>
      <Text data-testid={p('text')}>Paid by card on 12 December.</Text>
      <Text secondary data-testid={p('text-secondary')}>Due in 14 days.</Text>
      <Link href="#print" data-testid={p('link')}>Terms of payment</Link>
      <Table>
        <Thead><Tr><Th data-testid={p('th')}>Item</Th><Th>Amount</Th></Tr></Thead>
        <Tbody><Tr><Td data-testid={p('td')}>Design review</Td><Td>$1,200.00</Td></Tr></Tbody>
      </Table>
      <Row flexWrap>
        <Label row><Checkbox defaultChecked data-testid={p('checkbox')} />Paid</Label>
        <Label row><Checkbox indeterminate data-testid={p('checkbox-indeterminate')} />Partly shipped</Label>
        <Label row><Radio defaultChecked name={p('radio')} data-testid={p('radio')} />Card</Label>
        <Label row><Switch defaultChecked data-testid={p('switch')} />Reminders</Label>
        <Label row><Switch data-testid={p('switch-off')} />Paper copy</Label>
      </Row>
      <Col style={{ width: 240 }}><Progress aria-label="Paid share" value={60} data-testid={p('progress')} /></Col>
      <SegmentedControl aria-label="Period" defaultValue="month">
        <SegmentedControlItem value="day">Day</SegmentedControlItem>
        <SegmentedControlItem value="month" data-testid={p('segment')}>Month</SegmentedControlItem>
      </SegmentedControl>
      <Row flexWrap>
        <Button filled data-testid={p('button-filled')}>Pay now</Button>
        <Badge success filled data-testid={p('badge-filled')}>Paid</Badge>
        <Badge success dot data-testid={p('badge-dot')}>Online</Badge>
      </Row>
      <Card accent filled data-testid={p('card-filled')}><Text data-testid={p('card-filled-text')}>Thank you for your order.</Text></Card>
      <Alert danger filled data-testid={p('alert-filled')}><Text data-testid={p('alert-filled-text')}>Card expires next month.</Text></Alert>
      <Card data-testid={p('card')}><Text data-testid={p('card-text')}>Questions? Reply to this email.</Text></Card>
    </Page>
  );
}

/**
 * Print: `print.spec.ts` emulates print media and checks what reaches paper: text at 4.5:1 on what
 * prints under it (white paper, unless the browser is told to print the background), and the
 * state of a toggle, a Progress and a selected segment.
 */
export function PrintFixtures() {
  return (
    <section data-testid="print-section">
      {SCHEMES.map(scheme => <PrintPage key={scheme} scheme={scheme} />)}
    </section>
  );
}

const TOGGLE_KINDS = ['checkbox', 'indeterminate', 'radio', 'switch'] as const;

/** Checked and unchecked toggles inside a filled Card of every appearance, in every appearance of
 *  the filled toggle and in the default appearance of the outline and ghost ones. */
function FillToggles({ scheme, card }: { scheme: Scheme; card: string }) {
  const looks: Array<{ key: string; props: Record<string, boolean> }> = [
    ...APPEARANCES.map(a => ({ key: `filled-${a}`, props: { filled: true, [a]: true } })),
    { key: 'default', props: {} },
    { key: 'outline', props: { outline: true } },
    { key: 'ghost', props: { ghost: true } },
  ];
  return (
    <Card {...{ [card]: true }} filled data-testid={`fill-toggle-surface-${scheme}-${card}`}>
      <Row flexWrap>
        {looks.map(({ key, props }) => {
          const id = `${scheme}-${card}-${key}`;
          return (
            <React.Fragment key={key}>
              <Checkbox {...props} defaultChecked aria-label={`${id} checkbox`} data-testid={`fill-toggle-checkbox-${id}`} />
              <Checkbox {...props} indeterminate aria-label={`${id} mixed`} data-testid={`fill-toggle-indeterminate-${id}`} />
              <Radio {...props} defaultChecked name={`fill-${id}`} aria-label={`${id} radio`} data-testid={`fill-toggle-radio-${id}`} />
              <Switch {...props} defaultChecked aria-label={`${id} switch`} data-testid={`fill-toggle-switch-${id}`} />
              <Checkbox {...props} aria-label={`${id} unchecked`} data-testid={`fill-untoggle-checkbox-${id}`} />
              <Radio {...props} name={`fill-off-${id}`} aria-label={`${id} radio off`} data-testid={`fill-untoggle-radio-${id}`} />
              <Switch {...props} aria-label={`${id} switch off`} data-testid={`fill-untoggle-switch-${id}`} />
            </React.Fragment>
          );
        })}
      </Row>
    </Card>
  );
}

/**
 * Checked toggles on a fill: `checked-toggle-contrast.spec.ts` checks that a checked box or track
 * (and an unchecked one) shows against the filled Card it sits in, light and dark.
 *
 * About 7,000 elements, a third of the whole harness, and only that spec reads them, so the section
 * draws them only when a spec names it in `?sections=` (`namedInUrl`, as FocusRingFixtures does).
 * The whole harness still holds every toggle kind here, checked and unchecked, in every variant and
 * appearance (CheckedToggleFixtures), for the phone-width pass and the page-wide axe scan.
 */
export function FillToggleFixtures() {
  const named = namedInUrl('FillToggleFixtures');
  return (
    <section data-testid="fill-toggle-section">
      {named && SCHEMES.map(scheme => (
        <div key={scheme} {...(scheme === 'dark' ? { 'data-theme': 'dark' } : undefined)}>
          <Section primary sm>
            <Row flexWrap itemsStart>
              {APPEARANCES.map(card => <FillToggles key={card} scheme={scheme} card={card} />)}
            </Row>
          </Section>
        </div>
      ))}
    </section>
  );
}

const PROGRESS_LOOKS: Array<{ key: string; props: Record<string, boolean> }> = [
  { key: 'default', props: {} },
  ...APPEARANCES.map(a => ({ key: a, props: { [a]: true } })),
];

function ProgressSet({ id }: { id: string }) {
  return (
    <Col style={{ width: 200 }}>
      {PROGRESS_LOOKS.map(({ key, props }) => (
        <Progress key={key} {...props} value={50} aria-label={`${id} ${key}`} data-testid={`progress-contrast-${id}-${key}`} />
      ))}
    </Col>
  );
}

/**
 * Progress on every surface: the light page, the dark page, a dark Card and a filled Card of each
 * appearance in both schemes. `checked-toggle-contrast.spec.ts` checks that the fill shows against
 * the track (3:1), and the bar against the surface.
 */
export function ProgressContrastFixtures() {
  return (
    <section data-testid="progress-contrast-section">
      {SCHEMES.map(scheme => (
        <div key={scheme} {...(scheme === 'dark' ? { 'data-theme': 'dark' } : undefined)}>
          <Section primary sm data-testid={`progress-contrast-surface-${scheme}-page`}>
            <Row flexWrap itemsStart>
              <ProgressSet id={`${scheme}-page`} />
              <Card data-testid={`progress-contrast-surface-${scheme}-card`}><ProgressSet id={`${scheme}-card`} /></Card>
              {APPEARANCES.map(card => (
                <Card key={card} {...{ [card]: true }} filled data-testid={`progress-contrast-surface-${scheme}-fill-${card}`}>
                  <ProgressSet id={`${scheme}-fill-${card}`} />
                </Card>
              ))}
            </Row>
          </Section>
        </div>
      ))}
    </section>
  );
}

type EdgeProps = Record<string, unknown>;

/** A Popup rendered in place, open from the start. */
function OpenPopup({ label, ...look }: { label: string } & EdgeProps) {
  const anchorRef = useRef<HTMLSpanElement>(null);
  return (
    <>
      <span ref={anchorRef}>Filters</span>
      <Popup open noAnimation portal={false} anchorRef={anchorRef} aria-label={label} {...look}><Text>Seats</Text></Popup>
    </>
  );
}

/** Every outline surface that draws a border in the color of its appearance, by name: the ones that
 *  draw it by default and the layout boxes with `border`. The Alert is in alert-fixtures.tsx. */
const BORDERED_SURFACES: Record<string, (look: EdgeProps, label: string) => React.ReactNode> = {
  card: look => <Card xs {...look}><Text>Seats</Text></Card>,
  accordion: look => <Accordion xs {...look}><AccordionItem title="Seats"><Text>Twelve</Text></AccordionItem></Accordion>,
  popup: (look, label) => <OpenPopup label={`${label} popup`} {...look} />,
  modal: (look, label) => (
    <Modal open noAnimation portal={false} border focusTrap={false} scrollLock={false} inertBackground={false} aria-label={`${label} dialog`} {...look}>
      <ModalBody><Text>Seats</Text></ModalBody>
    </Modal>
  ),
  section: look => <Section xs border {...look}><Text>Seats</Text></Section>,
  container: look => <Container xs border {...look}><Text>Seats</Text></Container>,
  stack: look => <Stack xs border {...look}><Text>Seats</Text></Stack>,
  col: look => <Col xs border {...look}><Text>Seats</Text></Col>,
  row: look => <Row xs border {...look}><Text>Seats</Text></Row>,
  grid: look => <Grid2 xs border {...look}><Text>Seats</Text><Text>Plans</Text></Grid2>,
};

/** What draws a line in the color of its appearance straight on a filled Card: a Divider, the row
 *  line of a Table and the border of an outline Card. `line` marks the element that draws it. */
const LINES_ON_A_FILL: Record<string, (look: EdgeProps, line: EdgeProps) => React.ReactNode> = {
  divider: (look, line) => <Divider {...look} {...line} />,
  table: (look, line) => <Table {...look}><Tbody><Tr><Td {...line}>Seats</Td></Tr></Tbody></Table>,
  card: (look, line) => <Card xs {...look} {...line}><Text>Seats</Text></Card>,
};
const STATUS = ['accent', 'success', 'danger', 'warning', 'info'] as const;

/**
 * The borders of the outline surfaces in every appearance, on the light and the dark page, and the
 * lines of the status ones straight on a filled Card of every appearance.
 * `design-defaults.spec.ts` reads them with `prefers-contrast: more`. Drawn only for that spec: the
 * open dialogs cover the page.
 */
export function SurfaceBorderFixtures() {
  return (
    <section data-testid="surface-border-section">
      {namedInUrl('SurfaceBorderFixtures') && SCHEMES.map(scheme => (
        <Page key={scheme} scheme={scheme} testid={`surface-border-${scheme}-page`}>
          <Card xs data-testid={`surface-border-${scheme}-card`}><Text>Card</Text></Card>
          {APPEARANCES.map(a => (
            <Row key={a} flexWrap>
              {Object.entries(BORDERED_SURFACES).map(([name, draw]) => (
                <React.Fragment key={name}>{draw({ [a]: true, 'data-edge': `${scheme}/${a}/${name}` }, `${scheme} ${a}`)}</React.Fragment>
              ))}
            </Row>
          ))}
          <Row flexWrap itemsStart>
            {APPEARANCES.map(fill => (
              <Card key={fill} xs {...{ [fill]: true }} filled>
                {STATUS.map(a => Object.entries(LINES_ON_A_FILL).map(([name, draw]) => (
                  <React.Fragment key={`${a} ${name}`}>{draw({ [a]: true }, { 'data-fill-line': `${scheme}/${fill}/${a}/${name}` })}</React.Fragment>
                )))}
              </Card>
            ))}
          </Row>
        </Page>
      ))}
    </section>
  );
}
