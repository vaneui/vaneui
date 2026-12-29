import React from 'react';
import {
  Badge,
  Blockquote,
  Button,
  Caption,
  Card,
  Checkbox,
  Col,
  Field,
  Input,
  Label,
  Link,
  List,
  ListItem,
  MenuItem,
  MenuLabel,
  NavLink,
  PageTitle,
  Progress,
  Row,
  Section,
  SectionTitle,
  Spinner,
  Switch,
  Table,
  Tbody,
  Td,
  Text,
  ThemeProvider,
  Title,
  Tr,
} from '../../src';
import { namedInUrl } from './sections';

const APPEARANCES = ['primary', 'accent', 'secondary', 'tertiary', 'success', 'danger', 'warning', 'info'] as const;
const SCHEMES = ['light', 'dark'] as const;

type Look = Record<string, boolean>;

/** The typography that paints its fill when it is given `filled`, by name. */
const PAINTED: Record<string, (look: Look, label: string) => React.ReactNode> = {
  text: (look, label) => <Text {...look}>{label}</Text>,
  title: (look, label) => <Title {...look}>{label}</Title>,
  sectionTitle: (look, label) => <SectionTitle {...look}>{label}</SectionTitle>,
  pageTitle: (look, label) => <PageTitle {...look}>{label}</PageTitle>,
  blockquote: (look, label) => <Blockquote {...look}>{label}</Blockquote>,
};

/** The text parts that keep no surface (a Label never fills, a List and a ListItem are transparent,
 *  a MenuLabel heads a group) and still have to read on what they sit on when given `filled`. */
const READABLE: Record<string, (look: Look, label: string) => React.ReactNode> = {
  label: (look, label) => <Label {...look}>{label}</Label>,
  list: (look, label) => <List {...look}><ListItem>{label}</ListItem></List>,
  listItem: (look, label) => <List><ListItem {...look}>{label}</ListItem></List>,
  menuLabel: (look, label) => <Col role="menu" aria-label={label} noGap><MenuLabel {...look}>{label}</MenuLabel></Col>,
};

/** Every component of both sets in every appearance, `filled`, marked
 *  `data-filled-type="<where>/<component>-<appearance>"`. */
function FilledSet({ where }: { where: string }) {
  return (
    <Col>
      {APPEARANCES.flatMap(appearance => [
        ...Object.entries(PAINTED).map(([name, draw]) => (
          <div key={`${name}-${appearance}`} data-filled-type={`${where}/${name}-${appearance}`} data-filled-kind="painted">
            {draw({ [appearance]: true, filled: true }, `Filled ${appearance} ${name}`)}
          </div>
        )),
        ...Object.entries(READABLE).map(([name, draw]) => (
          <div key={`${name}-${appearance}`} data-filled-type={`${where}/${name}-${appearance}`} data-filled-kind="readable">
            {draw({ [appearance]: true, filled: true }, `Filled ${appearance} ${name}`)}
          </div>
        )),
      ])}
    </Col>
  );
}

/**
 * Filled typography, `filled-typography.spec.ts`. In the light and the dark scheme:
 * - `filled-type-surface-<scheme>-page` (a primary Section) and `-card` (a Card on it), each holding
 *   every typography component given an appearance and `filled` (`data-filled-type`);
 * - `filled-type-ref-<scheme>-<appearance>`: a filled Card of each appearance, the fill those
 *   components paint;
 * - `filled-type-inherit-<scheme>-<appearance>`: the same filled Card holding plain typography, straight in it
 *   and one `Col` deeper (`data-inherit="<component>-<depth>"`), which takes the Card's colors and
 *   paints nothing of its own.
 */
export function FilledTypographyFixtures() {
  if (!namedInUrl('FilledTypographyFixtures')) return <section data-testid="filled-typography-section" />;
  return (
    <section data-testid="filled-typography-section">
      {SCHEMES.map(scheme => (
        <div key={scheme} {...(scheme === 'dark' ? { 'data-theme': 'dark' } : undefined)}>
          <Section primary sm data-testid={`filled-type-surface-${scheme}-page`}>
            <FilledSet where={`${scheme}-page`} />
            <Card data-testid={`filled-type-surface-${scheme}-card`}>
              <FilledSet where={`${scheme}-card`} />
            </Card>
            <Col>
              {APPEARANCES.map(appearance => (
                <Card key={appearance} {...{ [appearance]: true }} filled data-testid={`filled-type-ref-${scheme}-${appearance}`}>
                  <Text>Filled {appearance} Card</Text>
                </Card>
              ))}
              {APPEARANCES.map(appearance => (
                <Card key={appearance} {...{ [appearance]: true }} filled data-testid={`filled-type-inherit-${scheme}-${appearance}`}>
                  {Object.entries(PAINTED).map(([name, draw]) => (
                    <div key={name} data-inherit={`${name}-0`}>{draw({}, `Plain ${name} in a filled ${appearance} Card`)}</div>
                  ))}
                  <Col>
                    {Object.entries(PAINTED).map(([name, draw]) => (
                      <div key={name} data-inherit={`${name}-1`}>{draw({}, `Plain ${name} one Col deeper`)}</div>
                    ))}
                  </Col>
                </Card>
              ))}
            </Col>
          </Section>
        </div>
      ))}
    </section>
  );
}

// ── Filled parts that paint no surface of their own ─────────────────────────────────────────────

/** The variants a part is drawn in. */
const VARIANTS = ['outline', 'ghost', 'filled'] as const;
/** The surfaces of a scheme: its page, a Card on it, and a filled Card of each appearance. */
export const PART_SURFACES = ['page', 'card', ...APPEARANCES.map(a => `fill-${a}`)] as const;

/** A part in every look it may be given on a surface, each marked
 *  `data-filled-part="<scheme>-<surface>/<kind>-<variant>-<appearance>[-col]"` and
 *  `data-part-kind` (the element read: a `<caption>`, a Spinner, a Label, a List, a ListItem, a
 *  MenuLabel, or a Button whose loading Spinner is read). `_` stands for no variant or no
 *  appearance, `-col` for the same part one `Col` deeper. Next to them, straight on the surface, a
 *  plain Text of each appearance and one with none, marked
 *  `data-part-text="<scheme>-<surface>/<appearance>"`: the Text a filled Caption or Spinner of that
 *  appearance reads like there. */
