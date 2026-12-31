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
  Code,
  Col,
  IconButton,
  Img,
  Input,
  Kbd,
  Label,
  Link,
  Mark,
  MenuItem,
  NavLink,
  PageTitle,
  Progress,
  Radio,
  RadioGroup,
  Row,
  Section,
  SectionTitle,
  SegmentedControl,
  SegmentedControlItem,
  Select,
  Stack,
  Switch,
  Text,
  Textarea,
  Title,
} from '../../src';
import { namedInUrl } from './sections';

const APPEARANCES = ['primary', 'accent', 'secondary', 'tertiary', 'success', 'danger', 'warning', 'info'] as const;
const SCHEMES = ['light', 'dark', 'raised'] as const;
const FIELD_APPEARANCES = ['default', ...APPEARANCES] as const;
const FIELD_VARIANTS = ['outline', 'ghost', 'filled'] as const;

/** A field draws its focus line on its own background, a segment on the track; a ghost one on the surface around it. */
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
      <Row href="#ring" {...ring('row-link')}><Text>Plan</Text></Row>
      <Col href="#ring" {...ring('col-link')}><Text>Plan</Text></Col>
      <Stack href="#ring" {...ring('stack-link')}><Text>Plan</Text></Stack>
      {/* the row draws the ring the Button draws; the item is marked, and its first stop is its row */}
      <Accordion>
        <AccordionItem title="Plan" defaultOpen {...ring('accordion-summary')}>
          <Button {...ring('accordion-button')}>Change</Button>
        </AccordionItem>
      </Accordion>
      <Accordion ghost>
        <AccordionItem title="Seats" defaultOpen {...ring('accordion-ghost-summary')}>
          <Button {...ring('accordion-ghost-button')}>Add</Button>
        </AccordionItem>
      </Accordion>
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
      {/* a filled Card link in a Row in a filled Card: every pair of appearances (DirectRingFixtures has no Row) */}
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
  // Each in a Card of its own: in one Card every focus change laid the whole subtree out again (150ms).
  return <Col>{scheme === 'raised' ? React.Children.map(surfaces.props.children, (surface) => <Card>{surface}</Card>) : surfaces}</Col>;
}

/** Every control that draws a ring, on every surface. About 23,000 elements, so drawn only when named. */
export function FocusRingFixtures() {
  const named = namedInUrl('FocusRingFixtures');
  return (
    <section data-testid="focus-ring-section">
      {named && SCHEMES.map((scheme) => (
        <div key={scheme} data-testid={`ring-${scheme}`} {...(scheme === 'light' ? undefined : { 'data-theme': 'dark' })}>
          <Section primary sm><RingSurfaces scheme={scheme} /></Section>
        </div>
      ))}
    </section>
  );
}

/** On a dark Card (`raised`) each surface sits in a Card of its own, as in RingSurfaces. */
function FieldSurfaces({ scheme, children }: { scheme: string; children: (at: string) => React.ReactNode }) {
  const surfaces: [string, (content: React.ReactNode) => React.ReactNode][] = [
    ['page', (content) => content],
    ['card', (content) => <Card>{content}</Card>],
    ...APPEARANCES.map((appearance): [string, (content: React.ReactNode) => React.ReactNode] => [
      `filled-${appearance}`, (content) => <Card filled {...{ [appearance]: true }}>{content}</Card>,
    ]),
    ['seed-violet', (content) => <Card filled accent style={{ '--seed-accent': '#7c3aed' } as React.CSSProperties}>{content}</Card>],
    ['seed-lime', (content) => <Card filled success style={{ '--seed-success': '#a3e635' } as React.CSSProperties}>{content}</Card>],
    ['section-danger', (content) => <Section filled danger>{content}</Section>],
  ];
  return (
    <Col>
      {surfaces.map(([id, wrap]) => {
        const surface = wrap(children(`${scheme}-${id}`));
        return <React.Fragment key={id}>{scheme === 'raised' ? <Card>{surface}</Card> : surface}</React.Fragment>;
      })}
    </Col>
  );
}

