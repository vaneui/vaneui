import React from 'react';
import {
  Button,
  Checkbox,
  Field,
  IconButton,
  Input,
  Label,
  NavLink,
  Radio,
  RadioGroup,
  Row,
  SegmentedControl,
  SegmentedControlItem,
  Select,
  Switch,
  Textarea,
} from '../../src';

/* Fixtures for the states a page sets from outside a component: a <fieldset disabled> that
   disables the controls in it natively, and an error that turns a field invalid while a width
   from the page sizes it. Inline styles and the <style> below stand in for a consumer's own
   classes, since the prebuilt stylesheet has no arbitrary utilities. */

const PlusIcon = () => (
  <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
    <path d="M8 3v10M3 8h10" />
  </svg>
);

// A fieldset that draws nothing of its own, so the twins differ only in the disabled state.
const BARE_FIELDSET: React.CSSProperties = { border: 0, margin: 0, padding: 0, minWidth: 0 };

/** Each control once with every way of disabling it. `d` is the disabled prop. */
const NATIVE_STATE_CASES: ReadonlyArray<readonly [string, (d: boolean, name: string) => React.ReactNode]> = [
  ['button', d => <Button disabled={d}>Save</Button>],
  ['button-filled', d => <Button filled disabled={d}>Save</Button>],
  ['button-ghost', d => <Button ghost disabled={d}>Save</Button>],
  ['icon-button', d => <IconButton disabled={d} aria-label="Add"><PlusIcon /></IconButton>],
  ['nav-link', d => <NavLink disabled={d}>Settings</NavLink>],
  ['input', d => <Input disabled={d} aria-label="Name" defaultValue="Ada" />],
  ['input-section', d => <Input disabled={d} aria-label="Price" startSection="$" endSection="USD" defaultValue="12" />],
  ['input-invalid', d => <Input disabled={d} invalid aria-label="Email" defaultValue="ada@" />],
  ['select', d => <Select disabled={d} aria-label="Plan"><option>Free</option><option>Team</option></Select>],
  ['textarea', d => <Textarea disabled={d} aria-label="Bio" defaultValue="Hello" />],
  ['checkbox', d => <Checkbox disabled={d} aria-label="Agree" defaultChecked />],
  ['radio', (d, name) => <Radio disabled={d} aria-label="Daily" name={name} value="daily" defaultChecked />],
  ['switch', d => <Switch disabled={d} aria-label="Wi-Fi" defaultChecked />],
  ['label-input', d => <Label>Name<Input disabled={d} defaultValue="Ada" /></Label>],
  ['label-section', d => <Label>Price<Input disabled={d} startSection="$" defaultValue="12" /></Label>],
  ['label-select', d => <Label>Plan<Select disabled={d}><option>Free</option></Select></Label>],
  ['label-checkbox', d => <Label row><Checkbox disabled={d} defaultChecked />Agree to the terms</Label>],
  ['label-switch', d => <Label row><Switch disabled={d} />Wi-Fi</Label>],
  ['segmented', d => (
    <SegmentedControl disabled={d} aria-label="View" defaultValue="list">
      <SegmentedControlItem value="list">List</SegmentedControlItem>
      <SegmentedControlItem value="board">Board</SegmentedControlItem>
    </SegmentedControl>
  )],
  ['radio-group', (d, name) => (
    <RadioGroup disabled={d} aria-label="Plan" name={name} defaultValue="free">
      <Label row><Radio value="free" />Free</Label>
      <Label row><Radio value="team" />Team</Label>
    </RadioGroup>
  )],
  ['field-input', d => <Field disabled={d} label="Email" description="Your work address"><Input defaultValue="ada@example.com" /></Field>],
  ['field-select', d => <Field disabled={d} label="Plan"><Select><option>Free</option></Select></Field>],
  ['field-textarea', d => <Field disabled={d} label="Bio"><Textarea defaultValue="Hello" /></Field>],
  ['field-checkbox', d => <Field disabled={d} checkbox label="Subscribe" description="One mail a week" />],
  ['field-switch', d => <Field disabled={d} switch label="Notifications" />],
];