function PartSet({ where }: { where: string }) {
  const mark = (kind: string, name: string) => ({ 'data-filled-part': `${where}/${kind}-${name}`, 'data-part-kind': kind });
  const looks = [
    { name: '_-_', look: {} as Look },
    { name: 'filled-_', look: { filled: true } as Look },
    ...VARIANTS.flatMap(variant => APPEARANCES.map(appearance => ({ name: `${variant}-${appearance}`, look: { [variant]: true, [appearance]: true } as Look }))),
  ];
  const filledLooks = looks.filter(l => l.name.startsWith('filled-'));
  const caption = (look: Look, attrs: Record<string, string>, label: string) => (
    <Table wFit>
      <Caption {...look} {...attrs}>{label}</Caption>
      <Tbody><Tr><Td>Halcyon</Td><Td>$120</Td></Tr></Tbody>
    </Table>
  );
  return (
    <Col>
      {/* the plain Text of each appearance (and of none) a filled Caption or Spinner reads like here */}
      <Row flexWrap>
        <Text data-part-text={`${where}/_`}>Plain text</Text>
        {APPEARANCES.map(appearance => (
          <Text key={appearance} {...{ [appearance]: true }} data-part-text={`${where}/${appearance}`}>{appearance} text</Text>
        ))}
      </Row>
      <Row flexWrap itemsStart>
        {looks.map(({ name, look }) => <React.Fragment key={name}>{caption(look, mark('caption', name), `Q3 revenue ${name}`)}</React.Fragment>)}
      </Row>
      <Row flexWrap>
        {looks.map(({ name, look }) => <Spinner key={name} {...look} aria-label={`Loading ${name}`} {...mark('spinner', name)} />)}
      </Row>
      {/* the same filled parts one Col deeper */}
      <Row flexWrap itemsStart>
        {filledLooks.map(({ name, look }) => (
          <Col key={name} wFit>
            {caption(look, mark('caption', `${name}-col`), `Q3 revenue ${name}`)}
            <Col><Spinner {...look} aria-label={`Loading ${name} in a Col`} {...mark('spinner', `${name}-col`)} /></Col>
          </Col>
        ))}
      </Row>
      {/* the parts a filled Label already reads like */}
      <Row flexWrap itemsStart>
        {filledLooks.map(({ name, look }) => (
          <React.Fragment key={name}>
            <Label {...look} {...mark('label', name)}>Workspace {name}</Label>
            <List {...look} {...mark('list', name)}><ListItem>Unpaid {name}</ListItem></List>
            <List><ListItem {...look} {...mark('listItem', name)}>Overdue {name}</ListItem></List>
            <Col role="menu" aria-label={`Menu ${name}`} noGap wFit><MenuLabel {...look} {...mark('menuLabel', name)}>Group {name}</MenuLabel></Col>
          </React.Fragment>
        ))}
      </Row>
      {/* a loading Button: its Spinner on the Button's own surface, by default and with every
          Spinner made filled by a provider */}
      <Row flexWrap>
        {VARIANTS.flatMap(variant => [{ name: `${variant}-_`, look: { [variant]: true } as Look }, ...APPEARANCES.map(appearance => ({ name: `${variant}-${appearance}`, look: { [variant]: true, [appearance]: true } as Look }))])
          .map(({ name, look }) => <Button key={name} {...look} loading {...mark('button', name)}>Save</Button>)}
      </Row>
      <ThemeProvider themeDefaults={{ spinner: { filled: true } }}>
        <Row flexWrap>
          {[{ name: 'filled-_', look: { filled: true } as Look }, ...APPEARANCES.map(appearance => ({ name: `filled-${appearance}`, look: { filled: true, [appearance]: true } as Look }))]
            .map(({ name, look }) => <Button key={name} {...look} loading {...mark('button', `${name}-provider`)}>Save</Button>)}
        </Row>
      </ThemeProvider>
    </Col>
  );
}

/**
 * Parts that paint no surface of their own given `filled` (filled-typography.spec.ts, "filled
 * parts"): a Table's Caption, a Spinner, and the Label, List, ListItem and MenuLabel they should
 * read like, in every appearance and variant, with a loading Button of each look and a plain Text
 * of each appearance (the color a filled Caption or Spinner should take there). In the light
 * and the dark scheme, on the page (`filled-part-<scheme>-page`, a primary Section), a Card on it
 * (`-card`) and a filled Card of each appearance (`-fill-<appearance>`).
 */
export function FilledPartFixtures() {
  if (!namedInUrl('FilledPartFixtures')) return <section data-testid="filled-part-section" />;
  return (
    <section data-testid="filled-part-section">
      {SCHEMES.map(scheme => (
        <div key={scheme} {...(scheme === 'dark' ? { 'data-theme': 'dark' } : undefined)}>
          <Section primary sm data-testid={`filled-part-${scheme}-page`}>
            <PartSet where={`${scheme}-page`} />
            <Card data-testid={`filled-part-${scheme}-card`}>
              <PartSet where={`${scheme}-card`} />
            </Card>
            {APPEARANCES.map(appearance => (
              <Card key={appearance} {...{ [appearance]: true }} filled data-testid={`filled-part-${scheme}-fill-${appearance}`}>
                <PartSet where={`${scheme}-fill-${appearance}`} />
              </Card>
            ))}
          </Section>
        </div>
      ))}
    </section>
  );
}

// ── Filled parts in nested fills ────────────────────────────────────────────────────────────────

/** The parts that paint no surface of their own given `filled` (a List that keeps its `transparent`
 *  default), by kind, each drawn in a look with `mark` on the element that is read: the `<label>`,
 *  the `<ul>`, the MenuLabel, the Spinner and the `<caption>`. */
const NO_SURFACE_PARTS: Record<string, (look: Look, mark: Record<string, string>, label: string) => React.ReactNode> = {
  label: (look, mark, label) => <Label {...look} {...mark}>{label}</Label>,
  list: (look, mark, label) => <List {...look} {...mark}><ListItem>{label}</ListItem></List>,
  menuLabel: (look, mark, label) => <Col role="menu" aria-label={label} noGap wFit><MenuLabel {...look} {...mark}>{label}</MenuLabel></Col>,
  spinner: (look, mark, label) => <Spinner {...look} aria-label={label} {...mark} />,
  caption: (look, mark, label) => <Table wFit><Caption {...look} {...mark}>{label}</Caption></Table>,
};

/** The nesting levels of a chain of fills, from the outside in. */
export const NESTED_LEVELS = ['fill', 'fill-card', 'refill', 'refill-card', 'deep'] as const;

/** Every part of NO_SURFACE_PARTS in every appearance, filled and outline side by side, marked
 *  `data-nested-part="<scheme>-<surface>/<kind>-<variant>-<appearance>[-col]"` and
 *  `data-part-kind`: straight on the surface (`where`) and, with `-col`, one Col deeper. The
 *  surface holds them in a wrapping row, so `children` (the next surface of the chain) follow. */
