import type { DividerProps, RowProps, ThemeExtraClasses } from '../../src';
import { Avatar, Badge, Button, Card, CardBody, CardFooter, CardHeader, Col, Divider, Row, Stack, Text, ThemeProvider } from '../../src';
import { namedInUrl } from './sections';

/** The rows whose vertical Divider is as tall as they are, by the end of the Divider's test id. */
export const TALL_DIVIDER_ROWS = [
  'default', 'start', 'end', 'baseline', 'stretch', 'set-height', 'padded', 'divider-padded', 'tall-child',
  'card', 'nested', 'provider', 'stack-row', 'card-header', 'card-footer', 'plain-box',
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
      <div style={{ display: 'flex', height: 80 }}>{sides('plain-box')}</div>

      {/* an alignSelf prop, on a Divider with a height of its own, so that its place shows */}
      <Row style={{ height: 80 }}>{sides('self-start', { alignSelfStart: true, style: { height: 20 } })}</Row>
      <Row itemsStart style={{ height: 80 }}>{sides('self-center', { alignSelfCenter: true, style: { height: 20 } })}</Row>
      <Row style={{ height: 80 }}>{sides('self-end', { alignSelfEnd: true, style: { height: 20 } })}</Row>

      {/* a height of its own keeps the Divider where the Row puts it */}
      <Row style={{ height: 80 }}>{sides('own-style', { style: { height: 16 } })}</Row>
      <Row style={{ height: 80 }}>{sides('own-class', { className: 'h-4' })}</Row>

      {/* a class of the app, whose CSS the spec adds */}
      <Row style={{ height: 80 }}>{sides('app-class', { className: 'sep' })}</Row>
      <Row><Button xl>Before</Button>{sides('app-class-auto', { className: 'sep' })}</Row>
      <Row itemsEnd style={{ height: 80 }}>{sides('app-class-end', { className: 'sep' })}</Row>
      <ThemeProvider extraClasses={{ divider: { vertical: 'sep' } }}>
        <Row style={{ height: 80 }}>{sides('app-extra')}</Row>
      </ThemeProvider>
      <ThemeProvider themeDefaults={{ divider: { vertical: true } }} extraClasses={{ divider: { vertical: 'sep' } }}>
        <Row style={{ height: 80 }}><Text>Before</Text><Divider data-testid="vd-app-provider" /><Text>After</Text></Row>
      </ThemeProvider>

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

/** What an app writes on a Divider, and the classes its provider adds to the Dividers below it. */
type Styled = { props?: DividerProps; extra?: ThemeExtraClasses['divider'] };

/** The ways an app gives a Divider a height of 16px. The spec writes the CSS of `sep`. */
export const APP_HEIGHTS = {
  'height in style': { props: { style: { height: 16 } } },
  'block-size in style': { props: { style: { blockSize: 16 } } },
  'class': { props: { className: 'sep' } },
  'provider class': { extra: { vertical: 'sep' } },
  'provider class for a default prop': { extra: { md: 'sep' } },
  'utility': { props: { className: 'h-4' } },
  'provider utility': { extra: { vertical: 'h-4' } },
} satisfies Record<string, Styled>;

/** The ways its own Tailwind build adds, declared in tailwind-consumer.css. */
export const APP_BUILD_HEIGHTS = {
  '@utility': { props: { className: 'sep-line' } },
  'provider @utility': { extra: { vertical: 'sep-line' } },
  'theme key': { props: { className: 'h-sep' } },
  'provider theme key': { extra: { vertical: 'h-sep' } },
} satisfies Record<string, Styled>;

/** The most a line may take, 16px. */
export const APP_MAX_HEIGHTS = {
  'max-height in style': { props: { style: { maxHeight: 16 } } },
  'max-height utility': { props: { className: 'max-h-4' } },
} satisfies Record<string, Styled>;

/** The least it takes, 24px. */
export const APP_MIN_HEIGHTS = {
  'min-height in style': { props: { style: { minHeight: 24 } } },
  'min-height utility': { props: { className: 'min-h-6' } },
} satisfies Record<string, Styled>;

/** Classes that set no height. The spec writes the CSS of `tint`. */
export const APP_LOOKS = {
  'color class': { props: { className: 'tint' } },
  'margin utility': { props: { className: 'mx-2' } },
  'provider color class': { extra: { vertical: 'tint' } },
} satisfies Record<string, Styled>;

/** Dividers whose height nothing of the app can change: `line-height` is no height. */
export const BARE_DIVIDERS = {
  'nothing': {},
  'empty class': { props: { className: '' } },
  'other style': { props: { style: { opacity: 0.9, lineHeight: 1 } } },
  'provider class for horizontal ones': { extra: { horizontal: 'sep' } },
} satisfies Record<string, Styled>;

/** The style with a height on phones alone. */
export const PHONE_HEIGHT = 'phone utility';

const TALL: RowProps = { style: { height: 80 } };

type DividerRow = { row?: RowProps; line?: DividerProps; place: 'start' | 'middle' | 'end' | 'baseline' };

/** Rows by the props that place a Divider, and where 1.20.2 drew a line of 16px in each. */
export const DIVIDER_ROWS: Record<string, DividerRow> = {
  'as tall as its items': { place: 'middle' },
  'with a height': { row: TALL, place: 'middle' },
  'itemsStart': { row: { ...TALL, itemsStart: true }, place: 'start' },
  'itemsEnd': { row: { ...TALL, itemsEnd: true }, place: 'end' },
  'itemsStretch': { row: { ...TALL, itemsStretch: true }, place: 'start' },
  'itemsBaseline': { row: { itemsBaseline: true }, place: 'baseline' },
  'itemsBaseline with a height': { row: { ...TALL, itemsBaseline: true }, place: 'baseline' },
  'rowReverse': { row: { ...TALL, rowReverse: true }, place: 'middle' },
  'mobileStack': { row: { mobileStack: true }, place: 'middle' },
  'mobileStack itemsEnd': { row: { mobileStack: true, itemsEnd: true }, place: 'end' },
  // 1.20.2 had none of these props on a Divider
  'alignSelfStart': { row: TALL, line: { alignSelfStart: true }, place: 'start' },
  'alignSelfCenter': { row: { ...TALL, itemsStart: true }, line: { alignSelfCenter: true }, place: 'middle' },
  'alignSelfEnd': { row: TALL, line: { alignSelfEnd: true }, place: 'end' },
  'alignSelfStretch': { row: TALL, line: { alignSelfStretch: true }, place: 'start' },
  'alignSelfBaseline': { row: TALL, line: { alignSelfBaseline: true }, place: 'start' },
};

const STYLED: Record<string, Styled> = {
  ...APP_HEIGHTS, ...APP_BUILD_HEIGHTS, ...APP_MAX_HEIGHTS, ...APP_MIN_HEIGHTS, ...APP_LOOKS, ...BARE_DIVIDERS,
  [PHONE_HEIGHT]: { props: { className: 'max-mobile:h-4' } },
};

/** Every style in every row, at `vd-<style> / <row>`. */
export function StyledDividerFixtures() {
  if (!namedInUrl('StyledDividerFixtures')) return null;
  return (
    <section data-testid="styled-divider-section">
      {Object.entries(STYLED).map(([style, { props, extra }]) => (
        <ThemeProvider key={style} extraClasses={extra && { divider: extra }}>
          {Object.entries(DIVIDER_ROWS).map(([name, { row, line }]) => (
            <Row key={name} {...row}>
              <Button xl>Before</Button>
              {sides(`${style} / ${name}`, { ...line, ...props })}
            </Row>
          ))}
        </ThemeProvider>
      ))}
    </section>
  );
}
