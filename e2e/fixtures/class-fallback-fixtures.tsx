import React from 'react';
import {
  Accordion, AccordionItem, Alert, Avatar, Badge, Breadcrumb, BreadcrumbItem, Button, Caption, Card, CardBody, Checkbox, Chip,
  Code, Col, Divider, Field, Grid2, Icon, IconButton, Img, Input, Label, Link, List, ListItem, MenuItem, MenuLabel, NavLink, Popup,
  Progress, Radio, Row, Section, SegmentedControl, SegmentedControlItem, Select, Skeleton, Spinner, Switch, Table, Tbody, Td, Text,
  ThemeProvider, Tr,
} from '../../src';
import { COMPONENTS, FLOATING, drawComponent, themeNodeOf, type UntypedProps } from './catalogue/drawComponent';
import { axesOf, themeNode } from './catalogue/model';
import { namedInUrl } from './sections';

/** The page's `?look=`: every component once without classes and once with each entry of `classes`. */
export type Look = {
  /** sent by the spec, since a class name written out here would get a rule from the fixture stylesheet */
  classes: readonly string[];
  via?: 'className' | 'extraClasses';
  onFill?: boolean;
  /** the open dialogs and popups instead of the components in the page: too slow to open in every variant */
  floating?: boolean;
  /** the surfaces of SURFACES on a fill, around the components that take their colors from what they sit on */
  surfaces?: boolean;
  /** these components with these props instead of every component in every variant */
  parts?: readonly (readonly [name: string, props: UntypedProps])[];
  /** a sentence in the Popup or Menu of `parts`, whose recipes hold one word */
  text?: string;
  /** the classes on an icon of a library in everything of WITH_ICON */
  icons?: boolean;
};

// PopupTrigger renders its child alone and takes no className
const DRAWN = COMPONENTS.filter(name => name !== 'PopupTrigger');

/** A Card whose edges images touch: an image takes the Card's corners there. */
const MEDIA_CARD = 'Card with an image';
const PIXEL = 'data:image/gif;base64,R0lGODlhAQABAAAAACwAAAAAAQABAAA=';

/** `{ button: { main: { sm: classes } } }`: the classes on a prop the component has by default. */
function extraClassesFor(name: string, classes: string): Record<string, unknown> {
  const { path, defaults } = themeNode(themeNodeOf(name === MEDIA_CARD ? 'Card' : name));
  const key = Object.keys(defaults).find(k => defaults[k] === true)!;
  return path.split('.').reduceRight<Record<string, unknown>>((inner, part) => ({ [part]: inner }), { [key]: classes });
}

type CellProps = { name: string; variant: string; given?: UntypedProps; text?: string; classes: string; via?: Look['via']; at: number };