function NestedPartSet({ where, col }: { where: string; col?: boolean }) {
  return (
    <>
      {APPEARANCES.flatMap(appearance => Object.entries(NO_SURFACE_PARTS).flatMap(([kind, draw]) => (['filled', 'outline'] as const).map(variant => (
        <React.Fragment key={`${kind}-${variant}-${appearance}`}>
          {draw(
            { [variant]: true, [appearance]: true },
            { 'data-nested-part': `${where}/${kind}-${variant}-${appearance}${col ? '-col' : ''}`, 'data-part-kind': kind },
            `${variant} ${appearance} ${kind}`,
          )}
        </React.Fragment>
      ))))}
    </>
  );
}

/** A surface of a chain: the parts straight on it and one Col deeper, then the next surface. */
function NestedSurface({ where, children }: { where: string; children?: React.ReactNode }) {
  return (
    <>
      <NestedPartSet where={where} />
      <Col wFull><Row flexWrap itemsStart><NestedPartSet where={where} col /></Row></Col>
      {children}
    </>
  );
}

/**
 * Filled parts in nested fills (filled-typography.spec.ts, "filled parts in nested fills"). A
 * filled Label, List, MenuLabel, Spinner or Caption paints no surface of its own, so it must have
 * the color an outline one of the same appearance has in the same place; each sits beside that
 * outline twin. In the light and the dark scheme, on the page (`<scheme>-page`, a primary
 * Section), a Card on it (`<scheme>-card`) and, for each appearance A[i] of a chain (`<scheme>-<A[i]>`),
 * at each level the catalogue reads (NESTED_LEVELS):
 * - `fill`: straight in a filled Card of A[i];
 * - `fill-card`: in an outline Card in that fill;
 * - `refill`: in a filled Card of A[i+1] in that outline Card;
 * - `refill-card`: in an outline Card in that fill;
 * - `deep`: in a filled Card of A[i+2] in that outline Card, the third fill (the known limit of
 *   KNOWN_DEEP_FILL in catalogue.spec.ts).
 * The three fills of a chain differ, so a color taken from an outer fill would show, and across
 * the chains every level holds a fill of every appearance. Each surface element is marked
 * `data-testid="nested-part-<scheme>-<surface>"`. Drawn only when `?sections=` names it.
 */
export function NestedFilledPartFixtures() {
  if (!namedInUrl('NestedFilledPartFixtures')) return <section data-testid="nested-filled-part-section" />;
  const surface = (scheme: string, name: string) => ({ 'data-testid': `nested-part-${scheme}-${name}` });
  return (
    <section data-testid="nested-filled-part-section">
      {SCHEMES.map(scheme => (
        <div key={scheme} {...(scheme === 'dark' ? { 'data-theme': 'dark' } : undefined)}>
          <Section primary sm row flexWrap itemsStart {...surface(scheme, 'page')}>
            <NestedSurface where={`${scheme}-page`}>
              <Card wFull row flexWrap itemsStart {...surface(scheme, 'card')}>
                <NestedSurface where={`${scheme}-card`} />
              </Card>
              {APPEARANCES.map((appearance, i) => {
                const fill = (n: number) => ({ [APPEARANCES[(i + n) % APPEARANCES.length]]: true, filled: true });
                const at = (level: typeof NESTED_LEVELS[number]) => `${scheme}-${appearance}.${level}`;
                return (
                  <Card key={appearance} wFull row flexWrap itemsStart {...fill(0)} {...surface(scheme, `${appearance}.fill`)}>
                    <NestedSurface where={at('fill')}>
                      <Card wFull row flexWrap itemsStart {...surface(scheme, `${appearance}.fill-card`)}>
                        <NestedSurface where={at('fill-card')}>
                          <Card wFull row flexWrap itemsStart {...fill(1)} {...surface(scheme, `${appearance}.refill`)}>
                            <NestedSurface where={at('refill')}>
                              <Card wFull row flexWrap itemsStart {...surface(scheme, `${appearance}.refill-card`)}>
                                <NestedSurface where={at('refill-card')}>
                                  <Card wFull row flexWrap itemsStart {...fill(2)} {...surface(scheme, `${appearance}.deep`)}>
                                    <NestedSurface where={at('deep')} />
                                  </Card>
                                </NestedSurface>
                              </Card>
                            </NestedSurface>
                          </Card>
                        </NestedSurface>
                      </Card>
                    </NestedSurface>
                  </Card>
                );
              })}
            </NestedSurface>
          </Section>
        </div>
      ))}
    </section>
  );
}

// ── A List that paints a surface of its own ─────────────────────────────────────────────────────

/** A check mark for a list item's `icon`: drawn in the item's text color (`currentColor`). */
const CheckIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="20 6 9 17 4 12" />
  </svg>
);

/** The Lists that paint a background of their own, by name. A List is transparent by default
 *  (listDefaults); clearing that paints its appearance's background behind the whole list: the fill
 *  of a filled List (`<List danger filled transparent={false}>`, as listDefaults documents it), the
 *  tint of an outline one. Cleared on the List (`prop-<variant>-<appearance>`; `_`: no appearance,
 *  so it inherits) or by a provider default `list: { transparent: false }`
 *  (`provider-filled-<appearance>`). */
const PAINTED_LISTS: { name: string; look: Look; provider?: boolean }[] = [
  { name: 'prop-filled-_', look: { filled: true, transparent: false } },
  ...APPEARANCES.map(appearance => ({ name: `prop-filled-${appearance}`, look: { [appearance]: true, filled: true, transparent: false } as Look })),
  ...APPEARANCES.map(appearance => ({ name: `provider-filled-${appearance}`, look: { [appearance]: true, filled: true } as Look, provider: true })),
  ...APPEARANCES.map(appearance => ({ name: `prop-outline-${appearance}`, look: { [appearance]: true, transparent: false } as Look })),
];

/** Every painted List on a surface, marked `data-painted-list="<scheme>-<surface>/<name>[-col]"`:
 *  straight in a Row on the surface with bullets, and one Col deeper with numbers (`-col`). Each holds
 *  a plain item, an item with an icon (which takes the place of its marker) and an item whose text
 *  sits in a Text, one wrapper deeper. */
function PaintedListSet({ where }: { where: string }) {
  const draw = ({ name, look, provider }: typeof PAINTED_LISTS[number], col: boolean) => {
    const list = (
      <List {...look} {...(col ? { listDecimal: true } : undefined)} data-painted-list={`${where}/${name}${col ? '-col' : ''}`}>
        <ListItem>Unpaid invoice for Halcyon Labs</ListItem>
        <ListItem icon={<CheckIcon />}>Two seats left on the team plan</ListItem>
        <ListItem><Text>Renews on 12 March</Text></ListItem>
      </List>
    );
    return provider ? <ThemeProvider themeDefaults={{ list: { transparent: false } }}>{list}</ThemeProvider> : list;
  };
  return (
    <Col>
      <Row flexWrap itemsStart>
        {PAINTED_LISTS.map(entry => <React.Fragment key={entry.name}>{draw(entry, false)}</React.Fragment>)}
      </Row>
      <Row flexWrap itemsStart>
        {PAINTED_LISTS.map(entry => <Col key={entry.name} wFit>{draw(entry, true)}</Col>)}
      </Row>
    </Col>
  );
}

