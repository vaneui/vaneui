import React, { useRef } from 'react';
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
  Checkbox,
  Chip,
  Code,
  Col,
  IconButton,
  Input,
  Kbd,
  Link,
  MenuItem,
  ModalCloseButton,
  NavLink,
  Popup,
  Radio,
  Row,
  Section,
  SegmentedControl,
  SegmentedControlItem,
  Select,
  Stack,
  Switch,
  Table,
  Tbody,
  Td,
  Text,
  Textarea,
  Tr,
} from '../../src';
import { namedInUrl } from './sections';

// The outline Alert on a tint (alert-tint.spec.ts). Every part the spec reads carries a unique
// `data-at` key, `<region>/<set>/<part>`, so one read of the page returns them all.

const APPEARANCES = ['primary', 'secondary', 'tertiary', 'accent', 'success', 'danger', 'warning', 'info'] as const;
const NEUTRAL = ['primary', 'secondary', 'tertiary'] as const;
const STATUS = ['accent', 'success', 'danger', 'warning', 'info'] as const;
const SIZES = ['xs', 'sm', 'md', 'lg', 'xl'] as const;
const VARIANTS = ['outline', 'filled', 'ghost'] as const;

/** Where the Alerts sit: the light page, a light Card, the dark page and a dark Card. */
const REGIONS = ['light', 'card', 'dark', 'raised'] as const;
type Region = typeof REGIONS[number];
type Scheme = 'light' | 'dark';
const schemeOf = (region: Region): Scheme => (region === 'light' || region === 'card' ? 'light' : 'dark');

const InfoIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" {...props}>
    <circle cx="12" cy="12" r="10" /><path d="M12 16v-4M12 8h.01" />
  </svg>
);
const CloseIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
    <path d="M18 6 6 18M6 6l12 12" />
  </svg>
);

const on = (appearance: string) => ({ [appearance]: true });
const at = (key: string) => ({ 'data-at': key });

/** An Alert with everything a message holds: an icon, a title, a description with a link, and the
 *  controls and labels of its own appearance; `scheme` puts data-theme on the Alert itself. */
function MessageAlert({ id, appearance, scheme, ...look }: { id: string; appearance: string; scheme?: Scheme } & Record<string, unknown>) {
  return (
    <Alert {...on(appearance)} {...look} {...at(`${id}/alert`)} {...(scheme ? { 'data-theme': scheme } : undefined)}>
      <InfoIcon {...at(`${id}/icon`)} />
      <Col noGap>
        <Text {...at(`${id}/title`)}>Your plan changes on Friday</Text>
        <Text {...at(`${id}/description`)}>Seats stay as they are. <Link href="#alert" {...at(`${id}/link`)}>See the new prices</Link></Text>
        <Row flexWrap>
          <Button {...on(appearance)} {...at(`${id}/button`)}>Review</Button>
          <IconButton {...on(appearance)} aria-label="Dismiss" {...at(`${id}/iconButton`)}><CloseIcon /></IconButton>
          <Badge {...on(appearance)} {...at(`${id}/badge`)}>Plan</Badge>
          <Chip {...on(appearance)} {...at(`${id}/chip`)}>Billing</Chip>
        </Row>
      </Col>
    </Alert>
  );
}

/** One appearance in a region: the Alert above, a plain message, tertiary text, the other variants,
 *  an Alert without its border and one with an inset ring, and the Card of the same appearance (which paints the full tint). */
function AppearanceSet({ region, appearance }: { region: Region; appearance: string }) {
  const id = (set: string) => `${region}/${appearance}-${set}`;
  const a = on(appearance);
  return (
    <Col sm>
      <MessageAlert id={id('message')} appearance={appearance} />
      <Alert {...a} {...at(`${id('plain')}/alert`)}>Your trial ends in three days.</Alert>
      <Alert {...a}><Text tertiary {...at(`${id('tertiary')}/text`)}>Sent two minutes ago</Text></Alert>
      <Alert {...a} filled {...at(`${id('filled')}/alert`)}>Filled</Alert>
      <Alert {...a} ghost {...at(`${id('ghost')}/alert`)}>Ghost</Alert>
      <Alert {...a} noBorder {...at(`${id('noBorder')}/alert`)}>No border</Alert>
      <Alert {...a} noBorder insetRing {...at(`${id('ring')}/alert`)}>Inset ring</Alert>
      <Card {...a} {...at(`${id('card')}/card`)}><Text>Card</Text></Card>
      <Card {...a} filled {...at(`${id('cardFilled')}/card`)}><Text>Filled Card</Text></Card>
    </Col>
  );
}

