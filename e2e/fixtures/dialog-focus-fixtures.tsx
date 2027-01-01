import React, { useRef, useState } from 'react';
import {
  Button,
  Checkbox,
  Col,
  Field,
  Input,
  Label,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalFooter,
  ModalHeader,
  Popup,
  Radio,
  RadioGroup,
  Row,
  Select,
  Text,
  Textarea,
  Title,
} from '../../src';
import { namedInUrl } from './sections';

const PARAGRAPHS = Array.from({ length: 14 }, (_, i) => (
  <Text key={i}>Paragraph {i + 1} of the terms: the workspace keeps its files for thirty days after it closes, and its owner can restore it in that time.</Text>
));
const email = <Field label="Email"><Input type="email" data-testid="df-target" /></Field>;

/** The content of each dialog: `df-target` is where a person expects to type or choose. */
const DIALOGS = {
  input: email,
  textarea: <Label>Message<Textarea data-testid="df-target" /></Label>,
  select: <Label>Role<Select data-testid="df-target"><option>Member</option><option>Owner</option></Select></Label>,
  checkbox: <Label row><Checkbox data-testid="df-target" /> Send me the weekly report</Label>,
  editor: <div contentEditable suppressContentEditableWarning role="textbox" aria-label="Note" data-testid="df-target" style={{ minHeight: 40 }} />,
  'radio, one checked': (
    <RadioGroup aria-label="Theme" defaultValue="dark">
      <Label row><Radio value="light" /> Light</Label>
      <Label row><Radio value="dark" data-testid="df-target" /> Dark</Label>
    </RadioGroup>
  ),
  'radio, none checked': (
    <RadioGroup aria-label="Theme">
      <Label row><Radio value="light" data-testid="df-target" /> Light</Label>
      <Label row><Radio value="dark" /> Dark</Label>
    </RadioGroup>
  ),
  'after controls to pass over': (
    <Col>
      <Button>Import contacts</Button>
      <input type="hidden" name="token" value="1" />
      <Row>
        <input type="button" value="Paste" />
        <input type="reset" value="Clear" />
        <input type="submit" value="Send" />
        <input type="image" alt="Scan" src="data:image/gif;base64,R0lGODlhAQABAAAAACwAAAAAAQABAAA=" width="20" height="20" />
      </Row>
      <Input aria-label="Disabled" disabled />
      <fieldset disabled><Input aria-label="In a disabled fieldset" /></fieldset>
      <div style={{ display: 'none' }}><Input aria-label="Not drawn" /></div>
      <div style={{ visibility: 'hidden' }}><Input aria-label="Invisible" /></div>
      <div contentEditable={false}>A note no one can edit</div>
      {email}
    </Col>
  ),
  'above a long text': <Col>{email}{PARAGRAPHS}</Col>,
  'below a long text': <Col>{PARAGRAPHS}{email}</Col>,
  'no field': <Col><Text>The project and its files are removed.</Text><Button>Delete</Button></Col>,
  autoFocus: <Col><Input aria-label="Name" /><Input aria-label="Surname" autoFocus data-testid="df-target" /></Col>,
} satisfies Record<string, React.ReactNode>;
type Kind = keyof typeof DIALOGS;

/** One dialog per kind of content, opened from the middle of a long page. */
export function DialogFocusFixtures() {
  const [kind, setKind] = useState<Kind | null>(null);
  const [open, setOpen] = useState<'initialFocus' | 'nothing' | 'skeleton' | 'popup' | null>(null);
  const [loading, setLoading] = useState(true);
  const deleteRef = useRef<HTMLButtonElement>(null);
  const anchorRef = useRef<HTMLButtonElement>(null);
  if (!namedInUrl('DialogFocusFixtures')) return <section data-testid="dialog-focus-section" />;
  const close = () => setOpen(null);
  return (
    <section data-testid="dialog-focus-section" style={{ paddingBlock: 1200 }}>
      <Row flexWrap>
        {(Object.keys(DIALOGS) as Kind[]).map(k => <Button key={k} data-testid={`df-open ${k}`} onClick={() => setKind(k)}>{k}</Button>)}
        <Button data-testid="df-open initialFocus" onClick={() => setOpen('initialFocus')}>initialFocus</Button>
        <Button data-testid="df-open nothing" onClick={() => setOpen('nothing')}>nothing to focus</Button>
        <Button data-testid="df-open skeleton" onClick={() => setOpen('skeleton')}>skeleton</Button>
        <Button ref={anchorRef} data-testid="df-open popup" onClick={() => setOpen('popup')}>popup</Button>
      </Row>

      <Modal open={kind !== null} onClose={() => setKind(null)} title="Invite a teammate" footer={<Button filled>Send invite</Button>} data-testid="df-dialog">
        {kind && DIALOGS[kind]}
      </Modal>
      <Modal open={open === 'initialFocus'} onClose={close} initialFocus={deleteRef} title="Delete the project" data-testid="df-dialog">
        {email}
        <Button ref={deleteRef} data-testid="df-initial">Delete</Button>
      </Modal>
      <Modal open={open === 'nothing'} onClose={close} withCloseButton={false} aria-label="Saving" data-testid="df-dialog"><Text>Saving your changes</Text></Modal>

      {/* window.__dfLoaded() loads it; the footer can be used before that */}
      <Modal open={open === 'skeleton'} onClose={close} skeleton={loading} aria-label="Profile" data-testid="df-dialog" ref={() => {
        (window as unknown as { __dfLoaded?: () => void }).__dfLoaded = () => setLoading(false);
      }}>
        <ModalHeader><Title>Profile</Title><ModalCloseButton /></ModalHeader>
        <ModalBody>{email}</ModalBody>
        <ModalFooter skeleton={false}><Button data-testid="df-help">Help</Button></ModalFooter>
      </Modal>

      <Popup modal open={open === 'popup'} onClose={close} anchorRef={anchorRef} aria-label="Filter" data-testid="df-dialog">
        <Col><Button>Reset</Button>{email}</Col>
      </Popup>
    </section>
  );
}
