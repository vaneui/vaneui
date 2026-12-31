import React, { useRef, useState } from 'react';
import {
  Accordion,
  AccordionItem,
  Alert,
  Blockquote,
  Breadcrumb,
  BreadcrumbItem,
  Button,
  Card,
  CardBody,
  CardFooter,
  CardHeader,
  Code,
  Col,
  Divider,
  Input,
  Kbd,
  MenuItem,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalFooter,
  ModalHeader,
  Popup,
  Row,
  Section,
  Select,
  Table,
  Tbody,
  Td,
  Text,
  ThemeProvider,
  Title,
  Tr,
  type ThemeDefaults,
  type ThemeExtraClasses,
} from '../../src';
import { namedInUrl } from './sections';

type Look = Record<string, unknown> & { style?: React.CSSProperties };

const SCHEMES = ['light', 'dark'] as const;

/** Every appearance, and an accent with a light seed, whose fill takes dark text in both schemes. */
const LOOKS: Record<string, Look> = {
  primary: { primary: true },
  accent: { accent: true },
  secondary: { secondary: true },
  tertiary: { tertiary: true },
  success: { success: true },
  danger: { danger: true },
  warning: { warning: true },
  info: { info: true },
  seeded: { accent: true, style: { '--seed-accent': '#facc15' } as React.CSSProperties },
};
export const FILLS = Object.keys(LOOKS);

const Ring = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true"><circle cx="12" cy="12" r="9" /></svg>
);

/** What the spec measures, with a few pixels of the surface around it. */
const Part = ({ name, children }: { name: string; children: React.ReactNode }) => (
  <div data-part={name} style={{ padding: 4 }}>{children}</div>
);

const Cells = ({ children, style }: { children: React.ReactNode; style?: React.CSSProperties }) => (
  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, 180px)', gap: 8, width: '100%', ...style }}>{children}</div>
);

const trail = (separator?: string) => (
  <Breadcrumb separator={separator}><BreadcrumbItem href="#home">Home</BreadcrumbItem><BreadcrumbItem>Plans</BreadcrumbItem></Breadcrumb>
);

const Page = ({ scheme, children }: { scheme: string; children: React.ReactNode }) => (
  <div {...(scheme === 'dark' ? { 'data-theme': 'dark' } : undefined)}><Section primary sm itemsStretch>{children}</Section></div>
);

/** The line of a quote, straight on the surface and one wrapper deeper, and the Divider it is compared with. */
const quotes = (
  <>
    <Part name="divider"><Divider /></Part>
    <Part name="quote"><Blockquote>It took a day.</Blockquote></Part>
    <Col><Part name="quote-in-col"><Blockquote>It took a day.</Blockquote></Part></Col>
  </>
);

const parts = (
  <Cells>
    {quotes}
    <Part name="divider-danger"><Divider danger /></Part>
    <Part name="quote-danger"><Blockquote danger>It took a day.</Blockquote></Part>
    <Part name="row-border"><Row borderB><Text>Seats</Text></Row></Part>
    <Part name="col-border"><Col border><Text>Seats</Text></Col></Part>
    <Part name="table"><Table><Tbody><Tr><Td>Team</Td></Tr><Tr><Td>Free</Td></Tr></Tbody></Table></Part>
    <Part name="accordion">
      <Accordion xs ghost><AccordionItem title="Seats"><Text>Twelve</Text></AccordionItem><AccordionItem title="Plans"><Text>Two</Text></AccordionItem></Accordion>
    </Part>
    <Part name="kbd"><Kbd border>Esc</Kbd></Part>
    <Part name="code"><Code border>npm test</Code></Part>
    <Part name="breadcrumb">{trail()}</Part>
    <Part name="breadcrumb-text">{trail('/')}</Part>
    <Part name="menu-item"><Col role="menu" aria-label="Plans" noGap><MenuItem>Seats <Ring /></MenuItem></Col></Part>
    <Part name="ghost-button"><Button ghost><Ring /> Seats</Button></Part>
    <Card xs>
      <Part name="quote-in-card"><Blockquote>It took a day.</Blockquote></Part>
      <Part name="row-in-card"><Row borderB><Text>Seats</Text></Row></Part>
      <Part name="breadcrumb-in-card">{trail()}</Part>
    </Card>
  </Cells>
);

