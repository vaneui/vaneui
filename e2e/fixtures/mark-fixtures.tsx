import React from 'react';
import {
  Badge,
  Button,
  Caption,
  Card,
  Col,
  Divider,
  Link,
  MenuItem,
  NavLink,
  Row,
  Section,
  SegmentedControl,
  SegmentedControlItem,
  Spinner,
  Table,
  Tbody,
  Td,
  Text,
  Tr,
} from '../../src';
import { namedInUrl } from './sections';

/**
 * Marks that show a status or a state by their paint alone (status-marks.spec.ts), and the
 * caption of a Table on every surface (table-caption.spec.ts).
 *
 * The four surfaces of the 3:1 checks: the light page, a light Card, the dark page and a dark
 * Card (a primary Section in a `data-theme` region, and a Card on it), and a filled Card of every
 * appearance in both schemes. Both sections draw only when `?sections=` names
 * them (`namedInUrl`).
 */
export const MARK_APPEARANCES = ['_', 'primary', 'accent', 'secondary', 'tertiary', 'success', 'danger', 'warning', 'info'] as const;
export const MARK_FILLS = ['primary', 'accent', 'secondary', 'tertiary', 'success', 'danger', 'warning', 'info'] as const;
export const MARK_VARIANTS = ['outline', 'ghost', 'filled'] as const;
/** The four surfaces: `<scheme>-page` and `<scheme>-card`. */
export const MARK_SURFACES = ['light-page', 'light-card', 'dark-page', 'dark-card'] as const;
export const MARK_SCHEMES = ['light', 'dark'] as const;
/** The NavLink indicators: the bar of a squircle item and the edge of a sharp one. */
export const NAV_INDICATORS = ['start', 'bottom', 'start-sharp', 'bottom-sharp'] as const;
/** The states a NavLink or MenuItem shows by painting itself (its fill, or the tint of an outline
 *  item): the current page (`active`, `aria-current="page"`), a selected item (`aria-selected`), an
 *  open submenu (`aria-expanded`), and the pill of a `glide` Col resting on the current link. */
export const CURRENT_KINDS = ['nav-current', 'nav-selected', 'nav-glide', 'menu-current', 'menu-selected', 'menu-open'] as const;
/** The variants whose current item paints a surface: an outline item its tint, a filled one its
 *  fill. A ghost item shows the current page by its weight. */
export const CURRENT_VARIANTS = ['outline', 'filled'] as const;

type Look = Record<string, boolean>;
const lookOf = (appearance: string, variant: string): Look =>
  appearance === '_' ? { [variant]: true } : { [appearance]: true, [variant]: true };

/** A current, selected or open NavLink and MenuItem of one look (CURRENT_KINDS). */
function CurrentItems({ id, look, lookKey }: { id: string; look: Look; lookKey: string }) {
  const cur = (kind: string) => `mark-${id}-cur-${kind}-${lookKey}`;
  return (
    <>
      <NavLink {...look} href="#mark" active wFit data-testid={cur('nav-current')}>Team</NavLink>
      <NavLink {...look} href="#mark" aria-selected="true" wFit data-testid={cur('nav-selected')}>Team</NavLink>
      <Col glide noGap wFit>
        <NavLink {...look} href="#mark" active data-testid={cur('nav-glide')}>Team</NavLink>
        <NavLink {...look} href="#mark-other">Docs</NavLink>
      </Col>
      <Col role="menu" aria-label={`Menu ${id} ${lookKey}`} noGap wFit>
        <MenuItem {...look} href="#mark" aria-current="page" data-testid={cur('menu-current')}>Team</MenuItem>
        <MenuItem {...look} aria-selected="true" data-testid={cur('menu-selected')}>Team</MenuItem>
        <MenuItem {...look} aria-haspopup="menu" aria-expanded="true" data-testid={cur('menu-open')}>Team</MenuItem>
      </Col>
    </>
  );
}