/** By the prop (`prop`) and by `:user-invalid` (`user`). Only a Select can be read-only and :user-invalid. */
function InvalidFieldRings({ at }: { at: string }) {
  const cases = (how: 'prop' | 'user') => FIELD_VARIANTS.flatMap((variant) => FIELD_APPEARANCES.map((appearance) => {
    const look = { [variant]: true, ...(appearance === 'default' ? {} : { [appearance]: true }) };
    const mark = (control: string) => ({ 'data-invalid-ring': `${at}/${how}/${control}-${variant}-${appearance}` });
    return how === 'prop' ? (
      <Row key={`${variant}-${appearance}`} flexWrap>
        <Input invalid aria-label="Name" defaultValue="Ada" wFit {...look} {...mark('input')} />
        <Textarea invalid aria-label="Note" defaultValue="Hello" rows={1} wFit {...look} {...mark('textarea')} />
        <Select invalid aria-label="Plan" {...look} {...mark('select')}><option>Free</option><option>Team</option></Select>
      </Row>
    ) : (
      <Row key={`${variant}-${appearance}`} flexWrap>
        <Input required aria-label="Name" placeholder="Name" wFit {...look} {...mark('input')} />
        <Textarea required aria-label="Note" placeholder="Note" rows={1} wFit {...look} {...mark('textarea')} />
        <Select required placeholder="Plan" aria-label="Plan" {...look} {...mark('select')}><option>Free</option><option>Team</option></Select>
        {/* `readOnly` is not in SelectProps' type, though Select takes it (as Field passes it) */}
        {variant !== 'ghost' && (
          <Select required {...({ readOnly: true } as object)} placeholder="Plan" aria-label="Plan" {...look} data-readonly-invalid={`${at}/user/select-readonly-${variant}-${appearance}`}>
            <option>Free</option><option>Team</option>
          </Select>
        )}
      </Row>
    );
  }));
  return (
    <Col>
      <Row flexWrap>{cases('prop')}</Row>
      <form data-user-invalid-form="" onSubmit={(event) => event.preventDefault()}>
        <Row flexWrap>{cases('user')}</Row>
      </form>
    </Col>
  );
}

/** About 6,300 fields, so drawn only when a spec names the section in `?sections=`. */
export function InvalidFieldFocusFixtures() {
  const named = namedInUrl('InvalidFieldFocusFixtures');
  return (
    <section data-testid="invalid-focus-section">
      {named && SCHEMES.map((scheme) => (
        <div key={scheme} data-testid={`invalid-focus-${scheme}`} {...(scheme === 'light' ? undefined : { 'data-theme': 'dark' })}>
          <Section primary sm>
            <FieldSurfaces scheme={scheme}>{(at) => <InvalidFieldRings at={at} />}</FieldSurfaces>
          </Section>
        </div>
      ))}
    </section>
  );
}

/** Through `style` and through a className, which goes to a Select's wrapper, so that has `style` only. */
function CustomFocusControls({ at }: { at: string }) {
  const style = { '--focus-color': '#7c3aed' } as React.CSSProperties;
  return (
    <Row flexWrap>
      {FIELD_VARIANTS.map((variant) => {
        const look = { [variant]: true };
        const mark = (control: string, how: string) => ({ 'data-custom-focus': `${at}/${control}-${how}-${variant}` });
        return (
          <Row key={variant} flexWrap>
            <Input aria-label="Name" placeholder="Name" wFit style={style} {...look} {...mark('input', 'style')} />
            <Input aria-label="Name" placeholder="Name" wFit className="[--focus-color:#7c3aed]" {...look} {...mark('input', 'class')} />
            <Textarea aria-label="Note" placeholder="Note" rows={1} wFit style={style} {...look} {...mark('textarea', 'style')} />
            <Textarea aria-label="Note" placeholder="Note" rows={1} wFit className="[--focus-color:#7c3aed]" {...look} {...mark('textarea', 'class')} />
            <Select aria-label="Plan" style={style} {...look} {...mark('select', 'style')}><option>Free</option><option>Team</option></Select>
            <SegmentedControl aria-label="View" defaultValue="list" {...look}>
              <SegmentedControlItem value="list" style={style} {...mark('segment', 'style')}>List</SegmentedControlItem>
              <SegmentedControlItem value="grid">Grid</SegmentedControlItem>
            </SegmentedControl>
            <SegmentedControl aria-label="View" defaultValue="list" {...look}>
              <SegmentedControlItem value="list" className="[--focus-color:#7c3aed]" {...mark('segment', 'class')}>List</SegmentedControlItem>
              <SegmentedControlItem value="grid">Grid</SegmentedControlItem>
            </SegmentedControl>
          </Row>
        );
      })}
    </Row>
  );
}