/** An Alert of every size in each variant, next to the Card of that size: the corners. */
function CornerSets({ region }: { region: Region }) {
  return SIZES.map(size => (
    <React.Fragment key={size}>
      {VARIANTS.map(variant => <Alert key={variant} {...on(size)} {...on(variant)} {...at(`${region}/corner-${size}/${variant}`)}>Saved</Alert>)}
      <Card {...on(size)} {...at(`${region}/corner-${size}/card`)}><Text>Card</Text></Card>
    </React.Fragment>
  ));
}

/** The components that paint the tertiary gray as their own surface. */
function GrayParts({ id }: { id: string }) {
  const k = (part: string) => at(`${id}/${part}`);
  return (
    <>
      <Button secondary {...k('button')}>Dismiss</Button>
      <IconButton secondary aria-label="Close" {...k('iconButton')}><CloseIcon /></IconButton>
      <Badge {...k('badge')}>Beta</Badge>
      <Chip {...k('chip')}>Billing</Chip>
      <Badge href="#alert" {...k('badgeLink')}>New</Badge>
      <Chip href="#alert" {...k('chipLink')}>Invoices</Chip>
      <Avatar name="Ada Lovelace" {...k('avatar')} />
      <Code {...k('code')}>plan=team</Code>
      <Kbd {...k('kbd')}>Esc</Kbd>
      <SegmentedControl aria-label={`${id} period`} defaultValue="month" {...k('segmented')}>
        <SegmentedControlItem value="week" {...k('segment')}>Week</SegmentedControlItem>
        <SegmentedControlItem value="month">Month</SegmentedControlItem>
      </SegmentedControl>
      <SegmentedControl accent filled aria-label={`${id} view`} defaultValue="list" {...k('segmentedAccent')}>
        <SegmentedControlItem value="list">List</SegmentedControlItem>
        <SegmentedControlItem value="grid">Grid</SegmentedControlItem>
      </SegmentedControl>
    </>
  );
}

/** What paints nothing at rest and steps from the surface it sits on: the ghost buttons (one in the
 *  appearance `own`), a NavLink, a ModalCloseButton in each of its looks (outline and transparent,
 *  one in `own`, and ghost) and a ghost SegmentedControl, the default one and an amber one. */
function FollowParts({ id, own }: { id: string; own: string }) {
  const k = (part: string) => at(`${id}/${part}`);
  return (
    <>
      <Button ghost {...k('ghost')}>Later</Button>
      <Button ghost {...on(own)} {...k('ghostOwn')}>Undo</Button>
      <IconButton ghost aria-label="Dismiss" {...k('ghostIcon')}><CloseIcon /></IconButton>
      <NavLink href="#alert" wFit {...k('navLink')}>History</NavLink>
      <ModalCloseButton {...k('close')} />
      <ModalCloseButton primary {...k('closePrimary')} />
      <ModalCloseButton warning {...k('closeWarning')} />
      <ModalCloseButton {...on(own)} {...k('closeOwn')} />
      <ModalCloseButton ghost {...k('closeGhost')} />
      <SegmentedControl ghost aria-label={`${id} range`} defaultValue="month">
        <SegmentedControlItem value="week" {...k('ghostSegment')}>Week</SegmentedControlItem>
        <SegmentedControlItem value="month">Month</SegmentedControlItem>
      </SegmentedControl>
      <SegmentedControl ghost warning aria-label={`${id} layout`} defaultValue="list">
        <SegmentedControlItem value="grid" {...k('warningSegment')}>Grid</SegmentedControlItem>
        <SegmentedControlItem value="list">List</SegmentedControlItem>
      </SegmentedControl>
    </>
  );
}

/** The others that do: a MenuItem and a Breadcrumb link. */
function FollowNavParts({ id }: { id: string }) {
  const k = (part: string) => at(`${id}/${part}`);
  return (
    <>
      <Col role="menu" aria-label={`${id} actions`} noGap><MenuItem {...k('menuItem')}>Rename</MenuItem></Col>
      <Breadcrumb aria-label={`${id} trail`}>
        <BreadcrumbItem href="#alert" {...k('crumb')}>Invoices</BreadcrumbItem>
        <BreadcrumbItem>July</BreadcrumbItem>
      </Breadcrumb>
    </>
  );
}