/** Every mark on one surface, in every appearance and variant. */
function MarkSet({ id, onFill }: { id: string; onFill?: boolean }) {
  return (
    <>
      {/* a Divider on this surface, whose line the rail of a sharp indicatorStart item follows */}
      <Divider data-testid={`mark-${id}-divider`} />
      {MARK_VARIANTS.map(variant => (
        <Row key={variant} flexWrap>
          {MARK_APPEARANCES.map(appearance => {
            const look = lookOf(appearance, variant);
            const key = `${variant}-${appearance}`;
            return (
              <React.Fragment key={appearance}>
                {/* a dot with no text: the status is the dot alone */}
                <Badge {...look} dot aria-label={`Pending ${key}`} data-testid={`mark-${id}-dot-${key}`} />
                {/* a dot before the text */}
                <Badge {...look} dot data-testid={`mark-${id}-lead-${key}`}>Online</Badge>
                {/* the indicator of an active item, and the rail of a sharp indicatorStart item that is not */}
                <NavLink {...look} href="#mark" active indicatorStart wFit data-testid={`mark-${id}-nav-start-${key}`}>Team</NavLink>
                <NavLink {...look} href="#mark" active indicatorBottom wFit data-testid={`mark-${id}-nav-bottom-${key}`}>Team</NavLink>
                <NavLink {...look} href="#mark" active indicatorStart sharp wFit data-testid={`mark-${id}-nav-start-sharp-${key}`}>Team</NavLink>
                <NavLink {...look} href="#mark" active indicatorBottom sharp wFit data-testid={`mark-${id}-nav-bottom-sharp-${key}`}>Team</NavLink>
                <NavLink {...look} href="#mark-other" indicatorStart sharp wFit data-testid={`mark-${id}-rail-${key}`}>Docs</NavLink>
                <SegmentedControl {...look} aria-label={`View ${key}`} defaultValue="list" name={`mark-${id}-seg-${key}`} data-testid={`mark-${id}-seg-${key}`}>
                  <SegmentedControlItem value="list" data-testid={`mark-${id}-seg-${key}-on`}>List</SegmentedControlItem>
                  <SegmentedControlItem value="grid" data-testid={`mark-${id}-seg-${key}-off`}>Grid</SegmentedControlItem>
                </SegmentedControl>
                {(CURRENT_VARIANTS as readonly string[]).includes(variant) && <CurrentItems id={id} look={look} lookKey={key} />}
                {!onFill && <Spinner {...look} aria-label={`Loading ${key}`} data-testid={`mark-${id}-spinner-${key}`} />}
              </React.Fragment>
            );
          })}
        </Row>
      ))}
    </>
  );
}

/** The status marks on the light page, a light Card, the dark page and a dark Card, and in a
 *  filled Card of every appearance in both schemes (all but the Spinner, which is drawn on every
 *  fill in FilledPartFixtures, filled-typography-fixtures.tsx). */
export function StatusMarkFixtures() {
  if (!namedInUrl('StatusMarkFixtures')) return <section data-testid="status-mark-section" />;
  return (
    <section data-testid="status-mark-section" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {MARK_SCHEMES.map(scheme => (
        <div key={scheme} data-theme={scheme}>
          <Section primary sm data-testid={`mark-surface-${scheme}-page`}>
            <MarkSet id={`${scheme}-page`} />
            <Card data-testid={`mark-surface-${scheme}-card`}>
              <MarkSet id={`${scheme}-card`} />
            </Card>
            <Row flexWrap itemsStart>
              {MARK_FILLS.map(fill => (
                <Card key={fill} {...{ [fill]: true }} filled data-testid={`mark-surface-${scheme}-fill-${fill}`}>
                  <MarkSet id={`${scheme}-fill-${fill}`} onFill />
                </Card>
              ))}
            </Row>
          </Section>
        </div>
      ))}
    </section>
  );
}

/** The selected segments that paint a filled warning surface (warning-segments.spec.ts), by what
 *  draws it: a filled warning segment in a ghost control, which has no track (`in-ghost`); a filled
 *  warning segment with its own look in an outline and in a filled control, which paints its
 *  surface itself in every engine (`own-in-outline`, `own-in-filled`); and a filled warning control,
 *  whose sliding indicator draws it with anchor positioning and the segment itself without
 *  (`filled-warning`). */
export const WARNING_SEGMENT_LOOKS = ['in-ghost', 'own-in-outline', 'own-in-filled', 'filled-warning'] as const;
const WARNING_SEGMENT_PROPS: Record<(typeof WARNING_SEGMENT_LOOKS)[number], { control: Look; item: Look }> = {
  'in-ghost': { control: { ghost: true }, item: { warning: true, filled: true } },
  'own-in-outline': { control: {}, item: { warning: true, filled: true } },
  'own-in-filled': { control: { filled: true }, item: { warning: true, filled: true } },
  'filled-warning': { control: { warning: true, filled: true }, item: {} },
};

/** One SegmentedControl of each WARNING_SEGMENT_LOOKS, its first segment selected. */
function WarningSegmentSet({ id }: { id: string }) {
  return (
    <Row flexWrap>
      {WARNING_SEGMENT_LOOKS.map(look => (
        <SegmentedControl key={look} {...WARNING_SEGMENT_PROPS[look].control} aria-label={`View ${id} ${look}`} defaultValue="list" name={`wseg-${id}-${look}`} data-testid={`wseg-${id}-${look}`}>
          <SegmentedControlItem {...WARNING_SEGMENT_PROPS[look].item} value="list" data-testid={`wseg-${id}-${look}-on`}>List</SegmentedControlItem>
          <SegmentedControlItem value="grid" data-testid={`wseg-${id}-${look}-off`}>Grid</SegmentedControlItem>
        </SegmentedControl>
      ))}
    </Row>
  );
}