/** Every control three times: disabled by its prop, by a <fieldset disabled> around it, and by
 *  both. The spec compares the last two with the first, element by element. */
export function NativeStateFixtures() {
  return (
    <section data-testid="native-state-section" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {NATIVE_STATE_CASES.map(([id, render]) => (
        <div key={id} data-ns-case={id} style={{ display: 'flex', gap: 24, alignItems: 'flex-start', flexWrap: 'wrap' }}>
          <fieldset data-ns="prop" style={BARE_FIELDSET}>{render(true, `ns-${id}-prop`)}</fieldset>
          <fieldset data-ns="native" disabled style={BARE_FIELDSET}>{render(false, `ns-${id}-native`)}</fieldset>
          <fieldset data-ns="both" disabled style={BARE_FIELDSET}>{render(true, `ns-${id}-both`)}</fieldset>
          <fieldset data-ns="enabled" style={BARE_FIELDSET}>{render(false, `ns-${id}-enabled`)}</fieldset>
        </div>
      ))}
      {/* a disabled placeholder option is not a disabled control: the Label and Field stay on */}
      <div data-ns-placeholder style={{ display: 'flex', gap: 24, alignItems: 'flex-start' }}>
        <Label data-testid="ns-placeholder-label">Plan
          <Select defaultValue=""><option value="" disabled>Choose a plan</option><option>Free</option></Select>
        </Label>
        <Field label="Plan" data-testid="ns-placeholder-field">
          <Select defaultValue=""><option value="" disabled>Choose a plan</option><option>Free</option></Select>
        </Field>
      </div>
    </section>
  );
}

/** One invalid field sized from outside, next to a Button, and its valid twin. */
const INVALID_WIDTH_CASES: ReadonlyArray<readonly [string, (invalid: boolean) => React.ReactNode]> = [
  ['style-width', invalid => <Input invalid={invalid} aria-label="Code" style={{ width: 200 }} defaultValue="AB-12" />],
  ['style-max-width', invalid => <Input invalid={invalid} aria-label="Code" style={{ maxWidth: 180 }} defaultValue="AB-12" />],
  ['class-width', invalid => <Input invalid={invalid} aria-label="Code" className="ctx-w-200" defaultValue="AB-12" />],
  ['w-fit', invalid => <Input invalid={invalid} aria-label="Code" wFit defaultValue="AB-12" />],
  ['flex-1', invalid => <Input invalid={invalid} aria-label="Code" flex1 defaultValue="AB-12" />],
  ['no-shrink', invalid => <Input invalid={invalid} aria-label="Code" noShrink style={{ width: 160 }} defaultValue="AB-12" />],
  ['mobile-hide', invalid => <Input invalid={invalid} aria-label="Code" mobileHide style={{ width: 200 }} defaultValue="AB-12" />],
  ['autosize', invalid => <Input invalid={invalid} aria-label="Code" autosize defaultValue="AB-12" />],
  ['field-style-width', invalid => (
    <Field label="Code" error={invalid ? 'Use letters and digits' : undefined}>
      <Input style={{ width: 200 }} defaultValue="AB-12" />
    </Field>
  )],
  ['field-class-width', invalid => (
    <Field label="Code" error={invalid ? 'Use letters and digits' : undefined}>
      <Input className="ctx-w-200" defaultValue="AB-12" />
    </Field>
  )],
];

export function InvalidWidthFixtures() {
  return (
    <section data-testid="invalid-width-section" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <style>{'.ctx-w-200 { width: 200px; }'}</style>
      {INVALID_WIDTH_CASES.map(([id, render]) => (
        <div key={id} data-iw-case={id} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <Row data-iw="valid" itemsStart>{render(false)}<Button>Next</Button></Row>
          <Row data-iw="invalid" itemsStart>{render(true)}<Button>Next</Button></Row>
        </div>
      ))}
    </section>
  );
}
