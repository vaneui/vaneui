import React, { useRef } from 'react';
import {
  Accordion,
  AccordionItem,
  Alert,
  Avatar,
  AvatarGroup,
  Badge,
  Blockquote,
  Breadcrumb,
  BreadcrumbItem,
  Button,
  Caption,
  Card,
  CardBody,
  CardFooter,
  CardHeader,
  Checkbox,
  Chip,
  Code,
  Col,
  Field,
  IconButton,
  Input,
  Kbd,
  Label,
  Link,
  List,
  ListItem,
  Menu,
  MenuItem,
  MenuLabel,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalFooter,
  ModalHeader,
  NavLink,
  PageTitle,
  Popup,
  Radio,
  Row,
  Section,
  SectionTitle,
  SegmentedControl,
  SegmentedControlItem,
  Select,
  Skeleton,
  Spinner,
  Switch,
  Table,
  Tbody,
  Td,
  Text,
  Textarea,
  Th,
  Thead,
  Title,
  Tooltip,
  Tr,
} from '../../src';
import { namedInUrl } from './sections';

/* Fixtures for "B": one scale for the paddings, radii, sizes and hover steps of the library
   (b-surfaces.spec.ts, b-sizes.spec.ts, b-hover.spec.ts). Each section is drawn only when
   `?sections=` names it: the surfaces hold five open Modals and Popups, the hover section about a
   thousand controls, and only those specs read them. */

export const B_SIZES = ['xs', 'sm', 'md', 'lg', 'xl'] as const;
export const B_APPEARANCES = ['primary', 'accent', 'secondary', 'tertiary', 'success', 'danger', 'warning', 'info'] as const;
export const B_VARIANTS = ['outline', 'ghost', 'filled'] as const;

const sized = (size: string) => ({ [size]: true });

const Star = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
  </svg>
);

const Info = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="12" cy="12" r="10" /><path d="M12 16v-4M12 8h.01" />
  </svg>
);

// ── Part 1: surfaces ────────────────────────────────────────────────────────────────────────────

/** A Popup held open next to its own anchor, rendered in place. */
function OpenPopup({ id, children, ...props }: { id: string; children: React.ReactNode } & Record<string, unknown>) {
  const anchor = useRef<HTMLButtonElement>(null);
  return (
    <div style={{ display: 'inline-block', marginInlineEnd: 220 }}>
      <Button ref={anchor} data-testid={`${id}-anchor`}>Filters</Button>
      <Popup
        open
        noAnimation
        portal={false}
        anchorRef={anchor}
        closeOnEscape={false}
        closeOnClickOutside={false}
        aria-label={id}
        data-testid={id}
        {...props}
      >
        {children}
      </Popup>
    </div>
  );
}

/** A Modal held open in place, one per size. Nothing traps focus or makes the page inert. */
function OpenModal({ size }: { size: string }) {
  return (
    <Modal
      open
      noAnimation
      portal={false}
      {...sized(size)}
      closeOnOverlayClick={false}
      closeOnEscape={false}
      scrollLock={false}
      focusTrap={false}
      inertBackground={false}
      onClose={() => {}}
      aria-label={`Modal ${size}`}
      overlayProps={{ pointerEventsNone: true } as Record<string, unknown>}
      data-testid={`b-modal-${size}`}
    >
      <ModalHeader data-testid={`b-modalhead-${size}`}>
        <Title>Delete the project?</Title>
        <ModalCloseButton data-testid={`b-modalclose-${size}`} />
      </ModalHeader>
      <ModalBody data-testid={`b-modalbody-${size}`}><Text>The files stay in the archive for thirty days.</Text></ModalBody>
      <ModalFooter data-testid={`b-modalfoot-${size}`}><Button>Cancel</Button></ModalFooter>
    </Modal>
  );
}

/**
 * The surfaces at every size (`b-*-<size>`): a plain Card, a Card of parts, a Modal of parts, a
 * Popup, an Alert with an icon and a title, an Alert with a plain message, an Accordion with an open
 * item and a Menu dropdown. The `rounded` copies (`b-r-*-<size>`) show the plain corner radius; the
 * defaults draw squircles. Panel text (`b-panel-*`) sits in an md Popup, an md Accordion's content
 * and, for comparison, an md Card.
 */