/** The parts on every filled surface (`<scheme>/<surface>/<fill>`), and on a plain Card (`<scheme>/plain`). */
export function FillPartFixtures() {
  if (!namedInUrl('FillPartFixtures')) return <section data-testid="fill-part-section" />;
  return (
    <section data-testid="fill-part-section">
      {SCHEMES.map(scheme => (
        <Page key={scheme} scheme={scheme}>
          <Card data-surface={`${scheme}/plain`}>{parts}</Card>
          {FILLS.map(fill => (
            <React.Fragment key={fill}>
              <Card {...LOOKS[fill]} filled data-surface={`${scheme}/card/${fill}`}>{parts}</Card>
              <Section sm {...LOOKS[fill]} filled data-surface={`${scheme}/section/${fill}`}><Cells>{quotes}</Cells></Section>
              <Alert {...LOOKS[fill]} filled data-surface={`${scheme}/alert/${fill}`}><Cells>{quotes}</Cells></Alert>
              <Card {...LOOKS[fill]} filled data-surface={`${scheme}/card-parts/${fill}`}>
                <CardHeader borderB data-part="header"><Text>Plans</Text></CardHeader>
                <CardBody><Part name="divider"><Divider /></Part></CardBody>
                <CardFooter borderT data-part="footer"><Text>Two plans</Text></CardFooter>
              </Card>
            </React.Fragment>
          ))}
        </Page>
      ))}
    </section>
  );
}

const FIELD_STATES: Record<string, Look> = {
  rest: {},
  invalid: { invalid: true },
  disabled: { disabled: true },
  readonly: { readOnly: true },
  'readonly-invalid': { readOnly: true, invalid: true },
  required: { required: true, defaultValue: '' },
};