/** A className goes to the wrapper of an invalid Input or a Select, so those have `style` only. */
function CustomFocusInvalidFields({ at }: { at: string }) {
  const style = { '--focus-color': '#7c3aed' } as React.CSSProperties;
  const cases = (how: 'prop' | 'user') => FIELD_VARIANTS.map((variant) => {
    const look = { [variant]: true };
    const mark = (control: string, set: string) => ({ 'data-custom-focus-invalid': `${at}/${how}/${control}-${set}-${variant}` });
    return how === 'prop' ? (
      <Row key={variant} flexWrap>
        <Input invalid aria-label="Name" defaultValue="Ada" wFit style={style} {...look} {...mark('input', 'style')} />
        <Textarea invalid aria-label="Note" defaultValue="Hello" rows={1} wFit style={style} {...look} {...mark('textarea', 'style')} />
        <Textarea invalid aria-label="Note" defaultValue="Hello" rows={1} wFit className="[--focus-color:#7c3aed]" {...look} {...mark('textarea', 'class')} />
        <Select invalid aria-label="Plan" style={style} {...look} {...mark('select', 'style')}><option>Free</option><option>Team</option></Select>
      </Row>
    ) : (
      <Row key={variant} flexWrap>
        <Input required aria-label="Name" placeholder="Name" wFit style={style} {...look} {...mark('input', 'style')} />
        <Input required aria-label="Name" placeholder="Name" wFit className="[--focus-color:#7c3aed]" {...look} {...mark('input', 'class')} />
        <Textarea required aria-label="Note" placeholder="Note" rows={1} wFit style={style} {...look} {...mark('textarea', 'style')} />
        <Textarea required aria-label="Note" placeholder="Note" rows={1} wFit className="[--focus-color:#7c3aed]" {...look} {...mark('textarea', 'class')} />
        <Select required placeholder="Plan" aria-label="Plan" style={style} {...look} {...mark('select', 'style')}><option>Free</option><option>Team</option></Select>
      </Row>
    );
  });
  return (
    <Col>
      <Row flexWrap>{cases('prop')}</Row>
      <form data-user-invalid-form="" onSubmit={(event) => event.preventDefault()}>
        <Row flexWrap>{cases('user')}</Row>
      </form>
    </Col>
  );
}

/** On the page and on a filled accent Card, in both schemes. */
export function CustomFocusColorFixtures() {
  return (
    <section data-testid="custom-focus-section">
      {(['light', 'dark'] as const).map((scheme) => (
        <div key={scheme} data-testid={`custom-focus-${scheme}`} {...(scheme === 'light' ? undefined : { 'data-theme': 'dark' })}>
          <Section primary sm>
            <Col>
              <CustomFocusControls at={`${scheme}-page`} />
              <CustomFocusInvalidFields at={`${scheme}-page`} />
              <Card filled accent>
                <CustomFocusControls at={`${scheme}-filled-accent`} />
                <CustomFocusInvalidFields at={`${scheme}-filled-accent`} />
              </Card>
            </Col>
          </Section>
        </div>
      ))}
    </section>
  );
}

