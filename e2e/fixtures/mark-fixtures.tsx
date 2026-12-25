import React from 'react';
import {
  Badge,
  Caption,
  Card,
  Col,
  Divider,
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
 *  filled Card of every appearance in both schemes (all but the Spinner). */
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