export function BSurfaceFixtures() {
  if (!namedInUrl('BSurfaceFixtures')) return <section data-testid="b-surface-section" />;
  return (
    <section data-testid="b-surface-section">
      <Section primary>
        <Row flexWrap itemsStart>
          {B_SIZES.map(size => (
            <Card key={size} {...sized(size)} data-testid={`b-card-${size}`}><Text>Plan</Text></Card>
          ))}
        </Row>
        <Row flexWrap itemsStart>
          {B_SIZES.map(size => (
            <Card key={size} {...sized(size)} data-testid={`b-cardparts-${size}`}>
              <CardHeader data-testid={`b-cardhead-${size}`}><Title>Billing</Title></CardHeader>
              <CardBody data-testid={`b-cardbody-${size}`}><Text>Invoices go out on the first.</Text></CardBody>
              <CardFooter data-testid={`b-cardfoot-${size}`}><Button>Save</Button></CardFooter>
            </Card>
          ))}
        </Row>
        <Row flexWrap itemsStart>
          {B_SIZES.map(size => (
            <Card key={size} {...sized(size)} rounded data-testid={`b-r-card-${size}`}><Text>Plan</Text></Card>
          ))}
        </Row>
        <Col>
          {B_SIZES.map(size => (
            <Alert key={size} {...sized(size)} info data-testid={`b-alert-${size}`}>
              <Info />
              <Col noGap>
                <Text data-testid={`b-alert-title-${size}`}>Payment received</Text>
                <Text data-testid={`b-alert-body-${size}`}>The invoice is marked paid and the receipt is on its way.</Text>
              </Col>
            </Alert>
          ))}
          {B_SIZES.map(size => (
            <Alert key={size} {...sized(size)} warning data-testid={`b-alert-msg-${size}`}>
              Your trial ends in three days. Add a card to keep your projects.
            </Alert>
          ))}
          {B_SIZES.map(size => (
            <Alert key={size} {...sized(size)} rounded data-testid={`b-r-alert-${size}`}>
              <Text data-testid={`b-alert-text-${size}`}>Your trial ends in three days.</Text>
            </Alert>
          ))}
        </Col>
        <Col>
          {B_SIZES.map(size => (
            <Accordion key={size} {...sized(size)} data-testid={`b-acc-${size}`}>
              <AccordionItem title="What does it cost?" defaultOpen data-testid={`b-acc-${size}-1`}><Text>Nothing: the library is open source.</Text></AccordionItem>
              <AccordionItem title="Can I theme it?" data-testid={`b-acc-${size}-2`}><Text>Yes.</Text></AccordionItem>
            </Accordion>
          ))}
          {B_SIZES.map(size => (
            <Accordion key={size} {...sized(size)} rounded data-testid={`b-r-acc-${size}`}>
              <AccordionItem title="Shipping" data-testid={`b-r-acc-${size}-1`}><Text>Two days.</Text></AccordionItem>
            </Accordion>
          ))}
        </Col>

        {/* panel text: an md Card, an md Popup and an md Accordion's content */}
        <Row flexWrap itemsStart>
          <Card data-testid="b-panel-card">
            <Title data-testid="b-panel-card-title">Saved filters</Title>
            <Text data-testid="b-panel-card-text">Open invoices over $500.</Text>
          </Card>
          <Accordion data-testid="b-panel-acc">
            <AccordionItem title="What does it cost?" defaultOpen data-testid="b-panel-acc-1">
              <Title data-testid="b-panel-acc-title">Plans</Title>
              <Text data-testid="b-panel-acc-text">Nothing: the library is open source.</Text>
              <List data-testid="b-panel-acc-list"><ListItem>Free</ListItem></List>
              <Blockquote data-testid="b-panel-acc-quote">It just works.</Blockquote>
              <Col><Text data-testid="b-panel-acc-col-text">One wrapper deeper.</Text></Col>
            </AccordionItem>
          </Accordion>
          <Accordion data-testid="b-panel-acc-bare">
            <AccordionItem title="Bare text" defaultOpen data-testid="b-panel-acc-bare-1">Text placed straight in the content.</AccordionItem>
          </Accordion>
        </Row>
      </Section>

      {/* Popups: every size, plain and rounded, and the md one with panel text */}
      <Section primary style={{ paddingBottom: 260 }}>
        <Row flexWrap itemsStart>
          {B_SIZES.map(size => (
            <OpenPopup key={size} id={`b-popup-${size}`} {...sized(size)}><Text>Saved filters</Text></OpenPopup>
          ))}
        </Row>
      </Section>
      <Section primary style={{ paddingBottom: 260 }}>
        <Row flexWrap itemsStart>
          {B_SIZES.map(size => (
            <OpenPopup key={size} id={`b-r-popup-${size}`} {...sized(size)} rounded><Text>Saved filters</Text></OpenPopup>
          ))}
        </Row>
      </Section>
      <Section primary style={{ paddingBottom: 320 }}>
        <Row flexWrap itemsStart>
          <OpenPopup id="b-panel-popup">
            <Title data-testid="b-panel-popup-title">Saved filters</Title>
            <Text data-testid="b-panel-popup-text">Open invoices over $500 from the last 30 days.</Text>
            <List data-testid="b-panel-popup-list"><ListItem>Unpaid</ListItem></List>
            <Blockquote data-testid="b-panel-popup-quote">Saved yesterday.</Blockquote>
            <Col><Text data-testid="b-panel-popup-col-text">One wrapper deeper.</Text></Col>
          </OpenPopup>
          <OpenPopup id="b-panel-popup-bare">Text placed straight in the popup.</OpenPopup>
          <Tooltip content="Copy link" open noAnimation data-testid="b-panel-tooltip">
            <Button data-testid="b-panel-tooltip-anchor">Share</Button>
          </Tooltip>
        </Row>
      </Section>

      {/* Menu dropdowns, held open, every size */}
      <Section primary style={{ paddingBottom: 260 }}>
        <Row flexWrap itemsStart>
          {B_SIZES.map(size => (
            <div key={size} style={{ display: 'inline-block', marginInlineEnd: 160 }}>
              <Menu
                defaultOpen
                {...sized(size)}
                trigger={<Button data-testid={`b-menu-trigger-${size}`}>Actions</Button>}
                data-testid={`b-menu-${size}`}
              >
                <MenuItem data-testid={`b-menu-item-${size}`}>Rename</MenuItem>
                <MenuItem>Duplicate</MenuItem>
              </Menu>
            </div>
          ))}
        </Row>
      </Section>

      {/* Modals last: they are fixed and cover the page, but are read only for their styles and
          their close button's box */}
      {B_SIZES.map(size => <OpenModal key={size} size={size} />)}
    </section>
  );
}