/**
 * Lists that paint a background of their own (filled-typography.spec.ts, "a List that paints its
 * own background"): filled and outline, in every appearance, by `transparent={false}` and by a
 * provider default. In the light and the dark scheme, on the page (`painted-list-<scheme>-page`, a
 * primary Section), a Card on it (`-card`) and a filled Card of each appearance (`-fill-<appearance>`,
 * also the fill a filled List of that appearance should paint).
 */
export function FilledListFixtures() {
  if (!namedInUrl('FilledListFixtures')) return <section data-testid="filled-list-section" />;
  return (
    <section data-testid="filled-list-section">
      {SCHEMES.map(scheme => (
        <div key={scheme} {...(scheme === 'dark' ? { 'data-theme': 'dark' } : undefined)}>
          <Section primary sm data-testid={`painted-list-${scheme}-page`}>
            <PaintedListSet where={`${scheme}-page`} />
            <Card data-testid={`painted-list-${scheme}-card`}>
              <PaintedListSet where={`${scheme}-card`} />
            </Card>
            {APPEARANCES.map(appearance => (
              <Card key={appearance} {...{ [appearance]: true }} filled data-testid={`painted-list-${scheme}-fill-${appearance}`}>
                <PaintedListSet where={`${scheme}-fill-${appearance}`} />
              </Card>
            ))}
          </Section>
        </div>
      ))}
    </section>
  );
}

// ── A Link in a filled part that paints nothing ─────────────────────────────────────────────────

/** The surfaces a Link in a part is read on: the page, a Card on it, and two filled Cards, one
 *  under light text (accent) and one under dark text (the amber warning fill). */
export const LINK_SURFACES = ['page', 'card', 'fill-accent', 'fill-warning'] as const;
/** The appearances the parts are drawn in (`_`: none). */
export const LINK_APPEARANCES = ['_', 'accent', 'danger', 'warning'] as const;

/** The parts that paint no surface of their own given `filled` and hold a sentence a Link sits in,
 *  by kind: `mark` goes on the part, `link` is the Link (or the span around it, `-span`). */
const LINK_PARTS: Record<string, (look: Look, mark: Record<string, string>, link: React.ReactNode) => React.ReactNode> = {
  label: (look, mark, link) => <Label {...look} {...mark}>Accept the {link}</Label>,
  list: (look, mark, link) => <List {...look} {...mark}><ListItem>Read the {link}</ListItem></List>,
  menuLabel: (look, mark, link) => <Col role="menu" aria-label="Billing" noGap wFit><MenuLabel {...look} {...mark}>Billing, {link}</MenuLabel></Col>,
  caption: (look, mark, link) => (
    <Table wFit>
      <Caption {...look} {...mark}>Q3 revenue, {link}</Caption>
      <Tbody><Tr><Td>Halcyon</Td><Td>$120</Td></Tr></Tbody>
    </Table>
  ),
};

/** Every part of LINK_PARTS in every appearance of LINK_APPEARANCES, filled and outline side by
 *  side, each holding a plain Link marked `data-part-link="<scheme>-<surface>/<kind>-<variant>-<appearance>"`,
 *  and the same with the Link one span deeper (`-span`). */
function PartLinkSet({ where }: { where: string }) {
  return (
    <Row flexWrap itemsStart>
      {LINK_APPEARANCES.flatMap(appearance => Object.entries(LINK_PARTS).flatMap(([kind, draw]) => (['filled', 'outline'] as const).flatMap(variant => ['', '-span'].map(depth => {
        const id = `${where}/${kind}-${variant}-${appearance}${depth}`;
        const look: Look = appearance === '_' ? { [variant]: true } : { [variant]: true, [appearance]: true };
        const link = <Link href={`#${id}`} data-part-link={id}>terms</Link>;
        return (
          <React.Fragment key={id}>
            {draw(look, { 'data-link-part': id }, depth ? <span>the {link}</span> : link)}
          </React.Fragment>
        );
      }))))}
    </Row>
  );
}

/**
 * A plain Link inside a filled Label, List, MenuLabel or Caption (filled-typography.spec.ts, "a
 * Link in a filled part"). These parts paint nothing, so a Link in a filled one has the color it
 * has in an outline one of the same appearance beside it. In the light and the dark scheme, on
 * the page (`part-link-<scheme>-page`, a primary Section), a Card on it (`-card`), and a filled
 * accent and warning Card (`-fill-accent`, `-fill-warning`). Drawn only when `?sections=` names it.
 */
export function FilledPartLinkFixtures() {
  if (!namedInUrl('FilledPartLinkFixtures')) return <section data-testid="filled-part-link-section" />;
  return (
    <section data-testid="filled-part-link-section">
      {SCHEMES.map(scheme => (
        <div key={scheme} {...(scheme === 'dark' ? { 'data-theme': 'dark' } : undefined)}>
          <Section primary sm data-testid={`part-link-${scheme}-page`}>
            <PartLinkSet where={`${scheme}-page`} />
            <Card data-testid={`part-link-${scheme}-card`}>
              <PartLinkSet where={`${scheme}-card`} />
            </Card>
            <Card accent filled data-testid={`part-link-${scheme}-fill-accent`}>
              <PartLinkSet where={`${scheme}-fill-accent`} />
            </Card>
            <Card warning filled data-testid={`part-link-${scheme}-fill-warning`}>
              <PartLinkSet where={`${scheme}-fill-warning`} />
            </Card>
          </Section>
        </div>
      ))}
    </section>
  );
}

// ── Parts drawn beside the fill they belong to ──────────────────────────────────────────────────

/** The appearances of the parts beside a fill (`_`: none). */
export const BESIDE_APPEARANCES = ['_', ...APPEARANCES] as const;
/** The surfaces of a scheme: its page, a Card on it, and a filled Card of each appearance. */
export const BESIDE_SURFACES = ['page', 'card', ...APPEARANCES.map(a => `fill-${a}`)] as const;

/** On one surface, for each appearance:
 *  - a filled ListItem first in a List with bullets and in one with numbers, marked
 *    `data-beside-marker="<scheme>-<surface>/<appearance>-<disc|decimal>"`: the item paints its
 *    fill, and its marker is drawn outside it, in the List's indent;
 *  - a Field that renders a filled control and one that renders an outline control, with a
 *    description and an error, marked `data-beside-field="<scheme>-<surface>/<filled|outline>-<appearance>"`:
 *    the messages are drawn outside the control;
 *  - a Label around a filled Input and one around an outline Input, marked
 *    `data-beside-label="<scheme>-<surface>/<filled|outline>-<appearance>"`: its text is drawn
 *    outside the control. */
