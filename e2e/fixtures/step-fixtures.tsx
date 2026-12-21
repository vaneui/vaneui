import React, { useState } from 'react';
import {
  Accordion,
  AccordionItem,
  Alert,
  Badge,
  Button,
  Card,
  Chip,
  Col,
  Field,
  IconButton,
  Input,
  MenuItem,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalHeader,
  NavLink,
  Row,
  Section,
  Select,
  Text,
  Textarea,
  Title,
} from '../../src';
import { namedInUrl } from './sections';

/* Fixtures for the steps a control paints under the pointer and while pressed, where the catalogue
   does not reach: the seeded palettes (a --seed-* colour derives the tints of its appearance) and the
   close button of an open Modal. */

const Star = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
  </svg>
);

/** The appearances a seed colours. */
const SEEDED = ['accent', 'success', 'danger', 'warning', 'info'] as const;
const VARIANTS = ['outline', 'ghost', 'filled'] as const;

/** The surfaces the seeded controls sit on: the light page, a light Card, the dark page, a dark Card. */
export const SEED_STEP_SURFACES = ['light', 'card', 'dark', 'raised'] as const;

type Kind = readonly [string, (flags: Record<string, boolean>, id: string) => React.ReactNode];

/** Every control that paints a step under the pointer, by kind. A NavLink at rest, current and
 *  selected; a MenuItem at rest and current. */
const KINDS: readonly Kind[] = [
  ['button', f => <Button {...f}>Save changes</Button>],
  ['iconButton', (f, id) => <IconButton {...f} aria-label={`Add ${id}`}><Star /></IconButton>],
  ['chip', (f, id) => <Chip {...f} href={`#${id}`}>Filter by owner</Chip>],
  ['badge', (f, id) => <Badge {...f} href={`#${id}`}>Changelog</Badge>],
  ['navLink', (f, id) => <NavLink {...f} href={`#${id}`} wFit>Settings</NavLink>],
  ['navLink-current', (f, id) => <NavLink {...f} href={`#${id}`} active wFit>Settings</NavLink>],
  ['navLink-selected', (f, id) => <NavLink {...f} href={`#${id}`} aria-selected="true" wFit>Settings</NavLink>],
  ['menuItem', (f, id) => <Col role="menu" aria-label={id} noGap><MenuItem {...f} href={`#${id}`}>Rename</MenuItem></Col>],
  ['menuItem-current', (f, id) => <Col role="menu" aria-label={id} noGap><MenuItem {...f} href={`#${id}`} aria-current="page">Rename</MenuItem></Col>],
  ['accordion', f => <Accordion {...f}><AccordionItem title="Shipping and returns"><Text>Ships in two days.</Text></AccordionItem></Accordion>],
];

/** The fields, which tint under the pointer when ghost or filled. */
const FIELD_KINDS: readonly Kind[] = [
  ['input', (f, id) => <Input {...f} aria-label={id} defaultValue="Ada Lovelace" />],
  ['select', (f, id) => <Select {...f} aria-label={id} defaultValue="a"><option value="a">Team plan</option><option value="b">Free</option></Select>],
  ['textarea', (f, id) => <Textarea {...f} aria-label={id} rows={2} defaultValue="Ships in two days" />],
];

function SeedStepCells({ surface }: { surface: string }) {
  const cells: React.ReactNode[] = [];
  for (const appearance of SEEDED) {
    for (const variant of VARIANTS) {
      const kinds = variant === 'outline' ? KINDS : [...KINDS, ...FIELD_KINDS];
      for (const [kind, draw] of kinds) {
        const id = `step-${surface}-${appearance}-${variant}-${kind}`;
        cells.push(
          <div
            key={id}
            data-step-cell={id}
            data-step-surface={surface}
            style={{ width: 230, padding: 4, boxSizing: 'border-box', display: 'flex', alignItems: 'flex-start' }}
          >
            {draw({ [appearance]: true, [variant]: true }, id)}
          </div>,
        );
      }
    }
  }
  return <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, 230px)', gap: 4 }}>{cells}</div>;
}

