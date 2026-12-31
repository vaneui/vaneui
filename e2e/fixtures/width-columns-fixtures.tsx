import type { CSSProperties, ReactElement, ReactNode } from 'react';
import {
  Accordion, AccordionItem, Alert, Blockquote, Button, Card, CardBody, Col, Field, Grid2, Grid3, Grid4, Grid5, Grid6, Img,
  Input, List, ListItem, PageTitle, Progress, Row, Section, SectionTitle, Select, Skeleton, Stack, Text, Textarea,
  ThemeProvider, Title,
} from '../../src';
import type { GridProps } from '../../src';
import { namedInUrl } from './sections';

type Flags = Record<string, unknown>;

const COPY = 'Payments are sent on the first working day of the month, once the bank has confirmed the account that receives them, and a receipt follows by email.';
const PIXEL = 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%221600%22 height=%22400%22/%3E';
const plans = <><option>Pro</option><option>Enterprise with yearly billing and a dedicated contact</option></>;

/** Every component that takes a maximum width, at its full width: by `wFull`, or by its own default. */
export const CAPPED: Record<string, (props: Flags) => ReactElement> = {
  card: props => <Card wFull {...props}><Text>{COPY}</Text></Card>,
  'card-parts': props => <Card wFull {...props}><CardBody><Text>{COPY}</Text></CardBody></Card>,
  row: props => <Row wFull {...props}><Text>{COPY}</Text></Row>,
  col: props => <Col wFull {...props}><Text>{COPY}</Text></Col>,
  stack: props => <Stack wFull {...props}><Text>{COPY}</Text></Stack>,
  section: props => <Section wFull {...props}><Text>{COPY}</Text></Section>,
  grid2: props => <Grid2 wFull {...props}><Text>{COPY}</Text><Text>{COPY}</Text></Grid2>,
  grid3: props => <Grid3 wFull {...props}><Text>{COPY}</Text><Text>{COPY}</Text></Grid3>,
  grid4: props => <Grid4 wFull {...props}><Text>{COPY}</Text><Text>{COPY}</Text></Grid4>,
  grid5: props => <Grid5 wFull {...props}><Text>{COPY}</Text><Text>{COPY}</Text></Grid5>,
  grid6: props => <Grid6 wFull {...props}><Text>{COPY}</Text><Text>{COPY}</Text></Grid6>,
  text: props => <Text wFull {...props}>{COPY}</Text>,
  title: props => <Title wFull {...props}>{COPY}</Title>,
  'section-title': props => <SectionTitle wFull {...props}>{COPY}</SectionTitle>,
  'page-title': props => <PageTitle wFull {...props}>{COPY}</PageTitle>,
  blockquote: props => <Blockquote wFull {...props}>{COPY}</Blockquote>,
  list: props => <List wFull {...props}><ListItem>{COPY}</ListItem></List>,
  input: props => <Input aria-label="Name" {...props} />,
  textarea: props => <Textarea aria-label="Notes" {...props} />,
  select: props => <Select aria-label="Plan" {...props}>{plans}</Select>,
  field: props => <Field wFull label="Email" description={COPY} {...props}><Input /></Field>,
  'field-control': props => <Field wFull type="email" label="Email" {...props} />,
  alert: props => <Alert {...props}><Text>{COPY}</Text></Alert>,
  accordion: props => <Accordion wFull {...props}><AccordionItem title={COPY} defaultOpen><Text>{COPY}</Text></AccordionItem></Accordion>,
  img: props => <Img wFull src={PIXEL} alt="" {...props} />,
  skeleton: props => <Skeleton {...props} />,
  progress: props => <Progress aria-label="Upload" value={40} {...props} />,
  button: props => <Button wFull {...props}>Create account</Button>,
};

/** Fields drawn in a box with other parts: the "$", the chevron, the error icon. */
export const BOXED: Record<string, (props: Flags) => ReactElement> = {
  prefix: props => <Input aria-label="Site" prefix="https://" {...props} />,
  suffix: props => <Input aria-label="Weight" suffix="kg" {...props} />,
  invalid: props => <Input aria-label="Email" invalid {...props} />,
  'prefix-invalid': props => <Input aria-label="Price" prefix="$" invalid {...props} />,
  select: props => <Select aria-label="Plan" {...props}>{plans}</Select>,
  'select-prefix': props => <Select aria-label="Plan" prefix="$" {...props}>{plans}</Select>,
};

