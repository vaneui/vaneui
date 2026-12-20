import React from 'react';
import {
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
  Input,
  Kbd,
  Label,
  Link,
  Mark,
  NavLink,
  Radio,
  Row,
  Section,
  SegmentedControl,
  SegmentedControlItem,
  Select,
  Switch,
  Table,
  Tbody,
  Td,
  Text,
  Textarea,
  Th,
  Thead,
  Title,
  Tr,
} from '../../src';

const APPEARANCES = ['primary', 'accent', 'secondary', 'tertiary', 'success', 'danger', 'warning', 'info'] as const;
const VARIANTS = ['outline', 'filled', 'ghost'] as const;
export const CONTRAST_SCHEMES = ['light', 'dark', 'raised'] as const;

type Scheme = typeof CONTRAST_SCHEMES[number];

const on = (appearance: string, variant?: string) => ({ [appearance]: true, ...(variant ? { [variant]: true } : {}) });

/** Every component that shows text, in every appearance and variant, as one surface shows them. */
function Swatches({ scheme }: { scheme: Scheme }) {
  return (
    <Col>
      {VARIANTS.map(variant => (
        <Row flexWrap key={variant}>
          {APPEARANCES.map(a => (
            <React.Fragment key={a}>
              <Button {...on(a, variant)}>{a} {variant}</Button>
              <Badge {...on(a, variant)}>{a}</Badge>
              <Chip {...on(a, variant)}>{a}</Chip>
              <Code {...on(a, variant)}>{a}</Code>
              <Kbd {...on(a, variant)}>K</Kbd>
              <Avatar {...on(a, variant)} name={`${a} ${variant}`} />
            </React.Fragment>
          ))}
        </Row>
      ))}
      <Row flexWrap>
        {APPEARANCES.map(a => <Text key={a} {...on(a)}>{a} text</Text>)}
        {APPEARANCES.map(a => <Mark key={a} {...on(a)}>{a} mark</Mark>)}
        {/* the text roles (lead, label, caption, metric), spread so this file builds before Text takes them */}
        {['lead', 'label', 'caption', 'metric'].map(r => <Text key={r} {...{ [r]: true }}>{r} text 1,284</Text>)}
        <Link href={`#contrast-${scheme}`}>A link</Link>
        <Kbd>Ctrl</Kbd>
        <Code>inline code</Code>
      </Row>
      <Title>A title</Title>
      <Blockquote>A quote with its accent border.</Blockquote>
      {VARIANTS.map(variant => (
        <Row flexWrap itemsStart key={variant}>
          {APPEARANCES.map(a => (
            <Alert key={a} {...on(a, variant)}>
              <Col noGap>
                <Text fontSemibold>{a} {variant} alert</Text>
                <Text>The message under its title.</Text>
              </Col>
            </Alert>
          ))}
        </Row>
      ))}
      <Row flexWrap>
        <NavLink href={`#contrast-${scheme}-a`} wFit>A link in a list</NavLink>
        <NavLink href={`#contrast-${scheme}-b`} wFit active>The current page</NavLink>
        <NavLink href={`#contrast-${scheme}-c`} wFit secondary>Secondary</NavLink>
        <NavLink href={`#contrast-${scheme}-d`} wFit indicatorStart active>Marked</NavLink>
      </Row>
      <Breadcrumb>
        <BreadcrumbItem href={`#contrast-${scheme}-home`}>Home</BreadcrumbItem>
        <BreadcrumbItem>Current page</BreadcrumbItem>
      </Breadcrumb>
      <Row flexWrap>
        <SegmentedControl aria-label={`${scheme} period`} defaultValue="month">
          <SegmentedControlItem value="day">Day</SegmentedControlItem>
          <SegmentedControlItem value="month">Month</SegmentedControlItem>
        </SegmentedControl>
        <SegmentedControl accent filled aria-label={`${scheme} view`} defaultValue="list">
          <SegmentedControlItem value="list">List</SegmentedControlItem>
          <SegmentedControlItem value="grid">Grid</SegmentedControlItem>
        </SegmentedControl>
      </Row>
      <Table>
        <Thead><Tr><Th>Name</Th><Th>Status</Th></Tr></Thead>
        <Tbody><Tr><Td>Halcyon Labs</Td><Td>Active</Td></Tr></Tbody>
      </Table>
      <Field label="Email" description="We never share it." error="Enter an email address.">
        <Input defaultValue="ada@example.com" />
      </Field>
      <Row flexWrap itemsStart>
        <Input aria-label={`${scheme} name`} defaultValue="Ada Lovelace" />
        <Textarea aria-label={`${scheme} note`} defaultValue="A note" />
        <Select aria-label={`${scheme} region`} defaultValue="eu">
          <option value="eu">Europe</option>
        </Select>
        <Label row><Checkbox />Remember me</Label>
        <Label row><Radio name={`${scheme}-plan`} />Monthly</Label>
        <Label row><Switch />Notifications</Label>
      </Row>
    </Col>
  );
}

/** What a filled surface (a filled Card) holds: the text components inherit the fill's text color,
 *  the boxed ones paint their own surface. */
function OnFill({ scheme }: { scheme: Scheme }) {
  return (
    <Row flexWrap itemsStart>
      {APPEARANCES.map(a => (
        <Card key={a} {...on(a, 'filled')} data-testid={`contrast-${scheme}-fill-${a}`}>
          <Title>{a} fill</Title>
          <Text>Text on the fill with a <Link href={`#contrast-${scheme}-${a}`}>link</Link> and <Code>code</Code>.</Text>
          <Row flexWrap>
            <Button>Outline</Button>
            <Badge>Badge</Badge>
            <Chip>Chip</Chip>
          </Row>
        </Card>
      ))}
    </Row>
  );
}

/**
 * Contrast sweep: `contrast-sweep.spec.ts` runs the axe contrast rule (4.5:1 for text) over each
 * scheme: the light page, the dark page and a dark Card (the raised surface), each with the
 * components on the surface and inside a filled Card of every appearance.
 *
 * A new component or appearance that shows text goes in `Swatches`.
 */
export function ContrastFixtures() {
  return (
    <section data-testid="contrast-section">
      {CONTRAST_SCHEMES.map(scheme => {
        const content = (
          <Col>
            <Swatches scheme={scheme} />
            <OnFill scheme={scheme} />
          </Col>
        );
        return (
          <div key={scheme} data-testid={`contrast-${scheme}`} {...(scheme === 'light' ? undefined : { 'data-theme': 'dark' })}>
            {scheme === 'raised' ? <Section primary sm><Card>{content}</Card></Section> : <Section primary sm>{content}</Section>}
          </div>
        );
      })}
    </section>
  );
}
