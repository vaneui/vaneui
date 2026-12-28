import React, { useEffect, useState } from 'react';
import {
  Accordion,
  AccordionItem,
  Alert,
  Avatar,
  Badge,
  Blockquote,
  Breadcrumb,
  BreadcrumbItem,
  Button,
  Card,
  Checkbox,
  Chip,
  Code,
  Col,
  Field,
  Kbd,
  Link,
  List,
  ListItem,
  Mark,
  Menu,
  MenuItem,
  MenuLabel,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalFooter,
  ModalHeader,
  PageTitle,
  PopupTrigger,
  SectionTitle,
  Table,
  Tbody,
  Td,
  Text,
  Th,
  Thead,
  Title,
  Tr,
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
  Tooltip,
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

/** Marks the twin around a control whose own click handler ran (`data-clicked`): a disabled one
 *  must run none. */
const clicked = (e: React.MouseEvent<HTMLElement>) => e.currentTarget.closest('[data-ns], [data-dp], [data-pp], [data-tp]')?.setAttribute('data-clicked', '');

/** Marks the twin around a toggle whose own change handler ran (`data-changed`): a disabled one
 *  must run none. */
const changed = (e: React.ChangeEvent<HTMLElement>) => e.currentTarget.closest('[data-tp]')?.setAttribute('data-changed', '');

/** Each control once with every way of disabling it. `d` is the disabled prop. */
const NATIVE_STATE_CASES: ReadonlyArray<readonly [string, (d: boolean, name: string) => React.ReactNode]> = [
  ['button', d => <Button disabled={d} onClick={clicked}>Save</Button>],
  ['button-filled', d => <Button filled disabled={d} onClick={clicked}>Save</Button>],
  ['button-ghost', d => <Button ghost disabled={d} onClick={clicked}>Save</Button>],
  ['icon-button', d => <IconButton disabled={d} aria-label="Add" onClick={clicked}><PlusIcon /></IconButton>],
  ['nav-link', d => <NavLink disabled={d} onClick={clicked}>Settings</NavLink>],
  ['menu-item', d => <Col role="menu" aria-label="Actions" noGap><MenuItem disabled={d} onClick={clicked}>Rename</MenuItem></Col>],
  ['input', d => <Input disabled={d} aria-label="Name" defaultValue="Ada" />],
  ['input-section', d => <Input disabled={d} aria-label="Price" startSection="$" endSection="USD" defaultValue="12" />],
  ['input-invalid', d => <Input disabled={d} invalid aria-label="Email" defaultValue="ada@" />],
  ['select', d => <Select disabled={d} aria-label="Plan"><option>Free</option><option>Team</option></Select>],
  ['textarea', d => <Textarea disabled={d} aria-label="Bio" defaultValue="Hello" />],
  // a ghost or filled field tints under the pointer while it is on, and keeps its surface while it
  // is off; on a fill a ghost field takes the fill's own hover step (FILL STEPS) while it is on
  ['input-ghost', d => <Input ghost disabled={d} aria-label="Name" defaultValue="Ada" />],
  ['input-filled', d => <Input filled disabled={d} aria-label="Name" defaultValue="Ada" />],
  ['select-ghost', d => <Select ghost disabled={d} aria-label="Plan"><option>Free</option><option>Team</option></Select>],
  ['select-filled', d => <Select filled disabled={d} aria-label="Plan"><option>Free</option><option>Team</option></Select>],
  ['textarea-ghost', d => <Textarea ghost disabled={d} aria-label="Bio" defaultValue="Hello" />],
  ['textarea-filled', d => <Textarea filled disabled={d} aria-label="Bio" defaultValue="Hello" />],
  ['input-ghost-on-fill', d => <Card filled accent><Input ghost disabled={d} aria-label="Name" defaultValue="Ada" /></Card>],
  ['select-ghost-on-fill', d => <Card filled accent><Select ghost disabled={d} aria-label="Plan"><option>Free</option><option>Team</option></Select></Card>],
  ['textarea-ghost-on-fill', d => <Card filled accent><Textarea ghost disabled={d} aria-label="Bio" defaultValue="Hello" /></Card>],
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
  // the boxed components that render a native <button> through `tag`, and the Modal's close button
  // (a native <button>) in the header and footer it sits in; a form in a dialog that is saving
  // turns them off with the fieldset around it
  ['chip-button', d => <Chip tag="button" disabled={d} onClick={clicked}>Filter</Chip>],
  ['badge-button', d => <Badge tag="button" disabled={d} onClick={clicked}>New</Badge>],
  ['code-button', d => <Code tag="button" disabled={d} onClick={clicked}>npm run build</Code>],
  ['modal-header-close', d => <ModalHeader><Title>Rename</Title><ModalCloseButton disabled={d} onClick={clicked} /></ModalHeader>],
  ['modal-footer-close', d => <ModalFooter><ModalCloseButton disabled={d} onClick={clicked}>Cancel</ModalCloseButton></ModalFooter>],
  // one wrapper deeper: the fieldset reaches the chip through a Row
  ['chip-button-in-row', d => <Row><Text>Status</Text><Chip tag="button" disabled={d} onClick={clicked}>Open</Chip></Row>],
];

/** Disabled states that only a prop sets (a <fieldset disabled> does not reach a segment of its own,
 *  an Accordion row or a link), and a disabled control in a disabled parent, which must be dimmed
 *  once. `d` is the disabled prop; the links lead to `#ns-navigated`. */
const DISABLED_PROP_CASES: ReadonlyArray<readonly [string, (d: boolean, name: string) => React.ReactNode]> = [
  ['segment', d => (
    <SegmentedControl aria-label="View" defaultValue="list">
      <SegmentedControlItem value="list">List</SegmentedControlItem>
      <SegmentedControlItem value="board" disabled={d}>Board</SegmentedControlItem>
    </SegmentedControl>
  )],
  ['segment-in-disabled-control', d => (
    <SegmentedControl disabled={d} aria-label="View" defaultValue="list">
      <SegmentedControlItem value="list">List</SegmentedControlItem>
      <SegmentedControlItem value="board" disabled={d}>Board</SegmentedControlItem>
    </SegmentedControl>
  )],
  // the item is a <details>, which cannot be disabled natively: its onClick ran on a click on the
  // row of a disabled item
  ['accordion-item', d => <Accordion><AccordionItem title="Billing" disabled={d} onClick={clicked}><Text>Plans and invoices</Text></AccordionItem></Accordion>],
  ['label-disabled-input', d => <Label disabled={d}>Name<Input disabled={d} defaultValue="Ada" /></Label>],
  ['field-disabled-input', d => <Field disabled={d} label="Email"><Input disabled={d} defaultValue="ada@example.com" /></Field>],
  ['radio-group-disabled-radio', (d, name) => (
    <RadioGroup disabled={d} aria-label="Plan" name={name} defaultValue="free">
      <Label row><Radio value="free" />Free</Label>
      <Label row><Radio value="team" disabled={d} />Team</Label>
    </RadioGroup>
  )],
  ['button-link', d => <Button href="#ns-navigated" disabled={d} onClick={clicked}>Docs</Button>],
  ['icon-button-link', d => <IconButton href="#ns-navigated" disabled={d} aria-label="Docs" onClick={clicked}><PlusIcon /></IconButton>],
  ['nav-link-link', d => <NavLink href="#ns-navigated" disabled={d} onClick={clicked}>Docs</NavLink>],
  ['menu-item-link', d => <Col role="menu" aria-label="Pages" noGap><MenuItem href="#ns-navigated" disabled={d} onClick={clicked}>Docs</MenuItem></Col>],
];

/** A read-only ghost or filled field, which keeps its surface under the pointer like a disabled
 *  one. `r` is the readOnly prop. The ghost fields on the page are accent: the hover step of a
 *  primary ghost field is the gray of a read-only one, so there a hover step showed nothing. */
const READ_ONLY_HOVER_CASES: ReadonlyArray<readonly [string, (r: boolean) => React.ReactNode]> = [
  ['input-ghost', r => <Input ghost accent readOnly={r} aria-label="Name" defaultValue="Ada" />],
  ['input-filled', r => <Input filled readOnly={r} aria-label="Name" defaultValue="Ada" />],
  // Select's props type has no readOnly (a <select> has none); the component honours it
  ['select-ghost', r => <Select ghost accent {...({ readOnly: r } as object)} aria-label="Plan"><option>Free</option><option>Team</option></Select>],
  ['select-filled', r => <Select filled {...({ readOnly: r } as object)} aria-label="Plan"><option>Free</option><option>Team</option></Select>],
  ['textarea-ghost', r => <Textarea ghost accent readOnly={r} aria-label="Bio" defaultValue="Hello" />],
  ['textarea-filled', r => <Textarea filled readOnly={r} aria-label="Bio" defaultValue="Hello" />],
  ['input-ghost-on-fill', r => <Card filled accent><Input ghost readOnly={r} aria-label="Name" defaultValue="Ada" /></Card>],
  ['select-ghost-on-fill', r => <Card filled accent><Select ghost {...({ readOnly: r } as object)} aria-label="Plan"><option>Free</option><option>Team</option></Select></Card>],
  ['textarea-ghost-on-fill', r => <Card filled accent><Textarea ghost readOnly={r} aria-label="Bio" defaultValue="Hello" /></Card>],
];

/** Every control three times: disabled by its prop, by a <fieldset disabled> around it, and by
 *  both. The spec compares the last two with the first, element by element. Then the states only
 *  a prop sets, disabled and enabled (`data-dp`). */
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
      {DISABLED_PROP_CASES.map(([id, render]) => (
        <div key={id} data-dp-case={id} style={{ display: 'flex', gap: 24, alignItems: 'flex-start', flexWrap: 'wrap' }}>
          <div data-dp="prop">{render(true, `dp-${id}-prop`)}</div>
          <div data-dp="enabled">{render(false, `dp-${id}-enabled`)}</div>
        </div>
      ))}
      {READ_ONLY_HOVER_CASES.map(([id, render]) => (
        <div key={id} data-ro-case={id} style={{ display: 'flex', gap: 24, alignItems: 'flex-start' }}>
          <div data-ro="readonly">{render(true)}</div>
          <div data-ro="editable">{render(false)}</div>
        </div>
      ))}
    </section>
  );
}