// ── Part 2: sizes ───────────────────────────────────────────────────────────────────────────────

/**
 * Every control and token at every size (`b-<kind>-<size>`), the form labels and fields, tables,
 * skeletons next to a one-line Text, the section, chevron and error icons, the field backgrounds in
 * light and dark, and a strip of every text component at xs (`b-floor`).
 */
export function BSizeFixtures() {
  if (!namedInUrl('BSizeFixtures')) return <section data-testid="b-size-section" />;
  return (
    <section data-testid="b-size-section">
      <Section primary>
        {B_SIZES.map(size => (
          <Row key={size} flexWrap itemsStart data-testid={`b-row-${size}`}>
            <Button {...sized(size)} data-testid={`b-button-${size}`}><Star /> Save</Button>
            <IconButton {...sized(size)} aria-label="Add" data-testid={`b-iconbutton-${size}`}><Star /></IconButton>
            <NavLink {...sized(size)} wFit href={`#b-nav-${size}`} data-testid={`b-navlink-${size}`}><Star /> Billing</NavLink>
            <NavLink {...sized(size)} wFit href={`#b-nav-active-${size}`} active data-testid={`b-navlink-active-${size}`}>Team</NavLink>
            <Col role="menu" aria-label={`menu ${size}`} noGap style={{ width: 220 }}>
              <MenuLabel {...sized(size)} data-testid={`b-menulabel-${size}`}>Workspace</MenuLabel>
              <MenuItem {...sized(size)} data-testid={`b-menuitem-${size}`}><Star /> Rename</MenuItem>
              <MenuItem {...sized(size)} href={`#b-mi-${size}`} aria-current="page" data-testid={`b-menuitem-current-${size}`}>Current</MenuItem>
            </Col>
            <Badge {...sized(size)} data-testid={`b-badge-${size}`}><Star /> Badge</Badge>
            <Badge {...sized(size)} dot data-testid={`b-badgedot-${size}`}>Online</Badge>
            <Badge {...sized(size)} success dot data-testid={`b-badgedot-success-${size}`}>Online</Badge>
            <Badge {...sized(size)} success dot aria-label="Online" data-testid={`b-dotonly-${size}`} />
            <Badge {...sized(size)} danger filled dot aria-label="Offline" data-testid={`b-dotonly-filled-${size}`} />
            <Chip {...sized(size)} data-testid={`b-chip-${size}`}><Star /> Chip</Chip>
            <Chip {...sized(size)} data-testid={`b-chiptext-${size}`}>Design</Chip>
            <Avatar {...sized(size)} name="Maya Okafor" data-testid={`b-avatar-${size}`} />
            <Avatar {...sized(size)} name="Maya" data-testid={`b-avatar1-${size}`} />
            <AvatarGroup {...sized(size)} aria-label="Editors" max={2} total={14} data-testid={`b-avgroup-${size}`}>
              <Avatar name="Ada Lovelace" />
              <Avatar name="Alan Turing" />
              <Avatar name="Grace Hopper" />
            </AvatarGroup>
            <Input {...sized(size)} wFit aria-label="Search" startSection={<Star />} data-testid={`b-inputsec-${size}`} />
            <Select {...sized(size)} wFit aria-label="Plan" startSection={<Star />} data-testid={`b-select-${size}`}>
              <option>Team</option>
            </Select>
            <Input {...sized(size)} wFit invalid aria-label="Email" defaultValue="ada@" data-testid={`b-inputerr-${size}`} />
            <Field {...sized(size)} label="Email" error="Enter a full address" data-testid={`b-fielderr-${size}`}>
              <Input defaultValue="ada@" />
            </Field>
            <SegmentedControl {...sized(size)} aria-label="View" defaultValue="a" data-testid={`b-seg-${size}`}>
              <SegmentedControlItem value="a" data-testid={`b-seg-${size}-a`}>List</SegmentedControlItem>
              <SegmentedControlItem value="b" data-testid={`b-seg-${size}-b`}>Board</SegmentedControlItem>
            </SegmentedControl>
            <Kbd {...sized(size)} data-testid={`b-kbd-${size}`}>K</Kbd>
            <Code {...sized(size)} data-testid={`b-code-${size}`}>npm i</Code>
            <Checkbox {...sized(size)} aria-label={`Agree ${size}`} data-testid={`b-checkbox-${size}`} />
            <Radio {...sized(size)} aria-label={`Yes ${size}`} name={`b-radio-size-${size}`} value="y" data-testid={`b-radio-${size}`} />
            <Spinner {...sized(size)} aria-label={`Loading ${size}`} data-testid={`b-spinner-${size}`} />
            <Title {...sized(size)} data-testid={`b-title-${size}`}>Plans {size}</Title>
          </Row>
        ))}

        {/* the page headings at every size, on the page (no Card or Modal around them, which would
            set them at the panel scale); each one line, so its box is its line */}
        <Col data-testid="b-headings">
          {B_SIZES.map(size => (
            <React.Fragment key={size}>
              <SectionTitle {...sized(size)} data-testid={`b-sectiontitle-${size}`}>Billing {size}</SectionTitle>
              <PageTitle {...sized(size)} data-testid={`b-pagetitle-${size}`}>Plans {size}</PageTitle>
            </React.Fragment>
          ))}
        </Col>

        {/* labels and fields: the same control under a Label and under a Field */}
        <Row flexWrap itemsStart>
          {B_SIZES.map(size => (
            <Col key={size} style={{ width: 220 }}>
              <Label {...sized(size)} data-testid={`b-label-${size}`}>
                Workspace name
                <Input {...sized(size)} placeholder="Acme" data-testid={`b-label-input-${size}`} />
              </Label>
              <Field {...sized(size)} label="Workspace name" data-testid={`b-field-${size}`}>
                <Input placeholder="Acme" data-testid={`b-field-input-${size}`} />
              </Field>
            </Col>
          ))}
        </Row>

        {/* tables: by the table's size, and by a cell's own size in an md table */}
        <Row flexWrap itemsStart>
          {B_SIZES.map(size => (
            <Table key={size} {...sized(size)} data-testid={`b-table-${size}`}>
              <Caption data-testid={`b-caption-${size}`}>Invoices</Caption>
              <Thead><Tr><Th data-testid={`b-th-${size}`}>Customer</Th><Th>Amount</Th></Tr></Thead>
              <Tbody><Tr><Td data-testid={`b-td-${size}`}>Halcyon Labs</Td><Td>$1,280</Td></Tr></Tbody>
            </Table>
          ))}
          <Table md data-testid="b-table-cells">
            <Tbody>
              <Tr>{B_SIZES.map(size => <Td key={size} {...sized(size)} data-testid={`b-tdsize-${size}`}>Northwind</Td>)}</Tr>
            </Tbody>
          </Table>
        </Row>

        {/* skeletons next to a one-line Text of the same size */}
        <Row flexWrap itemsStart>
          {B_SIZES.map(size => (
            <Col key={size} style={{ width: 160 }}>
              <Skeleton {...sized(size)} data-testid={`b-skeleton-${size}`} />
              <Text {...sized(size)} data-testid={`b-skeltext-${size}`}>One line</Text>
            </Col>
          ))}
        </Row>

        {/* tooltips held open */}
        <Row flexWrap style={{ paddingTop: 72 }}>
          {B_SIZES.map(size => (
            <Tooltip key={size} content="Copy link" open noAnimation {...sized(size)} data-testid={`b-tooltip-${size}`}>
              <Button {...sized(size)}>Share {size}</Button>
            </Tooltip>
          ))}
        </Row>

        {/* every text component at xs: no text under 11px (Code and Kbd follow their sentence) */}
        <Col data-testid="b-floor">
          <Row flexWrap>
            <Badge xs>Beta</Badge>
            <Chip xs>Design</Chip>
            <Avatar xs name="Maya Okafor" />
            <Button xs>Share</Button>
            <IconButton xs aria-label="Add"><Star /></IconButton>
            <NavLink xs wFit href="#b-floor">Billing</NavLink>
            <Input xs wFit aria-label="xs field" defaultValue="Acme" />
            <Select xs wFit aria-label="xs select"><option>Team</option></Select>
            <Textarea xs wFit rows={1} aria-label="xs textarea" defaultValue="Notes" />
            <Label xs>Workspace</Label>
            <Field xs label="Email" description="We never share it." error="Enter a full address"><Input /></Field>
            <SegmentedControl xs aria-label="xs view" defaultValue="a">
              <SegmentedControlItem value="a">List</SegmentedControlItem>
              <SegmentedControlItem value="b">Board</SegmentedControlItem>
            </SegmentedControl>
            <Breadcrumb xs><BreadcrumbItem href="#b-home">Home</BreadcrumbItem><BreadcrumbItem>Docs</BreadcrumbItem></Breadcrumb>
            <Text xs>Updated now</Text>
            <Title xs>Plans</Title>
            <Link xs href="#b-link">Docs</Link>
            <List xs><ListItem>Free</ListItem></List>
            <Checkbox xs aria-label="Agree" />
          </Row>
          <Col role="menu" aria-label="xs menu" noGap style={{ width: 200 }}>
            <MenuLabel xs>Workspace</MenuLabel>
            <MenuItem xs>Rename</MenuItem>
          </Col>
          <Table xs><Caption>Invoices</Caption><Thead><Tr><Th>Customer</Th></Tr></Thead><Tbody><Tr><Td>Halcyon</Td></Tr></Tbody></Table>
          <Alert xs>Your trial ends soon.</Alert>
          <Accordion xs><AccordionItem title="Shipping" defaultOpen><Text>Two days.</Text></AccordionItem></Accordion>
          <Row style={{ paddingTop: 48 }}>
            <Tooltip content="Copy link" open noAnimation xs><Button xs>Share</Button></Tooltip>
          </Row>
        </Col>
      </Section>

      {/* field backgrounds: the text fields and the toggles off, on the page and on a Card; a
          read-only and a filled text field and a filled Switch paint surfaces of their own. (The
          SegmentedControl track is the tertiary gray, not the field background.) A primary
          outline or ghost Checkbox, Radio and Switch, off and on: checked, they keep the field
          background too. The Select has a second option, so its list is a list. */}
      {(['light', 'dark'] as const).map(scheme => (
        <div key={scheme} {...(scheme === 'dark' ? { 'data-theme': 'dark' } : undefined)}>
          <Section primary data-testid={`b-fieldbg-page-${scheme}`}>
            <Row flexWrap>
              <Input aria-label="Name" data-testid={`b-fieldbg-${scheme}-input`} />
              <Textarea aria-label="Notes" rows={1} data-testid={`b-fieldbg-${scheme}-textarea`} />
              <Select aria-label="Plan" data-testid={`b-fieldbg-${scheme}-select`}><option>Team</option><option>Business</option></Select>
              <Checkbox aria-label="Agree" data-testid={`b-fieldbg-${scheme}-checkbox`} />
              <Checkbox outline aria-label="Agree outline" data-testid={`b-fieldbg-${scheme}-checkbox-outline`} />
              <Checkbox ghost aria-label="Agree ghost" data-testid={`b-fieldbg-${scheme}-checkbox-ghost`} />
              <Radio aria-label="Yes" name={`b-radio-${scheme}`} value="y" data-testid={`b-fieldbg-${scheme}-radio`} />
              <Radio outline aria-label="Yes outline" name={`b-radio-o-${scheme}`} value="y" data-testid={`b-fieldbg-${scheme}-radio-outline`} />
              <Radio ghost aria-label="Yes ghost" name={`b-radio-g-${scheme}`} value="y" data-testid={`b-fieldbg-${scheme}-radio-ghost`} />
              <Switch aria-label="Notify" data-testid={`b-fieldbg-${scheme}-switch`} />
              <Switch outline aria-label="Notify outline" data-testid={`b-fieldbg-${scheme}-switch-outline`} />
              <Switch ghost aria-label="Notify ghost" data-testid={`b-fieldbg-${scheme}-switch-ghost`} />
              <Input readOnly aria-label="Workspace id" defaultValue="ws-2041" data-testid={`b-fieldbg-${scheme}-input-readonly`} />
              <Input filled aria-label="Name filled" data-testid={`b-fieldbg-${scheme}-input-filled`} />
            </Row>
            <Row flexWrap>
              {(['outline', 'ghost'] as const).flatMap(variant => [false, true].map(on => {
                const key = `primary-${variant}${on ? '-checked' : ''}`;
                const flags = { primary: true, [variant]: true };
                return (
                  <React.Fragment key={key}>
                    <Checkbox {...flags} defaultChecked={on} aria-label={`Agree ${key}`} data-testid={`b-fieldbg-${scheme}-checkbox-${key}`} />
                    <Radio {...flags} defaultChecked={on} aria-label={`Yes ${key}`} name={`b-radio-${key}-${scheme}`} value="y" data-testid={`b-fieldbg-${scheme}-radio-${key}`} />
                    <Switch {...flags} defaultChecked={on} aria-label={`Notify ${key}`} data-testid={`b-fieldbg-${scheme}-switch-${key}`} />
                  </React.Fragment>
                );
              }))}
            </Row>
            <Card data-testid={`b-fieldbg-card-${scheme}`}>
              <Row flexWrap>
                <Input aria-label="Name on a Card" data-testid={`b-fieldbg-${scheme}-card-input`} />
                <Textarea aria-label="Notes on a Card" rows={1} data-testid={`b-fieldbg-${scheme}-card-textarea`} />
                <Select aria-label="Plan on a Card" data-testid={`b-fieldbg-${scheme}-card-select`}><option>Team</option><option>Business</option></Select>
                <Checkbox aria-label="Agree on a Card" data-testid={`b-fieldbg-${scheme}-card-checkbox`} />
                <Radio aria-label="Yes on a Card" name={`b-radio-c-${scheme}`} value="y" data-testid={`b-fieldbg-${scheme}-card-radio`} />
                <Switch outline aria-label="Notify on a Card" data-testid={`b-fieldbg-${scheme}-card-switch-outline`} />
                {(['outline', 'ghost'] as const).map(variant => {
                  const key = `primary-${variant}-checked`;
                  const flags = { primary: true, [variant]: true };
                  return (
                    <React.Fragment key={key}>
                      <Checkbox {...flags} defaultChecked aria-label={`Agree on a Card ${key}`} data-testid={`b-fieldbg-${scheme}-card-checkbox-${key}`} />
                      <Radio {...flags} defaultChecked aria-label={`Yes on a Card ${key}`} name={`b-radio-c-${key}-${scheme}`} value="y" data-testid={`b-fieldbg-${scheme}-card-radio-${key}`} />
                      <Switch {...flags} defaultChecked aria-label={`Notify on a Card ${key}`} data-testid={`b-fieldbg-${scheme}-card-switch-${key}`} />
                    </React.Fragment>
                  );
                })}
              </Row>
            </Card>
          </Section>
        </div>
      ))}
    </section>
  );
}