/** An outline field draws a 3:1 line at rest, so its focus has to change the look by 3:1 too. */
function ValidFieldRings({ at }: { at: string }) {
  const mark = (control: string, variant: string, appearance: string) => ({ 'data-valid-ring': `${at}/${control}-${variant}-${appearance}` });
  return (
    <Row flexWrap>
      {FIELD_VARIANTS.flatMap((variant) => FIELD_APPEARANCES.map((appearance) => {
        const look = { [variant]: true, ...(appearance === 'default' ? {} : { [appearance]: true }) };
        return (
          <Row key={`${variant}-${appearance}`} flexWrap>
            <Input aria-label="Name" defaultValue="Ada" wFit {...look} {...mark('input', variant, appearance)} />
            <Textarea aria-label="Note" defaultValue="Hello" rows={1} wFit {...look} {...mark('textarea', variant, appearance)} />
            <Select aria-label="Plan" {...look} {...mark('select', variant, appearance)}><option>Free</option><option>Team</option></Select>
            {variant !== 'ghost' && (
              <>
                <Checkbox aria-label="Notify" {...look} {...mark('checkbox', variant, appearance)} />
                <Radio aria-label="Daily" name={`${at}-valid-${variant}-${appearance}`} {...look} {...mark('radio', variant, appearance)} />
                <Switch aria-label="Sync" {...look} {...mark('switch', variant, appearance)} />
              </>
            )}
            <SegmentedControl aria-label="View" defaultValue="grid" {...look}>
              <SegmentedControlItem value="list" {...mark('segment', variant, appearance)}>List</SegmentedControlItem>
              <SegmentedControlItem value="grid">Grid</SegmentedControlItem>
            </SegmentedControl>
          </Row>
        );
      }))}
    </Row>
  );
}

/** Focus on valid fields and toggles (see ValidFieldRings); drawn only when `?sections=` names it. */
export function ValidFieldFocusFixtures() {
  const named = namedInUrl('ValidFieldFocusFixtures');
  return (
    <section data-testid="valid-focus-section">
      {named && SCHEMES.map((scheme) => {
        const surfaces = (
          <Col>
            <ValidFieldRings at={`${scheme}-page`} />
            <Card><ValidFieldRings at={`${scheme}-card`} /></Card>
            <Card><Col><ValidFieldRings at={`${scheme}-nested`} /></Col></Card>
          </Col>
        );
        return (
          <div key={scheme} data-testid={`valid-focus-${scheme}`} {...(scheme === 'light' ? undefined : { 'data-theme': 'dark' })}>
            <Section primary sm>{scheme === 'raised' ? <Card>{surfaces}</Card> : surfaces}</Section>
          </div>
        );
      })}
    </section>
  );
}

