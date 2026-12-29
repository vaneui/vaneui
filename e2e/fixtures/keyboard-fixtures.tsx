import React, { useState } from 'react';
import {
  Accordion,
  AccordionItem,
  Button,
  Card,
  CardBody,
  Col,
  Input,
  Link,
  Menu,
  MenuItem,
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
  PopupTrigger,
  Row,
  Text,
  Title,
  Tooltip,
} from '../../src';

const longText = 'Archived conversations keep their replies, files and labels. '.repeat(12);

/**
 * Popups with real keys (popup-keyboard.spec.ts): every way a popup opens (a click, the pointer,
 * focus, a Tooltip, a Menu, inside a Modal, one popup inside another), each between two buttons,
 * so the spec can walk Tab and Shift+Tab into, through and out of it. Closed at load.
 */
export function PopupKeyboardFixtures() {
  const [modalOpen, setModalOpen] = useState(false);
  const [fixedOpen, setFixedOpen] = useState(false);
  return (
    <section data-testid="popup-keyboard-section">
      <Col>
        {/* Tab from the first button reaches the link and then the second in an engine that Tabs to
            every control (WebKit can leave buttons and links out; the spec skips there). */}
        <Row flexWrap>
          <Button data-testid="pk-probe-a">Probe</Button>
          <Link href="#probe" data-testid="pk-probe-link">Probe link</Link>
          <Button data-testid="pk-probe-b">Probe</Button>
        </Row>

        <Row flexWrap>
          <Button data-testid="pk-click-before">Before</Button>
          <PopupTrigger
            popup={(
              <Col>
                <Text>Filters</Text>
                <Button data-testid="pk-click-in1">Open only</Button>
                <Button data-testid="pk-click-in2">Mine only</Button>
              </Col>
            )}
            popupProps={{ 'data-testid': 'pk-click-popup' } as Record<string, unknown>}
          >
            <Button data-testid="pk-click-trigger">Filters</Button>
          </PopupTrigger>
          <Button data-testid="pk-click-after">After</Button>
        </Row>

        <Row flexWrap>
          <Button data-testid="pk-hover-before">Before</Button>
          <PopupTrigger
            triggerOnHover
            popup={(
              <Col>
                <Text>Ada Lovelace</Text>
                <Link href="#profile" data-testid="pk-hover-in1">View profile</Link>
                <Button data-testid="pk-hover-in2">Follow</Button>
              </Col>
            )}
            popupProps={{ 'data-testid': 'pk-hover-popup' } as Record<string, unknown>}
          >
            <Button data-testid="pk-hover-trigger">@ada</Button>
          </PopupTrigger>
          <Button data-testid="pk-hover-after">After</Button>
        </Row>

        <Row flexWrap>
          <Button data-testid="pk-focus-before">Before</Button>
          <PopupTrigger
            triggerOnFocus
            popup={(
              <Col>
                <Button data-testid="pk-focus-in1">react</Button>
                <Button data-testid="pk-focus-in2">react-dom</Button>
              </Col>
            )}
            popupProps={{ 'data-testid': 'pk-focus-popup' } as Record<string, unknown>}
          >
            <Input data-testid="pk-focus-trigger" aria-label="Search packages" placeholder="Search..." />
          </PopupTrigger>
          <Button data-testid="pk-focus-after">After</Button>
        </Row>

        <Row flexWrap>
          <Button data-testid="pk-focustext-before">Before</Button>
          <PopupTrigger
            triggerOnFocus
            popup={<Text sm>Search suggestions appear here</Text>}
            popupProps={{ 'data-testid': 'pk-focustext-popup' } as Record<string, unknown>}
          >
            <Input data-testid="pk-focustext-trigger" aria-label="Search" placeholder="Search..." />
          </PopupTrigger>
          <Button data-testid="pk-focustext-after">After</Button>
        </Row>

        <Row flexWrap>
          <Button data-testid="pk-tip-before">Before</Button>
          <Tooltip content="Save the file" data-testid="pk-tip-popup">
            <Button data-testid="pk-tip-trigger">Save</Button>
          </Tooltip>
          <Tooltip content="Your full name" data-testid="pk-tipinput-popup">
            <Input data-testid="pk-tipinput-trigger" aria-label="Name" />
          </Tooltip>
          <Button data-testid="pk-tip-after">After</Button>
        </Row>

        <Row flexWrap>
          <Button data-testid="pk-tiplink-before">Before</Button>
          <Tooltip
            content={<>Shortcuts are listed in <Link href="#keys" data-testid="pk-tiplink-in1">the key guide</Link></>}
            data-testid="pk-tiplink-popup"
          >
            <Button data-testid="pk-tiplink-trigger">Shortcuts</Button>
          </Tooltip>
          <Button data-testid="pk-tiplink-after">After</Button>
        </Row>

        <Row flexWrap>
          <Button data-testid="pk-menu-before">Before</Button>
          <Menu trigger={<Button data-testid="pk-menu-trigger">Actions</Button>}>
            <MenuItem data-testid="pk-menu-in1">Rename</MenuItem>
            <MenuItem data-testid="pk-menu-in2">Duplicate</MenuItem>
            <MenuItem data-testid="pk-menu-link" href="?opened-from-menu">Open report</MenuItem>
          </Menu>
          <Button data-testid="pk-menu-after">After</Button>
        </Row>

        <Row flexWrap>
          <Button data-testid="pk-nest-before">Before</Button>
          <PopupTrigger
            popup={(
              <Col>
                <Button data-testid="pk-nest-in1">Sort</Button>
                <PopupTrigger
                  popup={(
                    <Col>
                      <Button data-testid="pk-nest-inner1">Newest</Button>
                      <Button data-testid="pk-nest-inner2">Oldest</Button>
                    </Col>
                  )}
                  popupProps={{ placeRight: true, 'data-testid': 'pk-nest-inner-popup' } as Record<string, unknown>}
                >
                  <Button data-testid="pk-nest-in2">Order</Button>
                </PopupTrigger>
                <Button data-testid="pk-nest-in3">Reset</Button>
              </Col>
            )}
            popupProps={{ 'data-testid': 'pk-nest-popup' } as Record<string, unknown>}
          >
            <Button data-testid="pk-nest-trigger">View</Button>
          </PopupTrigger>
          <Button data-testid="pk-nest-after">After</Button>
        </Row>

        <Row flexWrap>
          <Button data-testid="pk-scroll-before">Before</Button>
          <PopupTrigger
            triggerOnFocus
            popup={<Text>{longText}</Text>}
            popupProps={{ 'data-testid': 'pk-scroll-popup', style: { width: '16rem' } } as Record<string, unknown>}
          >
            <Button data-testid="pk-scroll-trigger">Notes</Button>
          </PopupTrigger>
          <Button data-testid="pk-scroll-after">After</Button>
        </Row>

        <Row flexWrap>
          <Button data-testid="pk-modal-open" onClick={() => setModalOpen(true)}>Report</Button>
          <Button data-testid="pk-fixed-open" onClick={() => setFixedOpen(true)}>Article</Button>
        </Row>
      </Col>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Report" noAnimation data-testid="pk-modal">
        <ModalBody>
          <Row flexWrap>
            <Button data-testid="pk-m-first">Refresh</Button>
            <PopupTrigger
              popup={(
                <Col>
                  <Button data-testid="pk-m-in1">Open only</Button>
                  <Button data-testid="pk-m-in2">Mine only</Button>
                </Col>
              )}
              popupProps={{ 'data-testid': 'pk-m-popup' } as Record<string, unknown>}
            >
              <Button data-testid="pk-m-trigger">Filters</Button>
            </PopupTrigger>
            <Button data-testid="pk-m-after">Apply</Button>
            <PopupTrigger
              popup={(
                <Col>
                  <Button data-testid="pk-m-last-in1">CSV</Button>
                  <Button data-testid="pk-m-last-in2">PDF</Button>
                </Col>
              )}
              popupProps={{ 'data-testid': 'pk-m-last-popup' } as Record<string, unknown>}
            >
              <Button data-testid="pk-m-last-trigger">Export</Button>
            </PopupTrigger>
          </Row>
        </ModalBody>
      </Modal>

      {/* a dialog whose last control is fixed to the corner of the screen */}
      <Modal open={fixedOpen} onClose={() => setFixedOpen(false)} noAnimation aria-label="Article" data-testid="pk-fixed-modal">
        <ModalBody>
          <Button data-testid="pk-f-first">Share</Button>
          <Button data-testid="pk-f-second">Save</Button>
          <Button data-testid="pk-f-fixed" style={{ position: 'fixed', insetBlockEnd: '1rem', insetInlineEnd: '1rem' }}>Back to top</Button>
        </ModalBody>
      </Modal>
    </section>
  );
}

