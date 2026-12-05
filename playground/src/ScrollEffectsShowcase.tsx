import { Badge, Button, Card, Chip, Code, Col, Mark, Menu, MenuItem, Progress, Row, Text, Title } from '../../src';

const LINES = Array.from({ length: 24 }, (_, i) => `Item ${i + 1}`);

function HighlightDemo() {
  return (
    <Card>
      <Title>Mark: scrollHighlight</Title>
      <Text sm secondary>
        <Code sm>scrollHighlight</Code> sweeps the highlight in from the start of the line as the mark
        scrolls into view, in the mark&apos;s own color. Without scroll-driven animations, or with
        reduced motion, the highlight shows in full.
      </Text>
      <Col>
        <Text>
          A plain <Mark>mark</Mark> is highlighted from the start. With the prop, the{' '}
          <Mark scrollHighlight>highlight grows as this line moves up the screen</Mark>, and it is
          complete once the line passes the middle of the viewport.
        </Text>
        <Text>
          Any appearance and variant work: <Mark success scrollHighlight>success outline</Mark>,{' '}
          <Mark danger filled scrollHighlight>danger filled</Mark> and{' '}
          <Mark info scrollHighlight>info</Mark>.
        </Text>
        <Text dir="rtl">
          في النص من اليمين إلى اليسار <Mark scrollHighlight>يبدأ التظليل من اليمين</Mark> مع التمرير.
        </Text>
      </Col>
    </Card>
  );
}

function ProgressDemo() {
  return (
    <Card>
      <Title>Progress: scrollProgress</Title>
      <Text sm secondary>
        <Code sm>scrollProgress</Code> makes the fill follow the page&apos;s scroll position: empty at
        the top, full at the bottom. It needs no <Code sm>value</Code>, is hidden from assistive tech
        (the scrollbar already tells the position) and is not shown in browsers without
        scroll-driven animations. The bar pinned to the top of this page is one.
      </Text>
      <Progress scrollProgress xs sharp style={{ position: 'fixed', top: 0, left: 0, right: 0, zIndex: 50 }} />
      <Col>
        <Progress scrollProgress />
        <Progress scrollProgress success lg />
        <div dir="rtl"><Progress scrollProgress info /></div>
      </Col>
    </Card>
  );
}

function ShadowDemo() {
  return (
    <Card>
      <Title>Layout: scrollShadow</Title>
      <Text sm secondary>
        <Code sm>scrollShadow</Code> on a Section, Container, Row, Col, Stack or Card fades a drop
        shadow in over the first 32px of page scroll, so a sticky header lifts off the content under
        it. At the top of the page the component keeps its own shadow, if any. Set{' '}
        <Code sm>--scroll-shadow</Code> for another shadow. Without scroll-driven animations there is
        no shadow.
      </Text>
      <Row sticky primary scrollShadow justifyBetween>
        <Text fontSemibold>Sticky header</Text>
        <Badge>scrollShadow</Badge>
      </Row>
      {Array.from({ length: 6 }, (_, i) => (
        <Text key={i}>
          Content scrolls under the header. Scroll back to the top of the page and the shadow fades
          out; scroll down again and it returns within the first 32px.
        </Text>
      ))}
    </Card>
  );
}

function FadeDemo() {
  return (
    <Card>
      <Title>Scroll boxes: scrollFade</Title>
      <Text sm secondary>
        <Code sm>scrollFade</Code> on a Col, Stack, Row, Card, ModalBody or Popup fades the edges of a
        scroll box where more content is scrolled away: the end at the top, both edges in the middle,
        the start at the end. The box needs a height and overflow. A Row fades along the inline axis.
        Menu dropdowns fade by default. <Code sm>--scroll-fade-size</Code> sets the length (1.5rem).
      </Text>
      <Row itemsStart tabletStack>
        <Col scrollFade overflowYAuto tabIndex={0} role="region" aria-label="Fading list" style={{ height: 200 }} className="w-56">
          {LINES.map(line => <Text key={line}>{line}</Text>)}
        </Col>
        <Card scrollFade overflowYAuto tabIndex={0} role="region" aria-label="Fading card" style={{ height: 200 }} className="w-64">
          {LINES.map(line => <Text key={line}>{line} in a Card, whose border stays</Text>)}
        </Card>
        <Menu trigger={<Button>Long menu</Button>}>
          {LINES.map(line => <MenuItem key={line}>{line}</MenuItem>)}
        </Menu>
      </Row>
      <Row scrollFade overflowXAuto tabIndex={0} role="region" aria-label="Fading row">
        {LINES.map(line => <Chip key={line} noShrink>{line}</Chip>)}
      </Row>
    </Card>
  );
}

export function ScrollEffectsShowcase() {
  return (
    <Col>
      <HighlightDemo />
      <ProgressDemo />
      <ShadowDemo />
      <FadeDemo />
    </Col>
  );
}