// ── Part 2b: the type scale in every context that sets one ──────────────────────────────────────

/** The typography components whose lines CLAUDE.md puts on the 4px grid. */
export const B_TYPE_KINDS = ['text', 'title', 'sectionTitle', 'pageTitle'] as const;

/** The contexts that set a scale of their own (each also one `Col` deeper, `<context>-col`): the
 *  page, a Card and each of its parts, each part of a Modal, a Popup, an Accordion's content and an
 *  Alert of each size. */
export const B_TYPE_CONTEXTS = [
  'page', 'card', 'card-header', 'card-body', 'card-footer', 'modal-header', 'modal-body', 'modal-footer',
  'popup', 'accordion', ...B_SIZES.map(size => `alert-${size}`),
] as const;

/** Every typography component at every size, marked `data-type-scale="<context>/<kind>-<size>"`,
 *  straight in the context and again one `Col` deeper (`<context>-col`). */
function TypeSet({ ctx }: { ctx: string }) {
  const set = (where: string) => B_SIZES.flatMap(size => {
    const mark = (kind: string) => ({ 'data-type-scale': `${where}/${kind}-${size}` });
    return [
      <Text key={`text-${size}`} {...sized(size)} {...mark('text')}>Invoices {size}</Text>,
      <Title key={`title-${size}`} {...sized(size)} {...mark('title')}>Plans {size}</Title>,
      <SectionTitle key={`sectionTitle-${size}`} {...sized(size)} {...mark('sectionTitle')}>Billing {size}</SectionTitle>,
      <PageTitle key={`pageTitle-${size}`} {...sized(size)} {...mark('pageTitle')}>Team {size}</PageTitle>,
    ];
  });
  return (
    <>
      {set(ctx)}
      <Col>{set(`${ctx}-col`)}</Col>
    </>
  );
}