function BesideSet({ where }: { where: string }) {
  const lookOf = (appearance: string, variant: string): Look => appearance === '_' ? { [variant]: true } : { [variant]: true, [appearance]: true };
  return (
    <Col>
      <Row flexWrap itemsStart>
        {BESIDE_APPEARANCES.flatMap(appearance => (['disc', 'decimal'] as const).map(type => (
          <List key={`${appearance}-${type}`} {...(type === 'decimal' ? { listDecimal: true } : undefined)}>
            <ListItem {...lookOf(appearance, 'filled')} data-beside-marker={`${where}/${appearance}-${type}`}>Overdue invoice</ListItem>
            <ListItem>Paid invoice</ListItem>
          </List>
        )))}
      </Row>
      <Row flexWrap itemsStart>
        {BESIDE_APPEARANCES.flatMap(appearance => (['filled', 'outline'] as const).map(variant => (
          <Col key={`${appearance}-${variant}`} wFit data-beside-field={`${where}/${variant}-${appearance}`}>
            <Field type="email" {...lookOf(appearance, variant)} label="Email" description="We never share it" error="Enter an address" />
          </Col>
        )))}
      </Row>
      <Row flexWrap itemsStart>
        {BESIDE_APPEARANCES.flatMap(appearance => (['filled', 'outline'] as const).map(variant => (
          <Label key={`${appearance}-${variant}`} data-beside-label={`${where}/${variant}-${appearance}`}>
            Workspace name
            <Input {...lookOf(appearance, variant)} defaultValue="Halcyon" />
          </Label>
        )))}
      </Row>
    </Col>
  );
}

/**
 * Parts that belong to a filled component in its markup and are drawn outside the box it fills
 * (filled-typography.spec.ts, "drawn beside a fill"): the marker of a filled ListItem, the messages
 * of a Field around a filled control, and the text of a Label around one. In the light and the
 * dark scheme, on the page (`beside-<scheme>-page`, a primary Section), a Card on it (`-card`) and a
 * filled Card of each appearance (`-fill-<appearance>`). Drawn only when `?sections=` names it.
 */
export function BesideFillFixtures() {
  if (!namedInUrl('BesideFillFixtures')) return <section data-testid="beside-fill-section" />;
  return (
    <section data-testid="beside-fill-section">
      {SCHEMES.map(scheme => (
        <div key={scheme} {...(scheme === 'dark' ? { 'data-theme': 'dark' } : undefined)}>
          <Section primary sm data-testid={`beside-${scheme}-page`}>
            <BesideSet where={`${scheme}-page`} />
            <Card data-testid={`beside-${scheme}-card`}>
              <BesideSet where={`${scheme}-card`} />
            </Card>
            {APPEARANCES.map(appearance => (
              <Card key={appearance} {...{ [appearance]: true }} filled data-testid={`beside-${scheme}-fill-${appearance}`}>
                <BesideSet where={`${scheme}-fill-${appearance}`} />
              </Card>
            ))}
          </Section>
        </div>
      ))}
    </section>
  );
}

// ── What sits in a filled part that paints nothing ──────────────────────────────────────────────

/** The surfaces the content of a part is read on: the page, a Card on it, and three filled Cards:
 *  one under light text (accent), the amber warning fill under dark text, and the ink one (primary:
 *  near-black under white text in the light scheme, near-white under dark text in the dark one). */
export const CONTENT_SURFACES = ['page', 'card', 'fill-accent', 'fill-warning', 'fill-primary'] as const;
/** The appearances the parts are drawn in (`_`: none). */
export const CONTENT_APPEARANCES = ['_', 'accent', 'danger', 'warning'] as const;

/** What a part holds, each child marked `data-in-part="<id>#<child>"`: a Text with no appearance
 *  and one with its own, a plain Link and one with its own appearance, a ghost Button with the
 *  default appearance and a danger one, an unchecked and a checked Checkbox, a Switch, a dot-only
 *  Badge (outline success, and the filled warning one, which draws an edge off a fill too) and a
 *  Progress. */
export const PART_CONTENT = ['text', 'text-danger', 'link', 'link-accent', 'button', 'button-danger', 'checkbox', 'checkbox-checked', 'switch', 'dot', 'dot-warning', 'progress'] as const;
/** What a NavLink or MenuItem holds: the passive children of PART_CONTENT, which sit in a link or
 *  a button. */
export const ITEM_CONTENT = ['text', 'text-danger', 'dot', 'dot-warning'] as const;

function PartContent({ id, only }: { id: string; only?: readonly string[] }) {
  const mark = (child: string) => ({ 'data-in-part': `${id}#${child}` });
  const all: Record<string, React.ReactNode> = {
    text: <Text as="span" {...mark('text')}>Due today</Text>,
    'text-danger': <Text as="span" danger {...mark('text-danger')}>Overdue</Text>,
    link: <Link href={`#${id}-link`} {...mark('link')}>terms</Link>,
    'link-accent': <Link href={`#${id}-link-accent`} accent {...mark('link-accent')}>policy</Link>,
    button: <Button ghost type="button" {...mark('button')}>Edit</Button>,
    'button-danger': <Button ghost danger type="button" {...mark('button-danger')}>Remove</Button>,
    checkbox: <Checkbox aria-label="Include" {...mark('checkbox')} />,
    'checkbox-checked': <Checkbox aria-label="Included" defaultChecked {...mark('checkbox-checked')} />,
    switch: <Switch aria-label="Notify" {...mark('switch')} />,
    dot: <Badge dot success aria-label="Online" {...mark('dot')} />,
    'dot-warning': <Badge dot warning filled aria-label="Away" {...mark('dot-warning')} />,
    progress: <Progress value={60} aria-label="Uploaded" {...mark('progress')} />,
  };
  return <>{(only ?? PART_CONTENT).map(child => <React.Fragment key={child}>{all[child]}</React.Fragment>)}</>;
}

/** The parts that paint no surface of their own given `filled`, by kind, each holding `content`:
 *  a Label, a List that keeps its `transparent` default, a MenuLabel, a Table's Caption, and a
 *  ListItem with no appearance of its own (it inherits none, so it paints nothing). A Label, List
 *  or ListItem with no appearance renders no `data-variant` at all: those looks are controls. */
