import React, { useState } from 'react';
import { Button, Checkbox, Col, Input, Radio, Row, Select, Switch } from '../../src';
import { namedInUrl } from './sections';

type Placing = Record<string, unknown> & { style?: React.CSSProperties };

/** The controls whose field sits in a box of its own, with everything that box holds showing. */
const CONTROLS: Record<string, (props: Placing) => React.ReactElement> = {
  checkbox: props => <Checkbox aria-label="Agree" defaultChecked {...props} />,
  radio: props => <Radio aria-label="Monthly" defaultChecked {...props} />,
  switch: props => <Switch aria-label="Wi-Fi" defaultChecked {...props} />,
  select: props => <Select aria-label="Plan" {...props}><option>Pro</option></Select>,
  prefix: props => <Input aria-label="Price" prefix="$" {...props} />,
  suffix: props => <Input aria-label="Weight" suffix="kg" {...props} />,
  invalid: props => <Input aria-label="Email" invalid {...props} />,
};

const AT = { top: 10, left: 20 };

/** A size in `style`, by each of the names CSS has for it, and the width and height it gives what is drawn. */
export const TOGGLE_SIZES: Record<string, { style: React.CSSProperties; width: number; height: number }> = {
  px: { style: { width: 24, height: 24 }, width: 24, height: 24 },
  large: { style: { width: 40, height: 40 }, width: 40, height: 40 },
  rem: { style: { width: '2rem', height: '2rem' }, width: 32, height: 32 },
  logical: { style: { inlineSize: 24, blockSize: 24 }, width: 24, height: 24 },
  min: { style: { minWidth: 36, minHeight: 36 }, width: 36, height: 36 },
  'min-logical': { style: { minInlineSize: 36, minBlockSize: 36 }, width: 36, height: 36 },
  max: { style: { maxWidth: 10, maxHeight: 10 }, width: 10, height: 10 },
  'max-logical': { style: { maxInlineSize: 10, maxBlockSize: 10 }, width: 10, height: 10 },
};

const IN_A_ROW: Record<string, Placing> = {
  center: { alignSelfCenter: true },
  end: { alignSelfEnd: true },
  'style-end': { style: { alignSelf: 'flex-end' } },
  // the row does not place it: a Switch sits in the middle of a row by itself
  'size-margin': { style: { width: 24, height: 24, marginTop: 10, marginLeft: 20, alignSelf: 'flex-start' } },
};

/** Each in a box 240px wide and 60px tall, which also holds what is fixed. */
const IN_A_BOX: Record<string, Placing> = {
  absolute: { absolute: true, style: AT },
  'style-absolute': { style: { position: 'absolute', ...AT } },
  fixed: { fixed: true, style: AT },
  relative: { relative: true },
  sticky: { sticky: true },
  static: { static: true },
  'style-static': { style: { position: 'static' } },
  full: { wFull: true },
  'phone-full': { mobileWFull: true },
  ...Object.fromEntries(Object.entries(TOGGLE_SIZES).map(([size, { style }]) => [`size-${size}`, { style }])),
  'size-placed': { style: { width: 24, height: 24, position: 'absolute', ...AT } },
  'style-width': { style: { width: 120 } },
  plain: {},
};

/** In a box with no height of its own, so one that is hidden leaves nothing. */
const MAYBE_HIDDEN: Record<string, Placing> = {
  'phone-hide': { mobileHide: true },
  'phone-show': { mobileShow: true },
  hidden: { hidden: true },
  'style-hidden': { style: { display: 'none' } },
};

function InvalidLater() {
  const [invalid, setInvalid] = useState(false);
  return (
    <Row noGap style={{ position: 'relative', width: 240, height: 100 }} itemsEnd data-testid="cp-later">
      <Input aria-label="Code" invalid={invalid} absolute style={{ ...AT, width: 160 }} />
      <Button onClick={() => setInvalid(value => !value)} data-testid="cp-later-switch">Check</Button>
    </Row>
  );
}

/** Every placing prop on every control in a box of its own, each at `cp-<placing>-<control>`. */
export function ControlPlacementFixtures() {
  if (!namedInUrl('ControlPlacementFixtures')) return <section data-testid="control-placement-section" />;
  const each = (placings: Record<string, Placing>, draw: (at: string, control: React.ReactElement) => React.ReactElement) =>
    Object.entries(placings).flatMap(([placing, props]) =>
      Object.entries(CONTROLS).map(([name, control]) => draw(`cp-${placing}-${name}`, control(props))));
  return (
    <section data-testid="control-placement-section">
      <Col>
        {each(IN_A_ROW, (at, control) => (
          <Row key={at} itemsStart style={{ width: 240, height: 100 }} data-testid={at}>{control}</Row>
        ))}
        {each(IN_A_BOX, (at, control) => (
          <div key={at} style={{ width: 240, height: 60, transform: 'translateX(0)' }} data-testid={at}>{control}</div>
        ))}
        {each(MAYBE_HIDDEN, (at, control) => (
          <div key={at} style={{ width: 240 }} data-testid={at}>{control}</div>
        ))}
        <InvalidLater />
      </Col>
    </section>
  );
}