/**
 * Every control that paints a hover and a pressed step (Button, IconButton, a linked Chip and
 * Badge, NavLink and MenuItem at rest, current and selected, the Accordion row, ghost and filled
 * fields), in each appearance a seed colours and each variant, on the light page, a light Card,
 * the dark page and a dark Card. Unseeded until the spec sets the `--seed-*` colours on the
 * section, one seed at a time. Large, so drawn only when `?sections=` names it.
 */
export function SeedStepFixtures() {
  if (!namedInUrl('SeedStepFixtures')) return <section data-testid="seed-step-section" />;
  return (
    <section data-testid="seed-step-section">
      <Section primary sm data-testid="step-page-light"><SeedStepCells surface="light" /></Section>
      <Section primary sm><Card data-testid="step-page-card"><SeedStepCells surface="card" /></Card></Section>
      <div data-theme="dark">
        <Section primary sm data-testid="step-page-dark"><SeedStepCells surface="dark" /></Section>
      </div>
      <div data-theme="dark">
        <Section primary sm><Card data-testid="step-page-raised"><SeedStepCells surface="raised" /></Card></Section>
      </div>
    </section>
  );
}

/**
 * An open Modal with its close button, in the light and the dark scheme. Closed until the spec
 * presses a button, so nothing makes the page inert at load.
 */
export function ModalCloseFixtures() {
  const [open, setOpen] = useState<'light' | 'dark' | null>(null);
  const modal = (scheme: 'light' | 'dark') => (
    <Modal open={open === scheme} onClose={() => setOpen(null)} noAnimation data-testid={`modal-close-${scheme}-modal`}>
      <ModalHeader>
        <Title>Delete the project?</Title>
        <ModalCloseButton data-testid={`modal-close-${scheme}`} />
      </ModalHeader>
      <ModalBody><Text>The files stay in the archive for thirty days.</Text></ModalBody>
    </Modal>
  );
  return (
    <section data-testid="modal-close-section">
      <button type="button" data-testid="modal-close-open-light" onClick={() => setOpen('light')}>open the light modal</button>
      <button type="button" data-testid="modal-close-open-dark" onClick={() => setOpen('dark')}>open the dark modal</button>
      {modal('light')}
      <div data-theme="dark">{modal('dark')}</div>
    </section>
  );
}

/** Every appearance, for the open list of a Select. */
const OPTION_APPEARANCES = ['primary', 'accent', 'secondary', 'tertiary', 'success', 'danger', 'warning', 'info'] as const;

/** The surfaces a Select's open list is read on: the light page, the dark page and a dark Card. */
export const SELECT_OPTION_SURFACES = ['light', 'dark', 'raised'] as const;

function SelectOptionCells({ surface }: { surface: string }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, 200px)', gap: 4 }}>
      {VARIANTS.flatMap(variant => OPTION_APPEARANCES.map((appearance) => {
        const id = `sos-${surface}-${variant}-${appearance}`;
        return (
          <Select key={id} {...{ [appearance]: true, [variant]: true }} aria-label={id} data-testid={id} defaultValue="a">
            <option value="a">Team plan</option>
            <option value="b">Free plan</option>
            <option value="x" disabled>Legacy plan</option>
            <option value="c">Enterprise plan</option>
          </Select>
        );
      }))}
    </div>
  );
}

/**
 * A Select in every appearance and variant (`sos-<surface>-<variant>-<appearance>`), on the light
 * page, the dark page and a dark Card, for the steps an option of its open list paints under the
 * pointer and while pressed. Each list holds a disabled option, which paints neither.
 */
export function SelectOptionStepFixtures() {
  return (
    <section data-testid="select-option-step-section">
      <Section primary sm data-testid="sos-page-light"><SelectOptionCells surface="light" /></Section>
      <div data-theme="dark">
        <Section primary sm data-testid="sos-page-dark"><SelectOptionCells surface="dark" /></Section>
      </div>
      <div data-theme="dark">
        <Section primary sm><Card data-testid="sos-page-raised"><SelectOptionCells surface="raised" /></Card></Section>
      </div>
    </section>
  );
}

// ── Placeholders at rest, under the pointer and pressed ──────────────────────────────────────────