/** The px of each named maximum, with a root font size of 16px. */
export const MAX_WIDTHS = { maxWXs: 320, maxWSm: 384, maxWMd: 448, maxWLg: 512, maxWXl: 576 };
export const SIZES = ['xs', 'sm', 'md', 'lg', 'xl'] as const;

/** A box of a set width that a phone's screen cuts instead of growing. */
const Space = ({ id, width, children }: { id: string; width: number; children: ReactNode }) => (
  <div style={{ overflow: 'hidden' }}><div style={{ width }} data-testid={id}>{children}</div></div>
);

/** Capped components in a box wider than the maximum, in one narrower, and on the page itself. */
export function MaxWidthFixtures() {
  if (!namedInUrl('MaxWidthFixtures')) return <section data-testid="max-width-section" />;
  const cap = { maxWMd: true };
  return (
    <section data-testid="max-width-section" style={{ minWidth: 0 }}>
      {Object.entries(CAPPED).map(([name, component]) => (
        <div key={name}>
          <Space id={`mw-wide-${name}`} width={1000}>{component(cap)}</Space>
          <Space id={`mw-narrow-${name}`} width={300}>{component(cap)}</Space>
          <div data-testid={`mw-page-${name}`}>{component(cap)}</div>
        </div>
      ))}

      {Object.keys(MAX_WIDTHS).map(key => (
        <Space key={key} id={`mw-key-${key}`} width={1000}><Card wFull {...{ [key]: true }}>Sign in</Card></Space>
      ))}
      {SIZES.map(size => (
        <Space key={size} id={`mw-size-${size}`} width={1000}><Card wFull {...{ [size]: true }} {...cap}>Sign in</Card></Space>
      ))}
      {SIZES.map(size => (
        <Space key={size} id={`mw-prose-${size}`} width={1600}><Text {...{ [size]: true, maxWProse: true }}>{COPY.repeat(2)}</Text></Space>
      ))}
      <Space id="mw-prose-narrow" width={300}><Text maxWProse>{COPY}</Text></Space>

      {Object.entries(BOXED).map(([name, component]) => (
        <div key={name}>
          <Space id={`mw-boxed-${name}`} width={1000}>{component(cap)}</Space>
          <ThemeProvider themeDefaults={{ input: cap, select: cap }}>
            <Space id={`mw-boxed-provider-${name}`} width={1000}>{component({})}</Space>
          </ThemeProvider>
          <Space id={`mw-boxed-narrow-${name}`} width={300}>{component(cap)}</Space>
        </div>
      ))}

      {Object.entries({ short: 'Ada', middle: 'Ada Lovelace, London', long: COPY }).map(([length, value]) => (
        <div key={length}>
          <Space id={`mw-autosize-input-${length}`} width={1000}><Input autosize maxWXs aria-label="Name" defaultValue={value} /></Space>
          <Space id={`mw-autosize-prefix-${length}`} width={1000}><Input autosize maxWXs aria-label="Name" prefix="@" defaultValue={value} /></Space>
          <Space id={`mw-autosize-select-${length}`} width={1000}><Select autosize maxWXs aria-label="Name"><option>{value}</option></Select></Space>
        </div>
      ))}

      <Space id="mw-screen-card" width={1000}><Card wScreen {...cap}>Sign in</Card></Space>
      <Space id="mw-screen-input" width={1000}><Input wScreen {...cap} aria-label="Name" /></Space>
      <Space id="mw-class-card" width={1000}><Card wFull {...cap} className="max-w-40">Sign in</Card></Space>
      <Space id="mw-truncate-wide" width={1000}><Text wFit truncate {...cap}>{COPY}</Text></Space>
      <Space id="mw-truncate-narrow" width={300}><Text wFit truncate {...cap}>{COPY}</Text></Space>
      <Space id="mw-picture-wide" width={1000}><Img src={PIXEL} alt="" {...cap} /></Space>
      <Space id="mw-picture-narrow" width={300}><Img src={PIXEL} alt="" {...cap} /></Space>
      <Space id="mw-picture-class" width={1000}><Img src={PIXEL} alt="" className="max-w-xs md:max-w-lg" /></Space>
      <Space id="mw-autosize-narrow" width={300}><Input autosize maxWMd aria-label="Name" defaultValue={COPY} /></Space>
      <Col data-testid="mw-in-col"><Card wFull {...cap}>Sign in</Card></Col>
      <Row data-testid="mw-in-row"><Card wFull {...cap}>Sign in</Card></Row>
    </section>
  );
}

