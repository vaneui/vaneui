import { Avatar, Badge, Button, Card, CardBody, CardFooter, CardHeader, Col, Divider, Row, Stack, Text, ThemeProvider } from '../../src';

/** The rows whose vertical Divider is as tall as they are, by the end of the Divider's test id. */
export const TALL_DIVIDER_ROWS = [
  'default', 'start', 'end', 'baseline', 'stretch', 'set-height', 'padded', 'divider-padded', 'tall-child',
  'card', 'nested', 'provider', 'stack-row', 'card-header', 'card-footer',
] as const;

const sides = (id: string, props: object = {}) => (
  <>
    <Text>Before</Text>
    <Divider vertical {...props} data-testid={`vd-${id}`} />
    <Text>After</Text>
  </>
);

/** Vertical Dividers in rows and columns, whose boxes the spec compares with the box of their parent. */
export function VerticalDividerFixtures() {
  return (
    <section data-testid="vertical-divider-section">
      <Row>{sides('default')}</Row>
      <Row itemsStart>{sides('start')}</Row>
      <Row itemsEnd>{sides('end')}</Row>
      <Row itemsBaseline>{sides('baseline')}</Row>
      <Row itemsStretch>{sides('stretch')}</Row>
      <Row style={{ height: 80 }}>{sides('set-height')}</Row>
      <Row padding>{sides('padded')}</Row>
      <Row><Button xl>Before</Button>{sides('divider-padded', { padding: true })}</Row>
      <Row><Button xl>Before</Button>{sides('tall-child')}</Row>
      <Card><Row>{sides('card')}</Row></Card>
      <Row><Row>{sides('nested')}</Row></Row>
      <ThemeProvider themeDefaults={{ divider: { vertical: true } }}>
        <Row><Text>Before</Text><Divider data-testid="vd-provider" /><Text>After</Text></Row>
      </ThemeProvider>
      <Stack row>{sides('stack-row')}</Stack>
      <Card>
        <CardHeader>{sides('card-header')}</CardHeader>
        <CardBody><Text>Body</Text></CardBody>
        <CardFooter>{sides('card-footer')}</CardFooter>
      </Card>

      {/* an alignSelf prop, on a Divider with a height of its own, so that its place shows */}
      <Row style={{ height: 80 }}>{sides('self-start', { alignSelfStart: true, style: { height: 20 } })}</Row>
      <Row itemsStart style={{ height: 80 }}>{sides('self-center', { alignSelfCenter: true, style: { height: 20 } })}</Row>
      <Row style={{ height: 80 }}>{sides('self-end', { alignSelfEnd: true, style: { height: 20 } })}</Row>

      {/* a height of its own keeps the Divider where the Row puts it */}
      <Row style={{ height: 80 }}>{sides('own-style', { style: { height: 16 } })}</Row>
      <Row style={{ height: 80 }}>{sides('own-class', { className: 'h-4' })}</Row>

      {/* classes of the app, whose CSS the spec adds: `sep` has a height, `tint` has none */}
      <Row style={{ height: 80 }}>{sides('app-class', { className: 'sep' })}</Row>
      <Row><Button xl>Before</Button>{sides('app-class-auto', { className: 'sep' })}</Row>
      <Row itemsEnd style={{ height: 80 }}>{sides('app-class-end', { className: 'sep' })}</Row>
      <ThemeProvider extraClasses={{ divider: { vertical: 'sep' } }}>
        <Row style={{ height: 80 }}>{sides('app-extra')}</Row>
      </ThemeProvider>
      <ThemeProvider themeDefaults={{ divider: { vertical: true } }} extraClasses={{ divider: { vertical: 'sep' } }}>
        <Row style={{ height: 80 }}><Text>Before</Text><Divider data-testid="vd-app-provider" /><Text>After</Text></Row>
      </ThemeProvider>
      <Row><Button xl>Before</Button>{sides('app-tint', { className: 'tint' })}</Row>

      {/* the line of a timeline: in a column it takes the free height and stays under the mark */}
      <Row itemsStretch>
        <Col itemsCenter noGap data-testid="vd-column">
          <Avatar name="Ada" />
          <Divider vertical flex1 data-testid="vd-timeline" />
        </Col>
        <Col><Badge>Shipped</Badge><Text>One</Text><Text>Two</Text><Text>Three</Text></Col>
      </Row>

      <Row data-testid="vd-horizontal-row"><Text>Before</Text><Divider flex1 data-testid="vd-horizontal" /><Text>After</Text></Row>
    </section>
  );
}