/** Every appearance, of a field and of the fill it sits on. */
const PLACEHOLDER_APPEARANCES = ['primary', 'accent', 'secondary', 'tertiary', 'success', 'danger', 'warning', 'info'] as const;
const PLACEHOLDER_VARIANTS = ['outline', 'ghost', 'filled'] as const;
/** The appearances a read-only field is drawn in on a fill: a neutral one and a colour one. */
const PLACEHOLDER_READONLY_ON_FILL = ['primary', 'success'] as const;
/** The fills besides the eight filled Cards: a filled Alert and a filled Section, each in a neutral
 *  and a colour appearance. */
const PLACEHOLDER_OTHER_FILLS = [['alert', 'success'], ['alert', 'primary'], ['section', 'warning'], ['section', 'secondary']] as const;

type PlaceholderVariant = typeof PLACEHOLDER_VARIANTS[number];

/**
 * One look of a field: an Input, a Textarea and a Select showing their placeholder, and an Input
 * holding a value, `phs-<kind>-<scheme>-<variant>-<appearance>-<surface>` with kind `input`,
 * `textarea`, `select` or `value`, and `.readonly` after the variant of a read-only field.
 */
function PlaceholderSet({ scheme, surface, variant, appearance, readOnly = false }: {
  scheme: string; surface: string; variant: PlaceholderVariant; appearance: string; readOnly?: boolean;
}) {
  const look = { [variant]: true, [appearance]: true, ...(readOnly ? { readOnly: true } : {}) };
  const id = `${scheme}-${variant}${readOnly ? '.readonly' : ''}-${appearance}-${surface}`;
  return (
    <>
      <Input {...look} wFit placeholder="Email" aria-label={`${id} input`} data-testid={`phs-input-${id}`} />
      <Textarea {...look} wFit rows={1} placeholder="Notes" aria-label={`${id} textarea`} data-testid={`phs-textarea-${id}`} />
      <Select {...look} wFit placeholder="Country" aria-label={`${id} select`} data-testid={`phs-select-${id}`}>
        <option value="ee">Estonia</option>
      </Select>
      <Input {...look} wFit defaultValue="Email" aria-label={`${id} input with a value`} data-testid={`phs-value-${id}`} />
    </>
  );
}

/** The fields of one surface: every variant in every appearance, and the read-only fields in the
 *  appearances given. */
function PlaceholderSurface({ scheme, surface, variants = PLACEHOLDER_VARIANTS, readOnly = [] }: {
  scheme: string; surface: string; variants?: readonly PlaceholderVariant[]; readOnly?: readonly string[];
}) {
  return (
    <Row flexWrap>
      {variants.flatMap(variant => PLACEHOLDER_APPEARANCES.map(appearance => (
        <PlaceholderSet key={`${variant}-${appearance}`} scheme={scheme} surface={surface} variant={variant} appearance={appearance} />
      )))}
      {PLACEHOLDER_VARIANTS.flatMap(variant => readOnly.map(appearance => (
        <PlaceholderSet key={`${variant}-${appearance}-readonly`} scheme={scheme} surface={surface} variant={variant} appearance={appearance} readOnly />
      )))}
    </Row>
  );
}

/**
 * Fields showing their placeholder on a fill (`placeholder-contrast.spec.ts`): an Input, a Textarea
 * and a Select, with an Input holding a value next to them, in every variant and appearance on each
 * of the eight filled Cards (surface `card.<fill>`), read-only ones in a neutral and a colour
 * appearance, and a Field that renders a ghost Input (kind `field`) on the success Card; ghost
 * fields in every appearance on a filled Alert and a filled Section (`alert.<fill>`,
 * `section.<fill>`). Light and dark. The spec reads them at rest, under the pointer and pressed.
 * About 6,600 elements, and only that spec reads them, so drawn only when `?sections=` names the
 * section. The whole page keeps a ghost, outline and filled field of each kind in every appearance
 * (PlaceholderContrastFixtures).
 */