const CONTENT_PARTS: Record<string, (look: Look, content: React.ReactNode) => React.ReactNode> = {
  label: (look, content) => <Label {...look}>{content}</Label>,
  list: (look, content) => <List {...look}><ListItem>{content}</ListItem></List>,
  menuLabel: (look, content) => <Col role="menu" aria-label="Billing" noGap wFit><MenuLabel {...look}>{content}</MenuLabel></Col>,
  caption: (look, content) => (
    <Table wFit>
      <Caption {...look}>{content}</Caption>
      <Tbody><Tr><Td>Halcyon</Td><Td>$120</Td></Tr></Tbody>
    </Table>
  ),
  listItem: (look, content) => <List><ListItem {...look}>{content}</ListItem></List>,
};

/** A NavLink and a MenuItem at rest (not current, selected or open): a filled one paints no surface
 *  there either. */
const CONTENT_ITEMS: Record<string, (look: Look, id: string, content: React.ReactNode) => React.ReactNode> = {
  navLink: (look, id, content) => <Col noGap wFit><NavLink {...look} href={`#${id}`}>Inbox {content}</NavLink></Col>,
  menuItem: (look, id, content) => <Col role="menu" aria-label="Actions" noGap wFit><MenuItem {...look} href={`#${id}`}>Archive {content}</MenuItem></Col>,
};

/** On one surface: PART_CONTENT straight on it, in no part (`data-in-part="<scheme>-<surface>/beside#<child>"`);
 *  every part of CONTENT_PARTS in every appearance of CONTENT_APPEARANCES (the ListItem in none),
 *  filled and outline side by side, each holding PART_CONTENT straight in it and, in a copy, one
 *  `<span>` deeper (`-span`); and a NavLink and a MenuItem of each look holding ITEM_CONTENT. A
 *  child in a part is marked `data-in-part="<scheme>-<surface>/<kind>-<variant>-<appearance>[-span]#<child>"`. */
function PartContentSet({ where }: { where: string }) {
  const lookOf = (variant: string, appearance: string): Look => appearance === '_' ? { [variant]: true } : { [variant]: true, [appearance]: true };
  return (
    <Col>
      {/* the same content straight on the surface, in no part */}
      <Row flexWrap><PartContent id={`${where}/beside`} /></Row>
      <Row flexWrap itemsStart>
        {Object.entries(CONTENT_PARTS).flatMap(([kind, draw]) => (kind === 'listItem' ? ['_'] : CONTENT_APPEARANCES).flatMap(appearance => (['filled', 'outline'] as const).flatMap(variant => ['', '-span'].map(depth => {
          const id = `${where}/${kind}-${variant}-${appearance}${depth}`;
          const content = <PartContent id={id} />;
          return <React.Fragment key={id}>{draw(lookOf(variant, appearance), depth ? <span>{content}</span> : content)}</React.Fragment>;
        }))))}
      </Row>
      <Row flexWrap itemsStart>
        {Object.entries(CONTENT_ITEMS).flatMap(([kind, draw]) => CONTENT_APPEARANCES.flatMap(appearance => (['filled', 'outline'] as const).map(variant => {
          const id = `${where}/${kind}-${variant}-${appearance}`;
          return <React.Fragment key={id}>{draw(lookOf(variant, appearance), id, <PartContent id={id} only={ITEM_CONTENT} />)}</React.Fragment>;
        })))}
      </Row>
    </Col>
  );
}

/**
 * What sits in a filled part that paints no surface of its own (filled-typography.spec.ts, "what
 * sits in a filled part"): a Label, a List that keeps its `transparent` default, a MenuLabel, a
 * Table's Caption and a ListItem with no appearance, and a NavLink and a MenuItem at rest. Such a
 * part paints nothing, so what sits in a filled one must look as it does in the outline one of the
 * same appearance beside it. In the light and the dark scheme, on the page (`in-part-<scheme>-page`,
 * a primary Section), a Card on it (`-card`), and a filled accent, warning and primary Card
 * (`-fill-<appearance>`). Next to them (`in-part-<scheme>-painted`, on the page) a ListItem with an
 * appearance given `filled`, which paints its fill: what sits in it is on a real fill, marked
 * `data-in-painted="<scheme>#<child>"`. Drawn only when `?sections=` names it.
 */
export function FilledPartContentFixtures() {
  if (!namedInUrl('FilledPartContentFixtures')) return <section data-testid="filled-part-content-section" />;
  return (
    <section data-testid="filled-part-content-section">
      {SCHEMES.map(scheme => (
        <div key={scheme} {...(scheme === 'dark' ? { 'data-theme': 'dark' } : undefined)}>
          <Section primary sm data-testid={`in-part-${scheme}-page`}>
            <PartContentSet where={`${scheme}-page`} />
            <Card data-testid={`in-part-${scheme}-card`}>
              <PartContentSet where={`${scheme}-card`} />
            </Card>
            {(['accent', 'warning', 'primary'] as const).map(appearance => (
              <Card key={appearance} {...{ [appearance]: true }} filled data-testid={`in-part-${scheme}-fill-${appearance}`}>
                <PartContentSet where={`${scheme}-fill-${appearance}`} />
              </Card>
            ))}
            <List data-testid={`in-part-${scheme}-painted`}>
              <ListItem danger filled data-in-painted-item={scheme}>
                Overdue: <Link href={`#painted-${scheme}`} data-in-painted={`${scheme}#link`}>pay now</Link>{' '}
                <Button ghost type="button" data-in-painted={`${scheme}#button`}>Remind me</Button>
              </ListItem>
            </List>
          </Section>
        </div>
      ))}
    </section>
  );
}

// ── The messages of a Field in a filled part that paints nothing ────────────────────────────────

/** The parts a Field is drawn in (the parts of CONTENT_PARTS that can hold a form: a Label, a List,
 *  a ListItem with no appearance and a Table's Caption), by kind. */
export const FIELD_PARTS = ['label', 'list', 'listItem', 'caption'] as const;

/** A Field around an Input, with a description and an error, marked `data-msg-field="<id>"` on its
 *  wrapper. */
const MessageField = ({ id }: { id: string }) => (
  <Field label="Email" description="We never share it" error="Enter an address" data-msg-field={id}>
    <Input type="email" defaultValue="ada@" />
  </Field>
);

/** On one surface: a Field straight on it (`<scheme>-<surface>/beside`) and one Col deeper
 *  (`beside-col`); a secondary and a danger Text (`data-msg-ref="<scheme>-<surface>/description|error"`);
 *  a Field in a filled accent Row (`row-filled-accent`) and a Field given `accent filled` itself
 *  (`self-filled-accent`), both fills that paint, marked `data-msg-fill` on the element that paints;
 *  and the same Field in every part of FIELD_PARTS in every appearance of CONTENT_APPEARANCES (the
 *  ListItem in none), filled and outline side by side, straight in the part and one Col deeper
 *  (`<kind>-<variant>-<appearance>[-col]`). */
