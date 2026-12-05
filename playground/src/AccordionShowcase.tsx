import { useState } from 'react';
import {
  Accordion,
  AccordionItem,
  Badge,
  Button,
  Card,
  Code,
  Col,
  Row,
  Text,
  ThemeProvider,
  Title,
} from '../../src';

const ITEMS = [
  { title: 'What does it cost?', text: 'Nothing: the library is open source.' },
  { title: 'Does it need a build step?', text: 'Not with the prebuilt stylesheet. A Tailwind v4 build works too.' },
  { title: 'Can I theme it?', text: 'Yes, through ThemeProvider, CSS variables or both.' },
];

const faq = (props: Record<string, unknown> = {}) => (
  <Accordion {...props}>
    {ITEMS.map((item, index) => (
      <AccordionItem key={item.title} title={item.title} defaultOpen={index === 0 && props.multiple === undefined}>
        <Text>{item.text}</Text>
      </AccordionItem>
    ))}
  </Accordion>
);

export function AccordionShowcase() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Card>
        <Title>One item open at a time</Title>
        <Text sm secondary>
          Every item is a native details element sharing one name, so the browser closes the others.
          Enter and Space toggle the focused row, and find in page opens the item it finds.
        </Text>
        {faq()}
      </Card>

      <Card>
        <Title>Several items open</Title>
        <Text sm secondary><Code>multiple</Code> drops the shared name. The third item is disabled.</Text>
        <Accordion multiple>
          <AccordionItem title="First" defaultOpen>Open at first.</AccordionItem>
          <AccordionItem title="Second">Opens without closing the first.</AccordionItem>
          <AccordionItem title="Third" disabled>Never opens.</AccordionItem>
        </Accordion>
      </Card>

      <Card>
        <Title>Sizes</Title>
        <Text sm secondary>The inset, text, gap and corners follow the size.</Text>
        <Col>
          {(['xs', 'sm', 'md', 'lg', 'xl'] as const).map(size => (
            <Accordion key={size} {...{ [size]: true }}>
              <AccordionItem title={`Size ${size}`} defaultOpen>Content at {size}.</AccordionItem>
              <AccordionItem title="Another item">More content.</AccordionItem>
            </Accordion>
          ))}
        </Col>
      </Card>

      <Card>
        <Title>Variants and appearances</Title>
        <Text sm secondary>Outline, ghost and filled, then appearances.</Text>
        <Col>
          {faq()}
          {faq({ ghost: true })}
          {faq({ filled: true })}
          {faq({ success: true })}
          {faq({ danger: true, filled: true })}
          {faq({ accent: true, ghost: true })}
          {faq({ sharp: true })}
          {faq({ pill: true })}
        </Col>
      </Card>

      <Card>
        <Title>Controlled item</Title>
        <Text sm secondary>The item follows <Code>open</Code> and reports changes through <Code>onOpenChange</Code>.</Text>
        <Row>
          <Button onClick={() => setOpen(value => !value)}>{open ? 'Close' : 'Open'} the item</Button>
          <Badge success={open}>{open ? 'open' : 'closed'}</Badge>
        </Row>
        <Accordion>
          <AccordionItem title="Controlled" open={open} onOpenChange={setOpen}>Opened from outside.</AccordionItem>
        </Accordion>
      </Card>

      <Card>
        <Title>Real-world usage</Title>
        <Text sm secondary>Settings groups with rich titles and a loading state.</Text>
        <Accordion>
          <AccordionItem
            defaultOpen
            title={<Row><Text tag="span" fontSemibold>Notifications</Text><Badge success>On</Badge></Row>}
          >
            <Text>Email me when someone replies to a thread I follow.</Text>
            <Button sm>Manage</Button>
          </AccordionItem>
          <AccordionItem title={<Row><Text tag="span" fontSemibold>Billing</Text><Badge warning>Due</Badge></Row>}>
            <Text>Your plan renews on the first of the month.</Text>
          </AccordionItem>
        </Accordion>
        <Accordion skeleton>
          <AccordionItem title="Loading item one">Placeholder text for the content.</AccordionItem>
          <AccordionItem title="Loading item two">Placeholder text for the content.</AccordionItem>
        </Accordion>
      </Card>

      <Card>
        <Title>Theme defaults</Title>
        <Text sm secondary>A ThemeProvider turns on <Code>multiple</Code> and a bigger size for every Accordion below it.</Text>
        <ThemeProvider themeDefaults={{ accordion: { main: { multiple: true, lg: true, ghost: true } } }}>
          {faq()}
        </ThemeProvider>
      </Card>
    </>
  );
}