/** A disabled or loading Button, IconButton, NavLink or MenuItem (`data-pp-case`), each next to its
 *  enabled twin (`data-pp="enabled"`): it takes no click and paints no step under the pointer or
 *  pressed. The links lead to `#ns-navigated`. */
const POINTER_OFF_CASES: ReadonlyArray<readonly [string, (off: boolean) => React.ReactNode]> = [
  ['button-loading', off => <Button loading={off} onClick={clicked}>Save</Button>],
  ['button-loading-filled', off => <Button filled loading={off} onClick={clicked}>Save</Button>],
  ['button-loading-ghost', off => <Button ghost loading={off} onClick={clicked}>Save</Button>],
  ['icon-button-loading', off => <IconButton loading={off} aria-label="Add" onClick={clicked}><PlusIcon /></IconButton>],
  ['button-loading-link', off => <Button href="#ns-navigated" loading={off} onClick={clicked}>Docs</Button>],
  ['button-disabled', off => <Button disabled={off} onClick={clicked}>Save</Button>],
  ['button-disabled-filled', off => <Button filled disabled={off} onClick={clicked}>Save</Button>],
  ['icon-button-disabled', off => <IconButton disabled={off} aria-label="Add" onClick={clicked}><PlusIcon /></IconButton>],
  ['nav-link-disabled', off => <NavLink disabled={off} onClick={clicked}>Settings</NavLink>],
  ['nav-link-disabled-link', off => <NavLink href="#ns-navigated" disabled={off} onClick={clicked}>Docs</NavLink>],
  ['menu-item-disabled', off => <Col role="menu" aria-label="Actions" noGap><MenuItem disabled={off} onClick={clicked}>Rename</MenuItem></Col>],
  ['menu-item-disabled-link', off => <Col role="menu" aria-label="Pages" noGap><MenuItem href="#ns-navigated" disabled={off} onClick={clicked}>Docs</MenuItem></Col>],
  // The boxed components that take `disabled` (Chip, Badge, Code, Kbd, Mark) and the Modal's close
  // button, in each form a page clicks them: a clickable Chip (a span with role="button"), one
  // rendered as a <button> or a <div> through `tag`, a linked one, and the plain element with an
  // onClick. Read by native-states.spec.ts ("A disabled Chip, Badge, Code, Kbd, Mark, Link or
  // ModalCloseButton and the pointer").
  ['chip-clickable-disabled', off => <Chip disabled={off} onClick={clicked}>Filter</Chip>],
  ['chip-button-disabled', off => <Chip tag="button" disabled={off} onClick={clicked}>Filter</Chip>],
  ['chip-div-disabled', off => <Chip tag="div" disabled={off} onClick={clicked}>Filter</Chip>],
  ['chip-link-disabled', off => <Chip href="#ns-navigated" disabled={off} onClick={clicked}>JavaScript</Chip>],
  ['badge-disabled', off => <Badge disabled={off} onClick={clicked}>New</Badge>],
  ['badge-button-disabled', off => <Badge tag="button" disabled={off} onClick={clicked}>New</Badge>],
  ['badge-link-disabled', off => <Badge href="#ns-navigated" disabled={off} onClick={clicked}>Beta</Badge>],
  ['code-disabled', off => <Code disabled={off} onClick={clicked}>useTheme</Code>],
  ['code-button-disabled', off => <Code tag="button" disabled={off} onClick={clicked}>npm run build</Code>],
  ['code-link-disabled', off => <Code href="#ns-navigated" disabled={off} onClick={clicked}>useTheme</Code>],
  ['kbd-disabled', off => <Kbd disabled={off} onClick={clicked}>Ctrl K</Kbd>],
  ['mark-disabled', off => <Mark disabled={off} onClick={clicked}>highlighted</Mark>],
  ['modal-close-disabled', off => <ModalCloseButton disabled={off} onClick={clicked} />],
  ['modal-close-labelled-disabled', off => <ModalCloseButton disabled={off} onClick={clicked}>Cancel</ModalCloseButton>],
  // A Link with an onClick and no href (an action that reads as a link: "Resend code") is an <a>
  // that cannot be disabled natively; a linked one renders a placeholder link while disabled.
  ['link-disabled', off => <Link disabled={off} onClick={clicked}>Resend code</Link>],
  ['link-href-disabled', off => <Link href="#ns-navigated" disabled={off} onClick={clicked}>Read the docs</Link>],
];