/**
 * The type scale in every context (b-sizes.spec.ts, "Every text on the type scale"): Text, Title,
 * SectionTitle and PageTitle at every size on the page, in a Card, in each Card part, in each part
 * of a Modal held open in place, in a Popup held open, in an Accordion's open content and in an
 * Alert of each size, straight in the context and one Col deeper.
 */
export function BTypeScaleFixtures() {
  if (!namedInUrl('BTypeScaleFixtures')) return <section data-testid="b-type-scale-section" />;
  return (
    <section data-testid="b-type-scale-section">
      <Section primary data-testid="b-type-page">
        <TypeSet ctx="page" />
        <Card data-testid="b-type-card"><TypeSet ctx="card" /></Card>
        <Card data-testid="b-type-card-parts">
          <CardHeader><TypeSet ctx="card-header" /></CardHeader>
          <CardBody><TypeSet ctx="card-body" /></CardBody>
          <CardFooter><TypeSet ctx="card-footer" /></CardFooter>
        </Card>
        <Accordion data-testid="b-type-accordion">
          <AccordionItem title="What does it cost?" defaultOpen><TypeSet ctx="accordion" /></AccordionItem>
        </Accordion>
        {B_SIZES.map(size => (
          <Alert key={size} {...sized(size)} data-testid={`b-type-alert-${size}`}><TypeSet ctx={`alert-${size}`} /></Alert>
        ))}
      </Section>
      <Section primary style={{ paddingBottom: 320 }}>
        <OpenPopup id="b-type-popup"><TypeSet ctx="popup" /></OpenPopup>
      </Section>
      <Modal
        open
        noAnimation
        portal={false}
        closeOnOverlayClick={false}
        closeOnEscape={false}
        scrollLock={false}
        focusTrap={false}
        inertBackground={false}
        onClose={() => {}}
        aria-label="Type scale"
        overlayProps={{ pointerEventsNone: true } as Record<string, unknown>}
        data-testid="b-type-modal"
      >
        <ModalHeader><TypeSet ctx="modal-header" /></ModalHeader>
        <ModalBody><TypeSet ctx="modal-body" /></ModalBody>
        <ModalFooter><TypeSet ctx="modal-footer" /></ModalFooter>
      </Modal>
    </section>
  );
}

