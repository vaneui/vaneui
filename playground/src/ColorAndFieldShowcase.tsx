import { useState, type CSSProperties } from 'react';
import {
  Alert,
  Badge,
  Button,
  Card,
  Checkbox,
  Chip,
  Code,
  Col,
  Field,
  Input,
  Label,
  NavLink,
  Row,
  Select,
  Text,
  Title,
} from '../../src';

const SEEDS = ['#7c3aed', '#0d9488', '#e11d48', '#facc15', '#2563eb', '#64748b'];

/* One seed colour on a wrapper derives the accent palette inside it: fill, text, tints, border,
   focus ring, and the NavLink indicator. Filled text is picked by contrast. */
function SeedSwatch() {
  return (
    <Col>
      <Row flexWrap>
        <Button accent filled>Filled</Button>
        <Button accent>Outline</Button>
        <Button accent ghost>Ghost</Button>
        <Badge accent>Badge</Badge>
        <Checkbox accent defaultChecked aria-label="Seeded checkbox" />
      </Row>
      <Alert accent><Text>An accent Alert on the seed's tint.</Text></Alert>
      <NavLink href="#seed" active indicatorStart wFit>Active link</NavLink>
    </Col>
  );
}

function SeedColors() {
  const [seed, setSeed] = useState(SEEDS[0]);
  const style = { '--seed-accent': seed } as CSSProperties;
  return (
    <Card>
      <Title>Seed colours</Title>
      <Text sm secondary>
        <Code sm>--seed-accent</Code> (and <Code sm>--seed-success</Code>, <Code sm>-danger</Code>,{' '}
        <Code sm>-warning</Code>, <Code sm>-info</Code>) set on any element derive the whole palette
        of that appearance in both schemes. No prop: it is a CSS variable.
      </Text>
      <Row flexWrap>
        {SEEDS.map(s => (
          <Chip key={s} filled={s === seed} onClick={() => setSeed(s)} tag="button" type="button">
            {s}
          </Chip>
        ))}
        <Input type="color" aria-label="Pick a seed" value={seed} onChange={e => setSeed(e.target.value)} className="w-16" />
      </Row>
      <Row tabletStack itemsStart style={style}>
        <SeedSwatch />
        <div data-theme="dark"><Card><SeedSwatch /></Card></div>
      </Row>
    </Card>
  );
}

/* Required fields turn danger once the user leaves them invalid, or on a submit attempt. */
function UserInvalid() {
  return (
    <Card>
      <Title>Fields the user left invalid</Title>
      <Text sm secondary>
        Type into a field and clear it, or press Submit: <Code sm>:user-invalid</Code> draws the
        look of the <Code sm>invalid</Code> prop. It sets no <Code sm>aria-invalid</Code>, so a{' '}
        <Code sm>Field</Code> with an <Code sm>error</Code> still announces the message.
      </Text>
      <form onSubmit={e => e.preventDefault()}>
        <Col>
          <Row tabletStack itemsStart>
            <Field label="Name"><Input required placeholder="Required" /></Field>
            <Field label="Email"><Input required type="email" placeholder="you@example.com" /></Field>
            <Field label="Plan">
              <Select required placeholder="Pick a plan">
                <option>Free</option>
                <option>Team</option>
              </Select>
            </Field>
          </Row>
          <Label row><Checkbox required /> I accept the terms</Label>
          <Field label="With the prop" error="Field's error sets aria-invalid and the icon">
            <Input defaultValue="ada@" />
          </Field>
          <Row>
            <Button type="submit" filled>Submit</Button>
            <Button type="reset" secondary>Reset</Button>
          </Row>
        </Col>
      </form>
    </Card>
  );
}

/* The line of an outline field reaches 3:1 on the page and its own background; every tint has a
   pressed step beyond its hover step; a disabled control is dimmed once and shows not-allowed,
   by its prop or by a <fieldset disabled>. */
function ControlStates() {
  return (
    <Card>
      <Title>Field lines, pressed steps and the disabled look</Title>
      <Text sm secondary>
        Press and hold an item to see its pressed step. The third row is off by its{' '}
        <Code sm>disabled</Code> prop, the fourth by a <Code sm>{'<fieldset disabled>'}</Code>.
      </Text>
      <Row flexWrap>
        <Input aria-label="Name" placeholder="Name" />
        <Input secondary aria-label="Team" placeholder="Team" />
        <Input success aria-label="Code" defaultValue="AB-12" />
        <Select danger aria-label="Plan"><option>Free</option><option>Team</option></Select>
      </Row>
      <Row flexWrap>
        <Button tertiary>Tertiary</Button>
        <Button danger>Danger</Button>
        <Chip href="#states">Linked chip</Chip>
        <NavLink href="#states" wFit>Settings</NavLink>
        <Input ghost aria-label="Search" placeholder="Ghost field" />
      </Row>
      <Row flexWrap>
        <Button disabled>Save</Button>
        <NavLink disabled wFit>Settings</NavLink>
        <Select disabled aria-label="Plan"><option>Free</option></Select>
        <Label row><Checkbox disabled defaultChecked />Agree</Label>
      </Row>
      <fieldset disabled style={{ border: 0, margin: 0, padding: 0, minWidth: 0 }}>
        <Row flexWrap>
          <Button>Save</Button>
          <NavLink wFit>Settings</NavLink>
          <Select aria-label="Plan"><option>Free</option></Select>
          <Label row><Checkbox defaultChecked />Agree</Label>
        </Row>
      </fieldset>
    </Card>
  );
}

/* autosize on Input and Select: the field is as wide as its content. */
function Autosize() {
  return (
    <Card>
      <Title>Fields as wide as their content</Title>
      <Text sm secondary>
        <Code sm>autosize</Code> on <Code sm>Input</Code> and <Code sm>Select</Code> sizes the field to
        its text or selected option, up to the width of its container.
      </Text>
      <Row flexWrap>
        <Text>Show</Text>
        <Select autosize aria-label="Rows per page" defaultValue="10">
          <option>10</option>
          <option>100</option>
          <option>All of them</option>
        </Select>
        <Text>rows</Text>
      </Row>
      <Row flexWrap>
        <Input autosize placeholder="Type a tag" />
        <Input autosize aria-label="Weight" endSection="kg" defaultValue="72" />
        <Input autosize aria-label="Site" startSection="https://" defaultValue="vaneui.com" />
      </Row>
    </Card>
  );
}

export function ColorAndFieldShowcase() {
  return (
    <Col wFull>
      <SeedColors />
      <UserInvalid />
      <ControlStates />
      <Autosize />
    </Col>
  );
}