/** A Checkbox, Radio or Switch (`data-tp-case`), on its own, in a Label, in a Field and in a
 *  RadioGroup, four times: disabled by its prop (`data-tp="prop"`), by a <fieldset disabled> around
 *  it (`native`), by both, and enabled. A click that reaches one changes its checked state, and its
 *  handlers mark the twin (`data-clicked`, `data-changed`). `d` is the disabled prop. Read by
 *  native-states.spec.ts ("A disabled Checkbox, Radio or Switch and the pointer"). */
const TOGGLE_POINTER_CASES: ReadonlyArray<readonly [string, (d: boolean, name: string) => React.ReactNode]> = [
  ['checkbox', d => <Checkbox disabled={d} aria-label="Public" onChange={changed} onClick={clicked} />],
  ['checkbox-checked', d => <Checkbox disabled={d} aria-label="Public" defaultChecked onChange={changed} onClick={clicked} />],
  ['radio', (d, name) => <Radio disabled={d} aria-label="Yearly" name={name} value="yearly" onChange={changed} onClick={clicked} />],
  ['switch', d => <Switch disabled={d} aria-label="Wi-Fi" onChange={changed} onClick={clicked} />],
  ['switch-checked', d => <Switch disabled={d} aria-label="Wi-Fi" defaultChecked onChange={changed} onClick={clicked} />],
  ['label-checkbox', d => <Label row><Checkbox disabled={d} onChange={changed} onClick={clicked} />Make the project public</Label>],
  ['label-radio', (d, name) => <Label row><Radio disabled={d} name={name} value="yearly" onChange={changed} onClick={clicked} />Bill yearly</Label>],
  ['label-switch', d => <Label row><Switch disabled={d} onChange={changed} onClick={clicked} />Wi-Fi</Label>],
  ['field-checkbox', d => <Field disabled={d} checkbox label="Subscribe" description="One mail a week" onChange={changed} onClick={clicked} />],
  ['field-switch', d => <Field disabled={d} switch label="Notifications" onChange={changed} onClick={clicked} />],
  ['radio-group', (d, name) => (
    <RadioGroup disabled={d} aria-label="Plan" name={name} defaultValue="free" onChange={changed}>
      <Label row><Radio value="free" />Free</Label>
      <Label row><Radio value="team" onClick={clicked} />Team</Label>
    </RadioGroup>
  )],
];

/** A disabled or loading control with a cursor prop of its own (`data-pc-case`, the cursor it asks
 *  for in `data-pc-cursor`): the prop wins over the not-allowed cursor of the off state. */