export function PlaceholderFillFixtures() {
  if (!namedInUrl('PlaceholderFillFixtures')) return <section data-testid="placeholder-fill-section" />;
  return (
    <section data-testid="placeholder-fill-section">
      {(['light', 'dark'] as const).map(scheme => (
        <div key={scheme} {...(scheme === 'dark' ? { 'data-theme': 'dark' } : undefined)}>
          <Section primary sm>
            <Row flexWrap itemsStart>
              {PLACEHOLDER_APPEARANCES.map(fill => (
                <Card key={fill} {...{ [fill]: true }} filled data-phs-surface="" data-testid={`phs-surface-${scheme}-card.${fill}`}>
                  <PlaceholderSurface scheme={scheme} surface={`card.${fill}`} readOnly={PLACEHOLDER_READONLY_ON_FILL} />
                  {fill === 'success' && (
                    <Field type="text" ghost label="Email" placeholder="you@example.com" data-testid={`phs-field-${scheme}-ghost-primary-card.${fill}`} />
                  )}
                </Card>
              ))}
              {PLACEHOLDER_OTHER_FILLS.map(([kind, fill]) => {
                const surface = `${kind}.${fill}`;
                const fields = <PlaceholderSurface scheme={scheme} surface={surface} variants={['ghost']} />;
                const props = { [fill]: true, filled: true, 'data-phs-surface': '', 'data-testid': `phs-surface-${scheme}-${surface}` };
                return kind === 'alert'
                  ? <Alert key={surface} {...props}>{fields}</Alert>
                  : <Section key={surface} {...props}>{fields}</Section>;
              })}
            </Row>
          </Section>
        </div>
      ))}
    </section>
  );
}

/**
 * Fields showing their placeholder off a fill (`placeholder-contrast.spec.ts`): an Input, a Textarea
 * and a Select, with an Input holding a value next to them, in every variant and appearance, and
 * read-only, on the page (surface `page`) and on a Card (`card`), light and dark. The spec reads them
 * at rest, under the pointer and pressed. About 2,300 elements that only that spec reads, so drawn
 * only when `?sections=` names the section.
 */
export function PlaceholderStateFixtures() {
  if (!namedInUrl('PlaceholderStateFixtures')) return <section data-testid="placeholder-state-section" />;
  return (
    <section data-testid="placeholder-state-section">
      {(['light', 'dark'] as const).map(scheme => (
        <div key={scheme} {...(scheme === 'dark' ? { 'data-theme': 'dark' } : undefined)}>
          <Section primary sm data-phs-surface="" data-testid={`phs-surface-${scheme}-page`}>
            <PlaceholderSurface scheme={scheme} surface="page" readOnly={PLACEHOLDER_APPEARANCES} />
            <Card data-phs-surface="" data-testid={`phs-surface-${scheme}-card`}>
              <PlaceholderSurface scheme={scheme} surface="card" readOnly={PLACEHOLDER_APPEARANCES} />
            </Card>
          </Section>
        </div>
      ))}
    </section>
  );
}

// ── Placeholders under a skeleton ────────────────────────────────────────────────────────────────

/** A neutral and a status appearance: the prompt of each takes its own placeholder color. */
const SKELETON_PLACEHOLDER_APPEARANCES = ['primary', 'danger'] as const;
/** Where the skeleton is: on the field itself, on a Card around it, on a Card with a Col between
 *  the two, and on a Field around it. */
const SKELETON_PLACEHOLDER_PLACES = ['self', 'card', 'card.col', 'field'] as const;
type SkeletonPlace = typeof SKELETON_PLACEHOLDER_PLACES[number];

/**
 * One look of a field under a skeleton, `skp-<kind>-<scheme>-<variant>-<appearance>-<place>`: kinds
 * `input` and `textarea` show their placeholder; `select` shows the prompt of its `placeholder`
 * prop, `select.option` a selected disabled option of its own and `select.optgroup` a selected
 * option in a disabled optgroup (the two shapes of a prompt the stylesheet knows); `value.select`
 * and `value.input` hold a value. Under a Field each control has a Field of its own, with the
 * skeleton on the Field.
 */
