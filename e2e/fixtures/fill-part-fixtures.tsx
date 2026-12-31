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
  Title,
  Tr,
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
  required: { required: true, defaultValue: '' },
};

/** A Select and an Input per state (`select-<state>`, `input-<state>`) and a date field, a seed set around them. */
function Fields({ look: { style, ...look }, states }: { look: Look; states: string[] }) {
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
    </Cells>
  );
}

/** Filled fields of every look in every state, on the page: `<scheme>/filled/<look>`. */
export function FillFieldFixtures() {
  if (!namedInUrl('FillFieldFixtures')) return <section data-testid="fill-field-section" />;
  return (
    <section data-testid="fill-field-section">
      {SCHEMES.map(scheme => (
        <Page key={scheme} scheme={scheme}>
          {FILLS.map(look => (
            <form key={look} data-surface={`${scheme}/filled/${look}`} onSubmit={event => event.preventDefault()}>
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
  const states = ['rest', 'invalid'];
  return (
    <section data-testid="fill-field-on-fill-section">
      {SCHEMES.map(scheme => (
        <Page key={scheme} scheme={scheme}>
          {FILLS.map(look => (
            <React.Fragment key={look}>
              {['primary', 'warning'].map(fill => (
                <Card key={fill} {...LOOKS[fill]} filled data-surface={`${scheme}/filled-on-${fill}/${look}`}>
                  <Fields look={{ ...LOOKS[look], filled: true }} states={states} />
                </Card>
              ))}
              <Card {...LOOKS[look]} filled data-surface={`${scheme}/ghost-on/${look}`}><Fields look={{ ghost: true }} states={states} /></Card>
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