const POINTER_CURSOR_CASES: ReadonlyArray<readonly [string, string, React.ReactNode]> = [
  ['button-disabled-wait', 'wait', <Button disabled cursorWait>Save</Button>],
  ['button-loading-wait', 'wait', <Button loading cursorWait>Save</Button>],
  ['button-disabled-default', 'default', <Button disabled cursorDefault>Save</Button>],
  ['button-disabled-link-wait', 'wait', <Button href="#ns-navigated" disabled cursorWait>Docs</Button>],
  ['icon-button-disabled-wait', 'wait', <IconButton disabled cursorWait aria-label="Add"><PlusIcon /></IconButton>],
  ['icon-button-loading-default', 'default', <IconButton loading cursorDefault aria-label="Add"><PlusIcon /></IconButton>],
  ['nav-link-disabled-wait', 'wait', <NavLink disabled cursorWait>Settings</NavLink>],
  ['menu-item-disabled-wait', 'wait', <Col role="menu" aria-label="Actions" noGap><MenuItem disabled cursorWait>Rename</MenuItem></Col>],
  ['chip-clickable-disabled-wait', 'wait', <Chip disabled cursorWait onClick={() => {}}>Filter</Chip>],
  ['chip-link-disabled-default', 'default', <Chip href="#ns-navigated" disabled cursorDefault>JavaScript</Chip>],
  ['badge-button-disabled-wait', 'wait', <Badge tag="button" disabled cursorWait>New</Badge>],
  ['badge-link-disabled-default', 'default', <Badge href="#ns-navigated" disabled cursorDefault>Beta</Badge>],
  ['code-link-disabled-text', 'text', <Code href="#ns-navigated" disabled cursorText>useTheme</Code>],
  ['kbd-disabled-default', 'default', <Kbd disabled cursorDefault>Ctrl K</Kbd>],
  ['mark-disabled-text', 'text', <Mark disabled cursorText>highlighted</Mark>],
  ['modal-close-disabled-wait', 'wait', <ModalCloseButton disabled cursorWait />],
];

/** A Tooltip around a disabled or loading control (`data-pt-case`), which says why the action is
 *  off, and around its enabled twin (`data-pt="enabled"`). */
const POINTER_TOOLTIP_CASES: ReadonlyArray<readonly [string, (off: boolean, id: string) => React.ReactNode]> = [
  ['button-disabled', (off, id) => <Tooltip content="Connect a printer first" data-testid={id}><Button disabled={off}>Print</Button></Tooltip>],
  ['button-loading', (off, id) => <Tooltip content="Saving your changes" data-testid={id}><Button loading={off}>Save</Button></Tooltip>],
  ['icon-button-disabled', (off, id) => <Tooltip content="Connect a printer first" data-testid={id}><IconButton disabled={off} aria-label="Print"><PlusIcon /></IconButton></Tooltip>],
  ['nav-link-disabled', (off, id) => <Tooltip content="Ask an admin for access" data-testid={id}><NavLink disabled={off} wFit>Billing</NavLink></Tooltip>],
  ['icon-button-loading', (off, id) => <Tooltip content="Saving your changes" data-testid={id}><IconButton loading={off} aria-label="Save"><PlusIcon /></IconButton></Tooltip>],
  ['menu-item-disabled', (off, id) => <Col role="menu" aria-label="Actions" noGap><Tooltip content="Only the owner can rename it" data-testid={id}><MenuItem disabled={off}>Rename</MenuItem></Tooltip></Col>],
  ['chip-clickable-disabled', (off, id) => <Tooltip content="Clear the search first" data-testid={id}><Chip disabled={off} onClick={() => {}}>Filter</Chip></Tooltip>],
  ['chip-button-disabled', (off, id) => <Tooltip content="Clear the search first" data-testid={id}><Chip tag="button" disabled={off}>Filter</Chip></Tooltip>],
  ['chip-link-disabled', (off, id) => <Tooltip content="No posts with this tag yet" data-testid={id}><Chip href="#ns-navigated" disabled={off}>JavaScript</Chip></Tooltip>],
  ['badge-button-disabled', (off, id) => <Tooltip content="Nothing new since your last visit" data-testid={id}><Badge tag="button" disabled={off}>New</Badge></Tooltip>],
  ['badge-link-disabled', (off, id) => <Tooltip content="The beta is full" data-testid={id}><Badge href="#ns-navigated" disabled={off}>Beta</Badge></Tooltip>],
  ['code-button-disabled', (off, id) => <Tooltip content="Copying is off in this workspace" data-testid={id}><Code tag="button" disabled={off}>npm run build</Code></Tooltip>],
  ['code-link-disabled', (off, id) => <Tooltip content="No page for this hook yet" data-testid={id}><Code href="#ns-navigated" disabled={off}>useTheme</Code></Tooltip>],
  ['kbd-disabled', (off, id) => <Tooltip content="This shortcut is off while editing" data-testid={id}><Kbd disabled={off}>Ctrl K</Kbd></Tooltip>],
  ['mark-disabled', (off, id) => <Tooltip content="The comment on this text was resolved" data-testid={id}><Mark disabled={off}>highlighted</Mark></Tooltip>],
  ['modal-close-disabled', (off, id) => <Tooltip content="Wait for the upload to finish" data-testid={id}><ModalCloseButton disabled={off} /></Tooltip>],
  // a toggle's input takes the Tooltip's handlers (its ref and props go to the <input>)
  ['checkbox-disabled', (off, id) => <Tooltip content="Only admins can change this" data-testid={id}><Checkbox disabled={off} aria-label="Public" /></Tooltip>],
  ['radio-disabled', (off, id) => <Tooltip content="Not in your plan" data-testid={id}><Radio disabled={off} aria-label="Yearly" name={`${id}-name`} value="yearly" /></Tooltip>],
  ['switch-disabled', (off, id) => <Tooltip content="Only admins can change this" data-testid={id}><Switch disabled={off} aria-label="Public" /></Tooltip>],
  // the same toggles turned off by a <fieldset disabled> around them, and by both at once
  ['checkbox-fieldset', (off, id) => <fieldset disabled={off} style={BARE_FIELDSET}><Tooltip content="Only admins can change this" data-testid={id}><Checkbox aria-label="Public" /></Tooltip></fieldset>],
  ['checkbox-both', (off, id) => <fieldset disabled={off} style={BARE_FIELDSET}><Tooltip content="Only admins can change this" data-testid={id}><Checkbox disabled={off} aria-label="Public" /></Tooltip></fieldset>],
  ['radio-fieldset', (off, id) => <fieldset disabled={off} style={BARE_FIELDSET}><Tooltip content="Not in your plan" data-testid={id}><Radio aria-label="Yearly" name={`${id}-name`} value="yearly" /></Tooltip></fieldset>],
  ['radio-both', (off, id) => <fieldset disabled={off} style={BARE_FIELDSET}><Tooltip content="Not in your plan" data-testid={id}><Radio disabled={off} aria-label="Yearly" name={`${id}-name`} value="yearly" /></Tooltip></fieldset>],
  ['switch-fieldset', (off, id) => <fieldset disabled={off} style={BARE_FIELDSET}><Tooltip content="Only admins can change this" data-testid={id}><Switch aria-label="Public" /></Tooltip></fieldset>],
  ['switch-both', (off, id) => <fieldset disabled={off} style={BARE_FIELDSET}><Tooltip content="Only admins can change this" data-testid={id}><Switch disabled={off} aria-label="Public" /></Tooltip></fieldset>],
  // a Tooltip around the Label that wraps a disabled toggle, by its prop and by a fieldset
  ['label-checkbox-disabled', (off, id) => <Tooltip content="Only admins can change this" data-testid={id}><Label row><Checkbox disabled={off} />Make the project public</Label></Tooltip>],
  ['label-checkbox-fieldset', (off, id) => <fieldset disabled={off} style={BARE_FIELDSET}><Tooltip content="Only admins can change this" data-testid={id}><Label row><Checkbox />Make the project public</Label></Tooltip></fieldset>],
  ['label-radio-disabled', (off, id) => <Tooltip content="Not in your plan" data-testid={id}><Label row><Radio disabled={off} name={`${id}-name`} value="yearly" />Bill yearly</Label></Tooltip>],
  ['label-radio-fieldset', (off, id) => <fieldset disabled={off} style={BARE_FIELDSET}><Tooltip content="Not in your plan" data-testid={id}><Label row><Radio name={`${id}-name`} value="yearly" />Bill yearly</Label></Tooltip></fieldset>],
  ['label-switch-disabled', (off, id) => <Tooltip content="Only admins can change this" data-testid={id}><Label row><Switch disabled={off} />Wi-Fi</Label></Tooltip>],
  ['label-switch-fieldset', (off, id) => <fieldset disabled={off} style={BARE_FIELDSET}><Tooltip content="Only admins can change this" data-testid={id}><Label row><Switch />Wi-Fi</Label></Tooltip></fieldset>],
  // the fieldset path for a native <button> and for a disabled segment, whose radio keeps the pointer
  ['button-fieldset', (off, id) => <fieldset disabled={off} style={BARE_FIELDSET}><Tooltip content="Connect a printer first" data-testid={id}><Button>Print</Button></Tooltip></fieldset>],
  ['chip-button-fieldset', (off, id) => <fieldset disabled={off} style={BARE_FIELDSET}><Tooltip content="Clear the search first" data-testid={id}><Chip tag="button">Filter</Chip></Tooltip></fieldset>],
  ['segment-disabled', (off, id) => (
    <SegmentedControl aria-label="Billing period" defaultValue="monthly" name={`${id}-name`}>
      <Tooltip content="Not in your plan" data-testid={id}><SegmentedControlItem value="yearly" disabled={off}>Yearly</SegmentedControlItem></Tooltip>
      <SegmentedControlItem value="monthly">Monthly</SegmentedControlItem>
    </SegmentedControl>
  )],
  ['segment-fieldset', (off, id) => (
    <fieldset disabled={off} style={BARE_FIELDSET}>
      <SegmentedControl aria-label="Billing period" defaultValue="monthly" name={`${id}-name`}>
        <Tooltip content="Not in your plan" data-testid={id}><SegmentedControlItem value="yearly">Yearly</SegmentedControlItem></Tooltip>
        <SegmentedControlItem value="monthly">Monthly</SegmentedControlItem>
      </SegmentedControl>
    </fieldset>
  )],
];

