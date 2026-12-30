import {
  Accordion, AccordionItem, Alert, Avatar, AvatarGroup, Badge, Blockquote, Breadcrumb, BreadcrumbItem, Button, Caption, Card,
  Checkbox, Chip, Code, Col, Field, Icon, IconButton, Img, Input, Kbd, Label, Link, List, ListItem, Mark, MenuItem, MenuLabel,
  NavLink, PageTitle, Progress, Radio, Row, Section, SectionTitle, SegmentedControl, SegmentedControlItem, Select, Skeleton,
  Spinner, Switch, Table, Tbody, Td, Text, Textarea, Th, Thead, Title, Tr,
} from '../../src';

// A PNG: Chromium draws every frame again while an SVG picture shows in both schemes on one page.
const PHOTO = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
const Dot = () => <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><circle cx="12" cy="12" r="10" /></svg>;

/** Each paints a fill of its own when filled, so only a part inside it may fade. */
const FILLED = { text: Text, title: Title, 'section-title': SectionTitle, 'page-title': PageTitle, quote: Blockquote } as const;

/** A painted surface in the text part `place`: it stands still while what it holds fades. */
const CardIn = ({ place }: { place: string }) => (
  <Card data-testid={`still-card-in-${place}`}><Text data-testid={`pulse-text-in-card-in-${place}`}>In a card</Text></Card>
);