const GRIDS = { 2: Grid2, 3: Grid3, 4: Grid4, 5: Grid5, 6: Grid6 };
export type Columns = { 1280: number; 900: number; 375: number };
type Shape = { n: keyof typeof GRIDS; props: Flags; columns: Columns };

/** The columns each Grid shows by itself: 2 to 6 at 1280px, these on a tablet and on a phone. */
const OWN: Record<keyof typeof GRIDS, { tablet: number; phone: number }> = {
  2: { tablet: 2, phone: 1 }, 3: { tablet: 2, phone: 1 }, 4: { tablet: 2, phone: 2 }, 5: { tablet: 3, phone: 2 }, 6: { tablet: 4, phone: 2 },
};
const NS = [2, 3, 4, 5, 6] as const;
const TABLET = [undefined, 1, 2, 3, 4];
const PHONE = [undefined, 1, 2, 3];

const flagsOf = (tablet?: number, phone?: number): Flags => ({
  ...(tablet ? { [`tabletCols${tablet}`]: true } : {}), ...(phone ? { [`mobileCols${phone}`]: true } : {}),
});
const shapes: Shape[] = NS.flatMap(n => TABLET.flatMap(tablet => PHONE.flatMap(phone => {
  const props = flagsOf(tablet, phone);
  const own = OWN[n];
  // a tablet's count holds a phone's own count down, and an explicit one of the phone wins
  const plain: Shape = { n, props, columns: { 1280: n, 900: tablet ?? own.tablet, 375: phone ?? Math.min(own.phone, tablet ?? 6) } };
  const whole: Shape = { n, props: { noCollapse: true, ...props }, columns: { 1280: n, 900: tablet ?? n, 375: phone ?? tablet ?? n } };
  // what a phone shows is not said for a tablet's count above the grid's own, without one for the phone
  return phone === undefined && (tablet ?? 0) > n ? [plain] : [plain, whole];
})));
export const GRID_SHAPES: Record<string, Shape> = Object.fromEntries(
  shapes.map(shape => [`Grid${shape.n} ${Object.keys(shape.props).join(' ')}`.trim(), shape]),
);

const CELLS = 12;
const cells = Array.from({ length: CELLS }, (_, i) => <div key={i}>{i === 1 ? 'halcyon-labs-production' : i + 1}</div>);
const small = { '--grid-min': '5rem' } as CSSProperties;

/** Grids with a set count on a phone or a tablet; 12 cells each, so a row of any count is full. */
export function GridColsFixtures() {
  if (!namedInUrl('GridColsFixtures')) return <section data-testid="grid-cols-section" />;
  const Fit = (props: GridProps & Flags) => <Grid6 autoFit style={small} {...props}>{cells}</Grid6>;
  return (
    <section data-testid="grid-cols-section" style={{ minWidth: 0 }}>
      {Object.entries(GRID_SHAPES).map(([name, { n, props }]) => {
        const Grid = GRIDS[n];
        return <Grid key={name} data-testid={`gc ${name}`} {...props}>{cells}</Grid>;
      })}
      <Fit data-testid="gc-fit" />
      <Fit data-testid="gc-fit-phone" mobileCols1 />
      <Fit data-testid="gc-fit-tablet" tabletCols2 />
      <Fit data-testid="gc-fit-both" tabletCols4 mobileCols2 />

      <Grid4 divided tabletCols3 mobileCols1 data-testid="gc-divided">{cells.slice(0, 5)}</Grid4>
      <Grid6 divided tabletCols4 mobileCols3 data-testid="gc-divided-many">{cells.slice(0, 7)}</Grid6>

      <ThemeProvider themeDefaults={{ grid4: { mobileCols1: true, tabletCols3: true } }}>
        <Grid4 data-testid="gc-provider">{cells}</Grid4>
        <Grid4 mobileCols1={false} tabletCols3={false} data-testid="gc-provider-off">{cells}</Grid4>
      </ThemeProvider>
      <Grid4 mobileCols1 className="max-mobile:grid-cols-4" data-testid="gc-class">{cells}</Grid4>
    </section>
  );
}