function FieldMessageSet({ where }: { where: string }) {
  const lookOf = (variant: string, appearance: string): Look => appearance === '_' ? { [variant]: true } : { [variant]: true, [appearance]: true };
  return (
    <Col>
      <Row flexWrap itemsStart>
        <MessageField id={`${where}/beside`} />
        <Col wFit><MessageField id={`${where}/beside-col`} /></Col>
        {/* a Text of the appearance of each message, straight on the surface: the color a message
            has off a fill (a description is secondary text, an error danger text) */}
        <Col wFit noGap>
          <Text sm secondary data-msg-ref={`${where}/description`}>We never share it</Text>
          <Text sm danger data-msg-ref={`${where}/error`}>Enter an address</Text>
        </Col>
        {/* fills that paint: a filled Row around the Field, and the Field itself given a filled look */}
        <Row accent filled wFit data-msg-fill={`${where}/row-filled-accent`}><MessageField id={`${where}/row-filled-accent`} /></Row>
        <Field accent filled wFit label="Email" description="We never share it" error="Enter an address" data-msg-field={`${where}/self-filled-accent`} data-msg-fill={`${where}/self-filled-accent`}>
          <Input type="email" defaultValue="ada@" />
        </Field>
      </Row>
      <Row flexWrap itemsStart>
        {FIELD_PARTS.flatMap(kind => (kind === 'listItem' ? ['_'] : CONTENT_APPEARANCES).flatMap(appearance => (['filled', 'outline'] as const).flatMap(variant => ['', '-col'].map(depth => {
          const id = `${where}/${kind}-${variant}-${appearance}${depth}`;
          const field = <MessageField id={id} />;
          return <React.Fragment key={id}>{CONTENT_PARTS[kind](lookOf(variant, appearance), depth ? <Col wFit>{field}</Col> : field)}</React.Fragment>;
        }))))}
      </Row>
    </Col>
  );
}

/**
 * The description and the error of a Field (filled-typography.spec.ts, "the messages of a Field
 * in a filled part"). Off a fill they keep their own colors; on a fill they take the fill's text
 * color; in a Label, List, ListItem or Caption that paints nothing, filled or outline, they look
 * as they do straight on the same surface. In the light and the dark scheme, on the page
 * (`field-msg-<scheme>-page`, a primary Section), a Card on it (`-card`), and a filled accent,
 * warning and primary Card (`-fill-<appearance>`). Drawn only when `?sections=` names it.
 */
export function FilledFieldMessageFixtures() {
  if (!namedInUrl('FilledFieldMessageFixtures')) return <section data-testid="filled-field-message-section" />;
  return (
    <section data-testid="filled-field-message-section">
      {SCHEMES.map(scheme => (
        <div key={scheme} {...(scheme === 'dark' ? { 'data-theme': 'dark' } : undefined)}>
          <Section primary sm data-testid={`field-msg-${scheme}-page`}>
            <FieldMessageSet where={`${scheme}-page`} />
            <Card data-testid={`field-msg-${scheme}-card`}>
              <FieldMessageSet where={`${scheme}-card`} />
            </Card>
            {(['accent', 'warning', 'primary'] as const).map(appearance => (
              <Card key={appearance} {...{ [appearance]: true }} filled data-testid={`field-msg-${scheme}-fill-${appearance}`}>
                <FieldMessageSet where={`${scheme}-fill-${appearance}`} />
              </Card>
            ))}
          </Section>
        </div>
      ))}
    </section>
  );
}

// ── What sits on the fill of a filled NavLink or MenuItem ───────────────────────────────────────

/** The states of a NavLink and a MenuItem drawn by their attributes: at rest (`rest`; hovered and
 *  pressed are forced on it), the current page (`current`: `active`, `aria-current="page"`), a
 *  selected item (`selected`: `aria-selected="true"`), an open submenu (`open`, MenuItem:
 *  `aria-expanded="true"`), and in a `glide` Col the current link the pill rests on
 *  (`glide-current`) and a link at rest beside it (`glide-rest`), which the pill moves to when it
 *  is hovered. */
export const ITEM_STATES: Record<'navLink' | 'menuItem', readonly string[]> = {
  navLink: ['rest', 'current', 'selected', 'glide-current', 'glide-rest'],
  menuItem: ['rest', 'current', 'selected', 'open'],
};
/** What an item holds, each marked `data-on-item="<item id>#<child>"`: a dot-only Badge in outline
 *  success (`dot`), filled warning (`dot-warning`) and filled in the item's own appearance
 *  (`dot-own`; primary for an item with none), and a Badge with a dot and text, outline success
 *  (`lead`) and ghost success (`lead-ghost`). */
export const ITEM_DOTS = ['dot', 'dot-warning', 'dot-own', 'lead', 'lead-ghost'] as const;

function ItemDots({ id, appearance }: { id: string; appearance: string }) {
  const mark = (child: string) => ({ 'data-on-item': `${id}#${child}` });
  const own: Look = { [appearance === '_' ? 'primary' : appearance]: true };
  return (
    <>
      <Badge dot success aria-label="Online" {...mark('dot')} />
      <Badge dot warning filled aria-label="Away" {...mark('dot-warning')} />
      <Badge dot filled {...own} aria-label="New" {...mark('dot-own')} />
      <Badge dot success {...mark('lead')}>Live</Badge>
      <Badge dot success ghost {...mark('lead-ghost')}>Live</Badge>
    </>
  );
}

/** On one surface: a NavLink and a MenuItem in every state of ITEM_STATES, in every appearance of
 *  CONTENT_APPEARANCES and every one of `variants`, each holding what `content` draws for it and
 *  marked `data-item="<scheme>-<surface>/<kind>-<variant>-<appearance>-<state>"`. */
