import React from 'react';
import {
  Accordion,
  AccordionItem,
  Alert,
  Badge,
  Breadcrumb,
  BreadcrumbItem,
  Button,
  Card,
  Checkbox,
  Chip,
  Col,
  IconButton,
  Input,
  Label,
  Link,
  NavLink,
  Radio,
  Row,
  Section,
  SegmentedControl,
  SegmentedControlItem,
  Select,
  Switch,
  Text,
  Textarea,
} from '../../src';

const APPEARANCES = ['primary', 'accent', 'secondary', 'tertiary', 'success', 'danger', 'warning', 'info'] as const;
const SCHEMES = ['light', 'dark', 'raised'] as const;
const FIELD_APPEARANCES = ['default', ...APPEARANCES] as const;
const FIELD_VARIANTS = ['outline', 'ghost', 'filled'] as const;

/**
 * Every text field and SegmentedControl in each variant and appearance, each marked
 * `data-ring="<surface>/<control>-<variant>-<appearance>"`. A field draws its focus line on its
 * own background, and a segment its ring on the control's track: a ghost one paints neither, so
 * the line is seen on the surface around it (on a filled Card, the fill), and a filled one paints
 * its own appearance's fill under it.
 */
function FieldRings({ at }: { at: string }) {
  return (
    <Row flexWrap>
      {FIELD_VARIANTS.flatMap((variant) => FIELD_APPEARANCES.map((appearance) => {
        const look = { [variant]: true, ...(appearance === 'default' ? {} : { [appearance]: true }) };
        const ring = (control: string) => ({ 'data-ring': `${at}/${control}-${variant}-${appearance}` });
        return (
          <Row key={`${variant}-${appearance}`} flexWrap>
            <Input aria-label="Name" placeholder="Name" wFit {...look} {...ring('input')} />
            <Textarea aria-label="Note" placeholder="Note" rows={1} wFit {...look} {...ring('textarea')} />
            <Select aria-label="Plan" {...look} {...ring('select')}><option>Free</option><option>Team</option></Select>
            <SegmentedControl aria-label="View" defaultValue="list" {...look}>
              <SegmentedControlItem value="list" {...ring('segment')}>List</SegmentedControlItem>
              <SegmentedControlItem value="grid">Grid</SegmentedControlItem>
            </SegmentedControl>
          </Row>
        );
      }))}
    </Row>
  );
}

/** Every control that draws a focus ring, each marked `data-ring="<surface>/<control>"`. */
function RingControls({ at }: { at: string }) {
  const ring = (control: string) => ({ 'data-ring': `${at}/${control}` });
  return (
    <Row flexWrap>
      <Button {...ring('button')}>Save</Button>
      <Button filled {...ring('button-filled')}>Save</Button>
      <Button ghost {...ring('button-ghost')}>Save</Button>
      <Button danger {...ring('button-danger')}>Delete</Button>
      <IconButton aria-label="Edit" {...ring('icon-button')}>+</IconButton>
      <Label row><Checkbox {...ring('checkbox')} />Notify</Label>
      <Label row><Switch {...ring('switch')} />Sync</Label>
      <Label row><Radio name={`${at}-radio`} {...ring('radio')} />Daily</Label>
      <NavLink href="#ring" wFit {...ring('nav-link')}>Billing</NavLink>
      <Chip onClick={() => {}} {...ring('chip')}>Filter</Chip>
      <Badge href="#ring" {...ring('badge')}>New</Badge>
      <Breadcrumb>
        <BreadcrumbItem href="#ring" {...ring('breadcrumb')}>Docs</BreadcrumbItem>
        <BreadcrumbItem>Page</BreadcrumbItem>
      </Breadcrumb>
      <Link href="#ring" {...ring('link')}>Terms</Link>
      <SegmentedControl aria-label="View" defaultValue="list">
        <SegmentedControlItem value="list" {...ring('segment')}>List</SegmentedControlItem>
        <SegmentedControlItem value="grid">Grid</SegmentedControlItem>
      </SegmentedControl>
      <Input aria-label="Name" placeholder="Name" {...ring('input')} />
      <Card href="#ring" sm {...ring('card-link')}><Text>Plan</Text></Card>
      <FieldRings at={at} />
    </Row>
  );
}