/** One of each component with a transition, marked `data-focus-transition="<scheme>/<kind>"`. */
function FocusTransitionControls({ at }: { at: string }) {
  const mark = (kind: string) => ({ 'data-focus-transition': `${at}/${kind}` });
  return (
    <Row flexWrap>
      <Button {...mark('button')}>Save</Button>
      <Button filled {...mark('button-filled')}>Save</Button>
      <Button ghost {...mark('button-ghost')}>Save</Button>
      <IconButton aria-label="Edit" {...mark('icon-button')}>+</IconButton>
      <NavLink href="#focus-transition" wFit {...mark('nav-link')}>Billing</NavLink>
      <Col role="menu" aria-label="Actions" noGap style={{ width: 160 }}>
        <MenuItem {...mark('menu-item')}>Rename</MenuItem>
      </Col>
      <Chip href="#focus-transition" {...mark('chip')}>Filter</Chip>
      <Badge href="#focus-transition" {...mark('badge')}>New</Badge>
      <Code href="#focus-transition" {...mark('code')}>npm i</Code>
      <Kbd {...mark('kbd')}>K</Kbd>
      <Mark {...mark('mark')}>marked</Mark>
      <Breadcrumb>
        <BreadcrumbItem href="#focus-transition" {...mark('breadcrumb-item')}>Docs</BreadcrumbItem>
        <BreadcrumbItem>Page</BreadcrumbItem>
      </Breadcrumb>
      <Input aria-label="Name" defaultValue="Ada" wFit {...mark('input')} />
      <Input filled aria-label="Name" defaultValue="Ada" wFit {...mark('input-filled')} />
      <Textarea aria-label="Note" rows={1} wFit {...mark('textarea')} />
      <Select aria-label="Plan" {...mark('select')}><option>Free</option><option>Team</option></Select>
      <Checkbox aria-label="Notify" {...mark('checkbox')} />
      <Radio aria-label="Daily" name={`${at}-transition-radio`} {...mark('radio')} />
      <Switch aria-label="Sync" {...mark('switch')} />
      <SegmentedControl aria-label="View" defaultValue="grid">
        <SegmentedControlItem value="list" {...mark('segment')}>List</SegmentedControlItem>
        <SegmentedControlItem value="grid">Grid</SegmentedControlItem>
      </SegmentedControl>
      <Accordion>
        <AccordionItem title="Plan" {...mark('accordion-summary')}><Text>Free</Text></AccordionItem>
      </Accordion>
      <Progress value={40} aria-label="Upload" style={{ width: 120 }} {...mark('progress')} />
    </Row>
  );
}

export function FocusTransitionFixtures() {
  if (!namedInUrl('FocusTransitionFixtures')) return <section data-testid="focus-transition-section" />;
  return (
    <section data-testid="focus-transition-section">
      {(['light', 'dark'] as const).map((scheme) => (
        <div key={scheme} {...(scheme === 'dark' ? { 'data-theme': 'dark' } : undefined)}>
          <Section primary sm><FocusTransitionControls at={scheme} /></Section>
        </div>
      ))}
    </section>
  );
}

const LINKED_LOOKS: [string, object][] = [
  ['default', {}],
  ...APPEARANCES.map((appearance): [string, object] => [appearance, { [appearance]: true }]),
  ...APPEARANCES.map((appearance): [string, object] => [`filled-${appearance}`, { filled: true, [appearance]: true }]),
];

/** Linked boxes and texts next to a linked Card of the same look, whose ring they draw too. */
function LinkedBoxes({ at }: { at: string }) {
  return (
    <>
      {LINKED_LOOKS.map(([look, props]) => {
        const box = (kind: string) => ({ ...props, href: '#linked', 'data-linked': `${at}/${look}/${kind}` });
        return (
          <Col key={look}>
            <Card sm {...box('card')}><Text>Plan</Text></Card>
            <Row {...box('row')}><Text>Plan</Text></Row>
            <Col {...box('col')}><Text>Plan</Text></Col>
            <Stack {...box('stack')}><Text>Plan</Text></Stack>
            <Text {...box('text')}>Plan</Text>
            <Title {...box('title')}>Plan</Title>
            <SectionTitle {...box('section-title')}>Plan</SectionTitle>
            <PageTitle {...box('page-title')}>Plan</PageTitle>
          </Col>
        );
      })}
    </>
  );
}

