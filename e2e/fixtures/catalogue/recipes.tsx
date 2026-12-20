import React from 'react';
import {
  Accordion, AccordionItem, Alert, Avatar, AvatarGroup, Badge, Blockquote, Breadcrumb, BreadcrumbItem,
  Button, Caption, Card, CardBody, CardFooter, CardHeader, Checkbox, Chip, Code, Col, Container, Divider,
  Field, Grid2, Grid3, Grid4, Grid5, Grid6, Icon, IconButton, Img, Input, Kbd, Label, Link, List, ListItem,
  Mark, MenuItem, MenuLabel, NavLink, PageTitle, Progress, Radio, RadioGroup, Row, Section, SectionTitle,
  SegmentedControl, SegmentedControlItem, Select, Skeleton, Spinner, Stack, Switch, Table, Tbody, Td,
  Text, Textarea, Tfoot, Th, Thead, Title, Tr,
} from '../../../src';

/**
 * How to draw each component of the library. The catalogue (CatalogueFixtures) draws every recipe
 * in every appearance, variant and state its theme node accepts (model.ts), so a recipe says only
 * how to put the component on a page: the content it needs, and the states that live in its props
 * or markup rather than in its theme (checked, active, open).
 *
 * A new exported component, or a new theme node, needs a recipe here or an entry in EXEMPT:
 * catalogue-coverage.test.ts fails until it has one.
 */

export type Draw = {
  /** appearance and variant props, plus the theme states (`disabled`, `invalid`, `readOnly`) */
  flags: Record<string, boolean>;
  /** the state being drawn: a theme state or one of the recipe's `states`; null for the base */
  state: string | null;
  /** the text to show */
  label: string;
  /** unique on the page, for names and labels */
  id: string;
};

export type Recipe = {
  /** the exported components it draws */
  components: readonly string[];
  /** the theme node whose categories give its appearances, variants and states */
  node: string;
  /** the other theme nodes it draws */
  parts?: readonly string[];
  /** states that live in props or markup, drawn by `draw` */
  states?: readonly string[];
  draw(d: Draw): React.ReactElement;
};

const Star = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
  </svg>
);

const PICTURE = 'data:image/svg+xml,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="160" height="90"><rect width="160" height="90" fill="#6b7f99"/><circle cx="48" cy="40" r="18" fill="#e3c47a"/></svg>',
);

const is = (d: Draw, state: string) => d.state === state;

/**
 * A field read-only and invalid at once (`readOnlyInvalid`; `readOnlyError` on a Field, invalid by
 * its error): a form shown read-only with the errors of its last submit. The theme lists its states
 * one at a time, so the field recipes draw this pair as a state of their own. Its valid twin is the
 * same cell `readOnly` (the field-edge sweep in contrast-sweep.spec.ts compares the two).
 */
const readOnlyInvalid = (d: Draw) => (is(d, 'readOnlyInvalid') ? { readOnly: true, invalid: true }
  : is(d, 'readOnlyError') ? { readOnly: true } : undefined);

const grid = (Grid: typeof Grid2, count: number, components: string, node: string): Recipe => ({
  components: [components],
  node,
  draw: ({ flags, label }) => (
    <Grid {...flags} wFull noCollapse>
      {Array.from({ length: count }, (_, i) => <Text key={i}>{i === 0 ? label : `Cell ${i + 1}`}</Text>)}
    </Grid>
  ),
});

