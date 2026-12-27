import {
  Accordion,
  AccordionItem,
  Alert,
  Avatar,
  Badge,
  Breadcrumb,
  BreadcrumbItem,
  Button,
  Card,
  Chip,
  Col,
  IconButton,
  Input,
  NavLink,
  Row,
  SegmentedControl,
  SegmentedControlItem,
  Table,
  Tbody,
  Td,
  Text,
  Th,
  Thead,
  Title,
  Tr,
} from '../../src';

const SIZES = ['xs', 'sm', 'md', 'lg', 'xl'] as const;
const APPEARANCES = ['primary', 'accent', 'secondary', 'tertiary', 'success', 'danger', 'warning', 'info'] as const;

const Plus = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
    <path d="M12 5v14M5 12h14" />
  </svg>
);

/* One scale: the controls of a size share one height (24 / 32 / 36 / 40 / 48px) and one icon,
   a Chip is as tall as a Badge, the surfaces share one corner curve and one padding curve, and
   every hover moves the background one lightness step (0.045 and 0.08 pressed in light, 0.08 and
   0.14 in dark). Hover the rows below in both schemes. */
export function ScaleShowcase() {
  return (
    <>
      <Card>
        <Title>Controls of one size line up</Title>
        <Text sm secondary>
          A Button, IconButton, Input, NavLink and Avatar of a size are the same height; a Chip is as
          tall as a Badge.
        </Text>
        {SIZES.map(size => {
          const s = { [size]: true };
          return (
            <Row key={size} flexWrap>
              <Button {...s}><Plus /> Button</Button>
              <IconButton {...s} aria-label="Add"><Plus /></IconButton>
              <Input {...s} aria-label={`Input ${size}`} placeholder={size} className="w-32" />
              <NavLink {...s} href="#scale" wFit><Plus /> NavLink</NavLink>
              <Avatar {...s} name="Ada Lovelace" />
              <Chip {...s}>Chip</Chip>
              <Badge {...s}>Badge</Badge>
            </Row>
          );
        })}
      </Card>

      <Row itemsStretch tabletStack>
        {(['light', 'dark'] as const).map(scheme => (
          <div key={scheme} data-theme={scheme} className="flex flex-1">
            <Card className="flex-1">
              <Title>Hover and pressed steps ({scheme})</Title>
              {(['outline', 'filled', 'ghost'] as const).map(variant => (
                <Row key={variant} flexWrap>
                  {APPEARANCES.map(appearance => (
                    <Button key={appearance} {...{ [variant]: true, [appearance]: true }}>{appearance}</Button>
                  ))}
                </Row>
              ))}
              <Breadcrumb>
                <BreadcrumbItem href="#scale">Home</BreadcrumbItem>
                <BreadcrumbItem href="#scale">Projects</BreadcrumbItem>
                <BreadcrumbItem>Settings</BreadcrumbItem>
              </Breadcrumb>
              <SegmentedControl aria-label={`View (${scheme})`} defaultValue="list">
                <SegmentedControlItem value="list">List</SegmentedControlItem>
                <SegmentedControlItem value="board">Board</SegmentedControlItem>
                <SegmentedControlItem value="calendar">Calendar</SegmentedControlItem>
              </SegmentedControl>
              <Table hoverable>
                <Thead><Tr><Th>Plan</Th><Th textRight>Seats</Th></Tr></Thead>
                <Tbody>
                  <Tr><Td>Team</Td><Td textRight>12</Td></Tr>
                  <Tr><Td>Business</Td><Td textRight>48</Td></Tr>
                </Tbody>
              </Table>
            </Card>
          </div>
        ))}
      </Row>

      <Card>
        <Title>Surfaces on one curve</Title>
        <Text sm secondary>
          Cards pad 12 / 16 / 24 / 32 / 40px (less on a tablet and a phone); an Alert pads like a
          Popup; a surface has 8 / 10 / 12 / 14 / 16px corners, an Alert tighter ones, 6 / 7 / 8 / 10
          / 12px; text in an Accordion reads at the panel scale.
        </Text>
        <Row itemsStart flexWrap>
          {SIZES.map(size => (
            <Card key={size} {...{ [size]: true }}>
              <Text>Card {size}</Text>
            </Card>
          ))}
        </Row>
        <Col>
          <Alert info>
            <Text>An Alert pads like a Popup of its size, and its corners are tighter than a Card's.</Text>
          </Alert>
          <Accordion>
            <AccordionItem title="Accordion rows take a Card's inline inset" defaultOpen>
              <Text>The content reads at the panel scale: 14px on a 20px line.</Text>
            </AccordionItem>
            <AccordionItem title="A second row">
              <Text>Open one row, and the other closes.</Text>
            </AccordionItem>
          </Accordion>
        </Col>
      </Card>
    </>
  );
}