/** They sit on the page, on a Card, on a fill and below a seed colour. Drawn only when `?sections=` names it. */
export function LinkedBoxRingFixtures() {
  if (!namedInUrl('LinkedBoxRingFixtures')) return <section data-testid="linked-box-section" />;
  return (
    <section data-testid="linked-box-section">
      {(['light', 'dark'] as const).map((scheme) => (
        <div key={scheme} data-testid={`linked-box-${scheme}`} {...(scheme === 'dark' ? { 'data-theme': 'dark' } : undefined)}>
          <Section primary sm>
            <Col><LinkedBoxes at={`${scheme}/page`} /></Col>
            <Card><Col><LinkedBoxes at={`${scheme}/card`} /></Col></Card>
            <Card filled success><Col><LinkedBoxes at={`${scheme}/filled-success`} /></Col></Card>
            <Col style={{ '--seed-accent': '#7c3aed', '--seed-danger': '#0d9488' } as React.CSSProperties}><LinkedBoxes at={`${scheme}/seeded`} /></Col>
            {/* no links, but a page can make them a tab stop */}
            <Col>
              <Card sm href="#linked" data-linked={`${scheme}/tab-stops/default/card`}><Text>Plan</Text></Card>
              <Img tabIndex={0} focusVisible alt="" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" style={{ width: 40, height: 40 }} data-linked={`${scheme}/tab-stops/default/img`} />
              <RadioGroup tabIndex={0} focusVisible aria-label="Plan" data-linked={`${scheme}/tab-stops/default/radio-group`}><Label row><Radio value="a" />Free</Label></RadioGroup>
            </Col>
          </Section>
        </div>
      ))}
    </section>
  );
}

/** Focusable boxes with no wrapper between them and the surface around them, marked `data-direct-ring`. */
function directRings(at: string) {
  const ring = (control: string) => ({ 'data-direct-ring': `${at}/${control}` });
  return [
    ...(['outline', 'filled', 'ghost'] as const).flatMap((variant) => FIELD_APPEARANCES.map((appearance) => (
      <Card key={`${variant}-${appearance}`} href="#direct" sm {...{ [variant]: true }} {...(appearance === 'default' ? {} : { [appearance]: true })} {...ring(`card-${variant}-${appearance}`)}><Text>Plan</Text></Card>
    ))),
    ...(['default', 'accent', 'danger', 'filled-accent', 'filled-warning'] as const).flatMap((look) => {
      const props = Object.fromEntries(look.split('-').filter((prop) => prop !== 'default').map((prop) => [prop, true]));
      return [
        <Row key={`row-${look}`} href="#direct" {...props} {...ring(`row-${look}`)}><Text>Plan</Text></Row>,
        <Col key={`col-${look}`} href="#direct" {...props} {...ring(`col-${look}`)}><Text>Plan</Text></Col>,
        <Stack key={`stack-${look}`} href="#direct" {...props} {...ring(`stack-${look}`)}><Text>Plan</Text></Stack>,
        <Text key={`text-${look}`} href="#direct" {...props} {...ring(`text-${look}`)}>Plan</Text>,
        <Title key={`title-${look}`} href="#direct" {...props} {...ring(`title-${look}`)}>Plan</Title>,
        <SectionTitle key={`section-title-${look}`} href="#direct" {...props} {...ring(`section-title-${look}`)}>Plan</SectionTitle>,
        <PageTitle key={`page-title-${look}`} href="#direct" {...props} {...ring(`page-title-${look}`)}>Plan</PageTitle>,
      ];
    }),
    <Button key="button" {...ring('button')}>Change</Button>,
    <Link key="link" href="#direct" {...ring('link')}>Terms</Link>,
  ];
}

const DIRECT_SURFACES: [string, (content: React.ReactNode) => React.ReactNode][] = [
  ...APPEARANCES.map((appearance): [string, (content: React.ReactNode) => React.ReactNode] => [
    `card-${appearance}`, (content) => <Card filled {...{ [appearance]: true }}>{content}</Card>,
  ]),
  ['seed-violet', (content) => <Card filled accent style={{ '--seed-accent': '#7c3aed' } as React.CSSProperties}>{content}</Card>],
  ['seed-lime', (content) => <Card filled success style={{ '--seed-success': '#a3e635' } as React.CSSProperties}>{content}</Card>],
  ['section-danger', (content) => <Section filled danger>{content}</Section>],
  ['alert-warning', (content) => <Alert filled warning flexWrap>{content}</Alert>],
];