const RING_SIZES = ['xs', 'sm', 'md', 'lg', 'xl'] as const;

/** Long enough to run past two lines, or one, at every width from 320 to 1280px. */
const LINK_SENTENCE = 'Release notes for every module that was added, moved or retired this year, with the steps '
  + 'to upgrade each one, the tests that were run on the last build, and the dates on which each change '
  + 'reached the stable channel and the preview channel of the site, for every team that reads them.';
const LINK_TEXT = `${LINK_SENTENCE} ${LINK_SENTENCE} ${LINK_SENTENCE}`;

/**
 * Focus rings in the library's own scroll boxes (focus-ring-clip.spec.ts): a scroll box clips what
 * its content draws outside it, and a control's focus ring is drawn 2 to 4px outside the control.
 * Each box holds full-width controls at its edges. Closed at load; the spec opens each one. Last,
 * links that clamp (`lineClamp2`) or truncate their text, whose own clip must not cut their ring.
 */
export function FocusRingClipFixtures() {
  const [modalOpen, setModalOpen] = useState(false);
  return (
    <section data-testid="focus-ring-clip-section">
      <Col>
        <Row flexWrap>
          {RING_SIZES.map((size) => (
            <PopupTrigger
              key={size}
              popup={(
                <Col>
                  <Button wFull>Profile</Button>
                  <Input aria-label="Display name" placeholder="Display name" />
                  <Button wFull>Sign out</Button>
                </Col>
              )}
              popupProps={{ [size]: true, 'data-testid': `rc-popup-${size}` } as Record<string, unknown>}
            >
              <Button data-testid={`rc-trigger-${size}`}>Popup {size}</Button>
            </PopupTrigger>
          ))}
        </Row>

        <Row flexWrap>
          {/* more than fits: the box scrolls, and each control scrolled into view keeps its ring */}
          <PopupTrigger
            popup={(
              <Col>
                {Array.from({ length: 14 }, (_, i) => <Button key={i} wFull>Project {i + 1}</Button>)}
              </Col>
            )}
            popupProps={{ xs: true, 'data-testid': 'rc-popup-scroll' } as Record<string, unknown>}
          >
            <Button data-testid="rc-trigger-scroll">Projects</Button>
          </PopupTrigger>
          {/* links at the start and the end of a tooltip's text */}
          <Tooltip
            content={<><Link href="#rc-a">Guides</Link> and shortcuts are in <Link href="#rc-b">the key guide</Link></>}
            data-testid="rc-popup-tooltip"
          >
            <Button data-testid="rc-trigger-tooltip">Help</Button>
          </Tooltip>
          {RING_SIZES.filter((size) => size === 'xs' || size === 'lg').map((size) => (
            <Menu key={size} {...{ [size]: true }} trigger={<Button data-testid={`rc-trigger-menu-${size}`}>Menu {size}</Button>}>
              <MenuItem>Rename</MenuItem>
              <MenuItem>Duplicate</MenuItem>
              <MenuItem href="#rc-menu">Open</MenuItem>
            </Menu>
          ))}
          <Button data-testid="rc-trigger-modal" onClick={() => setModalOpen(true)}>Dialog</Button>
        </Row>

        <Row flexWrap itemsStart>
          <Card data-testid="rc-card" style={{ height: '10rem', width: '16rem' }}>
            <CardBody>
              <Button wFull>Edit</Button>
              <Text>{longText.slice(0, 160)}</Text>
              <Button wFull>Delete</Button>
            </CardBody>
          </Card>
          <Accordion data-testid="rc-accordion" style={{ width: '16rem' }}>
            <AccordionItem title="Billing" defaultOpen>
              <Button wFull>Change plan</Button>
              <Input aria-label="Coupon" placeholder="Coupon" />
            </AccordionItem>
            <AccordionItem title="Team">
              <Text>Five seats.</Text>
            </AccordionItem>
          </Accordion>
        </Row>
      </Col>

      {/* Links that clamp or truncate their text (a Title or a Text with href renders an <a>, and a
          Link, and a link in a clamped Text), after a button to Tab from: a focused one shows its
          ring on every side. The block pads them so their rings are on screen at the edges of a phone. */}
      <Col data-testid="rc-cut-links" style={{ padding: '1.5rem' }}>
        <Button data-testid="rc-cut-links-start">Before the links</Button>
        <Title href="#rc-cut" lineClamp2 data-cut-link="Title lineClamp2">{LINK_TEXT}</Title>
        <Text href="#rc-cut" lineClamp2 data-cut-link="Text lineClamp2">{LINK_TEXT}</Text>
        <Link href="#rc-cut" lineClamp2 data-cut-link="Link lineClamp2">{LINK_TEXT}</Link>
        {/* a filled clamp: a ring drawn inside its box would sit on its own fill */}
        <Text href="#rc-cut" filled lineClamp2 data-cut-link="Text filled lineClamp2">{LINK_TEXT}</Text>
        <Title href="#rc-cut" truncate data-cut-link="Title truncate">{LINK_TEXT}</Title>
        <Text href="#rc-cut" truncate data-cut-link="Text truncate">{LINK_TEXT}</Text>
        <Link href="#rc-cut" truncate data-cut-link="Link truncate">{LINK_TEXT}</Link>
        {/* a link on the first line of a clamped paragraph in a Card: the link takes focus, the
            paragraph (`data-cut-box`) clamps the text, and its clip path holds the link's ring too */}
        <Card>
          <Text sm lineClamp2 data-cut-box="Link in a Text sm lineClamp2 in a Card">
            Notes: <Link href="#rc-cut" data-cut-link="Link in a Text sm lineClamp2 in a Card">read them</Link> {LINK_TEXT}
          </Text>
        </Card>
      </Col>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} noAnimation data-testid="rc-modal" aria-label="Settings">
        <ModalHeader>
          <Text>Settings</Text>
        </ModalHeader>
        <ModalBody>
          <Button wFull>Export data</Button>
          <Text>{longText}</Text>
          <Button wFull>Delete account</Button>
        </ModalBody>
        <ModalFooter>
          <Button wFull onClick={() => setModalOpen(false)}>Close</Button>
        </ModalFooter>
      </Modal>
    </section>
  );
}