// ── Part 3: hover and pressed steps ─────────────────────────────────────────────────────────────

/** The surfaces the controls are read on: the light page, a light Card, the dark page, a dark Card. */
export const B_HOVER_SURFACES = ['light', 'card', 'dark', 'raised'] as const;

type Draw = (flags: Record<string, boolean>, id: string) => React.ReactNode;

/** Every pressable control that tints under the pointer, by kind, drawn in every appearance and
 *  variant. The fields (ghost and filled) come after. */
export const B_HOVER_KINDS: ReadonlyArray<readonly [string, Draw]> = [
  ['button', f => <Button {...f}>Save changes</Button>],
  ['iconButton', (f, id) => <IconButton {...f} aria-label={`Add ${id}`}><Star /></IconButton>],
  ['navLink', (f, id) => <NavLink {...f} href={`#${id}`} wFit>Settings</NavLink>],
  ['menuItem', (f, id) => <Col role="menu" aria-label={id} noGap><MenuItem {...f} href={`#${id}`}>Rename</MenuItem></Col>],
  ['card', (f, id) => <Card {...f} href={`#${id}`} sm><Text>Open the report</Text></Card>],
  ['chip', (f, id) => <Chip {...f} href={`#${id}`}>Filter by owner</Chip>],
  ['badge', (f, id) => <Badge {...f} href={`#${id}`}>Changelog</Badge>],
  ['accordion', f => <Accordion {...f}><AccordionItem title="Shipping and returns"><Text>Ships in two days.</Text></AccordionItem></Accordion>],
];

export const B_FIELD_KINDS: ReadonlyArray<readonly [string, Draw]> = [
  ['input', (f, id) => <Input {...f} wFit aria-label={id} defaultValue="Ada Lovelace" />],
  ['select', (f, id) => <Select {...f} wFit aria-label={id} defaultValue="a"><option value="a">Team plan</option><option value="b">Free</option></Select>],
  ['textarea', (f, id) => <Textarea {...f} wFit aria-label={id} rows={1} defaultValue="Ships in two days" />],
];

/** The controls that carry no appearance of their own: the close button of a Modal, a Breadcrumb
 *  link, a segment that is not selected, and the row of a hoverable Table. */