/** By test id: `pulse-` holds a placeholder, `whole-` fades as one, `still-` keeps its strength, `hidden-` the app hides. */
function PulseSet() {
  return (
    <>
      <Card skeleton data-testid="still-card">
        <Row flexWrap>
          <Button data-testid="pulse-button"><Dot /> Save</Button>
          <IconButton aria-label="Add" data-testid="pulse-icon-button"><Dot /></IconButton>
          <Badge data-testid="pulse-badge">New</Badge>
          <Chip data-testid="pulse-chip">Math</Chip>
          <Code data-testid="pulse-code">npm</Code>
          <Kbd data-testid="pulse-kbd">Esc</Kbd>
          <Mark data-testid="pulse-mark">key</Mark>
          <Icon data-testid="pulse-icon"><Dot /></Icon>
          <Avatar name="Ada Lovelace" data-testid="pulse-avatar" />
          <Img src={PHOTO} alt="" style={{ width: 32, height: 32 }} data-testid="pulse-img" />
          <Checkbox aria-label="Agree" defaultChecked data-testid="pulse-checkbox" />
          <Radio aria-label="One" data-testid="pulse-radio" />
          <Switch aria-label="On" defaultChecked data-testid="pulse-switch" />
          <Spinner aria-label="Loading" data-testid="pulse-spinner" />
          <span data-testid="pulse-bare-svg"><Dot /></span>
          <span data-testid="pulse-bare-img"><img src={PHOTO} alt="" width="16" height="16" /></span>
          <SegmentedControl aria-label="View" defaultValue="list" data-testid="pulse-segments">
            <SegmentedControlItem value="list">List</SegmentedControlItem>
            <SegmentedControlItem value="grid">Grid</SegmentedControlItem>
          </SegmentedControl>
          {/* overlapping avatars faded one by one would show through each other */}
          <AvatarGroup aria-label="Team" max={2} data-testid="whole-avatars">
            <Avatar name="Ada Lovelace" />
            <Avatar name="Alan Turing" />
            <Avatar name="Grace Hopper" />
          </AvatarGroup>
        </Row>
        <Input aria-label="Name" prefix={<Dot />} data-testid="pulse-input" />
        <Textarea aria-label="Bio" data-testid="pulse-textarea" />
        <Select aria-label="Country" data-testid="pulse-select"><option>Estonia</option></Select>
        <Progress value={60} aria-label="Done" data-testid="pulse-progress" />
        <Progress indeterminate aria-label="Working" data-testid="pulse-progress-indeterminate" />
        <Skeleton data-testid="pulse-skeleton" />
        <Row>
          <Link href="#pulse-link" data-testid="pulse-link">Profile</Link>
          <Text className="opacity-0" data-testid="hidden-hint">Copied</Text>
          <IconButton className="opacity-0" aria-label="Remove" data-testid="hidden-row-action"><Dot /></IconButton>
        </Row>

        {/* what is dimmed while it is off fades from full strength too, or it would show almost no pulse */}
        <Row flexWrap>
          <Button disabled data-testid="pulse-button-disabled">Save</Button>
          <Button filled loading data-testid="pulse-button-loading">Save</Button>
          <Badge disabled data-testid="pulse-badge-disabled">New</Badge>
          <Link href="#pulse-disabled" disabled data-testid="pulse-link-disabled">Billing</Link>
          <Label row data-testid="pulse-label-disabled"><Checkbox disabled data-testid="pulse-checkbox-in-label-disabled" />Digest</Label>
        </Row>
        <Input disabled aria-label="Team" data-testid="pulse-input-disabled" />
        <Field disabled label="Plan" data-testid="pulse-field-disabled"><Input data-testid="pulse-input-in-field-disabled" /></Field>
        <fieldset disabled>
          <Button data-testid="pulse-button-in-fieldset">Invite</Button>
          <Input aria-label="Seat" data-testid="pulse-input-in-fieldset" />
          <Field label="Role" data-testid="pulse-field-in-fieldset"><Input data-testid="pulse-input-in-field-in-fieldset" /></Field>
        </fieldset>

        {/* a placeholder in a placeholder */}
        <Text data-testid="pulse-text">
          Paid by <Badge skeleton data-testid="pulse-badge-in-text">Card</Badge> on <Link href="#pulse" data-testid="pulse-link-in-text">Friday</Link>
        </Text>
        <Text data-testid="pulse-empty-text" />
        <List>
          <ListItem icon={<Dot />} data-testid="pulse-item">Fruit <Text as="span" data-testid="pulse-text-in-item">and nuts</Text></ListItem>
          <ListItem data-testid="pulse-item-outer">Drinks<List><ListItem data-testid="pulse-item-nested">Tea</ListItem></List></ListItem>
          <ListItem><CardIn place="item" /></ListItem>
          <ListItem accent filled data-testid="still-filled-item">Filled <Badge data-testid="pulse-badge-in-filled-item">3</Badge></ListItem>
        </List>
        <Label row data-testid="pulse-label"><Checkbox data-testid="pulse-checkbox-in-label" />Use <Code data-testid="pulse-code-in-label">xs</Code> here</Label>
        <Field label="Email" description="We never share it." error="Not an address." data-testid="pulse-field"><Input data-testid="pulse-input-in-field" /></Field>

        <Link href="#pulse-card"><CardIn place="link" /></Link>
        <Text as="div"><CardIn place="text" /></Text>
        <Blockquote><CardIn place="quote" /></Blockquote>
        <Label data-testid="pulse-label-with-card">Plan<CardIn place="label" /></Label>

        {/* text given as an element gets no span of the library's */}
        <Label data-testid="pulse-label-with-element"><span>Email</span><Input /></Label>
        <Alert data-testid="still-alert-with-element"><strong data-testid="pulse-strong-in-alert">Late</strong> payment</Alert>

        <Blockquote data-testid="pulse-quote">Quoted</Blockquote>
        <Alert danger data-testid="still-alert">Payment failed</Alert>
        <Accordion data-testid="still-accordion">
          <AccordionItem title="Price" defaultOpen data-testid="still-accordion-item"><Text data-testid="pulse-text-in-accordion">Free</Text></AccordionItem>
        </Accordion>
        <Breadcrumb data-testid="pulse-breadcrumb">
          <BreadcrumbItem href="#pulse">Home</BreadcrumbItem>
          <BreadcrumbItem>Docs</BreadcrumbItem>
        </Breadcrumb>
        <Col noGap>
          <NavLink href="#pulse" active data-testid="still-nav-active"><Dot /> Team</NavLink>
          <NavLink href="#pulse-other" data-testid="pulse-nav">Billing</NavLink>
          <NavLink href="#pulse-element" active data-testid="still-nav-with-element"><span data-testid="pulse-span-in-nav">Team</span></NavLink>
          <NavLink href="#pulse-empty" data-testid="pulse-empty-nav" />
        </Col>
        <Col role="menu" aria-label="Pages" noGap>
          <MenuLabel data-testid="pulse-menu-label">Pages</MenuLabel>
          <MenuItem href="#pulse" aria-current="page" data-testid="still-menu-current"><Dot /> Team</MenuItem>
          <MenuItem aria-current="page" data-testid="still-menu-with-element"><span data-testid="pulse-span-in-menu">Team</span></MenuItem>
          <MenuItem data-testid="pulse-empty-menu-item" />
          <MenuLabel data-testid="pulse-empty-menu-label" />
        </Col>

        <Table striped data-testid="still-table">
          <Caption data-testid="pulse-caption">Members</Caption>
          <Thead><Tr data-testid="still-head-row"><Th data-testid="pulse-th">Name</Th><Th>Role</Th></Tr></Thead>
          <Tbody>
            <Tr data-testid="still-row"><Td data-testid="pulse-td">Ada</Td><Td accent filled data-testid="still-filled-cell">Owner</Td></Tr>
            <Tr data-testid="still-striped-row"><Td data-testid="pulse-empty-td" /><Td><Alert data-testid="still-alert-in-cell">Late</Alert></Td></Tr>
          </Tbody>
        </Table>
        {Object.entries(FILLED).map(([name, Component]) => (
          <Component key={name} accent filled data-testid={`still-filled-${name}`}>Filled <Badge data-testid={`pulse-badge-in-${name}`}>3</Badge></Component>
        ))}
      </Card>

      <Section accent sm skeleton data-testid="still-section">
        <Col><Title data-testid="pulse-title">Overview</Title></Col>
      </Section>

      {/* a skeleton in a component that is none */}
      <Text data-testid="still-plain-text">Status <Badge skeleton data-testid="pulse-badge-alone">Online</Badge></Text>
      <List>
        <ListItem data-testid="still-plain-item">Owner <Text as="span" skeleton data-testid="pulse-text-alone">Ada</Text></ListItem>
      </List>
    </>
  );
}

/** What fades and what stands still while a skeleton pulses, on the light and the dark page color. */
export function SkeletonPulseFixtures() {
  return (
    <section data-testid="skeleton-pulse-section">
      {(['light', 'dark'] as const).map(scheme => (
        <div key={scheme} data-theme={scheme}>
          <Section primary sm data-testid={`skeleton-pulse-${scheme}`}><PulseSet /></Section>
        </div>
      ))}
    </section>
  );
}