/** A filled surface with the controls on it, one wrapper deeper, and in an outline Card on it. */
function FilledSurface({ at, children }: { at: string; children: (content: React.ReactNode) => React.ReactNode }) {
  return (
    <>
      {children(
        <Col>
          <RingControls at={at} />
          <Col><Row><Button {...{ 'data-ring': `${at}/nested-button` }}>Nested</Button><Link href="#ring" {...{ 'data-ring': `${at}/nested-link` }}>Nested</Link></Row></Col>
          <Col><Row>
            <Input ghost aria-label="Nested" placeholder="Nested" wFit {...{ 'data-ring': `${at}/nested-input-ghost` }} />
            <SegmentedControl ghost aria-label="Nested view" defaultValue="list">
              <SegmentedControlItem value="list" {...{ 'data-ring': `${at}/nested-segment-ghost` }}>List</SegmentedControlItem>
              <SegmentedControlItem value="grid">Grid</SegmentedControlItem>
            </SegmentedControl>
          </Row></Col>
          <Card>
            <Button {...{ 'data-ring': `${at}/card-in-fill-button` }}>On a card</Button>
            <Input ghost aria-label="On a card" placeholder="On a card" wFit {...{ 'data-ring': `${at}/card-in-fill-input-ghost` }} />
            <SegmentedControl ghost aria-label="On a card" defaultValue="list">
              <SegmentedControlItem value="list" {...{ 'data-ring': `${at}/card-in-fill-segment-ghost` }}>List</SegmentedControlItem>
              <SegmentedControlItem value="grid">Grid</SegmentedControlItem>
            </SegmentedControl>
          </Card>
        </Col>,
      )}
    </>
  );
}

function RingSurfaces({ scheme }: { scheme: string }) {
  const surfaces = (
    <>
      <RingControls at={`${scheme}-page`} />
      <Card><RingControls at={`${scheme}-card`} /></Card>
      {APPEARANCES.map((appearance) => (
        <FilledSurface key={appearance} at={`${scheme}-filled-${appearance}`}>
          {(content) => <Card filled {...{ [appearance]: true }}>{content}</Card>}
        </FilledSurface>
      ))}
      {/* a seed colour of each lightness: a dark fill with white text and a light fill with dark text */}
      <FilledSurface at={`${scheme}-seed-violet`}>
        {(content) => <Card filled accent style={{ '--seed-accent': '#7c3aed' } as React.CSSProperties}>{content}</Card>}
      </FilledSurface>
      <FilledSurface at={`${scheme}-seed-lime`}>
        {(content) => <Card filled success style={{ '--seed-success': '#a3e635' } as React.CSSProperties}>{content}</Card>}
      </FilledSurface>
      {/* other filled surfaces: a Section, an Alert, an Accordion */}
      <FilledSurface at={`${scheme}-section-danger`}>
        {(content) => <Section filled danger>{content}</Section>}
      </FilledSurface>
      <Alert filled warning>
        <Col>
          <Text>Your trial ends in three days</Text>
          <Row>
            <Button {...{ 'data-ring': `${scheme}-alert-warning/button` }}>Add card</Button>
            <Link href="#ring" {...{ 'data-ring': `${scheme}-alert-warning/link` }}>Plans</Link>
          </Row>
        </Col>
      </Alert>
      {/* a filled Card link placed directly in a filled Card: every pair of appearances */}
      {APPEARANCES.map((outer) => (
        <Card key={outer} filled {...{ [outer]: true }}>
          <Row flexWrap>
            {APPEARANCES.map((inner) => (
              <Card key={inner} href="#ring" sm filled {...{ [inner]: true }} {...{ 'data-ring': `${scheme}-filled-${outer}/filled-card-link-${inner}` }}>
                <Text>{inner}</Text>
              </Card>
            ))}
          </Row>
        </Card>
      ))}
      <Accordion filled accent>
        <AccordionItem title="Billing" defaultOpen>
          <Button {...{ 'data-ring': `${scheme}-accordion-accent/button` }}>Change plan</Button>
        </AccordionItem>
        <AccordionItem title="Team">
          <Text>Five seats.</Text>
        </AccordionItem>
      </Accordion>
    </>
  );
  // On a dark Card: each surface in a Card of its own. One Card around all of them made every
  // focus change in it cost about 150ms (its whole subtree laid out again), 270s a sweep.
  return <Col>{scheme === 'raised' ? React.Children.map(surfaces.props.children, (surface) => <Card>{surface}</Card>) : surfaces}</Col>;
}

/**
 * Focus rings against the surface they are drawn on (focus-ring-contrast.spec.ts): every control
 * that draws a ring, on the page, on a Card, inside a filled Card of every appearance (also one
 * wrapper deeper, and in an outline Card on the fill), on two seed colours, a filled Section,
 * Alert and Accordion; on the light page, the dark page and a dark Card. The text fields and the
 * SegmentedControl are there in every variant and appearance (FieldRings).
 */
export function FocusRingFixtures() {
  return (
    <section data-testid="focus-ring-section">
      {SCHEMES.map((scheme) => (
        <div key={scheme} data-testid={`ring-${scheme}`} {...(scheme === 'light' ? undefined : { 'data-theme': 'dark' })}>
          <Section primary sm><RingSurfaces scheme={scheme} /></Section>
        </div>
      ))}
    </section>
  );
}