function SkeletonPlaceholderSet({ scheme, place, variant, appearance }: {
  scheme: string; place: SkeletonPlace; variant: PlaceholderVariant; appearance: string;
}) {
  const look = { [variant]: true, [appearance]: true, ...(place === 'self' ? { skeleton: true } : {}) };
  const id = `${scheme}-${variant}-${appearance}-${place}`;
  const controls: Array<[string, React.ReactElement]> = [
    ['input', <Input {...look} wFit placeholder="Email" aria-label={`${id} input`} data-testid={`skp-input-${id}`} />],
    ['textarea', <Textarea {...look} wFit rows={1} placeholder="Notes" aria-label={`${id} textarea`} data-testid={`skp-textarea-${id}`} />],
    ['select', (
      <Select {...look} wFit placeholder="Country" aria-label={`${id} select`} data-testid={`skp-select-${id}`}>
        <option value="ee">Estonia</option>
      </Select>
    )],
    ['select.option', (
      <Select {...look} wFit defaultValue="" aria-label={`${id} select with a prompt option`} data-testid={`skp-select.option-${id}`}>
        <option value="" disabled>Choose a country</option>
        <option value="ee">Estonia</option>
      </Select>
    )],
    ['select.optgroup', (
      <Select {...look} wFit defaultValue="" aria-label={`${id} select with a prompt group`} data-testid={`skp-select.optgroup-${id}`}>
        <optgroup label="Countries" disabled><option value="">Choose a country</option></optgroup>
        <option value="ee">Estonia</option>
      </Select>
    )],
    ['value.select', (
      <Select {...look} wFit defaultValue="ee" aria-label={`${id} select with a value`} data-testid={`skp-value.select-${id}`}>
        <option value="ee">Estonia</option>
      </Select>
    )],
    ['value.input', <Input {...look} wFit defaultValue="Email" aria-label={`${id} input with a value`} data-testid={`skp-value.input-${id}`} />],
  ];
  return (
    <>
      {controls.map(([kind, control]) => place === 'field'
        ? <Field key={kind} skeleton label={kind}>{control}</Field>
        : <React.Fragment key={kind}>{control}</React.Fragment>)}
    </>
  );
}

/** Every variant and appearance of one place, light or dark, in a cell the spec takes one
 *  screenshot of, `skp-cell-<scheme>-<place>`. */
function SkeletonPlaceholderCell({ scheme, place }: { scheme: string; place: SkeletonPlace }) {
  const sets = PLACEHOLDER_VARIANTS.flatMap(variant => SKELETON_PLACEHOLDER_APPEARANCES.map(appearance => (
    <SkeletonPlaceholderSet key={`${variant}-${appearance}`} scheme={scheme} place={place} variant={variant} appearance={appearance} />
  )));
  const cell = `skp-cell-${scheme}-${place}`;
  if (place === 'card') return <Card skeleton data-testid={cell}><Row flexWrap>{sets}</Row></Card>;
  if (place === 'card.col') return <Card skeleton data-testid={cell}><Col><Row flexWrap>{sets}</Row></Col></Card>;
  return <Row flexWrap data-testid={cell}>{sets}</Row>;
}

/**
 * Fields showing a placeholder, a Select's prompt or a value under a skeleton (`skeleton.spec.ts`):
 * an Input, a Textarea, a Select in each prompt shape, and a Select and an Input holding a value,
 * outline, ghost and filled, in a neutral and a status appearance, with the skeleton on the field,
 * on a Card around it, on a Card one Col further out and on a Field around it, light and dark. A
 * skeleton draws a field as a bar with no text in it. Only that spec reads them, so drawn only when
 * `?sections=` names the section.
 */
export function SkeletonPlaceholderFixtures() {
  if (!namedInUrl('SkeletonPlaceholderFixtures')) return <section data-testid="skeleton-placeholder-section" />;
  return (
    <section data-testid="skeleton-placeholder-section">
      {(['light', 'dark'] as const).map(scheme => (
        <div key={scheme} {...(scheme === 'dark' ? { 'data-theme': 'dark' } : undefined)}>
          <Section primary sm>
            {SKELETON_PLACEHOLDER_PLACES.map(place => <SkeletonPlaceholderCell key={place} scheme={scheme} place={place} />)}
          </Section>
        </div>
      ))}
    </section>
  );
}