export const RECIPES: Record<string, Recipe> = {
  // ── actions and marks ──
  button: {
    components: ['Button'],
    node: 'button.main',
    parts: ['button.spinner'],
    states: ['loading'],
    draw: ({ flags, label, state }) => <Button {...flags} loading={state === 'loading'}><Star />{label}</Button>,
  },
  iconButton: {
    components: ['IconButton'],
    node: 'iconButton',
    draw: ({ flags, label }) => <IconButton {...flags} aria-label={label}><Star /></IconButton>,
  },
  badge: { components: ['Badge'], node: 'badge', draw: ({ flags, label }) => <Badge {...flags}>{label}</Badge> },
  chip: { components: ['Chip'], node: 'chip', draw: ({ flags, label }) => <Chip {...flags}><Star />{label}</Chip> },
  // with href a Badge or Chip is a link, which paints its own tints under the pointer and while
  // pressed; the painted-text sweep in catalogue.spec reads them with each link hovered and pressed
  linkedBadge: { components: ['Badge'], node: 'badge', draw: ({ flags, label, id }) => <Badge {...flags} href={`#${id}`}>{label}</Badge> },
  linkedChip: { components: ['Chip'], node: 'chip', draw: ({ flags, label, id }) => <Chip {...flags} href={`#${id}`}><Star />{label}</Chip> },
  code: { components: ['Code'], node: 'code', draw: ({ flags, label }) => <Code {...flags}>{label}</Code> },
  kbd: { components: ['Kbd'], node: 'kbd', draw: ({ flags, label }) => <Kbd {...flags}>{label}</Kbd> },
  mark: { components: ['Mark'], node: 'mark', draw: ({ flags, label }) => <Text>The <Mark {...flags}>{label}</Mark> part</Text> },
  icon: { components: ['Icon'], node: 'icon', draw: ({ flags, label }) => <Icon {...flags} aria-label={label} role="img"><Star /></Icon> },
  avatar: { components: ['Avatar'], node: 'avatar', draw: ({ flags, label }) => <Avatar {...flags} name={label} /> },
  avatarGroup: {
    components: ['AvatarGroup'],
    node: 'avatarGroup',
    draw: ({ flags, label }) => (
      <AvatarGroup {...flags} aria-label={label} max={2} total={5}>
        <Avatar name="Ada Lovelace" />
        <Avatar name="Grace Hopper" />
      </AvatarGroup>
    ),
  },
  spinner: { components: ['Spinner'], node: 'spinner', draw: ({ flags, label }) => <Spinner {...flags} aria-label={label} /> },
  progress: {
    components: ['Progress'],
    node: 'progress.main',
    parts: ['progress.fill'],
    states: ['full'],
    draw: ({ flags, label, state }) => <Col wFull><Progress {...flags} aria-label={label} value={state === 'full' ? 80 : 30} /></Col>,
  },
  skeleton: { components: ['Skeleton'], node: 'skeleton', draw: ({ flags }) => <Col wFull><Skeleton {...flags} /></Col> },
  divider: { components: ['Divider'], node: 'divider', draw: ({ flags }) => <Col wFull><Text>Above</Text><Divider {...flags} /><Text>Below</Text></Col> },
  img: { components: ['Img'], node: 'img', draw: ({ flags, label }) => <Img {...flags} src={PICTURE} alt={label} className="w-40" /> },

  // ── text ──
  text: { components: ['Text'], node: 'text', draw: ({ flags, label }) => <Text {...flags}>{label}</Text> },
  title: { components: ['Title'], node: 'title', draw: ({ flags, label }) => <Title {...flags}>{label}</Title> },
  sectionTitle: { components: ['SectionTitle'], node: 'sectionTitle', draw: ({ flags, label }) => <SectionTitle {...flags}>{label}</SectionTitle> },
  pageTitle: { components: ['PageTitle'], node: 'pageTitle', draw: ({ flags, label }) => <PageTitle {...flags}>{label}</PageTitle> },
  link: { components: ['Link'], node: 'link', draw: ({ flags, label, id }) => <Text>Read <Link {...flags} href={`#${id}`}>{label}</Link> first</Text> },
  blockquote: {
    components: ['Blockquote'],
    node: 'blockquote',
    parts: ['blockquoteCite'],
    draw: ({ flags, label }) => <Blockquote {...flags} cite="Ada Lovelace">{label}</Blockquote>,
  },
  list: {
    components: ['List', 'ListItem'],
    node: 'list',
    parts: ['listItem'],
    draw: ({ flags, label }) => <List {...flags}><ListItem>{label}</ListItem><ListItem>Second item</ListItem></List>,
  },
  listItem: {
    components: ['ListItem'],
    node: 'listItem',
    draw: ({ flags, label }) => <List><ListItem {...flags} icon={<Star />}>{label}</ListItem></List>,
  },

  // ── form ──
  input: {
    components: ['Input'],
    node: 'input',
    parts: ['inputErrorIcon'],
    states: ['readOnlyInvalid'],
    draw: (d) => <Input {...d.flags} {...readOnlyInvalid(d)} aria-label={`${d.label} ${d.id}`} defaultValue={d.label} />,
  },
  inputSections: {
    components: ['Input'],
    node: 'inputWrapper',
    parts: ['inputSection'],
    states: ['readOnly', 'invalid', 'readOnlyInvalid'],
    draw: (d) => <Input {...d.flags} {...readOnlyInvalid(d)} aria-label={`${d.label} ${d.id}`} startSection={<Star />} endSection="kg" defaultValue={d.label} />,
  },
  textarea: {
    components: ['Textarea'],
    node: 'textarea',
    states: ['readOnlyInvalid'],
    draw: (d) => <Textarea {...d.flags} {...readOnlyInvalid(d)} aria-label={`${d.label} ${d.id}`} rows={2} defaultValue={d.label} />,
  },
  select: {
    components: ['Select'],
    node: 'select',
    parts: ['selectChevron', 'selectWrapper'],
    states: ['readOnlyInvalid'],
    draw: (d) => (
      <Select {...d.flags} {...readOnlyInvalid(d)} aria-label={`${d.label} ${d.id}`} defaultValue="a">
        <option value="a">{d.label}</option>
        <option value="b">Another option</option>
      </Select>
    ),
  },
  checkbox: {
    components: ['Checkbox'],
    node: 'checkbox.input',
    parts: ['checkbox.check', 'checkbox.indeterminate', 'checkbox.wrapper'],
    states: ['checked', 'indeterminate'],
    draw: (d) => <Label row><Checkbox {...d.flags} defaultChecked={is(d, 'checked')} indeterminate={is(d, 'indeterminate')} />{d.label}</Label>,
  },
  radio: {
    components: ['Radio'],
    node: 'radio.input',
    parts: ['radio.dot', 'radio.wrapper'],
    states: ['checked'],
    draw: (d) => <Label row><Radio {...d.flags} name={d.id} defaultChecked={is(d, 'checked')} />{d.label}</Label>,
  },
  radioGroup: {
    components: ['RadioGroup'],
    node: 'radioGroup',
    states: ['disabled', 'readOnly', 'invalid'],
    draw: ({ flags, label, id }) => (
      <RadioGroup {...flags} aria-label={label} name={id} defaultValue="a">
        <Label row><Radio value="a" />{label}</Label>
        <Label row><Radio value="b" />Another</Label>
      </RadioGroup>
    ),
  },
  switch: {
    components: ['Switch'],
    node: 'switch.input',
    parts: ['switch.thumb', 'switch.wrapper'],
    states: ['checked'],
    draw: (d) => <Label row><Switch {...d.flags} defaultChecked={is(d, 'checked')} />{d.label}</Label>,
  },
  label: {
    components: ['Label'],
    node: 'label',
    draw: ({ flags, label }) => <Label {...flags}>{label}<Input /></Label>,
  },
  field: {
    components: ['Field'],
    node: 'field.main',
    parts: ['field.label', 'field.controlRow', 'field.description', 'field.error'],
    // read-only and invalid at once by the `invalid` prop, and by an error
    states: ['error', 'disabled', 'readOnly', 'invalid', 'readOnlyInvalid', 'readOnlyError'],
    draw: (d) => (
      <Field {...d.flags} {...readOnlyInvalid(d)} label={d.label} description="We never share it." error={is(d, 'error') || is(d, 'readOnlyError') ? 'Enter an email address.' : undefined}>
        <Input defaultValue="ada@example.com" />
      </Field>
    ),
  },
  segmentedControl: {
    components: ['SegmentedControl', 'SegmentedControlItem'],
    node: 'segmentedControl.main',
    parts: ['segmentedControl.item'],
    states: ['other', 'disabled', 'readOnly', 'invalid'],
    draw: ({ flags, label, state }) => (
      <SegmentedControl {...flags} aria-label={label} defaultValue={state === 'other' ? 'b' : 'a'}>
        <SegmentedControlItem value="a">{label}</SegmentedControlItem>
        <SegmentedControlItem value="b">Other</SegmentedControlItem>
      </SegmentedControl>
    ),
  },

  // ── navigation ──
  navLink: {
    components: ['NavLink'],
    node: 'navLink.root',
    parts: ['navLink.label'],
    states: ['active'],
    draw: ({ flags, label, id, state }) => <Col noGap wFull><NavLink {...flags} href={`#${id}`} active={state === 'active'}><Star />{label}</NavLink></Col>,
  },
  menuItem: {
    components: ['MenuItem'],
    node: 'menu.item',
    states: ['current'],
    draw: ({ flags, label, id, state }) => (
      <Col role="menu" aria-label={id} noGap wFull>
        <MenuItem {...flags} href={`#${id}`} aria-current={state === 'current' ? 'page' : undefined}><Star />{label}</MenuItem>
      </Col>
    ),
  },
  menuLabel: {
    components: ['MenuLabel'],
    node: 'menu.label',
    draw: ({ flags, label, id }) => <Col role="menu" aria-label={id} noGap wFull><MenuLabel {...flags}>{label}</MenuLabel></Col>,
  },
  breadcrumb: {
    components: ['Breadcrumb', 'BreadcrumbItem'],
    node: 'breadcrumb.main',
    parts: ['breadcrumb.list', 'breadcrumb.item', 'breadcrumb.separator'],
    states: ['current'],
    draw: ({ flags, label, id, state }) => (
      <Breadcrumb {...flags}>
        <BreadcrumbItem href={`#${id}-home`}>Home</BreadcrumbItem>
        <BreadcrumbItem href={`#${id}`} current={state === 'current'}>{label}</BreadcrumbItem>
      </Breadcrumb>
    ),
  },
  accordion: {
    components: ['Accordion', 'AccordionItem'],
    node: 'accordion.main',
    parts: ['accordion.item', 'accordion.summary', 'accordion.content', 'accordion.chevron'],
    states: ['open'],
    draw: ({ flags, label, state }) => (
      <Accordion {...flags} wFull>
        <AccordionItem title={label} defaultOpen={state === 'open'}><Text>Ships in two days.</Text></AccordionItem>
      </Accordion>
    ),
  },

  // ── surfaces and layout ──
  card: {
    components: ['Card'],
    node: 'card.main',
    draw: ({ flags, label }) => <Card {...flags}><Title>{label}</Title><Text>Text on the card.</Text></Card>,
  },
  // a Card with href is a link: its tints under the pointer and while pressed, as for linkedBadge
  linkedCard: {
    components: ['Card'],
    node: 'card.main',
    draw: ({ flags, label, id }) => <Card {...flags} href={`#${id}`}><Title>{label}</Title><Text>Text on the card.</Text></Card>,
  },
  cardParts: {
    components: ['CardHeader', 'CardBody', 'CardFooter'],
    node: 'card.header',
    parts: ['card.body', 'card.footer'],
    draw: ({ flags, label }) => (
      <Card>
        <CardHeader {...flags}><Title>{label}</Title></CardHeader>
        <CardBody {...flags}><Text>Text in the body.</Text></CardBody>
        <CardFooter {...flags}><Button>Save</Button></CardFooter>
      </Card>
    ),
  },
  alert: {
    components: ['Alert'],
    node: 'alert',
    draw: ({ flags, label }) => (
      <Alert {...flags}>
        <Col noGap><Text fontSemibold>{label}</Text><Text>The message under its title.</Text></Col>
      </Alert>
    ),
  },
  section: { components: ['Section'], node: 'section', draw: ({ flags, label }) => <Section {...flags}><Text>{label}</Text></Section> },
  container: { components: ['Container'], node: 'container', draw: ({ flags, label }) => <Container {...flags}><Text>{label}</Text></Container> },
  row: { components: ['Row'], node: 'row', draw: ({ flags, label }) => <Row {...flags}><Text>{label}</Text><Badge>New</Badge></Row> },
  col: { components: ['Col'], node: 'col', draw: ({ flags, label }) => <Col {...flags}><Text>{label}</Text><Text>Second line</Text></Col> },
  stack: { components: ['Stack'], node: 'stack', draw: ({ flags, label }) => <Stack {...flags}><Text>{label}</Text><Text>Second line</Text></Stack> },
  grid2: grid(Grid2, 2, 'Grid2', 'grid2'),
  grid3: grid(Grid3, 3, 'Grid3', 'grid3'),
  grid4: grid(Grid4, 4, 'Grid4', 'grid4'),
  grid5: grid(Grid5, 5, 'Grid5', 'grid5'),
  grid6: grid(Grid6, 6, 'Grid6', 'grid6'),
  table: {
    components: ['Table', 'Thead', 'Tbody', 'Tfoot', 'Tr', 'Th', 'Td', 'Caption'],
    node: 'table.main',
    parts: ['table.thead', 'table.tbody', 'table.tfoot', 'table.tr', 'table.th', 'table.td', 'table.caption'],
    draw: ({ flags, label }) => (
      <Table {...flags}>
        <Caption>{label}</Caption>
        <Thead><Tr><Th>Name</Th><Th>Amount</Th></Tr></Thead>
        <Tbody><Tr><Td>Halcyon</Td><Td>$120</Td></Tr></Tbody>
        <Tfoot><Tr><Td>Total</Td><Td>$120</Td></Tr></Tfoot>
      </Table>
    ),
  },
  // the tints its rows paint: every other row at rest (striped), the row under the pointer
  // (hoverable), which the painted-text sweep in catalogue.spec reads with each row hovered in turn
  stripedTable: {
    components: ['Table', 'Tbody', 'Tr', 'Td'],
    node: 'table.main',
    parts: ['table.tbody', 'table.tr', 'table.td'],
    draw: ({ flags, label }) => (
      <Table {...flags} striped hoverable>
        <Tbody>
          <Tr><Td>{label}</Td><Td>$120</Td></Tr>
          <Tr><Td>Northwind</Td><Td>$80</Td></Tr>
        </Tbody>
      </Table>
    ),
  },
};