function Cell({ name, variant, given, text, classes, via, at }: CellProps) {
  const id = `cf-${name.replace(/ /g, '-')}-${variant}-${at}`;
  const byProvider = via === 'extraClasses' && classes !== '';
  const look = given ?? (variant === 'default' ? {} : { [variant]: true });
  const children = text && { children: name === 'Menu' ? <MenuItem>{text}</MenuItem> : <Text>{text}</Text> };
  const props = { ...look, ...children, className: byProvider ? id : `${id} ${classes}` };
  const image = <Img src={PIXEL} alt="" style={{ height: 60 }} />;
  const drawn = name === MEDIA_CARD
    ? <Card {...props}>{image}<CardBody><Text>Harbour at noon</Text></CardBody>{image}</Card>
    : drawComponent(name, props, id);
  return (
    <div data-cf={`${name} ${variant}`} data-cf-id={id} data-cf-at={at} style={{ width: 460, overflow: 'clip', display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
      {byProvider ? <ThemeProvider extraClasses={extraClassesFor(name, classes)}>{drawn}</ThemeProvider> : drawn}
    </div>
  );
}

/** What gives the icon in it a size. */
const WITH_ICON: Record<string, (icon: React.ReactElement) => React.ReactElement> = {
  Button: icon => <Button>{icon}Save</Button>,
  IconButton: icon => <IconButton aria-label="Save">{icon}</IconButton>,
  Icon: icon => <Icon>{icon}</Icon>,
  Badge: icon => <Badge>{icon}New</Badge>,
  Chip: icon => <Chip>{icon}New</Chip>,
  Input: icon => <Input aria-label="Name" prefix={icon} />,
  Link: icon => <Text>See the <Link href="#">{icon}harbour</Link></Text>,
  ListItem: icon => <List><ListItem icon={icon}>Harbour</ListItem></List>,
  Alert: icon => <Alert>{icon}<Text>Harbour at noon</Text></Alert>,
  MenuItem: icon => <MenuItem>{icon}Save</MenuItem>,
  MenuLabel: icon => <MenuLabel>{icon}File</MenuLabel>,
  NavLink: icon => <NavLink href="#">{icon}Harbour</NavLink>,
  Avatar: icon => <Avatar name="Harbour">{icon}</Avatar>,
  Breadcrumb: icon => <Breadcrumb separator={icon}><BreadcrumbItem href="#">Home</BreadcrumbItem><BreadcrumbItem>Harbour</BreadcrumbItem></Breadcrumb>,
  SegmentedControl: icon => (
    <SegmentedControl aria-label="Time" defaultValue="noon"><SegmentedControlItem value="noon">{icon}Noon</SegmentedControlItem></SegmentedControl>
  ),
  Accordion: icon => (
    <ThemeProvider themeOverride={(theme) => { theme.accordion.chevron.themes.chevronElement = () => icon; return theme; }}>
      <Accordion><AccordionItem title="Harbour"><Text>Noon</Text></AccordionItem></Accordion>
    </ThemeProvider>
  ),
};

function IconCells({ classes }: { classes: readonly string[] }) {
  return Object.entries(WITH_ICON).flatMap(([name, draw]) => ['', ...classes].map((list, at) => {
    const id = `cf-icon-${name}-${at}`;
    // an icon library writes its own size as attributes
    const icon = <svg className={`${id} ${list}`} width={24} height={24} viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16" stroke="currentColor" /></svg>;
    return <div key={id} data-cf={name} data-cf-id={id} data-cf-at={at} style={{ width: 460 }}>{draw(icon)}</div>;
  }));
}

const nowhere: React.RefObject<HTMLElement | null> = { current: null };

/** Everything that paints a background of its own and holds other components. */
const SURFACES: Record<string, (props: UntypedProps, content: React.ReactNode) => React.ReactElement> = {
  Card: (props, content) => <Card {...props}>{content}</Card>,
  CardBody: (props, content) => <CardBody {...props}>{content}</CardBody>,
  Alert: (props, content) => <Alert {...props}>{content}</Alert>,
  Accordion: (props, content) => <Accordion {...props}><AccordionItem title="Harbour" defaultOpen>{content}</AccordionItem></Accordion>,
  Section: (props, content) => <Section {...props}>{content}</Section>,
  Row: (props, content) => <Row {...props}>{content}</Row>,
  Grid2: (props, content) => <Grid2 {...props}>{content}</Grid2>,
  Popup: (props, content) => <Popup open noAnimation portal={false} aria-label="Harbour" anchorRef={nowhere} {...props}>{content}</Popup>,
  Table: (props, content) => (
    <Table striped hoverable {...props}><Tbody><Tr><Td>{content}</Td></Tr><Tr><Td>Harbour at dusk</Td></Tr></Tbody></Table>
  ),
  List: (props, content) => <List transparent={false} {...props}><ListItem>{content}</ListItem></List>,
};

const OUTLINE = { primary: true };
// its text is dark where the text of the fill around it is white
const FILLED = { warning: true, filled: true };

const DRAWN_SURFACES: readonly (readonly [name: string, look: string, props: UntypedProps])[] = [
  ...Object.keys(SURFACES).flatMap(name => [[name, 'outline', OUTLINE], [name, 'filled', FILLED]] as const),
  ['Alert', 'success', { success: true }],
  // these paint nothing, so what sits in them is still on the fill
  ...['Card', 'Row'].flatMap(name => [[name, 'ghost', { primary: true, ghost: true }], [name, 'transparent', { primary: true, transparent: true }]] as const),
];

/** What takes its colors from the surface it sits on, or gives way to them. */
function OnTheSurface({ id }: { id: string }) {
  return (
    <>
      <Text>Harbour at noon</Text>
      <Text danger>Harbour at noon</Text>
      <Checkbox aria-label="Off" />
      <Checkbox aria-label="On" defaultChecked />
      <Radio aria-label="Off" name={`${id}-radio`} />
      <Radio aria-label="On" name={`${id}-radio`} defaultChecked />
      <Switch aria-label="Off" />
      <Switch aria-label="On" defaultChecked />
      <Progress aria-label="Loaded" value={40} />
      <Button>Save</Button>
      <Button ghost>Save</Button>
      <Input aria-label="Name" placeholder="Name" />
      <Input ghost aria-label="Name" placeholder="Name" />
      <Badge success dot aria-label="Online" />
      <Col>
        <Text accent>Harbour <Link href="#">at noon</Link></Text>
        <Label>Harbour<Checkbox outline /></Label>
        <Progress danger aria-label="Loaded" value={40} />
        <Button ghost danger>Delete</Button>
        <Button secondary>Cancel</Button>
        <IconButton ghost aria-label="Close"><svg viewBox="0 0 8 8"><path d="M0 4h8" stroke="currentColor" /></svg></IconButton>
        <NavLink href="#">Harbour</NavLink>
        <NavLink href="#" active indicatorStart>Harbour</NavLink>
        <NavLink href="#" ghost sharp active indicatorStart>Harbour</NavLink>
        <NavLink href="#" filled active>Harbour <Badge dot aria-label="New" /></NavLink>
        <Card ghost href="#"><Text>Harbour at noon</Text></Card>
        <Card border strongBorder><Text>Harbour at noon</Text></Card>
        <Input filled aria-label="Name" placeholder="Name" />
        <Input readOnly aria-label="Name" placeholder="Name" />
        <Input invalid aria-label="Name" placeholder="Name" />
        <Select ghost aria-label="Name"><option>Harbour</option></Select>
        <Field label="Name" description="As on the sign" error="Too long"><Input /></Field>
        <SegmentedControl ghost aria-label="Time" defaultValue="noon">
          <SegmentedControlItem value="noon">Noon</SegmentedControlItem>
          <SegmentedControlItem value="dusk">Dusk</SegmentedControlItem>
        </SegmentedControl>
        <Breadcrumb><BreadcrumbItem href="#">Harbour</BreadcrumbItem><BreadcrumbItem>Noon</BreadcrumbItem></Breadcrumb>
        <Badge warning filled dot aria-label="Late" />
        <Code>noon</Code>
        <Spinner aria-label="Loading" />
        <Divider />
        <Skeleton />
        <Table striped hoverable>
          <Caption>Harbour</Caption>
          <Tbody><Tr><Td>Noon</Td></Tr><Tr><Td>Dusk</Td></Tr></Tbody>
        </Table>
        <Table filled>
          <Caption>Harbour <Link href="#">at noon</Link><Button ghost>Save</Button><Checkbox aria-label="Off" /></Caption>
          <Tbody><Tr><Td>Noon</Td></Tr></Tbody>
        </Table>
        <Card accent filled>
          <Text>Harbour at noon</Text>
          <Checkbox aria-label="Off" />
          <Button ghost>Save</Button>
          <Card><Text accent>Harbour at noon</Text><Checkbox aria-label="Off" /><Button ghost>Save</Button></Card>
        </Card>
      </Col>
    </>
  );
}

function SurfaceCells({ classes }: { classes: readonly string[] }) {
  return DRAWN_SURFACES.flatMap(([name, look, props]) => ['', ...classes].map((list, at) => {
    const id = `cf-${name}-${look}-${at}`;
    return (
      <div key={id} data-cf={`${name} ${look}`} data-cf-id={id} data-cf-at={at} style={{ width: 460, overflow: 'clip' }}>
        {SURFACES[name]({ ...props, className: `${id} ${list}` }, <OnTheSurface id={id} />)}
      </div>
    );
  }));
}

/** Drawn on demand: every component in every variant, once per entry of `classes` (class-fallback.spec.ts). */
export function ClassFallbackFixtures() {
  const param = new URLSearchParams(window.location.search).get('look');
  if (!namedInUrl('ClassFallbackFixtures') || !param) return <section data-testid="class-fallback-section" />;
  const { classes, via, onFill, floating = false, surfaces = false, parts, text, icons = false } = JSON.parse(param) as Look;
  if (surfaces) {
    return <section data-testid="class-fallback-section"><Card danger filled><SurfaceCells classes={classes} /></Card></section>;
  }
  if (icons) return <section data-testid="class-fallback-section"><IconCells classes={classes} /></section>;
  if (parts) {
    return (
      <section data-testid="class-fallback-section">
        {parts.flatMap(([name, props]) => ['', ...classes].map((list, at) =>
          <Cell key={`${name}-${Object.keys(props)}-${at}`} name={name} variant={Object.keys(props).join('-')} given={props} text={text} classes={list} at={at} />))}
      </section>
    );
  }
  const drawn = floating ? DRAWN.filter(name => name in FLOATING) : [...DRAWN.filter(name => !(name in FLOATING)), MEDIA_CARD];
  const variantsOf = (name: string) => (floating || name === MEDIA_CARD ? [] : axesOf(themeNodeOf(name)).variants);
  const cells = drawn.flatMap(name => ['default', ...variantsOf(name)].flatMap(variant =>
    ['', ...classes].map((list, at) => <Cell key={`${name}-${variant}-${at}`} name={name} variant={variant} classes={list} via={via} at={at} />)));
  return (
    <section data-testid="class-fallback-section">
      {onFill ? <Card accent filled data-testid="cf-fill">{cells}</Card> : cells}
    </section>
  );
}