const B_PLAIN_KINDS: ReadonlyArray<readonly [string, Draw]> = [
  ['modalClose', () => <ModalCloseButton />],
  ['breadcrumb', (_f, id) => <Breadcrumb><BreadcrumbItem href={`#${id}`}>Projects</BreadcrumbItem><BreadcrumbItem>Report</BreadcrumbItem></Breadcrumb>],
  ['segment', (_f, id) => (
    <SegmentedControl aria-label={id} defaultValue="a">
      <SegmentedControlItem value="a">List</SegmentedControlItem>
      <SegmentedControlItem value="b" data-b-hover-control="">Board</SegmentedControlItem>
    </SegmentedControl>
  )],
  ['tableRow', () => (
    <Table hoverable>
      <Tbody>
        <Tr data-b-hover-control=""><Td>Halcyon Labs</Td><Td>$1,280</Td></Tr>
        <Tr><Td>Northwind</Td><Td>$940</Td></Tr>
      </Tbody>
    </Table>
  )],
];

function HoverCells({ surface }: { surface: string }) {
  const cells: React.ReactNode[] = [];
  const cell = (id: string, kind: string, appearance: string, variant: string, node: React.ReactNode) => (
    <div
      key={id}
      data-b-hover-cell={id}
      data-b-hover-surface={surface}
      data-b-hover-kind={kind}
      data-b-hover-appearance={appearance}
      data-b-hover-variant={variant}
      style={{ display: 'inline-flex', padding: 4 }}
    >
      {node}
    </div>
  );
  for (const appearance of B_APPEARANCES) {
    for (const variant of B_VARIANTS) {
      const kinds = variant === 'outline' ? B_HOVER_KINDS : [...B_HOVER_KINDS, ...B_FIELD_KINDS];
      for (const [kind, draw] of kinds) {
        const id = `bh-${surface}-${appearance}-${variant}-${kind}`;
        cells.push(cell(id, kind, appearance, variant, draw({ [appearance]: true, [variant]: true }, id)));
      }
    }
  }
  for (const [kind, draw] of B_PLAIN_KINDS) {
    const id = `bh-${surface}-plain-${kind}`;
    cells.push(cell(id, kind, 'plain', 'plain', draw({}, id)));
  }
  return <Row flexWrap itemsStart gapXs>{cells}</Row>;
}

/** Seeded accent controls, on the light and the dark page, for a few ordinary seeds. */
export const B_SEEDS = ['#7c3aed', 'teal', '#2563eb'] as const;

function SeedCells({ scheme }: { scheme: string }) {
  return (
    <Row flexWrap>
      {B_SEEDS.map(seed => (
        <Row key={seed} style={{ ['--seed-accent' as string]: seed }}>
          {B_VARIANTS.map(variant => {
            const id = `bh-seed-${scheme}-${seed.replace('#', '')}-${variant}`;
            return (
              <div key={variant} data-b-seed-cell={id} data-b-seed-scheme={scheme} data-b-hover-variant={variant} style={{ display: 'inline-flex', padding: 4 }}>
                <Button accent {...{ [variant]: true }}>Save changes</Button>
              </div>
            );
          })}
        </Row>
      ))}
    </Row>
  );
}

/**
 * Every pressable control that tints under the pointer, in every appearance and variant
 * (`bh-<surface>-<appearance>-<variant>-<kind>`), on the light page, a light Card, the dark page and
 * a dark Card; the plain controls (`bh-<surface>-plain-<kind>`); and seeded accent Buttons
 * (`bh-seed-<scheme>-<seed>-<variant>`). About 4,000 elements, drawn only when `?sections=` names
 * the section. The controls for a real pointer are in BPointerHoverFixtures.
 */
export function BHoverFixtures() {
  if (!namedInUrl('BHoverFixtures')) return <section data-testid="b-hover-section" />;
  return (
    <section data-testid="b-hover-section">
      <Section primary sm data-testid="bh-page-light"><HoverCells surface="light" /></Section>
      <Section primary sm><Card data-testid="bh-page-card"><HoverCells surface="card" /></Card></Section>
      <div data-theme="dark">
        <Section primary sm data-testid="bh-page-dark"><HoverCells surface="dark" /></Section>
      </div>
      <div data-theme="dark">
        <Section primary sm><Card data-testid="bh-page-raised"><HoverCells surface="raised" /></Card></Section>
      </div>
      <Section primary sm><SeedCells scheme="light" /></Section>
      <div data-theme="dark"><Section primary sm><SeedCells scheme="dark" /></Section></div>
    </section>
  );
}

/** The parts a real pointer is moved over in every engine (`bh-pointer-<scheme>-<part>`), on the
 *  light and the dark page: a filled, an outline and a ghost Button, a NavLink, a ghost field, a
 *  Breadcrumb link and a segment that is not selected. */
export const B_POINTER_PARTS = ['filled-button', 'outline-button', 'ghost-button', 'navlink', 'ghost-field', 'breadcrumb', 'segment'] as const;

/**
 * The controls of B_POINTER_PARTS, in a section of their own, so the spec that runs in Firefox and
 * WebKit loads only them. Drawn only when `?sections=` names the section, like the other B sections.
 */
