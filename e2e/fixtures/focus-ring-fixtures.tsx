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
  Switch,
  Text,
} from '../../src';

const APPEARANCES = ['primary', 'accent', 'secondary', 'tertiary', 'success', 'danger', 'warning', 'info'] as const;
const SCHEMES = ['light', 'dark', 'raised'] as const;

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
          <Card><Button {...{ 'data-ring': `${at}/card-in-fill-button` }}>On a card</Button></Card>
        </Col>,
      )}
    </>
  );
}

function RingSurfaces({ scheme }: { scheme: string }) {
  return (
    <Col>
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
    </Col>
  );
}

/**
 * Focus rings against the surface they are drawn on (focus-ring-contrast.spec.ts): every control
 * that draws a ring, on the page, on a Card, inside a filled Card of every appearance (also one
 * wrapper deeper, and in an outline Card on the fill), on two seed colours, a filled Section,
 * Alert and Accordion; on the light page, the dark page and a dark Card.
 */
export function FocusRingFixtures() {
  return (
    <section data-testid="focus-ring-section">
      {SCHEMES.map((scheme) => (
        <div key={scheme} data-testid={`ring-${scheme}`} {...(scheme === 'light' ? undefined : { 'data-theme': 'dark' })}>
          {scheme === 'raised'
            ? <Section primary sm><Card><RingSurfaces scheme={scheme} /></Card></Section>
            : <Section primary sm><RingSurfaces scheme={scheme} /></Section>}
        </div>
      ))}
    </section>
  );
}