/** The selected filled warning segments on the four surfaces (the light and dark page, a light and
 *  a dark Card) and in a filled Card of every appearance in both schemes. Drawn only when
 *  `?sections=` names it, like the status marks. */
export function WarningSegmentFixtures() {
  if (!namedInUrl('WarningSegmentFixtures')) return <section data-testid="warning-segment-section" />;
  return (
    <section data-testid="warning-segment-section" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {MARK_SCHEMES.map(scheme => (
        <div key={scheme} data-theme={scheme}>
          <Section primary sm data-testid={`wseg-surface-${scheme}-page`}>
            <WarningSegmentSet id={`${scheme}-page`} />
            <Card data-testid={`wseg-surface-${scheme}-card`}>
              <WarningSegmentSet id={`${scheme}-card`} />
            </Card>
            <Row flexWrap itemsStart>
              {MARK_FILLS.map(fill => (
                <Card key={fill} {...{ [fill]: true }} filled data-testid={`wseg-surface-${scheme}-fill-${fill}`}>
                  <WarningSegmentSet id={`${scheme}-fill-${fill}`} />
                </Card>
              ))}
            </Row>
          </Section>
        </div>
      ))}
    </section>
  );
}

/** One Table with a caption, and next to it the Text a caption on the same surface reads like. */
function CaptionSet({ id }: { id: string }) {
  return (
    <>
      <Row flexWrap>
        <Text data-testid={`caption-${id}-text-_`}>Plain text</Text>
        {MARK_APPEARANCES.filter(a => a !== '_').map(a => (
          <Text key={a} {...{ [a]: true }} data-testid={`caption-${id}-text-${a}`}>{a} text</Text>
        ))}
      </Row>
      {MARK_VARIANTS.map(variant => (
        <Row key={variant} flexWrap itemsStart>
          {MARK_APPEARANCES.map(appearance => (
            <Table key={appearance} {...lookOf(appearance, variant)} wFit data-testid={`caption-${id}-table-${variant}-${appearance}`}>
              <Caption data-testid={`caption-${id}-${variant}-${appearance}`}>Q3 revenue</Caption>
              <Tbody><Tr><Td>Halcyon</Td><Td>$120</Td></Tr></Tbody>
            </Table>
          ))}
        </Row>
      ))}
    </>
  );
}

/** Tables of every appearance and variant with a caption, on the light and dark page, a light and
 *  a dark Card, a filled Card of every appearance in both schemes, and a fill inside a fill. */
export function CaptionSurfaceFixtures() {
  if (!namedInUrl('CaptionSurfaceFixtures')) return <section data-testid="caption-surface-section" />;
  return (
    <section data-testid="caption-surface-section" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {MARK_SCHEMES.map(scheme => (
        <div key={scheme} data-theme={scheme}>
          <Section primary sm data-testid={`caption-surface-${scheme}-page`}>
            <CaptionSet id={`${scheme}-page`} />
            <Card data-testid={`caption-surface-${scheme}-card`}>
              <CaptionSet id={`${scheme}-card`} />
            </Card>
            {MARK_FILLS.map(fill => (
              <Card key={fill} {...{ [fill]: true }} filled data-testid={`caption-surface-${scheme}-fill-${fill}`}>
                <CaptionSet id={`${scheme}-fill-${fill}`} />
              </Card>
            ))}
            {/* a fill inside a fill of another appearance */}
            <Card secondary filled>
              <Card warning filled data-testid={`caption-surface-${scheme}-refill-warning`}>
                <CaptionSet id={`${scheme}-refill-warning`} />
              </Card>
            </Card>
            <Card warning filled>
              <Card accent filled data-testid={`caption-surface-${scheme}-refill-accent`}>
                <CaptionSet id={`${scheme}-refill-accent`} />
              </Card>
            </Card>
          </Section>
        </div>
      ))}
    </section>
  );
}

// ── The caption of a filled Table ───────────────────────────────────────────────────────────────

/** A caption's own variant (`_`: none, the default). */
export const CAPTION_VARIANTS = ['_', 'outline', 'filled', 'ghost'] as const;
/** A caption's own appearance (`_`: none, the default secondary). */
export const CAPTION_OWN_APPEARANCES = ['_', 'danger'] as const;
/** The appearances of the filled Tables (`_`: none, the default primary): fills under light text
 *  and under dark text (the amber warning fill, the dark scheme's ink fill). */
export const CAPTION_TABLE_APPEARANCES = ['_', 'accent', 'secondary', 'danger', 'warning'] as const;
/** The surfaces a filled Table sits on in each scheme: the page, a Card, a filled Card of each
 *  appearance and a fill inside a fill of another appearance. */
export const CAPTION_SURFACES = ['page', 'card', ...MARK_FILLS.map(f => `fill-${f}`), 'refill-warning', 'refill-accent'] as const;