/** Disabled and loading controls and the pointer: no click and no tint, the not-allowed cursor
 *  unless a cursor prop asks for another, and a Tooltip around them that still opens on hover. */
export function DisabledPointerFixtures() {
  return (
    <section data-testid="disabled-pointer-section" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {POINTER_OFF_CASES.map(([id, render]) => (
        <div key={id} data-pp-case={id} style={{ display: 'flex', gap: 24, alignItems: 'flex-start' }}>
          <div data-pp="off">{render(true)}</div>
          <div data-pp="enabled">{render(false)}</div>
        </div>
      ))}
      {TOGGLE_POINTER_CASES.map(([id, render]) => (
        <div key={id} data-tp-case={id} style={{ display: 'flex', gap: 24, alignItems: 'flex-start', flexWrap: 'wrap' }}>
          <fieldset data-tp="prop" style={BARE_FIELDSET}>{render(true, `tp-${id}-prop`)}</fieldset>
          <fieldset data-tp="native" disabled style={BARE_FIELDSET}>{render(false, `tp-${id}-native`)}</fieldset>
          <fieldset data-tp="both" disabled style={BARE_FIELDSET}>{render(true, `tp-${id}-both`)}</fieldset>
          <fieldset data-tp="enabled" style={BARE_FIELDSET}>{render(false, `tp-${id}-enabled`)}</fieldset>
        </div>
      ))}
      {POINTER_CURSOR_CASES.map(([id, cursor, node]) => (
        <div key={id} data-pc-case={id} data-pc-cursor={cursor} style={{ display: 'flex', gap: 24, alignItems: 'flex-start' }}>
          {node}
        </div>
      ))}
      {POINTER_TOOLTIP_CASES.map(([id, render]) => (
        <div key={id} data-pt-case={id} style={{ display: 'flex', gap: 24, alignItems: 'flex-start', paddingTop: 48 }}>
          <div data-pt="off">{render(true, `pt-${id}-off`)}</div>
          <div data-pt="enabled">{render(false, `pt-${id}-enabled`)}</div>
        </div>
      ))}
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

/** The copy of a panel behind the plain HTML wrappers a form brings, and the nested text of a
 *  document: every unsized Text, List level and Title must read at the panel's size. */
function PanelCopy({ id }: { id: string }) {
  return (
    <>
      <Title data-testid={`${id}-ref-title`}>Account</Title>
      <Text data-testid={`${id}-ref-text`}>Reference copy</Text>
      <form onSubmit={e => e.preventDefault()}>
        <Title data-testid={`${id}-form-title`}>Billing</Title>
        <Text data-testid={`${id}-form-text`}>Copy in a form</Text>
        <Col><Text data-testid={`${id}-form-col-text`}>Copy in a Col in a form</Text></Col>
        <fieldset style={{ border: 0, margin: 0, padding: 0, minWidth: 0 }}>
          <Text data-testid={`${id}-fieldset-text`}>Copy in a fieldset in a form</Text>
        </fieldset>
      </form>
      <List data-testid={`${id}-list-1`}>
        <ListItem>Level one
          <List data-testid={`${id}-list-2`}>
            <ListItem>Level two
              <List data-testid={`${id}-list-3`}><ListItem>Level three</ListItem></List>
            </ListItem>
          </List>
        </ListItem>
      </List>
      <Text>A paragraph with <Text tag="span" data-testid={`${id}-inline-text`}>an inline span</Text> in it.</Text>
      <Blockquote><Text data-testid={`${id}-quote-text`}>Quoted copy</Text></Blockquote>
    </>
  );
}

export function PanelWrapperFixtures() {
  const [open, setOpen] = useState(false);
  return (
    <section data-testid="panel-wrapper-section" style={{ display: 'flex', flexDirection: 'column', gap: 16, maxWidth: 520 }}>
      <Card data-testid="pw-card"><PanelCopy id="pw-card" /></Card>
      <Card><Col><PanelCopy id="pw-card-col" /></Col></Card>
      <Alert>
        <form onSubmit={e => e.preventDefault()} style={{ flex: '1 1 0%' }}>
          <Text data-testid="pw-alert-form-text">Alert copy in a form</Text>
        </form>
      </Alert>
      <Alert><Text data-testid="pw-alert-text">Alert copy</Text></Alert>
      <Button data-testid="pw-modal-open" onClick={() => setOpen(true)}>Open</Button>
      <Modal open={open} onClose={() => setOpen(false)} noAnimation aria-label="Panel wrappers">
        <ModalHeader><Title>Settings</Title></ModalHeader>
        <ModalBody><PanelCopy id="pw-modal" /></ModalBody>
      </Modal>
    </section>
  );
}

/** Every component that shows text, on a page whose body font is a serif: none of them may take
 *  the page font, except the prose components that are meant to (none today). */
export function PageFontFixtures() {
  return (
    <section data-testid="page-font-section" style={{ fontFamily: 'serif', display: 'flex', flexDirection: 'column', gap: 12 }}>
      <span data-testid="page-font-sentinel">Page body text</span>
      <PageTitle>Page title</PageTitle>
      <SectionTitle>Section title</SectionTitle>
      <Title>Title</Title>
      <Text>Text with a <Link href="#font">link</Link>, <Mark>a mark</Mark> and <Code>code</Code>, <Kbd>Ctrl</Kbd>.</Text>
      <List><ListItem>List item</ListItem></List>
      <Blockquote>Quote</Blockquote>
      <Row flexWrap>
        <Button>Button</Button>
        <Badge>Badge</Badge>
        <Chip>Chip</Chip>
        <Avatar name="Ada Lovelace" />
        <NavLink wFit>NavLink</NavLink>
      </Row>
      <Breadcrumb><BreadcrumbItem href="#font">Home</BreadcrumbItem><BreadcrumbItem>Page</BreadcrumbItem></Breadcrumb>
      <Field label="Field label" description="Field help" error="Field error"><Input defaultValue="Input value" /></Field>
      <Label>Label text<Select><option>Select option</option></Select></Label>
      <Textarea aria-label="Notes" defaultValue="Textarea value" />
      <Label row><Checkbox defaultChecked />Checkbox label</Label>
      <Label row><Switch />Switch label</Label>
      <SegmentedControl aria-label="View" defaultValue="a">
        <SegmentedControlItem value="a">Segment A</SegmentedControlItem>
        <SegmentedControlItem value="b">Segment B</SegmentedControlItem>
      </SegmentedControl>
      <Accordion>
        <AccordionItem title="Accordion title" defaultOpen><Text>Accordion content</Text></AccordionItem>
      </Accordion>
      <Alert>Alert message</Alert>
      <Card><Title>Card title</Title><Text>Card text</Text></Card>
      <Table><Thead><Tr><Th>Header</Th></Tr></Thead><Tbody><Tr><Td>Cell</Td></Tr></Tbody></Table>
    </section>
  );
}

/** The same components with no scheme of their own, in a light island and in a dark island. The
 *  spec renders them with the OS asking for light, then for dark: the page decides, not the OS. */
function SchemeSet() {
  return (
    <Col>
      <Text>Body copy</Text>
      <Row flexWrap>
        <Button>Outline</Button>
        <Button filled>Filled</Button>
        <Badge success>Badge</Badge>
        <Chip>Chip</Chip>
      </Row>
      <Input aria-label="Field" defaultValue="Value" />
      <Select aria-label="Plan"><option>Free</option></Select>
      <Label row><Checkbox defaultChecked />Checked</Label>
      <Alert danger>Alert</Alert>
      <Card><Text>Card copy</Text></Card>
    </Col>
  );
}

export function SchemeFixtures() {
  return (
    <section data-testid="scheme-section" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div data-scheme="page"><SchemeSet /></div>
      <div data-scheme="light" data-theme="light"><Card><SchemeSet /></Card></div>
      <div data-scheme="dark" data-theme="dark"><Card><SchemeSet /></Card></div>
    </section>
  );
}

/** Popups opened from a trigger at a screen edge, with their placement toward that edge: the room
 *  beside the trigger is a sliver, so the popup has to open past the trigger's other edge. One case
 *  at a time is open (a click opens it, the next click outside closes it). */
const EDGE_CASES: ReadonlyArray<{ id: string; place: Record<string, true>; at: React.CSSProperties; wide?: boolean }> = [
  { id: 'right-bottom-start', place: { placeBottomStart: true }, at: { right: 8, top: 40 } },
  { id: 'right-top-start', place: { placeTopStart: true }, at: { right: 8, bottom: 40 } },
  { id: 'left-bottom-end', place: { placeBottomEnd: true }, at: { left: 8, top: 40 } },
  { id: 'left-top-end', place: { placeTopEnd: true }, at: { left: 8, bottom: 40 } },
  { id: 'right-bottom-start-wide', place: { placeBottomStart: true }, at: { right: 8, top: 100 }, wide: true },
];

const SIDE_CASES = [{ id: 'side-down', top: '35%' }, { id: 'side-up', top: '65%' }] as const;

const OWN_WIDTH_CASES: { id: string; popupProps: Record<string, unknown>; triggerStyle?: React.CSSProperties }[] = [
  { id: 'match', popupProps: { matchWidth: true }, triggerStyle: { width: 160 } },
  { id: 'width', popupProps: { style: { width: '12rem' } } },
  { id: 'max-width', popupProps: { style: { maxWidth: '12rem' } } },
];

export function PopupEdgeFixtures() {
  return (
    <section data-testid="popup-edge-section">
      {EDGE_CASES.map(({ id, place, at, wide }) => (
        <div key={id} data-edge-case={id} style={{ position: 'fixed', ...at, zIndex: 1 }}>
          <PopupTrigger
            popupProps={{ ...place, noAnimation: true, 'data-testid': `edge-${id}-popup` } as Record<string, unknown>}
            popup={
              <Col>
                <Title>Saved filters</Title>
                <Text>{wide
                  ? 'Open invoices that are due this week, grouped by customer and sorted by the amount still owed.'
                  : 'Open invoices due this week'}</Text>
              </Col>
            }
          >
            <Button data-testid={`edge-${id}-trigger`}>Filters</Button>
          </PopupTrigger>
        </div>
      ))}
      {/* menus beside a trigger on the left edge, taller than the screen: one hangs down from the
          trigger's top edge (more room below it), the other stands on its bottom edge */}
      {SIDE_CASES.map(({ id, top }) => (
        <div key={id} style={{ position: 'fixed', left: 8, top, zIndex: 1 }}>
          <Menu placeRightStart noAnimation data-testid={`edge-${id}-popup`} trigger={<Button data-testid={`edge-${id}-trigger`}>Saved</Button>}>
            {Array.from({ length: 30 }, (_, i) => <MenuItem key={i}>Saved filter number {i + 1}</MenuItem>)}
          </Menu>
        </div>
      ))}
      {/* popups given a width of their own (the trigger's, a width, a max-width) keep it, and their
          words wrap inside it instead of running past it */}
      <Row style={{ position: 'fixed', left: '30%', top: 8, zIndex: 1 }}>
        {OWN_WIDTH_CASES.map(({ id, popupProps, triggerStyle }) => (
          <PopupTrigger
            key={id}
            popupProps={{ ...popupProps, noAnimation: true, 'data-testid': `own-${id}-popup` } as Record<string, unknown>}
            popup={<Text>Open invoices that are due this week, grouped by customer and sorted by the amount still owed.</Text>}
          >
            <Button data-testid={`own-${id}-trigger`} style={triggerStyle}>Filters</Button>
          </PopupTrigger>
        ))}
      </Row>
      {/* a menu taller than the room above and below a trigger in the middle of the screen */}
      <div style={{ position: 'fixed', left: '50%', top: '45%', zIndex: 1 }}>
        <Menu noAnimation data-testid="edge-mid-menu" trigger={<Button data-testid="edge-mid-trigger">All actions</Button>}>
          <MenuLabel>Actions</MenuLabel>
          {Array.from({ length: 15 }, (_, i) => (
            <MenuItem key={i} data-testid={`edge-mid-item-${i}`}>Action number {i + 1}</MenuItem>
          ))}
        </Menu>
      </div>
    </section>
  );
}

/** Popups that scroll inside themselves, on triggers in the page, so the popup has to move when the
 *  page scrolls (popup-edges.spec.ts). A menu above or below its trigger, a menu beside it, a plain
 *  popup of links, and two menus with a limit of their own (320px, by `clampHeight` and by a max-height);
 *  one opens over 600ms and one over 50ms, longer and shorter than any default. In the second row a menu
 *  with every default, one that animates every change of its style, and a popup of links centred beside its
 *  trigger, which its own size (20rem) stops, not the window. The window event `fixture:rows` changes
 *  their rows, also while they are open: `add` adds one at the end, as rows that arrive late do, `few`
 *  leaves the first three, as a filter does, and a number gives every popup that many. */
const SCROLL_CASES = [
  { id: 'menu', popupProps: { placeBottomStart: true, transitionDuration: 600 }, rows: 30, row: 1 },
  { id: 'side', popupProps: { placeRightStart: true, transitionDuration: 50 }, rows: 30, row: 1 },
  { id: 'plain', popupProps: { placeBottomStart: true }, rows: 10, row: 1, links: true },
  { id: 'clamped', popupProps: { placeBottomStart: true, clampHeight: true }, rows: 30, row: 1 },
  { id: 'limited', popupProps: { placeBottomStart: true, style: { maxHeight: 320 } }, rows: 30, row: 1 },
  { id: 'items', popupProps: { placeBottomStart: true }, rows: 80, row: 2 },
  { id: 'moving', popupProps: { placeBottomStart: true, style: { transition: 'all .2s' } }, rows: 60, row: 2 },
  { id: 'centred', popupProps: { placeRight: true }, rows: 40, row: 2, links: true },
];

export function PopupScrollFixtures() {
  const [added, setAdded] = useState(0);
  const [few, setFew] = useState(false);
  const [count, setCount] = useState<number>();
  useEffect(() => {
    const onRows = (event: Event) => {
      const { detail } = event as CustomEvent<'add' | 'few' | number>;
      if (typeof detail === 'number') setCount(detail);
      else if (detail === 'few') setFew(true);
      else setAdded(last => last + 1);
    };
    window.addEventListener('fixture:rows', onRows);
    return () => window.removeEventListener('fixture:rows', onRows);
  }, []);
  return (
    <section data-testid="popup-scroll-section">
      {[1, 2].map(row => (
        <Row key={row}>
          {SCROLL_CASES.filter(each => each.row === row).map(({ id, popupProps, rows, links }) => {
            const labels = [
              ...Array.from({ length: (count ?? rows) - 1 }, (_, i) => `Saved filter ${i + 1}`),
              'Zoom to fit',
              ...Array.from({ length: added }, (_, i) => `Added filter ${i + 1}`),
            ].slice(0, few ? 3 : undefined);
            const props = { ...popupProps, 'data-testid': `scroll-${id}-popup` };
            const trigger = <Button data-testid={`scroll-${id}-trigger`}>Saved filters</Button>;
            return links ? (
              <PopupTrigger
                key={id}
                popupProps={props}
                content={<Col noGap>{labels.map(label => <NavLink key={label}>{label}</NavLink>)}</Col>}
              >
                {trigger}
              </PopupTrigger>
            ) : (
              <Menu key={id} {...props} trigger={trigger}>
                {labels.map(label => <MenuItem key={label}>{label}</MenuItem>)}
              </Menu>
            );
          })}
        </Row>
      ))}
    </section>
  );
}

/** Popups whose trigger sits in another fixed box, for a page that is scrolled (popup-edges.spec.ts):
 *  two submenus of a short menu, one that fits the window and one longer than it, and a popup on a
 *  button in a fixed bar. The window event `fixture:bar` moves the bar to a place on the screen and says
 *  what opens there: a popup of links (the default), a menu or a tooltip, its placement (none: its own
 *  default) and its distance to the button, its number of rows and the text of the first one, or a text that wraps
 *  in place of the links, a width of its own, its trigger's or all there is, a max-width of its own, an arrow, and a
 *  height limit of its own, given in one of three ways; each time it is a new popup, which knows nothing of the last
 *  one. */
type Bar = {
  at: React.CSSProperties;
  kind?: 'popup' | 'menu' | 'tooltip';
  place?: string;
  offset?: number;
  rows?: number;
  first?: string;
  text?: string;
  width?: number;
  maxWidth?: number;
  full?: 'wFull' | 'mobileWFull';
  matchWidth?: boolean;
  arrow?: boolean;
  limit?: { by: 'clampHeight' | 'style' | 'class'; max: number };
};

export function PopupBesideFixtures() {
  const [bar, setBar] = useState<Bar>({ place: 'placeTopEnd', at: { right: 8, bottom: 8 } });
  useEffect(() => {
    const onBar = (event: Event) => setBar((event as CustomEvent<Bar>).detail);
    window.addEventListener('fixture:bar', onBar);
    return () => window.removeEventListener('fixture:bar', onBar);
  }, []);
  const { at, kind = 'popup', place, offset, rows = 3, first, text, width, maxWidth, full, matchWidth, arrow, limit } = bar;
  const barKey = JSON.stringify(bar);
  const trigger = <Button data-testid="beside-bar-trigger">Filters</Button>;
  const labels = Array.from({ length: rows }, (_, i) => (!i && first) || `Saved filter ${i + 1}`);
  const barProps = {
    ...(place ? { [place]: true } : undefined),
    ...(offset !== undefined ? { offset } : undefined),
    ...(width ? { style: { width } } : undefined),
    ...(maxWidth ? { style: { maxWidth } } : undefined),
    ...(full ? { [full]: true } : undefined),
    ...(matchWidth ? { matchWidth } : undefined),
    ...(arrow ? { arrow } : undefined),
    ...(limit?.by === 'clampHeight' ? { clampHeight: true, style: { '--max-height': `${limit.max}px` } } : undefined),
    ...(limit?.by === 'style' ? { style: { maxHeight: limit.max } } : undefined),
    ...(limit?.by === 'class' ? { className: 'fixture-limit' } : undefined),
    noAnimation: true,
    'data-testid': 'beside-bar-popup',
  } as Record<string, unknown>;
  return (
    <section data-testid="popup-beside-section">
      <Menu trigger={<Button data-testid="beside-menu-trigger">File</Button>}>
        <MenuItem>Rename</MenuItem>
        <Menu data-testid="beside-short-submenu" trigger={<MenuItem data-testid="beside-short-trigger">Open recent</MenuItem>}>
          {['Budget', 'Roadmap', 'Zoning plan'].map(label => <MenuItem key={label}>{label}</MenuItem>)}
        </Menu>
        <Menu data-testid="beside-long-submenu" trigger={<MenuItem data-testid="beside-long-trigger">Move to</MenuItem>}>
          {Array.from({ length: 30 }, (_, i) => <MenuItem key={i}>Folder {i + 1}</MenuItem>)}
        </Menu>
      </Menu>
      {limit?.by === 'class' && <style>{`.fixture-limit { max-height: ${limit.max}px; }`}</style>}
      <div style={{ position: 'fixed', ...at, zIndex: 1 }}>
        {kind === 'menu' ? (
          <Menu key={barKey} {...barProps} trigger={trigger}>
            {labels.map(label => <MenuItem key={label}>{label}</MenuItem>)}
          </Menu>
        ) : kind === 'tooltip' ? (
          <Tooltip key={barKey} content={text ?? 'Open invoices due this week'} popupProps={barProps}>{trigger}</Tooltip>
        ) : (
          <PopupTrigger
            key={barKey}
            popupProps={barProps}
            content={text ? <Text>{text}</Text> : <Col noGap>{labels.map(label => <NavLink key={label}>{label}</NavLink>)}</Col>}
          >
            {trigger}
          </PopupTrigger>
        )}
      </div>
    </section>
  );
}