/** What a surface inside an Alert holds: the gray parts and the ones that step from the surface. */
const SurfaceParts = ({ id }: { id: string }) => <Row flexWrap><GrayParts id={id} /><FollowParts id={id} own="danger" /></Row>;

/** A Popup rendered in place, open from the start. */
function InPlacePopup({ id, children }: { id: string; children: React.ReactNode }) {
  const anchorRef = useRef<HTMLSpanElement>(null);
  return (
    <>
      <span ref={anchorRef}>Popup</span>
      <Popup open noAnimation portal={false} anchorRef={anchorRef} aria-label={`${id} filters`}>
        {children}
      </Popup>
    </>
  );
}

/** The surfaces that paint a background of their own, each around some content. */
const SURFACES: Record<string, (content: React.ReactNode) => React.ReactNode> = {
  card: content => <Card sm>{content}</Card>,
  dangerCard: content => <Card sm danger>{content}</Card>,
  filledCard: content => <Card sm filled>{content}</Card>,
  successFilledCard: content => <Card sm success filled>{content}</Card>,
  section: content => <Section primary xs>{content}</Section>,
  accordion: content => <Accordion><AccordionItem title="Seats" defaultOpen>{content}</AccordionItem></Accordion>,
  infoAlert: content => <Alert info>{content}</Alert>,
};

/** The gray parts on a region's own surface, in Alerts of each kind, one wrapper deeper, and on the
 *  surfaces inside a neutral Alert next to the same surfaces outside one. */
function GraySets({ region }: { region: Region }) {
  const id = (set: string) => `${region}/${set}`;
  return (
    <Col sm>
      <Row flexWrap><GrayParts id={id('gray-region')} /></Row>
      {NEUTRAL.map(n => (
        <Alert key={n} {...on(n)} flexWrap {...at(`${id(`gray-${n}`)}/alert`)}><GrayParts id={id(`gray-${n}`)} /></Alert>
      ))}
      <Alert {...at(`${id('gray-nested')}/alert`)}>
        <Col>
          <Text>Press <Kbd {...at(`${id('gray-text')}/kbd`)}>Esc</Kbd> to undo <Code {...at(`${id('gray-text')}/code`)}>rm</Code></Text>
          <Row flexWrap><GrayParts id={id('gray-nested')} /></Row>
        </Col>
      </Alert>
      <Alert {...at(`${id('gray-deep')}/alert`)}>
        <Stack noPadding><form aria-label={`${region} seats`}><Row flexWrap><GrayParts id={id('gray-deep')} /></Row></form></Stack>
      </Alert>
      {/* a ghost Card paints no surface, so what is in it still sits on the Alert's gray */}
      <Alert {...at(`${id('gray-ghostCard')}/alert`)}>
        <Card ghost noBorder noPadding><Row flexWrap><GrayParts id={id('gray-ghostCard')} /></Row></Card>
      </Alert>
      {/* the other status Alerts (danger is next, with a neutral Alert in it) */}
      {STATUS.filter(s => s !== 'danger').map(s => (
        <Alert key={s} {...on(s)} {...at(`${id(`gray-${s}`)}/alert`)}><Col><Row flexWrap><GrayParts id={id(`gray-${s}`)} /></Row></Col></Alert>
      ))}
      {/* neutral Alerts on other surfaces */}
      <Alert danger {...at(`${id('gray-danger')}/alert`)}>
        <Col>
          <Row flexWrap><GrayParts id={id('gray-danger')} /></Row>
          <Alert {...at(`${id('gray-inDanger')}/alert`)}><Row flexWrap><GrayParts id={id('gray-inDanger')} /></Row></Alert>
        </Col>
      </Alert>
      <Card filled accent sm>
        <Alert {...at(`${id('gray-inFill')}/alert`)}><Row flexWrap><GrayParts id={id('gray-inFill')} /></Row></Alert>
      </Card>
      {Object.entries(SURFACES).map(([name, surface]) => (
        <React.Fragment key={name}>
          <Alert><Col wFull>{surface(<SurfaceParts id={id(`inAlert-${name}`)} />)}</Col></Alert>
          <Col>{surface(<SurfaceParts id={id(`outside-${name}`)} />)}</Col>
        </React.Fragment>
      ))}
    </Col>
  );
}

/** What reads the surface it sits on, in an Alert: the parts above, a hoverable row and a loading
 *  placeholder; and a Card in that Alert with the parts in it, next to the same Card outside. The
 *  Card in a status Alert holds the gray parts too (GraySets has every surface in a neutral one). */
