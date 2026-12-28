import React from 'react';
import {
  Blockquote,
  Button,
  Caption,
  Card,
  Col,
  Label,
  List,
  ListItem,
  MenuLabel,
  PageTitle,
  Row,
  Section,
  SectionTitle,
  Spinner,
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