function ItemSet({ where, variants, content }: { where: string; variants: readonly string[]; content: (id: string, appearance: string) => React.ReactNode }) {
  const lookOf = (variant: string, appearance: string): Look => appearance === '_' ? { [variant]: true } : { [variant]: true, [appearance]: true };
  return (
    <Row flexWrap itemsStart>
      {CONTENT_APPEARANCES.flatMap(appearance => variants.map(variant => {
        const look = lookOf(variant, appearance);
        const id = (kind: string, state: string) => `${where}/${kind}-${variant}-${appearance}-${state}`;
        const item = (kind: string, state: string) => ({ 'data-item': id(kind, state) });
        const held = (kind: string, state: string) => content(id(kind, state), appearance);
        return (
          <React.Fragment key={`${variant}-${appearance}`}>
            <Col noGap wFit>
              <NavLink {...look} href="#item" {...item('navLink', 'rest')}>Inbox {held('navLink', 'rest')}</NavLink>
              <NavLink {...look} href="#item" active {...item('navLink', 'current')}>Inbox {held('navLink', 'current')}</NavLink>
              <NavLink {...look} href="#item" aria-selected="true" {...item('navLink', 'selected')}>Inbox {held('navLink', 'selected')}</NavLink>
            </Col>
            <Col glide noGap wFit>
              <NavLink {...look} href="#item" active {...item('navLink', 'glide-current')}>Inbox {held('navLink', 'glide-current')}</NavLink>
              <NavLink {...look} href="#item-other" {...item('navLink', 'glide-rest')}>Drafts {held('navLink', 'glide-rest')}</NavLink>
            </Col>
            <Col role="menu" aria-label={`Actions ${where} ${variant} ${appearance}`} noGap wFit>
              <MenuItem {...look} href="#item" {...item('menuItem', 'rest')}>Archive {held('menuItem', 'rest')}</MenuItem>
              <MenuItem {...look} href="#item" aria-current="page" {...item('menuItem', 'current')}>Archive {held('menuItem', 'current')}</MenuItem>
              <MenuItem {...look} aria-selected="true" {...item('menuItem', 'selected')}>Archive {held('menuItem', 'selected')}</MenuItem>
              <MenuItem {...look} aria-haspopup="menu" aria-expanded="true" {...item('menuItem', 'open')}>Archive {held('menuItem', 'open')}</MenuItem>
            </Col>
          </React.Fragment>
        );
      }))}
    </Row>
  );
}

/** ItemSet holding ITEM_DOTS, filled and outline. */
function ItemDotSet({ where }: { where: string }) {
  return <ItemSet where={where} variants={['filled', 'outline']} content={(id, appearance) => <ItemDots id={id} appearance={appearance} />} />;
}

/**
 * Dots on the fill a filled NavLink or MenuItem paints (filled-typography.spec.ts, "a dot on a
 * filled item"): hovered, pressed, current, selected or open, and in a `glide` Col under the pill,
 * the item paints its fill (or the pill does), and a dot-only Badge in it sits on that fill. At
 * rest the item paints nothing. In the light and the dark scheme, on the page
 * (`item-dot-<scheme>-page`, a primary Section), a Card on it (`-card`), and a filled accent,
 * warning and primary Card (`-fill-<appearance>`). Drawn only when `?sections=` names it.
 */
export function FilledItemDotFixtures() {
  if (!namedInUrl('FilledItemDotFixtures')) return <section data-testid="filled-item-dot-section" />;
  return (
    <section data-testid="filled-item-dot-section">
      {SCHEMES.map(scheme => (
        <div key={scheme} {...(scheme === 'dark' ? { 'data-theme': 'dark' } : undefined)}>
          <Section primary sm data-testid={`item-dot-${scheme}-page`}>
            <ItemDotSet where={`${scheme}-page`} />
            <Card data-testid={`item-dot-${scheme}-card`}>
              <ItemDotSet where={`${scheme}-card`} />
            </Card>
            {(['accent', 'warning', 'primary'] as const).map(appearance => (
              <Card key={appearance} {...{ [appearance]: true }} filled data-testid={`item-dot-${scheme}-fill-${appearance}`}>
                <ItemDotSet where={`${scheme}-fill-${appearance}`} />
              </Card>
            ))}
          </Section>
        </div>
      ))}
    </section>
  );
}

// ── A Progress on the fill or tint of a NavLink or MenuItem ─────────────────────────────────────

/** The variants of the items that hold a Progress. */
export const ITEM_PROGRESS_VARIANTS = ['filled', 'outline', 'ghost'] as const;
/** What an item holds, each Progress marked `data-on-item="<item id>#<child>"`: a Progress at 60
 *  with its default (accent) value (`progress`), a warning one (`progress-warning`), one in the
 *  item's own appearance (`progress-own`; primary for an item with none), and the default one a
 *  wrapper deeper, in a Row inside the item (`progress-row`). */
export const ITEM_PROGRESS = ['progress', 'progress-warning', 'progress-own', 'progress-row'] as const;

function ItemProgress({ id, appearance }: { id: string; appearance: string }) {
  const mark = (child: string) => ({ 'data-on-item': `${id}#${child}` });
  const own: Look = { [appearance === '_' ? 'primary' : appearance]: true };
  // a short bar beside the label, as a storage or upload meter in a sidebar or menu row
  const bar = { value: 60, style: { width: 40, flexShrink: 0 } };
  return (
    <>
      <Progress {...bar} aria-label="Storage" {...mark('progress')} />
      <Progress warning {...bar} aria-label="Quota" {...mark('progress-warning')} />
      <Progress {...own} {...bar} aria-label="Upload" {...mark('progress-own')} />
      <Row noGap><Progress {...bar} aria-label="Sync" {...mark('progress-row')} /></Row>
    </>
  );
}

/**
 * A Progress on what a NavLink or MenuItem paints (filled-typography.spec.ts, "a Progress on a
 * filled item"): hovered, pressed, current, selected or open, and in a `glide` Col under the pill,
 * the item paints its fill or tint (or the pill does), and a Progress in it sits on that paint. At
 * rest the item paints nothing. Every state of ITEM_STATES, in every appearance of
 * CONTENT_APPEARANCES, filled, outline and ghost, each holding ITEM_PROGRESS. In the light and the
 * dark scheme, on the page (`item-progress-<scheme>-page`, a primary Section), a Card on it
 * (`-card`), and a filled accent, warning and primary Card (`-fill-<appearance>`). Drawn only when
 * `?sections=` names it.
 */
export function FilledItemProgressFixtures() {
  if (!namedInUrl('FilledItemProgressFixtures')) return <section data-testid="filled-item-progress-section" />;
  const set = (where: string) => <ItemSet where={where} variants={ITEM_PROGRESS_VARIANTS} content={(id, appearance) => <ItemProgress id={id} appearance={appearance} />} />;
  return (
    <section data-testid="filled-item-progress-section">
      {SCHEMES.map(scheme => (
        <div key={scheme} {...(scheme === 'dark' ? { 'data-theme': 'dark' } : undefined)}>
          <Section primary sm data-testid={`item-progress-${scheme}-page`}>
            {set(`${scheme}-page`)}
            <Card data-testid={`item-progress-${scheme}-card`}>
              {set(`${scheme}-card`)}
            </Card>
            {(['accent', 'warning', 'primary'] as const).map(appearance => (
              <Card key={appearance} {...{ [appearance]: true }} filled data-testid={`item-progress-${scheme}-fill-${appearance}`}>
                {set(`${scheme}-fill-${appearance}`)}
              </Card>
            ))}
          </Section>
        </div>
      ))}
    </section>
  );
}
