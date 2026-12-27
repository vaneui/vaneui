import React from 'react';
import {
  Blockquote,
  Card,
  Col,
  Label,
  List,
  ListItem,
  MenuLabel,
  PageTitle,
  Section,
  SectionTitle,
  Text,
  Title,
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