function FollowSet({ region, appearance }: { region: Region; appearance: string }) {
  const id = `${region}/follow-${appearance}`;
  const gray = (STATUS as readonly string[]).includes(appearance);
  const card = (set: string, more?: React.ReactNode) => <Card sm><Row flexWrap>{more}<FollowParts id={`${region}/${set}-${appearance}`} own={appearance} /></Row></Card>;
  return (
    <>
      <Alert {...on(appearance)} {...at(`${id}/alert`)}>
        <Col>
          <Row flexWrap><FollowParts id={id} own={appearance} /><FollowNavParts id={id} /></Row>
          <Table hoverable><Tbody><Tr {...at(`${id}/row`)}><Td>Team</Td><Td>12 seats</Td></Tr></Tbody></Table>
          <Text secondary {...at(`${id}/secondary`)}>Prices exclude tax</Text>
          <Text skeleton {...at(`${id}/skeleton`)}>Loading the new price</Text>
          {card('followIn', gray && <GrayParts id={`${region}/followIn-${appearance}`} />)}
        </Col>
      </Alert>
      {card('followOut')}
    </>
  );
}

/** The fields and toggles that show where they are by an edge. */
function EdgeControls({ id }: { id: string }) {
  const k = (part: string) => at(`${id}/${part}`);
  return (
    <Row flexWrap>
      <Input aria-label={`${id} name`} {...k('input')} />
      <Select aria-label={`${id} region`} {...k('select')}><option>Europe</option></Select>
      <Textarea aria-label={`${id} note`} rows={1} {...k('textarea')} />
      <Checkbox aria-label={`${id} agree`} {...k('checkbox')} />
      <Radio aria-label={`${id} monthly`} name={`${id}-plan`} {...k('radio')} />
      <Switch aria-label={`${id} notify`} {...k('switch')} />
    </Row>
  );
}

/** The colors a state mark takes: the gray one and the statuses, but the amber one, which has an
 *  edge of its own. */
const MARK_COLORS = ['secondary', ...STATUS.filter(s => s !== 'warning')] as const;

/** What shows a state by its fill alone, in each of those colors: a checked Checkbox, Radio and
 *  Switch and a Badge that is only a dot. */
function StateMarks({ id, colors = MARK_COLORS }: { id: string; colors?: readonly string[] }) {
  return (
    <Row flexWrap>
      {colors.map(color => {
        const [c, label] = [on(color), `${id} ${color}`];
        const k = (part: string) => at(`${id}/${color}-${part}`);
        return (
          <React.Fragment key={color}>
            <Checkbox {...c} defaultChecked aria-label={`${label} box`} {...k('checkbox')} />
            <Radio {...c} defaultChecked name={`${label} radio`} aria-label={`${label} radio`} {...k('radio')} />
            <Switch {...c} defaultChecked aria-label={`${label} switch`} {...k('switch')} />
            <Badge {...c} filled dot aria-label={`${label} dot`} {...k('dot')} />
          </React.Fragment>
        );
      })}
    </Row>
  );
}

/** An outline field of each status. */
const StatusFields = ({ id }: { id: string }) => (
  <Row flexWrap>
    {STATUS.map(s => <Input key={s} {...on(s)} aria-label={`${id} ${s} seats`} {...at(`${id}/${s}-field`)} />)}
  </Row>
);

/** The scheme of an island: the other one. */
const otherThan = (region: Region): Scheme => (schemeOf(region) === 'light' ? 'dark' : 'light');
/** Edges and islands are drawn on the two pages only: a Card changes nothing about them. */
const isPage = (region: Region) => region === 'light' || region === 'dark';

/** The four regions, each a primary Section with the sets in it, or in a Card on it. */
function Regions({ name, children }: { name: string; children: (region: Region) => React.ReactNode }) {
  if (!namedInUrl(name)) return null;
  return REGIONS.map((region) => {
    const content = <Col sm>{children(region)}</Col>;
    return (
      <div key={region} data-at-region={region} {...(schemeOf(region) === 'dark' ? { 'data-theme': 'dark' } : undefined)}>
        <Section primary sm {...at(`${region}/region/page`)}>
          {isPage(region) ? content : <Card {...at(`${region}/region/card`)}>{content}</Card>}
        </Section>
      </div>
    );
  });
}

