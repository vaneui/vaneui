import { Card, Code, Col, Mark, Progress, Text, Title } from '../../src';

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

export function ScrollEffectsShowcase() {
  return (
    <Col>
      <HighlightDemo />
      <ProgressDemo />
    </Col>
  );
}