/** What a caption may hold besides its text: a plain Link, a Link and a Text with an appearance,
 *  and a ghost Button, each marked `<where>-<part>` (`link`, `link-danger`, `text-danger`, `button`). */
function CaptionContent({ where }: { where: string }) {
  return (
    <>
      See <Link href={`#${where}`} data-testid={`${where}-link`}>notes</Link>,{' '}
      <Link danger href={`#${where}`} data-testid={`${where}-link-danger`}>alerts</Link>,{' '}
      <Text as="span" danger data-testid={`${where}-text-danger`}>late</Text>
    </>
  );
}

/** On one surface: a plain Text (what a caption there reads like), a filled Table of each
 *  appearance with a caption of every variant and appearance of its own
 *  (`fcap-<id>-cap-<table>-<variant>-<own>`), and the content a caption may hold, beside the
 *  Tables (`fcap-<id>-beside-*`, in a plain Text, with a ghost Button after it) and in the default
 *  caption of a filled Table of each appearance (`fcap-<id>-in-<table>-*`). */
function FilledCaptionSet({ id }: { id: string }) {
  const t = (name: string) => `fcap-${id}-${name}`;
  return (
    <>
      <Text data-testid={t('text')}>Plain text</Text>
      <Row flexWrap itemsStart>
        {CAPTION_TABLE_APPEARANCES.flatMap(table => CAPTION_VARIANTS.flatMap(variant => CAPTION_OWN_APPEARANCES.map((own) => {
          const look: Look = { ...(variant === '_' ? undefined : { [variant]: true }), ...(own === '_' ? undefined : { [own]: true }) };
          return (
            <Table key={`${table}-${variant}-${own}`} {...lookOf(table, 'filled')} wFit>
              <Caption {...look} data-testid={t(`cap-${table}-${variant}-${own}`)}>Q3 revenue</Caption>
              <Tbody><Tr><Td>Halcyon</Td><Td>$120</Td></Tr></Tbody>
            </Table>
          );
        })))}
      </Row>
      <Row flexWrap itemsStart>
        <Row itemsStart wFit>
          <Text><CaptionContent where={t('beside')} /></Text>
          <Button ghost data-testid={t('beside-button')}>Export</Button>
        </Row>
        {CAPTION_TABLE_APPEARANCES.map(table => (
          <Table key={table} {...lookOf(table, 'filled')} wFit>
            <Caption>
              <CaptionContent where={t(`in-${table}`)} />{' '}
              <Button ghost data-testid={t(`in-${table}-button`)}>Export</Button>
            </Caption>
            <Tbody><Tr><Td>Halcyon</Td><Td>$120</Td></Tr></Tbody>
          </Table>
        ))}
      </Row>
    </>
  );
}

/**
 * The caption of a filled Table (table-caption.spec.ts, "the caption of a filled Table"). A
 * caption is drawn outside the table's box, on what holds the Table, so a filled Table's caption
 * and what sits in it read like a Text beside the Table, whatever the caption's own variant. In the
 * light and the dark scheme, on the page (`fcap-surface-<scheme>-page`, a primary Section), a Card
 * on it (`-card`), a filled Card of each appearance (`-fill-<appearance>`) and a fill inside a fill
 * (`-refill-warning`, `-refill-accent`). Drawn only when `?sections=` names it.
 */
export function FilledTableCaptionFixtures() {
  if (!namedInUrl('FilledTableCaptionFixtures')) return <section data-testid="filled-table-caption-section" />;
  return (
    <section data-testid="filled-table-caption-section" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {MARK_SCHEMES.map(scheme => (
        <div key={scheme} data-theme={scheme}>
          <Section primary sm data-testid={`fcap-surface-${scheme}-page`}>
            <FilledCaptionSet id={`${scheme}-page`} />
            <Card data-testid={`fcap-surface-${scheme}-card`}>
              <FilledCaptionSet id={`${scheme}-card`} />
            </Card>
            {MARK_FILLS.map(fill => (
              <Card key={fill} {...{ [fill]: true }} filled data-testid={`fcap-surface-${scheme}-fill-${fill}`}>
                <FilledCaptionSet id={`${scheme}-fill-${fill}`} />
              </Card>
            ))}
            {/* a fill inside a fill of another appearance */}
            <Card secondary filled>
              <Card warning filled data-testid={`fcap-surface-${scheme}-refill-warning`}>
                <FilledCaptionSet id={`${scheme}-refill-warning`} />
              </Card>
            </Card>
            <Card warning filled>
              <Card accent filled data-testid={`fcap-surface-${scheme}-refill-accent`}>
                <FilledCaptionSet id={`${scheme}-refill-accent`} />
              </Card>
            </Card>
          </Section>
        </div>
      ))}
    </section>
  );
}
