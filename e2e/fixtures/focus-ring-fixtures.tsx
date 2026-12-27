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
  Input,
  Kbd,
  Label,
  Link,
  Mark,
  MenuItem,
  NavLink,
  Progress,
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
import { namedInUrl } from './sections';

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
      {/* an outline and a ghost Accordion, each item open on a Button: the row draws the ring the
          Button draws (`<surface>/accordion-summary`, marked on the item, whose first stop is its row) */}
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
 *
 * About 23,000 elements, half the whole harness, so the section draws them only when a spec names
 * it in `?sections=`, as InvalidFieldFocusFixtures does: the whole harness, which the phone-width
 * pass (phone-widths.spec.ts) and the page-wide axe scan (accessibility.spec.ts) read, does not pay
 * for them. With them it took about 12s to render in Chromium, and Firefox did not load it in 90s.
 * The rest of the harness draws every control here; the clickable Chip (a span with
 * `role="button"`) is in `icon-sizing-badge-chip`.
 */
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

/**
 * The surfaces of the focus sweep that hold its text fields: the page, a Card, a filled Card of
 * every appearance, two seed colours and a filled Section. On a dark Card (`raised`) each surface
 * sits in a Card of its own, as in RingSurfaces.
 */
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

/**
 * Every text field invalid, in each variant and appearance, each marked
 * `data-invalid-ring="<surface>/<how>/<control>-<variant>-<appearance>"`: by the `invalid` prop
 * (`prop`), and by `:user-invalid` (`user`: required and empty, in a form the spec submits).
 * Next to those, a read-only Select left invalid the same way, outline and filled, marked
 * `data-readonly-invalid="<surface>/user/select-readonly-<variant>-<appearance>"`, which the
 * field-edge sweep (contrast-sweep.spec.ts) reads and the focus sweep does not: a `<select>` has no
 * native read-only, so it is still validated and turns :user-invalid; a read-only Input or Textarea
 * is barred from validation and never does.
 */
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

/**
 * Focus on an invalid field against the surface it is drawn on (focus-ring-contrast.spec.ts):
 * every text field, invalid by the prop and by :user-invalid, in each variant and appearance, on
 * each surface of the focus sweep, on the light page, the dark page and a dark Card. About 6,300
 * fields, so the section draws them only when a spec names it in `?sections=` (as the catalogue
 * draws only with `?catalogue=`): the whole harness, which the page-wide axe scan reads, does not
 * pay for them.
 */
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

/**
 * Text fields and a segment with `--focus-color` set on the element itself (the violet the docs
 * show, #7c3aed), through `style` and through a className, in each variant, each marked `data-custom-focus="<surface>/<control>-<how>-<variant>"`.
 * A Select's className goes to the wrapper around it, so the Select is here with `style` only.
 */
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

/**
 * Invalid text fields with `--focus-color` set on the field itself (the same violet), in each
 * variant, each marked `data-custom-focus-invalid="<surface>/<how>/<control>-<set>-<variant>"`:
 * invalid by the `invalid` prop (`prop`), and by `:user-invalid` (`user`: required and empty, in a
 * form the spec submits); the color set through `style`, and through a className (`class`) where
 * the className reaches the field. An invalid Input (by the prop: it renders its error icon in a
 * wrapper) and a Select give their className to the wrapper around the field, so those are here
 * with `style` only; a Textarea, and an Input that is only :user-invalid, take both.
 */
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

/**
 * A `--focus-color` set on a control (focus-ring-contrast.spec.ts): on the page and on a filled
 * accent Card, in the light and the dark scheme. Valid controls (CustomFocusControls), and invalid
 * text fields (CustomFocusInvalidFields).
 */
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

/**
 * Every valid text field, toggle and segment in each variant and appearance, each marked
 * `data-valid-ring="<surface>/<control>-<variant>-<appearance>"` (focus-ring-contrast.spec.ts, focus
 * on a valid field): an outline field already draws a 3:1 line at rest, so its focus has to change
 * its look by 3:1 too, not only turn the line blue. The surfaces are the page, a Card and a Col in
 * a Card (one wrapper deeper), on the light page, the dark page and a dark Card.
 */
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

/**
 * One of each component whose theme gives it a transition, focusable where it can be, marked
 * `data-focus-transition="<scheme>/<kind>"` (focus-transition.spec.ts): the focus ring shows at
 * once, while the colors still fade.
 */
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