/** Each surface holds the controls itself, then an outline and a filled Card that do. Drawn only when named. */
export function DirectRingFixtures() {
  const named = namedInUrl('DirectRingFixtures');
  return (
    <section data-testid="direct-ring-section">
      {named && SCHEMES.map((scheme) => (
        <div key={scheme} data-testid={`direct-ring-${scheme}`} {...(scheme === 'light' ? undefined : { 'data-theme': 'dark' })}>
          <Section primary sm>
            {DIRECT_SURFACES.map(([id, wrap]) => {
              const at = `${scheme}-${id}`;
              const surface = wrap(
                <>
                  {directRings(at)}
                  <Card>{directRings(`${at}/outline-card`)}</Card>
                  <Card filled danger>{directRings(`${at}/filled-card`)}</Card>
                </>,
              );
              return <React.Fragment key={id}>{scheme === 'raised' ? <Card>{surface}</Card> : surface}</React.Fragment>;
            })}
          </Section>
        </div>
      ))}
    </section>
  );
}

/** Stands in for a router's link, which `as` takes. */
const AppLink = React.forwardRef<HTMLAnchorElement, React.AnchorHTMLAttributes<HTMLAnchorElement>>(
  function AppLink(props, ref) { return <a ref={ref} data-app-link="" {...props} />; },
);

/** Every component that renders a link from its `href`, marked `data-link-ring="<surface>/<component>"`. */
function LinkRings({ at }: { at: string }) {
  const link = (component: string) => ({ href: '#link-ring', 'data-link-ring': `${at}/${component}` });
  return (
    <Row flexWrap>
      <Button {...link('Button')}>Save</Button>
      <IconButton aria-label="Edit" {...link('IconButton')}>+</IconButton>
      <NavLink wFit {...link('NavLink')}>Billing</NavLink>
      <Col role="menu" aria-label="Actions" noGap style={{ width: 160 }}>
        <MenuItem {...link('MenuItem')}>Rename</MenuItem>
      </Col>
      <Badge {...link('Badge')}>New</Badge>
      <Chip {...link('Chip')}>Filter</Chip>
      <Code {...link('Code')}>npm i</Code>
      <Card sm {...link('Card')}><Text>Plan</Text></Card>
      <Row {...link('Row')}><Text>Plan</Text></Row>
      <Col {...link('Col')}><Text>Plan</Text></Col>
      <Stack {...link('Stack')}><Text>Plan</Text></Stack>
      <Text {...link('Text')}>Plan</Text>
      <Title {...link('Title')}>Plan</Title>
      <SectionTitle {...link('SectionTitle')}>Plan</SectionTitle>
      <PageTitle {...link('PageTitle')}>Plan</PageTitle>
      <Title as={AppLink} {...link('Title as a router link')}>Plan</Title>
      <Text>Read the <Text {...link('Text in a Text')}>terms</Text> first.</Text>
      <Breadcrumb>
        <BreadcrumbItem {...link('BreadcrumbItem')}>Docs</BreadcrumbItem>
        <BreadcrumbItem>Page</BreadcrumbItem>
      </Breadcrumb>
      <Link {...link('Link')}>Terms</Link>
    </Row>
  );
}

/** On the page, on a Card and on a filled Card of each appearance. Drawn only when `?sections=` names it. */
export function LinkRingFixtures() {
  if (!namedInUrl('LinkRingFixtures')) return <section data-testid="link-ring-section" />;
  return (
    <section data-testid="link-ring-section">
      {(['light', 'dark'] as const).map((scheme) => (
        <div key={scheme} data-testid={`link-ring-${scheme}`} {...(scheme === 'dark' ? { 'data-theme': 'dark' } : undefined)}>
          <Section primary sm>
            <LinkRings at="page" />
            <Card><LinkRings at="card" /></Card>
            {APPEARANCES.map((appearance) => (
              <Card key={appearance} filled {...{ [appearance]: true }}><LinkRings at={`filled-${appearance}`} /></Card>
            ))}
          </Section>
        </div>
      ))}
    </section>
  );
}
