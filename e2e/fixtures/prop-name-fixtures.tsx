import type { ReactNode } from 'react';
import { Button, Card, Col, Field, Input, Row, Select, Text } from '../../src';

/**
 * Renamed props where the browser decides what a reader sees (prop-names.spec.ts): `laptop*`
 * (were `desktop*`), on a screen of 1279 and of 1280px, and `prefix` and `suffix` (were
 * `startSection` and `endSection`) in a field. Each is drawn with the new and with the deprecated
 * name, and the spec holds both to the same checks. That the two render the same markup is held in
 * Jest (propAliases.test.tsx).
 *
 * The props are written as data, so this file builds while a component does not take the new name
 * yet: there the prop does nothing (or lands in the DOM as an attribute) and the spec fails.
 */

/** The names of the responsive props: `laptopHide`, `desktopHide`, ... */
export const SCREENS = ['laptop', 'desktop'] as const;

/** The names of a field's two sections. */
export const SECTIONS = { new: ['prefix', 'suffix'], old: ['startSection', 'endSection'] } as const;

export const DIRECTIONS = ['ltr', 'rtl'] as const;

const Icon = () => <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" /></svg>;

/** What `prefix` and `suffix` hold in each field; `null` draws none. The tests read this list. */
export const SECTION_FIELDS: { id: string; prefix: ReactNode; suffix: ReactNode; draw: (props: Record<string, unknown>) => ReactNode }[] = [
  {
    id: 'input', prefix: 'https://', suffix: '.example.com',
    draw: props => <Input aria-label="Site" defaultValue="a-name-longer-than-its-field" {...props} />,
  },
  {
    id: 'input-invalid', prefix: null, suffix: 'kg',
    draw: props => <Input invalid aria-label="Weight" defaultValue="12" {...props} />,
  },
  {
    id: 'select', prefix: <Icon />, suffix: null,
    draw: props => <Select aria-label="Plan" {...props}><option>Team, billed every year</option></Select>,
  },
  {
    id: 'field-input', prefix: '$', suffix: 'USD per month',
    draw: props => <Field type="text" label="Price" defaultValue="12000" {...props} />,
  },
  {
    id: 'field-select', prefix: <Icon />, suffix: null,
    draw: props => <Field select label="Region" {...props}><option>Europe, with the islands</option></Field>,
  },
];

export function PropNameFixtures() {
  return (
    <section data-testid="prop-name-section">
      {SCREENS.map((screen) => {
        const props = (name: string, id = name) => ({ [`${screen}${name}`]: true, 'data-testid': `pn-${screen}-${id}` });
        return (
          <Col key={screen}>
            <Text {...props('Hide')}>Shown on a wide screen</Text>
            <Text {...props('Show')}>Shown on a laptop, a tablet and a phone</Text>
            <Button {...props('WFull')}>Get started</Button>
            <Row {...props('Stack')} divided><Text>Seats</Text><Text>Storage</Text></Row>
            <Row {...props('Stack', 'reversed')} rowReverse divided><Text>Seats</Text><Text>Storage</Text></Row>
          </Col>
        );
      })}
      {DIRECTIONS.map(dir => (
        <div key={dir} dir={dir}>
          <Card>
            {(['new', 'old'] as const).flatMap(names => SECTION_FIELDS.map(({ id, prefix, suffix, draw }) => {
              const [start, end] = SECTIONS[names];
              const testId = `pn-${dir}-${names}-${id}`;
              return (
                <div key={testId} data-testid={testId}>
                  {draw({
                    ...(prefix && { [start]: <span data-section="prefix">{prefix}</span> }),
                    ...(suffix && { [end]: <span data-section="suffix">{suffix}</span> }),
                  })}
                </div>
              );
            }))}
          </Card>
        </div>
      ))}
    </section>
  );
}