/**
 * The outline Alert on its tint, on the light page, a light Card, the dark page and a dark Card:
 * every appearance with its text and its own controls next to the Card of that appearance, fields
 * and toggles, and islands of the other scheme (data-theme on a wrapper and on the Alert itself).
 * Drawn only for its own spec, as is AlertPartFixtures below: the Alert's everyday uses are in
 * PhoneFixtures and ContrastFixtures on the whole page.
 */
export function AlertTintFixtures() {
  return (
    <section data-testid="alert-tint-section">
      <Regions name="AlertTintFixtures">
        {region => (
          <>
            {APPEARANCES.map(a => <AppearanceSet key={a} region={region} appearance={a} />)}
            {region === 'light' && <CornerSets region={region} />}
            {isPage(region) && APPEARANCES.map(a => (
              <React.Fragment key={a}>
                <Alert {...on(a)}><EdgeControls id={`${region}/edges-alert-${a}`} /></Alert>
                <Card {...on(a)} sm><EdgeControls id={`${region}/edges-card-${a}`} /></Card>
              </React.Fragment>
            ))}
            {isPage(region) && (['danger', 'primary'] as const).map(a => (
              <React.Fragment key={a}>
                <div data-theme={otherThan(region)}><MessageAlert id={`${region}/island-wrapper-${a}`} appearance={a} /></div>
                <MessageAlert id={`${region}/island-self-${a}`} appearance={a} scheme={otherThan(region)} />
              </React.Fragment>
            ))}
          </>
        )}
      </Regions>
    </section>
  );
}

/**
 * What sits on an outline Alert, in the same four regions: the components that paint the neutral
 * gray themselves, on it, on the surfaces inside it and on islands of the other scheme, and the
 * parts that step from the surface under them.
 */
export function AlertPartFixtures() {
  return (
    <section data-testid="alert-parts-section">
      <Regions name="AlertPartFixtures">
        {region => (
          <>
            <GraySets region={region} />
            <Row flexWrap><FollowParts id={`${region}/follow-region`} own="danger" /><FollowNavParts id={`${region}/follow-region`} /></Row>
            {APPEARANCES.map(a => <FollowSet key={a} region={region} appearance={a} />)}
            {isPage(region) && (
              <>
                <div data-theme={otherThan(region)}><Alert flexWrap><GrayParts id={`${region}/island-wrapper`} /></Alert></div>
                <Alert flexWrap data-theme={otherThan(region)}><GrayParts id={`${region}/island-self`} /></Alert>
                <Alert><InPlacePopup id={`${region}/inAlert-popup`}><SurfaceParts id={`${region}/inAlert-popup`} /></InPlacePopup></Alert>
              </>
            )}
          </>
        )}
      </Regions>
    </section>
  );
}

/**
 * What shows a state by its color on an outline Alert, in the same four regions: checked toggles,
 * dots and fields to focus on an Alert of every appearance, and the marks on the surfaces inside a
 * neutral and a status Alert next to the same surfaces outside. A section of its own, so the tests
 * of the two above do not pay for it.
 */
export function AlertMarkFixtures() {
  // every color on a Card, a gray and a seedable one on the other surfaces
  const marks = (id: string, surface: string) => <StateMarks id={id} colors={surface === 'card' ? undefined : ['secondary', 'accent']} />;
  return (
    <section data-testid="alert-marks-section">
      <Regions name="AlertMarkFixtures">
        {region => (
          <>
            <StatusFields id={`${region}/marks-region`} />
            {APPEARANCES.map(a => (
              <Alert key={a} {...on(a)} {...at(`${region}/marks-${a}/alert`)}>
                <Col><StateMarks id={`${region}/marks-${a}`} /><StatusFields id={`${region}/marks-${a}`} /></Col>
              </Alert>
            ))}
            {Object.entries(SURFACES).map(([name, surface]) => (
              <React.Fragment key={name}>
                {(['primary', 'danger'] as const).map(a => <Alert key={a} {...on(a)}><Col wFull>{surface(marks(`${region}/marksIn-${a}-${name}`, name))}</Col></Alert>)}
                <Col>{surface(marks(`${region}/marksOut-${name}`, name))}</Col>
              </React.Fragment>
            ))}
            {isPage(region) && (
              <Alert danger><InPlacePopup id={`${region}/marksIn-popup`}>{marks(`${region}/marksIn-popup`, 'popup')}</InPlacePopup></Alert>
            )}
          </>
        )}
      </Regions>
    </section>
  );
}