export function BPointerHoverFixtures() {
  if (!namedInUrl('BPointerHoverFixtures')) return <section data-testid="b-pointer-hover-section" />;
  return (
    <section data-testid="b-pointer-hover-section">
      {(['light', 'dark'] as const).map(scheme => (
        <div key={scheme} {...(scheme === 'dark' ? { 'data-theme': 'dark' } : undefined)}>
          <Section primary sm data-testid={`bh-pointer-page-${scheme}`}>
            <Row flexWrap>
              <Button filled data-testid={`bh-pointer-${scheme}-filled-button`}>Save changes</Button>
              <Button data-testid={`bh-pointer-${scheme}-outline-button`}>Export</Button>
              <Button ghost data-testid={`bh-pointer-${scheme}-ghost-button`}>Cancel</Button>
              <NavLink wFit href={`#bh-pointer-${scheme}`} data-testid={`bh-pointer-${scheme}-navlink`}>Settings</NavLink>
              <Input ghost wFit aria-label={`Name ${scheme}`} defaultValue="Ada Lovelace" data-testid={`bh-pointer-${scheme}-ghost-field`} />
              <Breadcrumb><BreadcrumbItem href={`#bh-pointer-bc-${scheme}`} data-testid={`bh-pointer-${scheme}-breadcrumb`}>Projects</BreadcrumbItem><BreadcrumbItem>Report</BreadcrumbItem></Breadcrumb>
              <SegmentedControl aria-label={`pointer ${scheme}`} defaultValue="a">
                <SegmentedControlItem value="a">List</SegmentedControlItem>
                <SegmentedControlItem value="b" data-testid={`bh-pointer-${scheme}-segment`}>Board</SegmentedControlItem>
              </SegmentedControl>
            </Row>
          </Section>
        </div>
      ))}
    </section>
  );
}

// ── Part 3: a third nested fill ─────────────────────────────────────────────────────────────────

/** The parts that paint nothing at rest, so they step from the surface under them: every ghost
 *  kind, an outline NavLink and MenuItem, the close button of a Modal, a Breadcrumb link and the
 *  segment of a ghost SegmentedControl that is not selected. */
const B_DEEP_KINDS: ReadonlyArray<readonly [string, string, string, Draw]> = [
  ...B_APPEARANCES.flatMap(appearance => [...B_HOVER_KINDS, ...B_FIELD_KINDS].map(([kind, draw]) => [appearance, 'ghost', kind, draw] as const)),
  ...B_APPEARANCES.flatMap(appearance => B_HOVER_KINDS.filter(([kind]) => kind === 'navLink' || kind === 'menuItem').map(([kind, draw]) => [appearance, 'outline', kind, draw] as const)),
  ...B_PLAIN_KINDS.filter(([kind]) => kind === 'modalClose' || kind === 'breadcrumb').map(([kind, draw]) => ['plain', 'plain', kind, draw] as const),
  ['plain', 'plain', 'ghostSegment', (_f, id) => (
    <SegmentedControl ghost aria-label={id} defaultValue="a">
      <SegmentedControlItem value="a">List</SegmentedControlItem>
      <SegmentedControlItem value="b" data-b-hover-control="">Board</SegmentedControlItem>
    </SegmentedControl>
  )],
];

function DeepCells({ scheme, surface }: { scheme: string; surface: string }) {
  return (
    <Row flexWrap itemsStart gapXs>
      {B_DEEP_KINDS.map(([appearance, variant, kind, draw]) => {
        const id = `bdf-${scheme}-${surface}-${appearance}-${variant}-${kind}`;
        return (
          <div
            key={id}
            data-b-hover-cell={id}
            data-b-deep-scheme={scheme}
            data-b-deep-surface={surface}
            style={{ display: 'inline-flex', padding: 4 }}
          >
            {draw(appearance === 'plain' ? {} : { [appearance]: true, [variant]: true }, id)}
          </div>
        );
      })}
    </Row>
  );
}

/** The appearance of the outer fills around a third fill, as in the catalogue's `deep-` modes: the
 *  ink fill, or the accent fill around an ink one. */
const deepOuterOf = (fill: string) => (fill === 'primary' ? 'accent' : 'primary');

/**
 * The parts that paint nothing at rest in a fill nested three levels deep (fill > outline Card >
 * fill > outline Card > fill, the outer fills of another appearance), one such fill per appearance,
 * in the light and the dark scheme, and the same parts in an outline Card on the page
 * (`bdf-<scheme>-card-...`), their twins. The outline Card around each third fill is
 * `bdf-<scheme>-<fill>-around`, the page Card `bdf-<scheme>-card-around`.
 */
export function BDeepFillHoverFixtures() {
  if (!namedInUrl('BDeepFillHoverFixtures')) return <section data-testid="b-deep-fill-hover-section" />;
  return (
    <section data-testid="b-deep-fill-hover-section">
      {(['light', 'dark'] as const).map(scheme => (
        <div key={scheme} {...(scheme === 'dark' ? { 'data-theme': 'dark' } : undefined)}>
          <Section primary sm>
            <Card data-testid={`bdf-${scheme}-card-around`}><DeepCells scheme={scheme} surface="card" /></Card>
          </Section>
          {B_APPEARANCES.map(fill => {
            const outer = { [deepOuterOf(fill)]: true, filled: true };
            return (
              <Section key={fill} primary sm>
                <Card {...outer}>
                  <Card>
                    <Card {...outer}>
                      <Card data-testid={`bdf-${scheme}-${fill}-around`}>
                        <Card {...{ [fill]: true }} filled data-testid={`bdf-${scheme}-${fill}-fill`}>
                          <DeepCells scheme={scheme} surface={fill} />
                        </Card>
                      </Card>
                    </Card>
                  </Card>
                </Card>
              </Section>
            );
          })}
        </div>
      ))}
    </section>
  );
}