/**
 * Components and theme nodes the catalogue does not draw, each with the reason and the spec that
 * covers it instead. Keep this short: an entry here is a component every sweep skips.
 */
export const EXEMPT: Record<string, string> = {
  ThemeProvider: 'draws nothing',
  Overlay: 'floating: drawn open by overlay.spec, top-layer.spec and forced-colors.spec',
  overlay: 'floating (Overlay)',
  Modal: 'floating: drawn open by overlay-focus.spec, top-layer.spec and forced-colors.spec',
  ModalHeader: 'part of an open Modal',
  ModalBody: 'part of an open Modal',
  ModalFooter: 'part of an open Modal',
  ModalCloseButton: 'part of an open Modal',
  'modal.content': 'floating (Modal)',
  'modal.overlay': 'floating (Modal)',
  'modal.header': 'part of an open Modal',
  'modal.body': 'part of an open Modal',
  'modal.footer': 'part of an open Modal',
  'modal.closeButton': 'part of an open Modal',
  Popup: 'floating: popup-edges.spec, anchor-effects.spec, forced-colors.spec',
  popup: 'floating (Popup)',
  PopupTrigger: 'renders only its child',
  Tooltip: 'floating: tooltip.spec and forced-colors.spec',
  tooltip: 'floating (Tooltip)',
  Menu: 'floating: menu.spec, popup-edges.spec and forced-colors.spec; its items are drawn by the menuItem and menuLabel recipes',
  'menu.popup': 'floating (Menu)',
  'menu.divider': 'drawn by a Menu only (Divider in its popup)',
};