/** `select-<state>` and `input-<state>`, date and time fields and lines in sections, with a seed set around them. */
function Fields({ look: { style, ...appearance }, field, states }: { look: Look; field?: Look; states: string[] }) {
  const look = { ...appearance, ...field };
  return (
    <Cells style={style}>
      {states.map(state => (
        <React.Fragment key={state}>
          <Part name={`select-${state}`}>
            <Select {...look} {...FIELD_STATES[state]} prefix={<Ring />} aria-label={`Plan, ${state}`}><option value="">Pick</option><option>Team</option></Select>
          </Part>
          <Part name={`input-${state}`}>
            <Input {...look} {...FIELD_STATES[state]} prefix={<Ring />} suffix="kg" aria-label={`Weight, ${state}`} />
          </Part>
        </React.Fragment>
      ))}
      <Part name="date"><Input {...look} type="date" aria-label="Start" /></Part>
      <Part name="time"><Input {...look} type="time" aria-label="From" /></Part>
      <Part name="line-prefix"><Input {...look} prefix={<Row borderEnd>https://</Row>} aria-label="Site" /></Part>
      <Part name="line-suffix"><Input {...look} suffix={<Row borderStart>kg</Row>} aria-label="Weight" /></Part>
      <Part name="line-select"><Select {...look} prefix={<Row borderEnd>Plan</Row>} aria-label="Plan"><option>Team</option></Select></Part>
    </Cells>
  );
}

/** A Divider on the fill of a look, which the lines in a field of that look are compared with. */
const DividerOn = ({ look }: { look: string }) => <Card xs {...LOOKS[look]} filled><Part name="divider"><Divider /></Part></Card>;

/** Filled fields of every look in every state, on the page: `<scheme>/filled/<look>`. */
export function FillFieldFixtures() {
  if (!namedInUrl('FillFieldFixtures')) return <section data-testid="fill-field-section" />;
  return (
    <section data-testid="fill-field-section">
      {SCHEMES.map(scheme => (
        <Page key={scheme} scheme={scheme}>
          {FILLS.map(look => (
            <form key={look} data-surface={`${scheme}/filled/${look}`} onSubmit={event => event.preventDefault()}>
              <DividerOn look={look} />
              <Fields look={{ ...LOOKS[look], filled: true }} states={Object.keys(FIELD_STATES)} />
            </form>
          ))}
        </Page>
      ))}
    </section>
  );
}

/** Fields on a filled Card: filled ones of every look on a dark and a light fill, unfilled ones on every fill. */
export function FillFieldOnFillFixtures() {
  if (!namedInUrl('FillFieldOnFillFixtures')) return <section data-testid="fill-field-on-fill-section" />;
  const states = ['rest', 'invalid', 'readonly', 'readonly-invalid'];
  return (
    <section data-testid="fill-field-on-fill-section">
      {SCHEMES.map(scheme => (
        <Page key={scheme} scheme={scheme}>
          {FILLS.map(look => (
            <React.Fragment key={look}>
              {['primary', 'warning'].map(fill => (
                <Card key={fill} {...LOOKS[fill]} filled data-surface={`${scheme}/filled-on-${fill}/${look}`}>
                  <DividerOn look={look} />
                  <Fields look={{ ...LOOKS[look], filled: true }} states={states} />
                </Card>
              ))}
              <Card {...LOOKS[look]} filled data-surface={`${scheme}/ghost-on/${look}`}><DividerOn look={look} /><Fields look={{ ghost: true }} states={states} /></Card>
              <Card {...LOOKS[look]} filled data-surface={`${scheme}/outline-on/${look}`}><Fields look={{}} states={states} /></Card>
              <Card {...LOOKS[look]} filled>
                <Card data-surface={`${scheme}/ghost-in-card-on/${look}`}><Fields look={{ ghost: true }} states={states} /></Card>
              </Card>
            </React.Fragment>
          ))}
        </Page>
      ))}
    </section>
  );
}

type AppPaint = { background: string; ink: string; classes: string; variables: string; ownClass: string };

/** What an app paints its filled fields, on its light and on its dark page. */
const APP_PAINT: Record<string, AppPaint> = {
  light: {
    background: '#f3f4f6', ink: '#111827', classes: 'bg-gray-100 text-gray-900',
    variables: '[--bg-color:#f3f4f6] [--text-color:#111827]', ownClass: 'app-field',
  },
  dark: {
    background: '#1f2937', ink: '#f3f4f6', classes: 'bg-gray-800 text-gray-100',
    variables: '[--bg-color:#1f2937] [--text-color:#f3f4f6]', ownClass: 'app-field-dark',
  },
};
const APP_SHEET = Object.values(APP_PAINT).map(({ ownClass, background, ink }) => `.${ownClass} { background-color: ${background}; color: ${ink}; }`).join(' ');

const forFields = (classes: Record<string, string>): ThemeExtraClasses => ({ input: classes, select: classes });
const FILLED_BY_DEFAULT: ThemeDefaults = { input: { filled: true }, select: { filled: true } };

/** Each way an app repaints a filled field: through a provider, or on the field. */
const APP_WAYS: Record<string, (paint: AppPaint, look: string) => { classes?: ThemeExtraClasses; defaults?: ThemeDefaults; field?: Look }> = {
  'classes for filled': ({ classes }) => ({ classes: forFields({ filled: classes }) }),
  'classes for filled, the default': ({ classes }) => ({ classes: forFields({ filled: classes }), defaults: FILLED_BY_DEFAULT }),
  'classes for the appearance': ({ classes }, look) => ({ classes: forFields({ [look]: classes }) }),
  'variables in classes for filled': ({ variables }) => ({ classes: forFields({ filled: variables }) }),
  'a class of its own stylesheet': ({ ownClass }) => ({ classes: forFields({ filled: ownClass }) }),
  'colors in style': ({ background, ink }) => ({ field: { style: { backgroundColor: background, color: ink } } }),
  'variables in style': ({ background, ink }) => ({ field: { style: { '--bg-color': background, '--text-color': ink } as React.CSSProperties } }),
  'a class for its size that paints nothing': () => ({ classes: forFields({ sm: 'shadow-sm' }) }),
  'variables in className': ({ variables }) => ({ field: { className: variables } }),
};
export const APP_WAY_NAMES = Object.keys(APP_WAYS);
export const APP_LOOKS = ['primary', 'danger', 'warning'];

const OWN_PART_CLASSES = '[&>.vane-select-chevron]:text-red-500 [&>.vane-input-section]:text-red-500 [&>.vane-input-error-icon]:text-red-500';
const RED = { sm: 'text-red-500' };
const OWN_PART_THEME: ThemeExtraClasses = { selectChevron: RED, inputSection: RED, inputErrorIcon: RED };

/** Fields an app repaints (`<scheme>/<way>/<look>`), and fields with an app's own colors on their parts. */
export function AppFieldFixtures() {
  if (!namedInUrl('AppFieldFixtures')) return <section data-testid="app-field-section" />;
  const states = ['rest', 'invalid'];
  const red = <Part name="red"><div className="bg-red-500" style={{ height: 8 }} /></Part>;
  return (
    <section data-testid="app-field-section">
      <style>{APP_SHEET}</style>
      {SCHEMES.map(scheme => (
        <Page key={scheme} scheme={scheme}>
          {APP_WAY_NAMES.flatMap(way => APP_LOOKS.map(look => {
            const { classes, defaults, field } = APP_WAYS[way](APP_PAINT[scheme], look);
            return (
              <div key={`${way}/${look}`} data-surface={`${scheme}/${way}/${look}`}>
                <ThemeProvider themeDefaults={defaults} extraClasses={classes}>
                  <Fields look={{ ...LOOKS[look], ...(defaults ? undefined : { filled: true }) }} field={field} states={states} />
                </ThemeProvider>
              </div>
            );
          }))}
          {['filled', 'ghost', 'outline'].map(variant => (
            <div key={variant} data-surface={`${scheme}/own-part-classes/${variant}`}>
              {red}<Fields look={{ [variant]: true }} field={{ className: OWN_PART_CLASSES }} states={states} />
            </div>
          ))}
          <Card filled data-surface={`${scheme}/own-part-classes/ghost-on-a-fill`}>{red}<Fields look={{ ghost: true }} field={{ className: OWN_PART_CLASSES }} states={states} /></Card>
          <div data-surface={`${scheme}/own-part-theme/filled`}>
            {red}<ThemeProvider extraClasses={OWN_PART_THEME}><Fields look={{ filled: true }} states={states} /></ThemeProvider>
          </div>
        </Page>
      ))}
    </section>
  );
}

/** How an app sets the color of the lines in a filled Card. */
const OWN_LINES: Record<string, Look> = {
  class: { className: '[--border-color:red]' },
  style: { style: { '--border-color': 'red' } as React.CSSProperties },
  strong: { strongBorder: true },
};

/** Filled Cards that set the line color of what is in them: `<scheme>/<how>/<fill>`. */
export function AppLineFixtures() {
  if (!namedInUrl('AppLineFixtures')) return <section data-testid="app-line-section" />;
  return (
    <section data-testid="app-line-section">
      {SCHEMES.map(scheme => (
        <Page key={scheme} scheme={scheme}>
          {Object.entries(OWN_LINES).flatMap(([how, { style, ...own }]) => FILLS.map(fill => (
            <div key={`${how}/${fill}`} data-surface={`${scheme}/${how}/${fill}`}>
              <Card {...LOOKS[fill]} {...own} style={{ ...LOOKS[fill].style, ...style }} filled data-part="card">
                <Cells>
                  {quotes}
                  <Part name="row-border"><Row borderB><Text>Seats</Text></Row></Part>
                  <Part name="col-border"><Col border><Text>Seats</Text></Col></Part>
                </Cells>
              </Card>
            </div>
          )))}
        </Page>
      ))}
    </section>
  );
}

const closeButton = (look?: Look) => <Part name="close"><ModalCloseButton {...look} /></Part>;

/** What a filled Modal, or a plain one, shows, by kind. */
const MODALS: Record<string, (look: Look) => { modal: Look; content: React.ReactNode }> = {
  filled: look => ({
    modal: { ...look, filled: true },
    content: (
      <>
        <ModalHeader borderB data-part="header"><Title>Delete it?</Title>{closeButton()}</ModalHeader>
        <ModalBody>{quotes}<Row justifyBetween><Row><Text>Files</Text><Part name="close-in-rows"><ModalCloseButton aria-label="Close the files" /></Part></Row></Row></ModalBody>
        <ModalFooter borderT data-part="footer"><Text>It stays deleted.</Text></ModalFooter>
      </>
    ),
  }),
  'filled-ghost': look => ({ modal: { ...look, filled: true }, content: <ModalHeader><Title>Delete it?</Title>{closeButton({ ghost: true })}</ModalHeader> }),
  'filled-danger': look => ({ modal: { ...look, filled: true }, content: <ModalHeader><Title>Delete it?</Title>{closeButton({ danger: true })}</ModalHeader> }),
  'filled-card': look => ({ modal: { ...look, filled: true }, content: <ModalBody><Card><Row justifyBetween><Title>Delete it?</Title>{closeButton()}</Row></Card></ModalBody> }),
  header: look => ({ modal: {}, content: <><ModalHeader {...look} filled><Title>Delete it?</Title>{closeButton()}</ModalHeader><ModalBody><Text>The files stay.</Text></ModalBody></> }),
  'close-filled': look => ({ modal: {}, content: <ModalHeader><Title>Delete it?</Title>{closeButton({ ...look, filled: true })}</ModalHeader> }),
};

function Overlays({ id, fill, open, setOpen }: { id: string; fill: string; open: string; setOpen: (id: string) => void }) {
  const anchorRef = useRef<HTMLButtonElement>(null);
  const [scheme, kind] = id.split('/');
  const shared = { noAnimation: true, open: open === id, onClose: () => setOpen(''), 'aria-label': `${scheme} ${kind} ${fill}`, 'data-surface': id };
  const { modal, content } = kind === 'popup' ? { modal: {}, content: null } : MODALS[kind](LOOKS[fill]);
  return (
    <>
      <button ref={anchorRef} type="button" data-open={id} onClick={() => setOpen(id)}>{id}</button>
      {kind === 'popup' ? <Popup {...LOOKS[fill]} filled anchorRef={anchorRef} {...shared}>{quotes}</Popup> : <Modal {...modal} {...shared}>{content}</Modal>}
    </>
  );
}

/** A Modal or Popup per fill, opened by its button (`data-open`), closed with Escape. */
export function FillOverlayFixtures() {
  const [open, setOpen] = useState('');
  if (!namedInUrl('FillOverlayFixtures')) return <section data-testid="fill-overlay-section" />;
  return (
    <section data-testid="fill-overlay-section">
      {SCHEMES.map(scheme => (
        <Page key={scheme} scheme={scheme}>
          <Cells>
            {[...Object.keys(MODALS), 'popup'].flatMap(kind => FILLS.map(fill => (
              <Overlays key={`${kind}/${fill}`} id={`${scheme}/${kind}/${fill}`} fill={fill} open={open} setOpen={setOpen} />
            )))}
          </Cells>
        </Page>
      ))}
    </section>
  );
}
