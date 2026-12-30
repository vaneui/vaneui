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

const IN_A_ROW: Record<string, Placing> = {
  center: { alignSelfCenter: true },
  end: { alignSelfEnd: true },
  'style-end': { style: { alignSelf: 'flex-end' } },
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
  'style-size': { style: { width: 40, height: 40 } },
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