/**
 * Theme nodes that render a link when given `href` but that no recipe draws with one, each with the
 * reason. A component that turns into a link can paint tints of its own under the pointer and while
 * pressed as a link (a linked Badge, Chip or Card), which the painted-text sweep in catalogue.spec
 * reads only on a recipe that draws it with `href`. catalogue-coverage.test.ts fails for a node that
 * becomes a link and is in neither.
 */
export const LINK_EXEMPT: Record<string, string> = {
  'button.main': 'paints the same tints as a link as the <button> the button recipe draws, which the sweep hovers and presses',
  iconButton: 'paints the same tints as a link as the <button> the iconButton recipe draws',
  code: 'paints nothing of its own under the pointer as a link: its text is read at rest',
  row: 'a layout box: paints nothing of its own under the pointer as a link',
  col: 'a layout box: paints nothing of its own under the pointer as a link',
  stack: 'a layout box: paints nothing of its own under the pointer as a link',
  text: 'typography: paints nothing under the pointer as a link (Link is the text link, drawn by the link recipe)',
  title: 'typography: paints nothing under the pointer as a link',
  sectionTitle: 'typography: paints nothing under the pointer as a link',
  pageTitle: 'typography: paints nothing under the pointer as a link',
  'field.controlRow': 'a part of Field, never given href by Field',
  'field.description': 'a part of Field, never given href by Field',
  'field.error': 'a part of Field, never given href by Field',
};
