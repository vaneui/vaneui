import React, { forwardRef, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ThemeProvider,
  Card,
  Text,
  Title,
  Button,
  IconButton,
  Badge,
  Img,
  Chip,
  Icon,
  Blockquote,
  Kbd,
  Mark,
  Link,
  Overlay,
  Modal,
  ModalHeader,
  ModalBody,
  Popup,
  PopupTrigger,
  Menu,
  MenuItem,
  MenuLabel,
  NavLink,
  Divider,
  Container,
  Field,
  Alert,
  Spinner,
  Progress,
  Tooltip,
  Row,
  Code,
  Checkbox,
  Label,
  Input,
  Textarea,
  Select,
  Switch,
  Radio,
  RadioGroup,
  List,
  ListItem,
  Col,
  Stack,
  CardHeader,
  CardBody,
  CardFooter,
  Grid2,
  Grid3,
  Grid4,
  Grid6,
  Section,
  SectionTitle,
  PageTitle,
  Table,
  Thead,
  Tbody,
  Tr,
  Th,
  Td,
  useOverlayRegistration,
  Avatar,
  AvatarGroup,
  Breadcrumb,
  BreadcrumbItem,
  Skeleton,
  SegmentedControl,
  SegmentedControlItem,
  Accordion,
  AccordionItem,
  type InputProps,
  useFieldControlProps,
} from '../../src';
// internals behind BareInput (form-state fixtures): the input exactly as Input renders it, minus the wrapper span
import { ThemedComponent } from '../../src/components/themedComponent';
import { defaultInputTheme } from '../../src/components/ui/input';
import { useThemedFieldControlProps } from '../../src/components/ui/field/FieldContext';
import { useLabelSizeContext, withLabelSizeDefault } from '../../src/components/ui/label/LabelSizeContext';
import { PhoneFixtures, ContentStressFixtures, TruncatedMarksFixtures, TruncatedEndsFixtures } from './phone-fixtures';
import { ContrastFixtures } from './contrast-fixtures';
import { CatalogueFixtures } from './catalogue/CatalogueFixtures';
import { TriggerAriaFixtures } from './trigger-fixtures';
import { FillToggleFixtures, ForcedColorFixtures, PrintFixtures, ProgressContrastFixtures, SurfaceBorderFixtures } from './preference-fixtures';
import { FocusRingClipFixtures, PopupKeyboardFixtures } from './keyboard-fixtures';
import { FocusRingFixtures, InvalidFieldFocusFixtures, CustomFocusColorFixtures, ValidFieldFocusFixtures, FocusTransitionFixtures } from './focus-ring-fixtures';
import { FilledTypographyFixtures, FilledPartFixtures, FilledListFixtures, NestedFilledPartFixtures, FilledPartLinkFixtures, BesideFillFixtures, FilledPartContentFixtures, FilledFieldMessageFixtures, FilledItemDotFixtures, FilledItemProgressFixtures } from './filled-typography-fixtures';
import { RtlSweepFixtures, PortalContextFixtures } from './rtl-fixtures';
import { NativeStateFixtures, InvalidWidthFixtures, PanelWrapperFixtures, PageFontFixtures, SchemeFixtures, PopupEdgeFixtures, PopupScrollFixtures, PopupBesideFixtures, DisabledPointerFixtures } from './context-fixtures';
import { DesignTokenFixtures, SystemSchemeFixtures } from './design-token-fixtures';
import { ElevationFixtures, SystemColorFixtures, TokenExportFixtures } from './system-fixtures';
import { CaptionSurfaceFixtures, FilledTableCaptionFixtures, StatusMarkFixtures, WarningSegmentFixtures } from './mark-fixtures';
import { TextRoleFixtures } from './text-role-fixtures';
import { PropNameFixtures } from './prop-name-fixtures';
import { AlertMarkFixtures, AlertPartFixtures, AlertTintFixtures } from './alert-fixtures';
import { SeedStepFixtures, ModalCloseFixtures, SelectOptionStepFixtures, PlaceholderFillFixtures, PlaceholderStateFixtures, SkeletonPlaceholderFixtures } from './step-fixtures';
import { BSurfaceFixtures, BSizeFixtures, BTypeScaleFixtures, BHoverFixtures, BPointerHoverFixtures, BDeepFillHoverFixtures } from './b-fixtures';

// Simple SVG icon for testing
export const StarIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
  </svg>
);

/**
 * Z-index stacking test fixtures.
 * All components are always-open so e2e tests can read computed z-index.
 */
function ZIndexFixtures() {
  const popupAnchorRef = useRef<HTMLButtonElement>(null);
  const nestedPopupAnchorRef = useRef<HTMLButtonElement>(null);

  return (
    <section data-testid="z-index-section">
      {/* 1. Standalone Overlay — should get z-index 201 (overlay base 200 + stack 1) */}
      <Overlay
        open
        noAnimation
        portal={false}
        pointerEventsNone
        data-testid="z-overlay-standalone"
      >
        <Text>Standalone overlay</Text>
      </Overlay>

      {/* 2. Modal — overlay gets z-index, content sits inside it */}
      <Modal
        open
        noAnimation
        portal={false}
        closeOnOverlayClick={false}
        closeOnEscape={false}
        scrollLock={false}
        focusTrap={false}
        inertBackground={false}
        overlayProps={{
          pointerEventsNone: true,
          'data-testid': 'z-modal-overlay',
        } as Record<string, unknown>}
        data-testid="z-modal-content"
      >
        <ModalHeader>Modal title</ModalHeader>
        <ModalBody>
          <Text>Modal body</Text>
          {/* Anchor button for a popup nested inside the modal */}
          <button ref={nestedPopupAnchorRef} data-testid="z-nested-popup-anchor">
            Nested popup anchor
          </button>
        </ModalBody>
      </Modal>

      {/* 3. Popup nested inside the same stacking context — popup tier (300 + stack) */}
      <Popup
        open
        noAnimation
        portal={false}
        anchorRef={nestedPopupAnchorRef}
        closeOnEscape={false}
        closeOnClickOutside={false}
        aria-label="Nested popup" data-testid="z-popup-nested"
      >
        <Text>Popup inside modal</Text>
      </Popup>

      {/* 4. Standalone popup anchored to its own button */}
      <button ref={popupAnchorRef} data-testid="z-popup-anchor" style={{ position: 'relative' }}>
        Popup anchor
      </button>
      <Popup
        open
        noAnimation
        portal={false}
        anchorRef={popupAnchorRef}
        closeOnEscape={false}
        closeOnClickOutside={false}
        aria-label="Standalone popup" data-testid="z-popup-standalone"
      >
        <Text>Standalone popup</Text>
      </Popup>
    </section>
  );
}

/**
 * Popup arrow / data-placement flip fixture (B1/B4). The anchor is pinned to
 * the viewport bottom, so a bottom-placed popup has no room below and the
 * browser flips it to the top via position-try; data-placement must follow the
 * actual rendered side (which drives the arrow), not the requested one.
 */
function ArrowFlipFixtures() {
  const anchorRef = useRef<HTMLButtonElement>(null);
  return (
    <section data-testid="arrow-flip-section">
      <button
        ref={anchorRef}
        data-testid="arrow-flip-anchor"
        style={{ position: 'fixed', bottom: 4, left: 40, zIndex: 1 }}
      >
        anchor
      </button>
      <Popup
        open
        noAnimation
        arrow
        placeBottomStart
        anchorRef={anchorRef}
        closeOnEscape={false}
        closeOnClickOutside={false}
        aria-label="flip popup"
        data-testid="arrow-flip-popup"
      >
        <Text>flips up</Text>
      </Popup>
    </section>
  );
}

/** Select picker placement: anchors pinned to the viewport, since the fixture ends too soon to scroll. */
function SelectPlacementFixtures() {
  return (
    <section data-testid="select-placement-section">
      {/* past the middle: more room above, but far more room below than the list needs */}
      <Select
        aria-label="select pinned mid"
        data-testid="select-place-mid"
        style={{ position: 'fixed', top: '60vh', left: 300, zIndex: 1, width: 160 }}
      >
        <option value="a">A</option>
        <option value="b">B</option>
      </Select>
      {/* pinned to the bottom edge: the list cannot fit below, so it must flip */}
      <Select
        aria-label="select pinned bottom"
        data-testid="select-place-bottom"
        style={{ position: 'fixed', bottom: 4, left: 480, zIndex: 1, width: 160 }}
      >
        <option value="a">A</option>
        <option value="b">B</option>
      </Select>
      {/* a little room below, not enough for five options: the list opens above instead of shrinking (U-2) */}
      <Select
        aria-label="select pinned low"
        data-testid="select-place-low"
        style={{ position: 'fixed', bottom: 48, left: 660, zIndex: 1, width: 160 }}
      >
        {['Draft', 'In review', 'Approved', 'Published', 'Archived'].map((label) => (
          <option key={label} value={label}>{label}</option>
        ))}
      </Select>
      {/* a long list with 12rem and more below: it stays below and scrolls, though more room is above */}
      <Select
        aria-label="select long list"
        data-testid="select-place-long"
        style={{ position: 'fixed', top: '55vh', left: 840, zIndex: 1, width: 160 }}
      >
        {Array.from({ length: 30 }, (_, i) => (
          <option key={i} value={String(i)}>Option {i + 1}</option>
        ))}
      </Select>
    </section>
  );
}

/** A Select in a Modal (U-3): the Escape that closes the open list must leave the dialog open. */
function SelectInModalFixtures() {
  const [open, setOpen] = useState(false);
  return (
    <section data-testid="select-in-modal-section">
      <button data-testid="sim-open" onClick={() => setOpen(true)}>invite</button>
      <Modal open={open} onClose={() => setOpen(false)} noAnimation data-testid="sim-modal">
        <ModalHeader>Invite</ModalHeader>
        <ModalBody>
          <Input aria-label="Email" data-testid="sim-email" />
          <Select aria-label="Role" data-testid="sim-role">
            <option value="viewer">Viewer</option>
            <option value="editor">Editor</option>
            <option value="admin">Admin</option>
          </Select>
        </ModalBody>
      </Modal>
    </section>
  );
}

/** Grid column-count fixtures (B10): desktop-first ramps measured at viewports. */
function GridFixtures() {
  return (
    <section data-testid="grid-section">
      <Grid4 data-testid="grid4">
        <div>1</div><div>2</div><div>3</div><div>4</div>
      </Grid4>
      <Grid6 data-testid="grid6">
        <div>1</div><div>2</div><div>3</div><div>4</div><div>5</div><div>6</div>
      </Grid6>
      <Grid3 noCollapse data-testid="grid3-no-collapse">
        <div>1</div><div>2</div><div>3</div>
      </Grid3>
      {/* autoFit lays out by the grid's own width: fixed-width wrappers, six cells each */}
      {[150, 600, 1000].map((width) => (
        <div key={width} style={{ width }}>
          <Grid4 autoFit data-testid={`grid4-fit-${width}`}>
            <div>1</div><div>2</div><div>3</div><div>4</div><div>5</div><div>6</div>
          </Grid4>
        </div>
      ))}
      <div style={{ width: 600 }}>
        <Grid4 autoFit style={{ '--grid-min': '6rem' } as React.CSSProperties} data-testid="grid4-fit-600-min">
          <div>1</div><div>2</div><div>3</div><div>4</div><div>5</div><div>6</div>
        </Grid4>
      </div>
    </section>
  );
}

/** Focus-group fixture (R9): a focus-triggered popup with a focusable inside. */
function PopupTriggerFixtures() {
  return (
    <section data-testid="popuptrigger-section">
      <PopupTrigger
        triggerOnFocus
        popup={<button data-testid="pt-popup-btn">Inside</button>}
        popupProps={{ 'aria-label': 'focus popup', 'data-testid': 'pt-popup' } as Record<string, unknown>}
      >
        <input data-testid="pt-trigger" aria-label="Focus me" placeholder="Focus me" />
      </PopupTrigger>
      <button data-testid="pt-outside">outside</button>
    </section>
  );
}

/**
 * Popup positioning regressions (BUG-03/04/05/06/10). Closed until the spec
 * clicks the trigger, so nothing registers in the stacking counter at load.
 */
function PopupPositioningFixtures() {
  const fixed = (extra: React.CSSProperties): React.CSSProperties => ({ position: 'fixed', zIndex: 1, ...extra });
  return (
    <section data-testid="popup-positioning-section">
      {/* BUG-03: wide content is capped to the viewport (scrolls inside). */}
      <PopupTrigger
        triggerOnClick
        popup={<div style={{ width: 500, whiteSpace: 'nowrap' }}>very wide 500px popup content</div>}
        popupProps={{ placeBottom: true, 'aria-label': 'pos wide', 'data-testid': 'pos-wide-popup' } as Record<string, unknown>}
      >
        <button data-testid="pos-wide-anchor" style={fixed({ left: '50%', top: 200 })}>a</button>
      </PopupTrigger>

      {/* BUG-04 + BUG-05: start-aligned arrow points at the anchor and isn't clipped. */}
      <PopupTrigger
        triggerOnClick
        popup={<div style={{ width: 240, whiteSpace: 'nowrap' }}>wide start-aligned popup</div>}
        popupProps={{ placeBottomStart: true, arrow: true, 'aria-label': 'pos arrow', 'data-testid': 'pos-arrow-popup' } as Record<string, unknown>}
      >
        <button data-testid="pos-arrow-anchor" style={fixed({ left: 200, top: 200 })}>a</button>
      </PopupTrigger>

      {/* The arrow tip keeps the offset from the anchor at every size, instead of touching or overlapping it. */}
      <PopupTrigger
        triggerOnClick
        popup={<div>arrow gap below</div>}
        popupProps={{ placeBottom: true, arrow: true, xl: true, 'aria-label': 'pos arrow gap', 'data-testid': 'pos-arrow-gap-popup' } as Record<string, unknown>}
      >
        <button data-testid="pos-arrow-gap-anchor" style={fixed({ left: 420, top: 200 })}>a</button>
      </PopupTrigger>
      <PopupTrigger
        triggerOnClick
        popup={<div>arrow gap right</div>}
        popupProps={{ placeRight: true, arrow: true, 'aria-label': 'pos arrow gap right', 'data-testid': 'pos-arrow-gap-right-popup' } as Record<string, unknown>}
      >
        <button data-testid="pos-arrow-gap-right-anchor" style={fixed({ left: 60, top: 420 })}>a</button>
      </PopupTrigger>

      {/* BUG-10: start-aligned popup near the right edge inline-flips → data-placement follows. */}
      <PopupTrigger
        triggerOnClick
        popup={<div style={{ width: 200, whiteSpace: 'nowrap' }}>edge popup content</div>}
        popupProps={{ placeBottomStart: true, 'aria-label': 'pos edge', 'data-testid': 'pos-edge-popup' } as Record<string, unknown>}
      >
        <button data-testid="pos-edge-anchor" style={fixed({ right: 20, top: 200 })}>a</button>
      </PopupTrigger>

      {/* BUG-06: forced JS fallback must not vertical-flip on horizontal overflow. */}
      <PopupTrigger
        triggerOnClick
        popup={<div style={{ width: 220, whiteSpace: 'nowrap' }}>right-edge fallback popup</div>}
        popupProps={{ placeBottom: true, 'aria-label': 'pos fb', 'data-testid': 'pos-fb-popup' } as Record<string, unknown>}
      >
        <button data-testid="pos-fb-anchor" style={fixed({ right: 20, top: 320 })}>a</button>
      </PopupTrigger>
    </section>
  );
}

/**
 * Text runs: the span a boxed label renders around its own text, which the stylesheet trims to the
 * capital height. Each case has a twin whose text sits in a span of the fixture's own, which the
 * component leaves alone, so a spec can compare the trimmed box with the untrimmed one.
 */
function TextRunFixtures() {
  const sizes = ['xs', 'sm', 'md', 'lg', 'xl'] as const;
  return (
    <section data-testid="text-run-section">
      <Row flexWrap>
        {sizes.map(size => (
          <React.Fragment key={size}>
            <Button {...{ [size]: true }} data-testid={`text-run-button-${size}`}>Save</Button>
            <Button {...{ [size]: true }} data-testid={`text-run-button-${size}-plain`}><span>Save</span></Button>
          </React.Fragment>
        ))}
      </Row>
      <Row flexWrap>
        <Badge data-testid="text-run-badge">Save</Badge>
        <Badge data-testid="text-run-badge-plain"><span>Save</span></Badge>
        <Chip data-testid="text-run-chip">Save</Chip>
        <Chip data-testid="text-run-chip-plain"><span>Save</span></Chip>
        <IconButton aria-label="letter" data-testid="text-run-icon-button">A</IconButton>
        <IconButton aria-label="letter plain" data-testid="text-run-icon-button-plain"><span>A</span></IconButton>
      </Row>
      <Col style={{ width: 240 }}>
        {/* MenuItem (role="menuitem") needs a role="menu" parent to satisfy ARIA. */}
        <div role="menu" aria-label="text run spot check">
          <MenuItem data-testid="text-run-menu-item"><StarIcon />Save</MenuItem>
          <MenuItem data-testid="text-run-menu-item-plain"><StarIcon /><span>Save</span></MenuItem>
          <MenuLabel data-testid="text-run-menu-label">Save</MenuLabel>
          <MenuLabel data-testid="text-run-menu-label-plain"><span>Save</span></MenuLabel>
        </div>
        <Alert data-testid="text-run-alert">Save</Alert>
        <Alert data-testid="text-run-alert-plain"><span>Save</span></Alert>
      </Col>
      <Row flexWrap itemsStart>
        <Button data-testid="text-run-icons"><StarIcon />Save<StarIcon /></Button>
        <Button data-testid="text-run-count">{3} items</Button>
        <Button style={{ width: 120 }} data-testid="text-run-wrapped">A long label that wraps onto several lines</Button>
        <Button style={{ width: 120 }} data-testid="text-run-wrapped-plain"><span>A long label that wraps onto several lines</span></Button>
      </Row>
      <Col style={{ width: 130 }}>
        <NavLink href="#" data-testid="text-run-nav-link"><StarIcon />Save</NavLink>
        <NavLink href="#" data-testid="text-run-nav-link-truncated">Ågjpqy and a long navigation label</NavLink>
      </Col>
      <Col style={{ width: 240 }}>
        {/* an icon between two pieces of text stays in the label, in its place */}
        <NavLink href="#" data-testid="text-run-nav-link-inline-icon">Open <StarIcon /> in new tab</NavLink>
      </Col>
      {/* A Label keeps its text bare: with no padding of its own it would hand the scroll box
          around it a pixel to scroll. */}
      <div data-testid="text-run-scroll-box" style={{ overflow: 'auto', width: 200 }}>
        <Label row data-testid="text-run-label"><Checkbox aria-label="option" />Option</Label>
      </div>
    </section>
  );
}

/**
 * Tooltip label scale, width cap and screen-edge placement. Closed, with the edge anchors unmounted,
 * until the spec clicks "show", so nothing covers other fixtures or joins the stacking counter at load.
 */
function TooltipFixtures() {
  const [show, setShow] = useState(false);
  const sizes = ['xs', 'sm', 'md', 'lg', 'xl'] as const;
  return (
    <section data-testid="tooltip-section">
      <button data-testid="tooltip-show" onClick={() => setShow(true)}>show tooltips</button>
      <Row flexWrap style={{ paddingTop: 72 }}>
        {sizes.map((size) => (
          <Tooltip key={size} content={`Tooltip ${size}`} open={show} noAnimation {...{ [size]: true }} data-testid={`tooltip-${size}`}>
            <Button {...{ [size]: true }} data-testid={`tooltip-button-${size}`}>Button {size}</Button>
          </Tooltip>
        ))}
        <Button filled data-testid="tooltip-ink-reference">Ink</Button>
      </Row>
      <Row style={{ paddingBottom: 140 }}>
        <Tooltip
          content="Archiving moves the conversation out of your inbox. Replies bring it back, and nothing is deleted."
          open={show}
          noAnimation
          placeBottom
          data-testid="tooltip-long"
        >
          <Button data-testid="tooltip-long-anchor">Long hint</Button>
        </Tooltip>
      </Row>
      {show && (
        <>
          <Tooltip content="Add to favourites" open noAnimation data-testid="tooltip-edge-left">
            <IconButton fixed aria-label="favourite" data-testid="tooltip-edge-left-anchor" style={{ left: 4, top: 120 }}>
              <StarIcon />
            </IconButton>
          </Tooltip>
          <Tooltip content="Archive this conversation" open noAnimation data-testid="tooltip-edge-right">
            <IconButton fixed aria-label="archive" data-testid="tooltip-edge-right-anchor" style={{ right: 4, top: 120 }}>
              <StarIcon />
            </IconButton>
          </Tooltip>
        </>
      )}
    </section>
  );
}

/**
 * Modal / nested-overlay behavior regressions (BUG-01/02/09). Closed until the
 * spec clicks a trigger, so nothing inerts the page or registers z at load.
 */
function ModalBehaviorFixtures() {
  const [mOpen, setMOpen] = useState(false);
  const [pOpen, setPOpen] = useState(true);
  const anchor = useRef<HTMLButtonElement>(null);
  const [rfOpen, setRfOpen] = useState(false);
  const [rfBtn, setRfBtn] = useState(true);
  return (
    <section data-testid="modal-behavior-section">
      {/* BUG-01 (z) + BUG-02 (escape): a Popup that is a React child of a Modal. */}
      <button data-testid="mb-open" onClick={() => { setPOpen(true); setMOpen(true); }}>open modal</button>
      <Modal
        open={mOpen}
        onClose={() => setMOpen(false)}
        noAnimation
        data-testid="mb-modal"
        overlayProps={{ 'data-testid': 'mb-overlay' } as Record<string, unknown>}
      >
        <ModalHeader>Modal</ModalHeader>
        <ModalBody>
          <button ref={anchor} data-testid="mb-anchor">anchor</button>
          <Popup
            open={pOpen}
            onClose={() => setPOpen(false)}
            anchorRef={anchor}
            noAnimation
            closeOnClickOutside={false}
            aria-label="mb child popup"
            data-testid="mb-popup"
          >
            <button data-testid="mb-popup-btn">popup btn</button>
          </Popup>
        </ModalBody>
      </Modal>

      {/* BUG-09: opened from a trigger that unmounts itself. */}
      {rfBtn && (
        <button data-testid="mb-rf-open" onClick={() => { setRfBtn(false); setRfOpen(true); }}>open (self-removing)</button>
      )}
      <Modal open={rfOpen} onClose={() => setRfOpen(false)} noAnimation data-testid="mb-rf-modal">
        <ModalHeader>Return focus</ModalHeader>
        <ModalBody><button data-testid="mb-rf-inside">inside</button></ModalBody>
      </Modal>
    </section>
  );
}

/* ── Overlay behavior fixtures (overlay-behavior.spec.ts) ──────────────────────
   Everything here stays closed until a spec opens it, so nothing covers other
   fixtures, makes the page inert or joins the stacking counter at load. */

/** Counts its own mounts and unmounts on window, so a spec can see a remount. */
function LifecycleProbe() {
  React.useEffect(() => {
    const w = window as unknown as { __obMounts?: number; __obUnmounts?: number };
    w.__obMounts = (w.__obMounts ?? 0) + 1;
    return () => {
      w.__obUnmounts = (w.__obUnmounts ?? 0) + 1;
    };
  }, []);
  return null;
}

/** Shows how many times it was clicked, so a spec can tell that a click arrived. */
function CountButton({ testId, label }: { testId: string; label: string }) {
  const [count, setCount] = useState(0);
  return (
    <button data-testid={testId} onClick={() => setCount((c) => c + 1)}>{label} {count}</button>
  );
}

/** Stand-ins for what another library portals to <body>: one marked, one registered, one neither. */
function ForeignPortals() {
  const registrationRef = useOverlayRegistration();
  const place = (left: number): React.CSSProperties => ({ position: 'fixed', top: 8, left, zIndex: 10000 });
  return (
    <>
      {createPortal(
        <div data-vane-overlay="" data-testid="ob-inert-marked" style={place(8)}>
          <CountButton testId="ob-inert-marked-button" label="Marked" />
        </div>,
        document.body
      )}
      {createPortal(
        <div data-testid="ob-inert-registered-root" style={place(160)}>
          <div ref={registrationRef}>
            <CountButton testId="ob-inert-registered-button" label="Registered" />
          </div>
        </div>,
        document.body
      )}
      {createPortal(
        <div data-testid="ob-inert-plain" style={place(320)}>
          <CountButton testId="ob-inert-plain-button" label="Plain" />
        </div>,
        document.body
      )}
    </>
  );
}

function OverlayBehaviorFixtures() {
  const [lifeOpen, setLifeOpen] = useState(false);
  const [dragOpen, setDragOpen] = useState(false);
  const [escA, setEscA] = useState(false);
  const [escB, setEscB] = useState(false);
  const [escText, setEscText] = useState('');
  const closeEscB = React.useCallback(() => setEscB(false), []);
  const [nestA, setNestA] = useState(false);
  const [nestB, setNestB] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [inertOpen, setInertOpen] = useState(false);
  const [inertOverlay, setInertOverlay] = useState(false);
  const [inertPortals, setInertPortals] = useState(false);
  const [radioOpen, setRadioOpen] = useState(false);
  const shiftAnchorRef = useRef<HTMLButtonElement>(null);
  const [shiftOpen, setShiftOpen] = useState(false);
  const growAnchorRef = useRef<HTMLButtonElement>(null);
  const [growOpen, setGrowOpen] = useState(false);
  const [layerOpen, setLayerOpen] = useState(false);
  return (
    <section data-testid="overlay-behavior-section">
      {/* Closing keeps the content mounted for the exit animation: a slow one, so the spec can look mid-exit. */}
      <button data-testid="ob-life-open" onClick={() => setLifeOpen(true)}>open lifecycle modal</button>
      <Modal
        open={lifeOpen}
        onClose={() => setLifeOpen(false)}
        title="Lifecycle"
        transitionDuration={600}
        data-testid="ob-life-modal"
      >
        <LifecycleProbe />
        <input data-testid="ob-life-input" aria-label="Note" />
      </Modal>

      {/* A text field inside a dialog: a selection drag can end over the backdrop. */}
      <button data-testid="ob-drag-open" onClick={() => setDragOpen(true)}>open drag modal</button>
      <Modal open={dragOpen} onClose={() => setDragOpen(false)} title="Form" noAnimation data-testid="ob-drag-modal">
        <input
          data-testid="ob-drag-field"
          aria-label="Description"
          defaultValue="some long text to select by dragging"
          style={{ width: '100%' }}
        />
      </Modal>

      {/* Escape order, siblings: A has an inline onClose, and typing in B re-renders this component. */}
      <button data-testid="ob-esc-open-a" onClick={() => setEscA(true)}>open modal A</button>
      <Modal open={escA} onClose={() => setEscA(false)} title="A" noAnimation data-testid="ob-esc-a">
        <button data-testid="ob-esc-open-b" onClick={() => setEscB(true)}>open modal B</button>
      </Modal>
      <Modal open={escB} onClose={closeEscB} title="B" noAnimation data-testid="ob-esc-b">
        <input
          data-testid="ob-esc-b-input"
          aria-label="Name"
          value={escText}
          onChange={(e) => setEscText(e.target.value)}
        />
      </Modal>

      {/* Escape order, nested: B is rendered inside A's content. */}
      <button data-testid="ob-nest-open-a" onClick={() => setNestA(true)}>open outer modal</button>
      <Modal open={nestA} onClose={() => setNestA(false)} title="Outer" noAnimation data-testid="ob-nest-a">
        <button data-testid="ob-nest-open-b" onClick={() => setNestB(true)}>open inner modal</button>
        <Modal open={nestB} onClose={() => setNestB(false)} title="Inner" noAnimation data-testid="ob-nest-b">
          <Text>inner</Text>
        </Modal>
      </Modal>

      {/* A confirm dialog opened from a menu item. The Modal is declared before the Menu on purpose:
          its effects run first, so it sees the menu item as the focused element when it opens. */}
      <Modal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="Delete this file?"
        data-testid="ob-focus-modal"
      >
        <Button data-testid="ob-focus-cancel" onClick={() => setConfirmOpen(false)}>Cancel</Button>
      </Modal>
      <Menu data-testid="ob-focus-menu" trigger={<Button data-testid="ob-focus-trigger">File</Button>}>
        <MenuItem data-testid="ob-focus-item" onClick={() => setConfirmOpen(true)}>Delete</MenuItem>
      </Menu>

      {/* Menus with more items than the viewport has room for, with and without clampHeight, and a short one. */}
      <Row>
        <Menu data-testid="ob-tall-menu" trigger={<Button data-testid="ob-tall-trigger">Tall menu</Button>}>
          {Array.from({ length: 40 }, (_, i) => (
            <MenuItem key={i} data-testid={`ob-tall-item-${i}`}>Item {i + 1}</MenuItem>
          ))}
        </Menu>
        <Menu clampHeight data-testid="ob-clamp-menu" trigger={<Button data-testid="ob-clamp-trigger">Clamped menu</Button>}>
          {Array.from({ length: 40 }, (_, i) => (
            <MenuItem key={i} data-testid={`ob-clamp-item-${i}`}>Item {i + 1}</MenuItem>
          ))}
        </Menu>
        <Menu data-testid="ob-short-menu" trigger={<Button data-testid="ob-short-trigger">Short menu</Button>}>
          <MenuItem data-testid="ob-short-item-0">Edit</MenuItem>
          <MenuItem data-testid="ob-short-item-1">Duplicate</MenuItem>
          <MenuItem data-testid="ob-short-item-2">Archive</MenuItem>
        </Menu>
      </Row>

      {/* A PopupTrigger left at its defaults: the dialog it opens is named by its trigger. */}
      <PopupTrigger
        popup={<Text>Show paid invoices only</Text>}
        popupProps={{ 'data-testid': 'ob-name-popup' } as Record<string, unknown>}
      >
        <Button data-testid="ob-name-trigger">Filters</Button>
      </PopupTrigger>

      {/* One trigger anchors two popups: a Tooltip and the Menu it opens. */}
      <div style={{ padding: '48px 160px' }}>
        <Menu
          data-testid="ob-anchor-menu"
          trigger={
            <Tooltip
              content="More actions"
              openDelay={0}
              closeDelay={0}
              popupProps={{ 'data-testid': 'ob-anchor-tooltip' } as Record<string, unknown>}
            >
              <Button data-testid="ob-anchor-trigger">Actions</Button>
            </Tooltip>
          }
        >
          <MenuItem data-testid="ob-anchor-item">Edit</MenuItem>
          <MenuItem>Duplicate</MenuItem>
        </Menu>
      </div>

      {/* What an open Modal leaves usable: an Overlay opened from it, and portals of another library. */}
      <button data-testid="ob-inert-open" onClick={() => setInertOpen(true)}>open settings modal</button>
      <Modal open={inertOpen} onClose={() => setInertOpen(false)} title="Settings" noAnimation data-testid="ob-inert-modal">
        <button data-testid="ob-inert-open-overlay" onClick={() => setInertOverlay(true)}>open overlay</button>
        <button data-testid="ob-inert-open-portals" onClick={() => setInertPortals(true)}>show portals</button>
      </Modal>
      <Overlay open={inertOverlay} onClose={() => setInertOverlay(false)} noAnimation data-testid="ob-inert-overlay">
        <CountButton testId="ob-inert-overlay-button" label="In overlay" />
      </Overlay>
      {inertPortals && <ForeignPortals />}

      {/* A dialog whose last controls are a radio group: only the checked radio is a tab stop. */}
      <button data-testid="ob-radio-open" onClick={() => setRadioOpen(true)}>open theme modal</button>
      <Modal open={radioOpen} onClose={() => setRadioOpen(false)} title="Choose a theme" noAnimation data-testid="ob-radio-modal">
        <RadioGroup name="ob-theme" defaultValue="light" aria-label="Theme">
          <Label row><Radio value="light" data-testid="ob-radio-light" /> Light</Label>
          <Label row><Radio value="dark" data-testid="ob-radio-dark" /> Dark</Label>
          <Label row><Radio value="system" data-testid="ob-radio-system" /> System</Label>
        </RadioGroup>
      </Modal>

      {/* A popup whose anchor moves when content above it grows (no scroll, no resize). */}
      <div data-testid="ob-shift-spacer" />
      <Button ref={shiftAnchorRef} data-testid="ob-shift-anchor" onClick={() => setShiftOpen((o) => !o)}>Shipping</Button>
      <Popup
        open={shiftOpen}
        onClose={() => setShiftOpen(false)}
        anchorRef={shiftAnchorRef}
        placeBottomStart
        closeOnClickOutside={false}
        noAnimation
        aria-label="Shipping"
        data-testid="ob-shift-popup"
      >
        <Text>Ships in 2 days</Text>
      </Popup>

      {/* A popup above its anchor whose content grows while it is open. */}
      <Button ref={growAnchorRef} data-testid="ob-grow-anchor" onClick={() => setGrowOpen((o) => !o)}>Returns</Button>
      <Popup
        open={growOpen}
        onClose={() => setGrowOpen(false)}
        anchorRef={growAnchorRef}
        placeTopStart
        closeOnClickOutside={false}
        noAnimation
        aria-label="Returns"
        data-testid="ob-grow-popup"
      >
        <Text data-testid="ob-grow-text" style={{ width: 200 }}>Free returns</Text>
      </Popup>

      {/* A Menu inside a Modal: one click on the backdrop closes one layer. */}
      <button data-testid="ob-layer-open" onClick={() => setLayerOpen(true)}>open modal with a menu</button>
      <Modal open={layerOpen} onClose={() => setLayerOpen(false)} title="Edit item" noAnimation data-testid="ob-layer-modal">
        <Menu noAnimation data-testid="ob-layer-menu" trigger={<Button data-testid="ob-layer-trigger">Actions</Button>}>
          <MenuItem>Duplicate</MenuItem>
          <MenuItem>Archive</MenuItem>
        </Menu>
      </Modal>
    </section>
  );
}

/* ── Overlay focus fixtures (overlay-focus.spec.ts) ─────────────────────────────
   Focus, Tab order and input modality in a real browser: what jsdom cannot show (inert, the
   :focus-visible heuristic, touch). Everything stays closed until a spec opens it. */

/** A control in an open shadow root, as a date picker built as a custom element renders it. */
if (typeof customElements !== 'undefined' && !customElements.get('of-date-picker')) {
  customElements.define('of-date-picker', class extends HTMLElement {
    connectedCallback() {
      if (this.shadowRoot) return;
      const root = this.attachShadow({ mode: 'open' });
      root.innerHTML = '<button id="of-shadow-button">Pick date</button>';
    }
  });
}

type TabTail = 'skeleton' | 'fieldset' | 'details' | 'editor' | 'shadow' | 'video' | 'iframe';

function tabTail(tail: TabTail) {
  switch (tail) {
    case 'skeleton': return <Row skeleton><Button filled>Save</Button></Row>;
    case 'fieldset': return <fieldset disabled style={{ border: 0, padding: 0 }}><Button filled>Save</Button></fieldset>;
    case 'details': return <details><summary data-testid="of-tab-summary">Advanced</summary><Input aria-label="Advanced" /></details>;
    case 'editor': return (
      <div contentEditable suppressContentEditableWarning role="textbox" aria-label="Comment" data-testid="of-tab-editor">Write here</div>
    );
    case 'shadow': return React.createElement('of-date-picker', { 'data-testid': 'of-tab-shadow' });
    case 'video': return <video controls width={200} height={60} data-testid="of-tab-video" />;
    case 'iframe': return <iframe title="Preview" srcDoc="<button>Inside</button>" width={200} height={60} data-testid="of-tab-iframe" />;
  }
}

/** Opens a Modal with an edit button; rendered inside a popup's content. */
function OfEditNote() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button data-testid="of-pm-edit" onClick={() => setOpen(true)}>Edit note</Button>
      <Modal open={open} onClose={() => setOpen(false)} title="Edit note" noAnimation data-testid="of-pm-modal">
        <Input data-testid="of-pm-note" aria-label="Note" />
      </Modal>
    </>
  );
}

function OverlayFocusFixtures() {
  const [tail, setTail] = useState<TabTail | null>(null);
  const [afOpen, setAfOpen] = useState(false);
  const [skelOpen, setSkelOpen] = useState(false);
  const [skelLoading, setSkelLoading] = useState(true);
  const skelNameRef = useRef<HTMLInputElement>(null);
  const [renaming, setRenaming] = useState(false);
  React.useEffect(() => {
    (window as unknown as { __ofSkeletonLoaded?: () => void }).__ofSkeletonLoaded = () => setSkelLoading(false);
  }, []);
  return (
    <section data-testid="overlay-focus-section">
      {/* Tab stops: a dialog whose last content is a placeholder, a disabled fieldset, a closed
          details element, an editing host, a control in a shadow root, a video or an iframe. */}
      {(['skeleton', 'fieldset', 'details', 'editor', 'shadow', 'video', 'iframe'] as const).map((t) => (
        <button key={t} data-testid={`of-tab-open-${t}`} onClick={() => setTail(t)}>open {t} dialog</button>
      ))}
      <Modal open={tail !== null} onClose={() => setTail(null)} title="Comment" noAnimation data-testid="of-tab-modal">
        <Input data-testid="of-tab-field" aria-label="Subject" />
        {tail && tabTail(tail)}
      </Modal>

      {/* A field with autoFocus in a dialog. */}
      <Button data-testid="of-af-open" onClick={() => setAfOpen(true)}>Rename</Button>
      <Modal open={afOpen} onClose={() => setAfOpen(false)} title="Rename file" noAnimation data-testid="of-af-modal">
        <Input data-testid="of-af-name" aria-label="Name" defaultValue="report.pdf" autoFocus />
      </Modal>

      {/* A dialog that opens as a placeholder; window.__ofSkeletonLoaded() loads it. */}
      <Button data-testid="of-skel-open" onClick={() => { setSkelLoading(true); setSkelOpen(true); }}>Profile</Button>
      <Modal
        open={skelOpen}
        onClose={() => setSkelOpen(false)}
        title="Profile"
        skeleton={skelLoading}
        initialFocus={skelNameRef}
        noAnimation
        data-testid="of-skel-modal"
        footer={<Button filled data-testid="of-skel-save">Save</Button>}
      >
        <Input ref={skelNameRef} data-testid="of-skel-name" aria-label="Display name" defaultValue="Ada" />
      </Modal>

      {/* A Modal opened from a button inside a popup (and rendered inside its content). */}
      <PopupTrigger popup={<Col><Text>Buy milk</Text><OfEditNote /></Col>} popupProps={{ noAnimation: true }}>
        <Button data-testid="of-pm-trigger">Note</Button>
      </PopupTrigger>

      {/* A menu item that shows an inline rename field. */}
      <Row>
        {renaming ? <Input data-testid="of-mr-input" aria-label="File name" defaultValue="report.pdf" autoFocus /> : <Text>report.pdf</Text>}
        <Menu trigger={<Button data-testid="of-mr-trigger">File actions</Button>}>
          <MenuItem data-testid="of-mr-rename" onClick={() => setRenaming(true)}>Rename</MenuItem>
          <MenuItem>Duplicate</MenuItem>
        </Menu>
      </Row>

      {/* A menu whose first and third items are still loading. */}
      <Menu trigger={<Button data-testid="of-sm-trigger">Loading menu</Button>}>
        <MenuItem skeleton>Loading</MenuItem>
        <MenuItem data-testid="of-sm-edit">Edit</MenuItem>
        <MenuItem skeleton>Loading</MenuItem>
        <MenuItem data-testid="of-sm-delete">Delete</MenuItem>
      </Menu>

      {/* A tooltip at its default delays. */}
      <button data-testid="of-tip-before">before</button>
      <Tooltip content="Save the draft">
        <Button data-testid="of-tip-trigger">Save</Button>
      </Tooltip>
    </section>
  );
}

/** Menus whose triggers sit near a screen edge (menu.spec.ts): the row menu of a table's last row in
 *  the bottom-right corner, one a little way in from the right edge with longer items, and a long one
 *  at the right edge near the bottom. Fixed, so they stay at the edge while the page scrolls. */
function MenuEdgeFixtures() {
  return (
    <section data-testid="menu-edge-section">
      <Menu
        data-testid="edge-corner-menu"
        trigger={<Button data-testid="edge-corner-trigger" style={{ position: 'fixed', right: 12, bottom: 12 }}>Row actions</Button>}
      >
        <MenuItem>Edit</MenuItem>
        <MenuItem>Duplicate</MenuItem>
        <MenuItem>Revoke key</MenuItem>
        <MenuItem danger data-testid="edge-corner-last">Remove member</MenuItem>
      </Menu>
      <Menu
        data-testid="edge-side-menu"
        trigger={<Button data-testid="edge-side-trigger" style={{ position: 'fixed', right: 70, top: 120 }}>Endpoint</Button>}
      >
        <MenuItem data-testid="edge-side-item-0">Send a test event</MenuItem>
        <MenuItem data-testid="edge-side-item-1">Roll the signing secret</MenuItem>
        <MenuItem data-testid="edge-side-item-2">Disable</MenuItem>
      </Menu>
      <Menu
        data-testid="edge-tall-menu"
        trigger={<Button data-testid="edge-tall-trigger" style={{ position: 'fixed', right: 12, bottom: 60 }}>All actions</Button>}
      >
        {Array.from({ length: 40 }, (_, i) => (
          <MenuItem key={i} data-testid={`edge-tall-item-${i}`}>Action number {i + 1}</MenuItem>
        ))}
      </Menu>
    </section>
  );
}

/** Interactive nested-submenu fixture (B2): opened via click/keyboard in e2e. */
function SubmenuFixtures() {
  return (
    <section data-testid="submenu-section">
      <Menu trigger={<Button data-testid="sm-root-trigger">File</Button>} noAnimation>
        <MenuItem data-testid="sm-new">New</MenuItem>
        <Menu trigger={<MenuItem data-testid="sm-submenu-trigger">Open Recent</MenuItem>} noAnimation>
          <MenuItem data-testid="sm-doc1">doc1</MenuItem>
          <MenuItem data-testid="sm-doc2">doc2</MenuItem>
        </Menu>
        <MenuItem data-testid="sm-save">Save</MenuItem>
      </Menu>
    </section>
  );
}

/** Components composed the way real screens use them (composition-consistency.spec.ts). */
function CompositionFixtures() {
  const [modalOpen, setModalOpen] = useState(false);
  const [menuModalOpen, setMenuModalOpen] = useState(false);
  const sizes = ['xs', 'sm', 'md', 'lg', 'xl'] as const;
  return (
    <section data-testid="composition-section">
      {sizes.map(s => (
        <Row key={s} itemsStart>
          <Input {...{ [s]: true }} aria-label={`input ${s}`} data-testid={`cc-h-input-${s}`} />
          <Select {...{ [s]: true }} aria-label={`select ${s}`} data-testid={`cc-h-select-${s}`}><option>All</option></Select>
          <Button {...{ [s]: true }} data-testid={`cc-h-button-${s}`}>Search</Button>
          <IconButton {...{ [s]: true }} aria-label={`icon ${s}`} data-testid={`cc-h-iconbutton-${s}`}><StarIcon /></IconButton>
        </Row>
      ))}

      <Row data-testid="cc-row-text-input">
        <Text data-testid="cc-row-text">Search</Text>
        <Input aria-label="search" />
      </Row>

      <div style={{ width: 240 }}>
        <Table>
          <Tbody>
            <Tr><Td><Text>Trail Runner 2, Graphite edition</Text></Td><Td textRight><Text data-testid="cc-price">$1,234.00</Text></Td></Tr>
          </Tbody>
        </Table>
      </div>

      <Text data-testid="cc-inline-svg">Read the migration guide <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="currentColor" /></svg> before you upgrade.</Text>

      <RadioGroup name="cc-unselected">
        <Radio value="a" aria-label="unselected a" data-testid="cc-radio-unselected" />
        <Radio value="b" aria-label="unselected b" />
      </RadioGroup>
      <RadioGroup name="cc-selected" defaultValue="b">
        <Radio value="a" aria-label="selected a" data-testid="cc-radio-unchecked-in-valued-group" />
        <Radio value="b" aria-label="selected b" />
      </RadioGroup>

      <Col noGap style={{ width: 240 }}>
        <NavLink href="#cc" active data-testid="cc-nav-active">Dashboard</NavLink>
        <NavLink href="#cc" data-testid="cc-nav-idle">Orders</NavLink>
      </Col>

      <Link href="#cc" data-testid="cc-link">View invoices</Link>

      <Tooltip content="Filter invoices" defaultOpen>
        <IconButton xs aria-label="filter" data-testid="cc-tooltip-anchor"><StarIcon /></IconButton>
      </Tooltip>

      <Menu trigger={<Button data-testid="cc-menu-trigger">Actions</Button>} noAnimation>
        <MenuItem data-testid="cc-menu-item-1">Edit</MenuItem>
        <MenuItem data-testid="cc-menu-item-2">Duplicate</MenuItem>
        <MenuItem data-testid="cc-menu-item-3">Archive</MenuItem>
      </Menu>

      <Menu trigger={<Button data-testid="cc-end-trigger">More</Button>} placeBottomEnd noAnimation data-testid="cc-end-menu">
        <MenuItem>Edit</MenuItem>
      </Menu>

      {/* focus returns to a trigger that stays mounted */}
      <button data-testid="cc-modal-open" onClick={() => setModalOpen(true)}>open modal</button>
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} noAnimation title="Return focus">
        <button data-testid="cc-modal-inside">inside</button>
      </Modal>

      <button data-testid="cc-menu-modal-open" onClick={() => setMenuModalOpen(true)}>open modal with menu</button>
      <Modal open={menuModalOpen} onClose={() => setMenuModalOpen(false)} noAnimation title="Menu inside" data-testid="cc-menu-modal">
        <Menu trigger={<Button data-testid="cc-inner-menu-trigger">Options</Button>} noAnimation>
          <MenuItem data-testid="cc-inner-menu-item">Rename</MenuItem>
        </Menu>
      </Modal>
    </section>
  );
}

/** Layout additions: divided grid, strong border, NavLink indicator and selection, shadow size. */
function LayoutAdditionsFixtures() {
  return (
    <section data-testid="layout-additions-section">
      <Grid4 divided data-testid="grid-divided">
        <div data-testid="grid-divided-cell">1</div><div>2</div><div>3</div><div>4</div>
      </Grid4>
      <Card data-testid="card-soft-border">Soft</Card>
      <Card strongBorder data-testid="card-strong-border">Strong</Card>
      <Card filled border strongBorder data-testid="card-strong-border-filled">Strong filled</Card>
      <Col noGap>
        <NavLink href="#rail" indicatorStart sharp data-testid="nav-rail">Rail</NavLink>
        <NavLink href="#rail-active" indicatorStart sharp active data-testid="nav-rail-active">Rail active</NavLink>
        <NavLink href="#tab" indicatorBottom sharp data-testid="nav-tab">Tab</NavLink>
        <NavLink href="#tab-active" indicatorBottom sharp active data-testid="nav-tab-active">Tab active</NavLink>
      </Col>
      <div dir="rtl">
        <NavLink href="#rail-rtl" indicatorStart sharp active data-testid="nav-rail-rtl">Rail RTL</NavLink>
      </div>
      <Row noGap role="tablist" aria-label="tabs">
        <NavLink role="tab" aria-selected="true" indicatorBottom sharp wFit data-testid="nav-tab-selected">Selected tab</NavLink>
        <NavLink role="tab" aria-selected="false" indicatorBottom sharp wFit data-testid="nav-tab-unselected">Tab</NavLink>
      </Row>
      <div style={{ height: 60, overflow: 'auto' }} data-testid="sticky-scroller">
        <Row sticky primary data-testid="row-sticky">Sticky</Row>
        <Row sticky primary style={{ '--sticky-top': '12px' } as React.CSSProperties} data-testid="row-sticky-offset">Sticky below a bar</Row>
        <Row sticky className="bottom-0" data-testid="row-sticky-bottom">Bottom-sticky</Row>
        <div style={{ height: 240 }} />
      </div>
      <Col noGap role="listbox" aria-label="options">
        <NavLink role="option" aria-selected="true" data-testid="nav-option-selected">Selected</NavLink>
        <NavLink role="option" aria-selected="false" data-testid="nav-option">Option</NavLink>
        <NavLink role="option" aria-selected="true" indicatorStart sharp data-testid="nav-option-rail">Selected rail</NavLink>
      </Col>
      {/* Rounded, pill and squircle items: a straight bar inside the item instead of edge shadows */}
      <Col noGap style={{ width: 200 }}>
        <NavLink href="#bar" indicatorStart data-testid="nav-bar-start">Bar</NavLink>
        <NavLink href="#bar-active" indicatorStart active data-testid="nav-bar-start-active">Bar active</NavLink>
        <NavLink href="#bar-pill" indicatorStart pill active data-testid="nav-bar-start-pill">Pill active</NavLink>
      </Col>
      <Col noGap role="listbox" aria-label="squircle options" style={{ width: 200 }}>
        <NavLink role="option" aria-selected="true" indicatorStart squircle data-testid="nav-bar-start-selected">Selected squircle</NavLink>
      </Col>
      <div dir="rtl" style={{ width: 200 }}>
        <NavLink href="#bar-rtl" indicatorStart active data-testid="nav-bar-start-rtl">Bar RTL</NavLink>
      </div>
      <Col glide noGap tag="nav" aria-label="Glide with bars" style={{ width: 200 }} data-testid="nav-bar-glide">
        <NavLink href="#g-one" indicatorStart ghost data-testid="nav-bar-glide-one">One</NavLink>
        <NavLink href="#g-two" indicatorStart ghost active data-testid="nav-bar-glide-two">Two</NavLink>
      </Col>
      <Row noGap>
        <NavLink href="#bar-tab" indicatorBottom wFit data-testid="nav-bar-bottom">Tab</NavLink>
        <NavLink href="#bar-tab-active" indicatorBottom active wFit data-testid="nav-bar-bottom-active">Tab active</NavLink>
      </Row>
      <Card xs shadow data-testid="card-xs-shadow">xs</Card>
      <Card lg shadowXs data-testid="card-lg-shadow-xs">lg, shadowXs</Card>
      <Card shadowXl data-testid="card-shadow-xl">shadowXl</Card>
      <Card xl shadow data-testid="card-xl-shadow">xl</Card>
      <Button lg shadow data-testid="button-lg-shadow">lg</Button>
      <Button shadowLg data-testid="button-shadow-lg">shadowLg</Button>
      <Row pointerEventsNone whitespaceNowrap data-testid="row-pe-nowrap">No pointer events, no wrap</Row>
      <Row noGap style={{ width: 64 }}>
        <Img noShrink src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" alt="" width={48} height={8} data-testid="img-no-shrink"/>
        <Img src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" alt="" width={48} height={8} data-testid="img-shrinks"/>
      </Row>
      <Col itemsStart data-testid="col-mobile-wfull">
        <Button mobileWFull data-testid="button-mobile-wfull">Adopt</Button>
      </Col>
      <Button tabletShow data-testid="button-tablet-show">Menu</Button>
      <Row mobileHide tabletShow data-testid="row-tablet-band">Tablet band</Row>
      <Col noGap style={{ width: 240 }} data-testid="col-divider-padded">
        <Divider padding data-testid="divider-padded" />
      </Col>
      <Row noGap style={{ height: 80 }} data-testid="row-divider-padded">
        <Divider vertical padding data-testid="divider-padded-vertical" />
      </Row>
    </section>
  );
}

/* ════════ QUICK ADDITIONS (quick-additions.spec.ts) ════════
   Avatar, AvatarGroup, Breadcrumb, field sections and the small props: gap steps,
   Textarea autosize/resize, Table striped/hoverable, Badge dot, Progress indeterminate,
   srOnly and aspect ratio. */
const AVATAR_PHOTO = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 4 4"><rect width="4" height="4" fill="#6366f1"/></svg>')}`;

function SkeletonFixtures() {
  const profile = (props: { skeleton?: boolean; testId: string }) => (
    <Card skeleton={props.skeleton} data-testid={props.testId} className="w-96">
      <Row>
        <Avatar name="Ada Lovelace" data-testid={`${props.testId}-avatar`} />
        <Col noGap>
          <Title data-testid={`${props.testId}-title`}>Ada Lovelace</Title>
          <Text sm>Analyst, London</Text>
        </Col>
      </Row>
      <Text data-testid={`${props.testId}-text`}>Wrote the first program for a machine that did not exist yet, and saw that it could do more than arithmetic.</Text>
      <Row>
        <Badge success dot data-testid={`${props.testId}-badge`}>Online</Badge>
        <Chip>Math</Chip>
        <Code>note G</Code>
      </Row>
      <Field label="Email" data-testid={`${props.testId}-field`}>
        <Input placeholder="you@example.com" startSection={<StarIcon />} data-testid={`${props.testId}-input`} />
      </Field>
      <Label row><Checkbox defaultChecked data-testid={`${props.testId}-checkbox`} /> Keep me posted</Label>
      <Row>
        <Button filled data-testid={`${props.testId}-button`}><StarIcon /> Follow</Button>
        <Link href="#profile" data-testid={`${props.testId}-link`}>Profile</Link>
      </Row>
    </Card>
  );

  return (
    <section data-testid="skeleton-section">
      <Row itemsStart flexWrap>
        {profile({ testId: 'skeleton-off' })}
        {profile({ skeleton: true, testId: 'skeleton-card' })}
        <div data-theme="dark">
          {profile({ skeleton: true, testId: 'skeleton-dark' })}
        </div>
        <Card filled skeleton data-testid="skeleton-filled" className="w-96">
          <Title data-testid="skeleton-filled-title">Ada Lovelace</Title>
          <Button data-testid="skeleton-filled-button">Follow</Button>
        </Card>
      </Row>
      <Row flexWrap>
        <Button skeleton data-testid="skeleton-button">Save</Button>
        <Text skeleton data-testid="skeleton-text">Loading text</Text>
        <Input skeleton aria-label="Name" endSection="kg" data-testid="skeleton-input" />
        <Textarea skeleton aria-label="Bio" defaultValue="Some text" data-testid="skeleton-textarea" />
        <Switch skeleton aria-label="On" defaultChecked data-testid="skeleton-switch" />
        <Progress skeleton value={60} aria-label="Done" data-testid="skeleton-progress" />
        <Img skeleton src={AVATAR_PHOTO} alt="" aspectSquare className="w-16" data-testid="skeleton-img" />
        <Button skeleton aria-busy={false} data-testid="skeleton-button-busy-false">Own busy</Button>
      </Row>
      <Col skeleton data-testid="skeleton-nav" className="w-60">
        <NavLink href="#a" active><StarIcon /> Dashboard</NavLink>
        <NavLink href="#b"><StarIcon /> Settings</NavLink>
      </Col>
      <Row flexWrap>
        {(['xs', 'sm', 'md', 'lg', 'xl'] as const).map(size => (
          <Skeleton key={size} {...{ [size]: true }} className="w-24" data-testid={`skeleton-box-${size}`} />
        ))}
        <Skeleton aspectVideo className="w-48" data-testid="skeleton-box-video" />
        <Skeleton pill aspectSquare className="w-12" data-testid="skeleton-box-circle" />
      </Row>
      <Table skeleton data-testid="skeleton-table">
        <Thead><Tr><Th>Name</Th><Th>Role</Th></Tr></Thead>
        <Tbody>
          <Tr><Td>Ada Lovelace</Td><Td>Analyst</Td></Tr>
          <Tr><Td>Alan Turing</Td><Td>Mathematician</Td></Tr>
        </Tbody>
      </Table>
      <Card skeleton data-testid="skeleton-empty" className="w-96">
        <Title data-testid="skeleton-empty-title">{undefined}</Title>
        <Title data-testid="skeleton-full-title">Ada</Title>
        <Text data-testid="skeleton-empty-text">{''}</Text>
        <Text data-testid="skeleton-full-text">Ada</Text>
        <Text style={{ '--skeleton-text-width': '5ch' } as React.CSSProperties} data-testid="skeleton-empty-short" />
        <Row>
          <Button filled data-testid="skeleton-empty-button" />
          <Button filled data-testid="skeleton-full-button">Follow</Button>
          <Badge data-testid="skeleton-empty-badge" />
          <Badge data-testid="skeleton-full-badge">Online</Badge>
          <Badge success dot aria-label="Online" data-testid="skeleton-empty-dot" />
        </Row>
        <Col noGap>
          <NavLink href="#empty" data-testid="skeleton-empty-navlink" />
          <NavLink href="#full" data-testid="skeleton-full-navlink">Settings</NavLink>
        </Col>
        <Table>
          <Tbody><Tr><Td data-testid="skeleton-empty-cell" /><Td data-testid="skeleton-full-cell">Ada</Td></Tr></Tbody>
        </Table>
      </Card>
      <Card skeleton className="w-96">
        {/* a wide drawing, such as a banner or a chart */}
        <svg data-testid="skeleton-cover" viewBox="0 0 320 88" preserveAspectRatio="none" aria-hidden="true"
             style={{ display: 'block', width: '100%', height: 88 }}>
          <rect width="320" height="88" />
        </svg>
      </Card>
      <Text data-testid="skeleton-empty-outside" />
      {/* a narrow Card: a bar longer than the room stops at the Card's content edge */}
      <Card skeleton style={{ width: 120 }} data-testid="skeleton-narrow-card">
        <Title style={{ '--skeleton-text-width': '30ch' } as React.CSSProperties} data-testid="skeleton-narrow-title">{undefined}</Title>
        <Text style={{ '--skeleton-text-width': '30ch' } as React.CSSProperties} data-testid="skeleton-narrow-text" />
        <Row data-testid="skeleton-narrow-row">
          <Avatar name="Ada Lovelace" />
          <Title data-testid="skeleton-narrow-row-title">{undefined}</Title>
        </Row>
      </Card>
      <Breadcrumb skeleton data-testid="skeleton-breadcrumb">
        <BreadcrumbItem href="#home">Home</BreadcrumbItem>
        <BreadcrumbItem href="#docs">Docs</BreadcrumbItem>
        <BreadcrumbItem>Button</BreadcrumbItem>
      </Breadcrumb>
    </section>
  );
}

// Textarea autosize: rows as the minimum (textarea-autosize.spec.ts)

function TextareaAutosizeFixtures() {
  return (
    <section data-testid="textarea-autosize-section" style={{ width: 380 }}>
      <Textarea autosize rows={2} aria-label="autosize two rows" data-testid="autosize-rows-2" />
      <Textarea rows={2} aria-label="two rows" data-testid="plain-rows-2" />
      <Textarea autosize rows={4} aria-label="autosize four rows" data-testid="autosize-rows-4" />
      <Textarea rows={4} aria-label="four rows" data-testid="plain-rows-4" />
    </section>
  );
}

// Seed colours, :user-invalid, random skeleton widths and Input/Select autosize
// (seed-colors.spec.ts, field-states.spec.ts, skeleton.spec.ts)
const SEED_APPEARANCES = ['accent', 'success', 'danger', 'warning', 'info'] as const;
const PALETTE_APPEARANCES = ['primary', 'secondary', 'tertiary', ...SEED_APPEARANCES] as const;

/** One row per appearance: the variants, a Badge, an Alert, a tinted Card and a checked Checkbox,
 *  plus the direct readers of the danger and accent tokens (the invalid cue, the NavLink indicator). */
function SeedSwatches({ id }: { id: string }) {
  return (
    <Col data-testid={id}>
      {PALETTE_APPEARANCES.map(appearance => {
        const a = { [appearance]: true };
        return (
          <Row key={appearance} flexWrap>
            <Button {...a} data-testid={`${id}-${appearance}-outline`}>Outline</Button>
            <Button {...a} filled data-testid={`${id}-${appearance}-filled`}>Filled</Button>
            <Button {...a} ghost data-testid={`${id}-${appearance}-ghost`}>Ghost</Button>
            <Badge {...a} data-testid={`${id}-${appearance}-badge`}>Badge</Badge>
            <Alert {...a} data-testid={`${id}-${appearance}-alert`}><Text>Alert</Text></Alert>
            <Card {...a} sm data-testid={`${id}-${appearance}-tint`}><Text>Tint</Text></Card>
            <Checkbox {...a} defaultChecked aria-label={`${appearance} checkbox`} data-testid={`${id}-${appearance}-checkbox`} />
          </Row>
        );
      })}
      <Row>
        <Input invalid aria-label="Invalid" data-testid={`${id}-invalid`} />
        <NavLink href="#seed" active indicatorStart sharp wFit data-testid={`${id}-navlink`}>Active</NavLink>
      </Row>
    </Col>
  );
}

const SUBTREE_SEEDS = {
  '--seed-accent': '#7c3aed',
  '--seed-success': 'teal',
  '--seed-danger': '#ea580c',
  '--seed-warning': '#facc15',
  '--seed-info': '#0ea5e9',
} as React.CSSProperties;

function ColorAndFieldFixtures() {
  return (
    <>
      <section data-testid="seed-section">
        <SeedSwatches id="seed-light" />
        <div data-theme="dark">
          <SeedSwatches id="seed-dark" />
        </div>
        <div style={SUBTREE_SEEDS} data-testid="seed-subtree">
          <SeedSwatches id="seed-sub-light" />
          <div data-theme="dark">
            <SeedSwatches id="seed-sub-dark" />
            <Card data-testid="seed-sub-dark-card">
              <Card accent sm data-testid="seed-sub-dark-card-tint"><Text>On a raised Card</Text></Card>
            </Card>
          </div>
        </div>
        <Button accent filled style={{ '--seed-accent': 'teal' } as React.CSSProperties} data-testid="seed-self">Seeded itself</Button>
        <Row data-testid="seed-probe">
          {SEED_APPEARANCES.map(appearance => (
            <Button key={appearance} {...{ [appearance]: true }} filled data-testid={`seed-probe-${appearance}`}>Filled</Button>
          ))}
        </Row>
      </section>

      <section data-testid="user-invalid-section">
        {/* one form, so a submit attempt reaches every field (the only way a radio group or a
            Select whose placeholder is the selected option turns user-invalid) */}
        <form data-testid="uinv-form" onSubmit={e => e.preventDefault()}>
          <Col itemsStart>
            <Input required aria-label="Required name" data-testid="uinv-input" />
            <Input required type="email" aria-label="Email" data-testid="uinv-email" />
            <Input required aria-label="Required with section" startSection={<StarIcon />} data-testid="uinv-input-section" />
            <Input aria-label="Plain" data-testid="uinv-plain" />
            <Input invalid aria-label="Forced invalid" data-testid="uinv-forced" />
            <Textarea required aria-label="Required bio" data-testid="uinv-textarea" />
            <Textarea invalid aria-label="Forced invalid bio" data-testid="uinv-textarea-forced" />
            <Select required placeholder="Pick one" aria-label="Required choice" data-testid="uinv-select">
              <option value="a">Apples</option>
            </Select>
            <Select invalid aria-label="Forced invalid choice" data-testid="uinv-select-forced">
              <option value="a">Apples</option>
            </Select>
            <Checkbox required aria-label="Required checkbox" data-testid="uinv-checkbox" />
            <Checkbox invalid aria-label="Forced invalid checkbox" data-testid="uinv-checkbox-forced" />
            <Checkbox aria-label="Plain checkbox" data-testid="uinv-checkbox-plain" />
            <Switch required aria-label="Required switch" data-testid="uinv-switch" />
            <Switch invalid aria-label="Forced invalid switch" data-testid="uinv-switch-forced" />
            <RadioGroup name="uinv-radio" required>
              <Radio value="a" aria-label="Radio a" data-testid="uinv-radio-a" />
              <Radio value="b" aria-label="Radio b" data-testid="uinv-radio-b" />
            </RadioGroup>
            <RadioGroup name="uinv-radio-forced" invalid>
              <Radio value="a" aria-label="Forced radio a" data-testid="uinv-radio-forced" />
            </RadioGroup>
          </Col>
        </form>
      </section>

      <section data-testid="skeleton-random-section">
        <Card skeleton className="w-96">
          {Array.from({ length: 8 }, (_, i) => <Text key={i} data-testid={`skeleton-random-${i}`} />)}
          <Text style={{ '--skeleton-text-width': '5ch' } as React.CSSProperties} data-testid="skeleton-random-own" />
        </Card>
      </section>

      <section data-testid="autosize-field-section" style={{ width: 600 }}>
        <Col>
          <Input autosize aria-label="Autosize" defaultValue="Ada" data-testid="autosize-input" />
          <Input autosize aria-label="Autosize empty" data-testid="autosize-input-empty" />
          <Input autosize placeholder="A placeholder of some length" data-testid="autosize-input-placeholder" />
          <Input autosize aria-label="With sections" startSection={<StarIcon />} endSection="kg" defaultValue="12" data-testid="autosize-input-sections" />
          <Input autosize aria-label="With sections and a width" endSection="kg" defaultValue="12" style={{ width: 300 }} data-testid="autosize-input-sections-wide" />
          <Input autosize invalid aria-label="Invalid autosize" defaultValue="Ada" data-testid="autosize-input-invalid" />
          <Input aria-label="Full width" data-testid="autosize-input-normal" />
          <Select autosize aria-label="Autosize select" defaultValue="s" data-testid="autosize-select">
            <option value="s">S</option>
            <option value="l">A much longer option label</option>
          </Select>
          <Select aria-label="Full width select" data-testid="autosize-select-normal">
            <option>S</option>
          </Select>
          <div style={{ width: 160 }}>
            <Input autosize aria-label="Narrow" defaultValue="a value far longer than the column it sits in" data-testid="autosize-input-narrow" />
          </div>
        </Col>
      </section>
    </>
  );
}

// Border radius: surface scale, --br-scale, Card media, Icon corners (radius.spec.ts)
const RADIUS_IMG = 'data:image/gif;base64,R0lGODlhAQABAAAAACw=';
function RadiusFixtures() {
  const sizes = ['xs', 'sm', 'md', 'lg', 'xl'] as const;
  const controls = (prefix: string) => (
    <Row flexWrap>
      <Button data-testid={`${prefix}-button`}>Save</Button>
      <Input aria-label="Email" data-testid={`${prefix}-input`} />
      <Checkbox aria-label="Agree" data-testid={`${prefix}-checkbox`} />
      <Avatar rounded name="Ada Lovelace" data-testid={`${prefix}-avatar`} />
      <Badge rounded data-testid={`${prefix}-badge`}>New</Badge>
      <Progress rounded value={40} aria-label="Progress" data-testid={`${prefix}-progress`} />
      <Icon filled data-testid={`${prefix}-icon`}><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8" /></svg></Icon>
      <Skeleton style={{ width: 96 }} data-testid={`${prefix}-skeleton`} />
      <Card data-testid={`${prefix}-card`}><Text>Card</Text></Card>
      <Badge pill data-testid={`${prefix}-pill`}>Pill</Badge>
    </Row>
  );
  return (
    <Section data-testid="radius-section">
      <Row flexWrap itemsStart>
        {sizes.map(size => (
          <Card key={size} {...{ [size]: true }} rounded data-testid={`radius-card-${size}`}><Text>Card</Text></Card>
        ))}
        <Img md rounded src={RADIUS_IMG} alt="" width={48} height={32} data-testid="radius-img-md" />
      </Row>
      <Row flexWrap>
        {sizes.map(size => (
          <Icon key={size} {...{ [size]: true }} filled rounded data-testid={`radius-icon-${size}`}><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8" /></svg></Icon>
        ))}
      </Row>
      <div data-testid="radius-scale-default">{controls('radius-scale-default')}</div>
      <div style={{ ['--br-scale' as string]: 0 }}>{controls('radius-scale-0')}</div>
      <div style={{ ['--br-scale' as string]: 2 }}>{controls('radius-scale-2')}</div>
      <Row itemsStart>
        <Card style={{ width: 224 }} data-testid="radius-media-top">
          <Img src={RADIUS_IMG} alt="" height={64} style={{ width: '100%' }} data-testid="radius-media-top-img" />
          <CardBody><Text>Image on the top edge</Text></CardBody>
        </Card>
        <Card style={{ width: 224 }} data-testid="radius-media-bottom">
          <CardBody><Text>Image on the bottom edge</Text></CardBody>
          <Img src={RADIUS_IMG} alt="" height={64} style={{ width: '100%' }} data-testid="radius-media-bottom-img" />
        </Card>
        <Card style={{ width: 224 }} data-testid="radius-media-padded">
          <Img src={RADIUS_IMG} alt="" height={64} style={{ width: '100%' }} data-testid="radius-media-padded-img" />
          <Text>An inset image keeps its corners</Text>
        </Card>
        <Card style={{ width: 224 }}>
          <Img sharp src={RADIUS_IMG} alt="" height={64} style={{ width: '100%' }} data-testid="radius-media-sharp-img" />
          <CardBody><Text>A sharp image stays sharp</Text></CardBody>
        </Card>
        <Card noBorder style={{ width: 224 }} data-testid="radius-media-noborder">
          <Img src={RADIUS_IMG} alt="" height={64} style={{ width: '100%' }} data-testid="radius-media-noborder-img" />
          <CardBody><Text>No border to take off</Text></CardBody>
        </Card>
      </Row>
    </Section>
  );
}

const SEGMENT_APPEARANCES = ['primary', 'accent', 'secondary', 'tertiary', 'success', 'danger', 'warning', 'info'] as const;
const SEGMENT_VARIANTS = ['outline', 'filled', 'ghost'] as const;

/** Every appearance x variant of a SegmentedControl on a page surface, for the contrast loop */
function SegmentedControlGrid({ scheme }: { scheme: string }) {
  return (
    <Section primary data-testid={`seg-grid-${scheme}`}>
      {SEGMENT_VARIANTS.map(variant => SEGMENT_APPEARANCES.map(appearance => (
        <SegmentedControl
          key={`${variant}-${appearance}`}
          {...{ [variant]: true, [appearance]: true }}
          aria-label={`${scheme} ${variant} ${appearance}`}
          defaultValue="b"
          data-testid={`seg-grid-${scheme}-${variant}-${appearance}`}
        >
          <SegmentedControlItem value="a">List</SegmentedControlItem>
          <SegmentedControlItem value="b">Board</SegmentedControlItem>
        </SegmentedControl>
      )))}
    </Section>
  );
}

/**
 * Top layer: an open Popup or Modal sits in the browser's top layer, above any z-index on the page
 * and outside any ancestor that clips (overflow) or contains fixed elements (transform).
 * Everything is closed until a test opens it, so nothing here covers the other fixtures.
 */
function TopLayerFixtures() {
  const coverAnchorRef = useRef<HTMLButtonElement>(null);
  const clipAnchorRef = useRef<HTMLButtonElement>(null);
  const [coverOpen, setCoverOpen] = useState(false);
  const [clipOpen, setClipOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [scopedOpen, setScopedOpen] = useState(false);
  const [inPlaceOpen, setInPlaceOpen] = useState(false);
  // opened in one update with an Overlay or Modal rendered before them in the markup
  const sheetAnchorRef = useRef<HTMLButtonElement>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [sheetPicks, setSheetPicks] = useState(0);
  const tourAnchorRef = useRef<HTMLButtonElement>(null);
  const [tourOpen, setTourOpen] = useState(false);
  const [tourSteps, setTourSteps] = useState(0);
  const [sortOpen, setSortOpen] = useState(false);
  const [sortPicks, setSortPicks] = useState(0);
  return (
    <section data-testid="top-layer-section">
      {/* a sticky header of another library: the highest z-index there is */}
      <div data-testid="tl-cover" style={{ position: 'relative', zIndex: 2147483647, height: 60, background: 'rgb(255, 0, 0)' }}>
        Cover
      </div>
      <button ref={coverAnchorRef} data-testid="tl-cover-anchor" onClick={() => setCoverOpen(o => !o)}>Open above the cover</button>
      <Popup
        anchorRef={coverAnchorRef}
        open={coverOpen}
        onClose={() => setCoverOpen(false)}
        placeTop
        noAnimation
        aria-label="Over the cover"
        data-testid="tl-cover-popup"
      >
        <Text>Above the cover</Text>
        <Text>Second line</Text>
      </Popup>

      {/* a popup rendered in place inside a box that clips and holds fixed elements */}
      <div data-testid="tl-clip" style={{ overflow: 'hidden', transform: 'translateZ(0)', height: 48 }}>
        <button ref={clipAnchorRef} data-testid="tl-clip-anchor" onClick={() => setClipOpen(o => !o)}>Open in place</button>
        <Popup
          portal={false}
          anchorRef={clipAnchorRef}
          open={clipOpen}
          onClose={() => setClipOpen(false)}
          placeBottomStart
          noAnimation
          aria-label="In place"
          data-testid="tl-clip-popup"
        >
          <Text>Line one</Text>
          <Text>Line two</Text>
          <Text>Line three</Text>
        </Popup>
      </div>

      <button data-testid="tl-modal-open" onClick={() => setModalOpen(true)}>Open modal</button>
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        noAnimation
        title="Top layer modal"
        overlayProps={{ 'data-testid': 'tl-modal-overlay' } as Record<string, unknown>}
        data-testid="tl-modal"
      >
        <Menu trigger={<Button data-testid="tl-modal-menu-trigger">Actions</Button>}>
          <MenuItem data-testid="tl-modal-menu-item">Rename</MenuItem>
        </Menu>
      </Modal>

      {/* U-5: an Overlay rendered in place and `absolute` covers its card, not the page */}
      <Card relative style={{ height: 160 }} data-testid="tl-scoped-card">
        <Text>Parent card</Text>
        <Button data-testid="tl-scoped-open" onClick={() => setScopedOpen(true)}>Show scoped overlay</Button>
        <Overlay open={scopedOpen} onClose={() => setScopedOpen(false)} portal={false} absolute noAnimation data-testid="tl-scoped-overlay">
          <Text>Scoped to this card</Text>
        </Overlay>
      </Card>
      {/* rendered in place but fixed (the default): it covers the screen from the top layer */}
      <div style={{ transform: 'translateZ(0)', overflow: 'hidden', height: 40 }}>
        <Button data-testid="tl-inplace-open" onClick={() => setInPlaceOpen(true)}>Show in-place overlay</Button>
        <Overlay open={inPlaceOpen} onClose={() => setInPlaceOpen(false)} portal={false} noAnimation data-testid="tl-inplace-overlay" />
      </div>

      {/* One click opens a scrim and a sheet that sits on it: the scrim comes first in the markup,
          so the sheet is above it and its button takes the click */}
      <Button ref={sheetAnchorRef} data-testid="tl-sheet-open" onClick={() => setSheetOpen(true)}>Choose a plan</Button>
      <Overlay open={sheetOpen} onClose={() => setSheetOpen(false)} noAnimation data-testid="tl-sheet-scrim" />
      <Popup
        anchorRef={sheetAnchorRef}
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        placeBottomStart
        noAnimation
        aria-label="Plans"
        data-testid="tl-sheet"
      >
        <Button data-testid="tl-sheet-pick" onClick={() => setSheetPicks(n => n + 1)}>Pick the yearly plan</Button>
      </Popup>
      <Text data-testid="tl-sheet-picks">{sheetPicks}</Text>

      {/* One click opens a dialog and a tip next to the button that opened it */}
      <Button ref={tourAnchorRef} data-testid="tl-tour-open" onClick={() => setTourOpen(true)}>Start the tour</Button>
      <Modal
        open={tourOpen}
        onClose={() => setTourOpen(false)}
        noAnimation
        title="Welcome back"
        overlayProps={{ 'data-testid': 'tl-tour-modal' } as Record<string, unknown>}
      >
        <Text>Three things changed since your last visit.</Text>
      </Modal>
      <Popup
        anchorRef={tourAnchorRef}
        open={tourOpen}
        onClose={() => setTourOpen(false)}
        placeBottomStart
        noAnimation
        aria-label="Tip"
        data-testid="tl-tour-tip"
      >
        <Button data-testid="tl-tour-next" onClick={() => setTourSteps(n => n + 1)}>Next tip</Button>
      </Popup>
      <Text data-testid="tl-tour-steps">{tourSteps}</Text>

      {/* A Menu that opens with a scrim behind it (a phone's dropdown sheet) */}
      <Overlay open={sortOpen} onClose={() => setSortOpen(false)} noAnimation data-testid="tl-sort-scrim" />
      <Menu
        open={sortOpen}
        onOpenChange={setSortOpen}
        noAnimation
        placeBottomStart
        data-testid="tl-sort-menu"
        trigger={<Button data-testid="tl-sort-open">Sort by</Button>}
      >
        <MenuItem data-testid="tl-sort-newest" onClick={() => setSortPicks(n => n + 1)}>Newest first</MenuItem>
      </Menu>
      <Text data-testid="tl-sort-picks">{sortPicks}</Text>
    </section>
  );
}

function AccordionFixtures() {
  const sizes = ['xs', 'sm', 'md', 'lg', 'xl'] as const;
  const [controlled, setControlled] = useState(false);
  return (
    <section data-testid="accordion-section">
      <Stack>
        <Accordion data-testid="acc-default">
          <AccordionItem title="First" data-testid="acc-default-1">First content</AccordionItem>
          <AccordionItem title="Second" data-testid="acc-default-2">Second content</AccordionItem>
          <AccordionItem title="Third" data-testid="acc-default-3" disabled>Third content</AccordionItem>
        </Accordion>
        <Accordion multiple data-testid="acc-multiple">
          <AccordionItem title="First" data-testid="acc-multiple-1">First content</AccordionItem>
          <AccordionItem title="Second" data-testid="acc-multiple-2">Second content</AccordionItem>
        </Accordion>
        <Accordion data-testid="acc-open">
          <AccordionItem title="Open" data-testid="acc-open-1" defaultOpen>Open content</AccordionItem>
          <AccordionItem title="Closed" data-testid="acc-open-2">Closed content</AccordionItem>
        </Accordion>
        {sizes.map(size => (
          <Accordion key={size} {...{ [size]: true }} data-testid={`acc-${size}`}>
            <AccordionItem title="First" data-testid={`acc-${size}-1`} defaultOpen>First content</AccordionItem>
            <AccordionItem title="Second" data-testid={`acc-${size}-2`}>Second content</AccordionItem>
          </Accordion>
        ))}
        <Accordion ghost data-testid="acc-ghost">
          <AccordionItem title="First" data-testid="acc-ghost-1">First content</AccordionItem>
          <AccordionItem title="Second" data-testid="acc-ghost-2">Second content</AccordionItem>
        </Accordion>
        <Accordion filled data-testid="acc-filled">
          <AccordionItem title="First" data-testid="acc-filled-1">First content</AccordionItem>
          <AccordionItem title="Second" data-testid="acc-filled-2">Second content</AccordionItem>
        </Accordion>
        <Accordion danger data-testid="acc-danger">
          <AccordionItem title="First" data-testid="acc-danger-1">First content</AccordionItem>
          <AccordionItem title="Second" data-testid="acc-danger-2">Second content</AccordionItem>
        </Accordion>
        <Accordion data-testid="acc-controlled">
          <AccordionItem title="Controlled" data-testid="acc-controlled-1" open={controlled} onOpenChange={setControlled}>Controlled content</AccordionItem>
        </Accordion>
        <Text data-testid="acc-controlled-state">{controlled ? 'open' : 'closed'}</Text>
        <Accordion skeleton data-testid="acc-skeleton">
          <AccordionItem title="First" data-testid="acc-skeleton-1">First content</AccordionItem>
        </Accordion>
        <div data-theme="dark" data-testid="acc-dark-wrap">
          <Section primary data-testid="acc-dark-page">
            <Accordion data-testid="acc-dark">
              <AccordionItem title="First">First content</AccordionItem>
              <AccordionItem title="Second">Second content</AccordionItem>
            </Accordion>
          </Section>
        </div>
      </Stack>
    </section>
  );
}

function SegmentedControlFixtures() {
  const [view, setView] = useState('week');
  const sizes = ['xs', 'sm', 'md', 'lg', 'xl'] as const;
  return (
    <section data-testid="segmented-control-section">
      <Row>
        <SegmentedControl aria-label="Status" defaultValue="all" data-testid="seg-default">
          <SegmentedControlItem value="all" data-testid="seg-default-all">All</SegmentedControlItem>
          <SegmentedControlItem value="open" data-testid="seg-default-open">Open</SegmentedControlItem>
          <SegmentedControlItem value="closed" data-testid="seg-default-closed">Closed</SegmentedControlItem>
          <SegmentedControlItem value="draft" data-testid="seg-default-draft">Draft</SegmentedControlItem>
        </SegmentedControl>
        <Button data-testid="seg-default-button">Button</Button>
        <Input aria-label="next to a segmented control" data-testid="seg-default-input" />
      </Row>

      {sizes.map(size => (
        <Row key={size}>
          <SegmentedControl {...{ [size]: true }} aria-label={`Size ${size}`} defaultValue="a" data-testid={`seg-${size}`}>
            <SegmentedControlItem value="a" data-testid={`seg-${size}-a`}>Day</SegmentedControlItem>
            <SegmentedControlItem value="b">Week</SegmentedControlItem>
          </SegmentedControl>
          <Button {...{ [size]: true }} data-testid={`seg-${size}-button`}>Button</Button>
        </Row>
      ))}

      <Row>
        <SegmentedControl aria-label="Twice as round" defaultValue="a" style={{ ['--br-scale' as string]: 2 }} data-testid="seg-scale-2">
          <SegmentedControlItem value="a" data-testid="seg-scale-2-a">Day</SegmentedControlItem>
          <SegmentedControlItem value="b">Week</SegmentedControlItem>
        </SegmentedControl>
        <SegmentedControl pill aria-label="Own shape" defaultValue="a" data-testid="seg-own-shape">
          <SegmentedControlItem value="a" rounded data-testid="seg-own-shape-a">Day</SegmentedControlItem>
          <SegmentedControlItem value="b">Week</SegmentedControlItem>
        </SegmentedControl>
      </Row>

      <SegmentedControl accent filled aria-label="Filled" defaultValue="b" data-testid="seg-filled">
        <SegmentedControlItem value="a" data-testid="seg-filled-a">List</SegmentedControlItem>
        <SegmentedControlItem value="b" data-testid="seg-filled-b">Board</SegmentedControlItem>
        <SegmentedControlItem value="c" success data-testid="seg-filled-c">Done</SegmentedControlItem>
      </SegmentedControl>

      <SegmentedControl secondary ghost aria-label="Ghost" defaultValue="a" data-testid="seg-ghost">
        <SegmentedControlItem value="a" data-testid="seg-ghost-a">List</SegmentedControlItem>
        <SegmentedControlItem value="b" data-testid="seg-ghost-b">Board</SegmentedControlItem>
      </SegmentedControl>

      <div style={{ width: 420 }} data-testid="seg-full-box">
        <SegmentedControl wFull aria-label="Full width" defaultValue="a" data-testid="seg-full">
          <SegmentedControlItem value="a" data-testid="seg-full-a">Day</SegmentedControlItem>
          <SegmentedControlItem value="b" data-testid="seg-full-b">Week</SegmentedControlItem>
          <SegmentedControlItem value="c" data-testid="seg-full-c">Month</SegmentedControlItem>
        </SegmentedControl>
      </div>

      <div style={{ width: 420 }}>
        <Col data-testid="seg-col">
          <SegmentedControl aria-label="In a column" defaultValue="a" data-testid="seg-col-control">
            <SegmentedControlItem value="a" data-testid="seg-col-a">Day</SegmentedControlItem>
            <SegmentedControlItem value="b" data-testid="seg-col-b">Week</SegmentedControlItem>
          </SegmentedControl>
        </Col>
      </div>

      <SegmentedControl aria-label="View" value={view} onChange={event => setView(event.target.value)} data-testid="seg-controlled">
        <SegmentedControlItem value="day" data-testid="seg-controlled-day">Day</SegmentedControlItem>
        <SegmentedControlItem value="week" data-testid="seg-controlled-week">Week</SegmentedControlItem>
        <SegmentedControlItem value="month" disabled data-testid="seg-controlled-month">Month</SegmentedControlItem>
      </SegmentedControl>
      <Text data-testid="seg-controlled-value">{view}</Text>

      <SegmentedControl aria-label="Layout" defaultValue="list" data-testid="seg-icons">
        <SegmentedControlItem value="list" aria-label="List" data-testid="seg-icons-list"><StarIcon /></SegmentedControlItem>
        <SegmentedControlItem value="grid" aria-label="Grid"><StarIcon /></SegmentedControlItem>
        <SegmentedControlItem value="both" data-testid="seg-icons-both"><StarIcon /> Both</SegmentedControlItem>
      </SegmentedControl>

      <SegmentedControl disabled aria-label="Disabled" defaultValue="a" data-testid="seg-disabled">
        <SegmentedControlItem value="a">On</SegmentedControlItem>
        <SegmentedControlItem value="b" data-testid="seg-disabled-b">Off</SegmentedControlItem>
      </SegmentedControl>

      <SegmentedControl skeleton aria-label="Loading" defaultValue="a" data-testid="seg-skeleton">
        <SegmentedControlItem value="a" data-testid="seg-skeleton-a">Day</SegmentedControlItem>
        <SegmentedControlItem value="b">Week</SegmentedControlItem>
      </SegmentedControl>

      <Field lg label="View" error="Pick a view" readOnly data-testid="seg-field">
        <SegmentedControl defaultValue="list" data-testid="seg-field-control">
          <SegmentedControlItem value="list" data-testid="seg-field-list">List</SegmentedControlItem>
          <SegmentedControlItem value="grid" data-testid="seg-field-grid">Grid</SegmentedControlItem>
        </SegmentedControl>
      </Field>
      <Field lg label="View" data-testid="seg-field-plain">
        <SegmentedControl defaultValue="list" data-testid="seg-field-plain-control">
          <SegmentedControlItem value="list">List</SegmentedControlItem>
          <SegmentedControlItem value="grid">Grid</SegmentedControlItem>
        </SegmentedControl>
      </Field>
      <Button lg data-testid="seg-field-button">Button lg</Button>

      <SegmentedControlGrid scheme="light" />
      <div data-theme="dark">
        <SegmentedControlGrid scheme="dark" />
      </div>

      <div data-theme="dark" data-testid="seg-dark-box">
        <Card data-testid="seg-dark-card">
          <SegmentedControl aria-label="Dark" defaultValue="a" data-testid="seg-dark">
            <SegmentedControlItem value="a" data-testid="seg-dark-a">Day</SegmentedControlItem>
            <SegmentedControlItem value="b" data-testid="seg-dark-b">Week</SegmentedControlItem>
          </SegmentedControl>
          <Section secondary data-testid="seg-dark-panel">
            <SegmentedControl aria-label="Dark panel" defaultValue="a" data-testid="seg-dark-panel-control">
              <SegmentedControlItem value="a" data-testid="seg-dark-panel-a">Day</SegmentedControlItem>
              <SegmentedControlItem value="b">Week</SegmentedControlItem>
            </SegmentedControl>
          </Section>
          <div data-theme="light">
            <SegmentedControl aria-label="Light inside dark" defaultValue="a" data-testid="seg-light-in-dark">
              <SegmentedControlItem value="a" data-testid="seg-light-in-dark-a">Day</SegmentedControlItem>
              <SegmentedControlItem value="b">Week</SegmentedControlItem>
            </SegmentedControl>
          </div>
        </Card>
      </div>

      {/* labels wider than a 288px Card (a phone's content column): the control stays inside */}
      <Card style={{ width: 288 }} data-testid="seg-narrow-card">
        <SegmentedControl aria-label="Availability" defaultValue="available" data-testid="seg-narrow">
          <SegmentedControlItem value="available" data-testid="seg-narrow-available">Available</SegmentedControlItem>
          <SegmentedControlItem value="focusing">Focusing</SegmentedControlItem>
          <SegmentedControlItem value="away" data-testid="seg-narrow-away">Out of office</SegmentedControlItem>
        </SegmentedControl>
      </Card>
      <Card style={{ width: 288 }} data-testid="seg-narrow-full-card">
        <SegmentedControl wFull aria-label="Availability, full width" defaultValue="away" data-testid="seg-narrow-full">
          <SegmentedControlItem value="available">Available</SegmentedControlItem>
          <SegmentedControlItem value="focusing">Focusing</SegmentedControlItem>
          <SegmentedControlItem value="away" data-testid="seg-narrow-full-away">Out of office</SegmentedControlItem>
        </SegmentedControl>
      </Card>
    </section>
  );
}

/** Anchor-positioned effects (e2e/anchor-effects.spec.ts): the SegmentedControl's sliding indicator
 *  and the glide pill of Row and Col */
function AnchorEffectsFixtures() {
  return (
    <section data-testid="anchor-effects-section">
      <Row flexWrap>
        <SegmentedControl aria-label="Period" defaultValue="a" data-testid="ae-seg">
          <SegmentedControlItem value="a" data-testid="ae-seg-a">Day</SegmentedControlItem>
          <SegmentedControlItem value="b" data-testid="ae-seg-b">Week</SegmentedControlItem>
          <SegmentedControlItem value="c" data-testid="ae-seg-c">Month and year</SegmentedControlItem>
        </SegmentedControl>
        <SegmentedControl aria-label="Nothing selected" data-testid="ae-seg-none">
          <SegmentedControlItem value="a" data-testid="ae-seg-none-a">Day</SegmentedControlItem>
          <SegmentedControlItem value="b">Week</SegmentedControlItem>
        </SegmentedControl>
        <SegmentedControl accent filled aria-label="Own appearance" defaultValue="c" data-testid="ae-seg-own">
          <SegmentedControlItem value="a" data-testid="ae-seg-own-a">List</SegmentedControlItem>
          <SegmentedControlItem value="b" data-testid="ae-seg-own-b">Board</SegmentedControlItem>
          <SegmentedControlItem value="c" success data-testid="ae-seg-own-c">Done</SegmentedControlItem>
        </SegmentedControl>
        <SegmentedControl aria-label="Disabled segment" defaultValue="b" data-testid="ae-seg-off">
          <SegmentedControlItem value="a" data-testid="ae-seg-off-a">On</SegmentedControlItem>
          <SegmentedControlItem value="b" disabled data-testid="ae-seg-off-b">Off</SegmentedControlItem>
        </SegmentedControl>
        <SegmentedControl pill aria-label="Pill" defaultValue="b" data-testid="ae-seg-pill">
          <SegmentedControlItem value="a">Day</SegmentedControlItem>
          <SegmentedControlItem value="b" data-testid="ae-seg-pill-b">Week</SegmentedControlItem>
        </SegmentedControl>
        <SegmentedControl sharp aria-label="Sharp" defaultValue="b" data-testid="ae-seg-sharp">
          <SegmentedControlItem value="a">Day</SegmentedControlItem>
          <SegmentedControlItem value="b" data-testid="ae-seg-sharp-b">Week</SegmentedControlItem>
        </SegmentedControl>
      </Row>

      {/* glide: one pill for the NavLinks of a Col or Row */}
      <Row itemsStart flexWrap>
        <Col glide noGap tag="nav" aria-label="Sidebar" style={{ width: 200 }} data-testid="ae-glide-col">
          <NavLink href="#home" data-testid="ae-glide-col-home"><StarIcon /> Home</NavLink>
          <NavLink href="#settings" active data-testid="ae-glide-col-settings"><StarIcon /> Settings</NavLink>
          <NavLink href="#profile" danger data-testid="ae-glide-col-profile"><StarIcon /> Profile and account</NavLink>
          <NavLink href="#help" disabled data-testid="ae-glide-col-help"><StarIcon /> Help</NavLink>
        </Col>
        <Col glide noGap tag="nav" aria-label="Docs" style={{ width: 200 }} data-testid="ae-glide-rail">
          <NavLink href="#install" indicatorStart ghost sharp secondary data-testid="ae-glide-rail-install">Installation</NavLink>
          <NavLink href="#concepts" indicatorStart ghost sharp active data-testid="ae-glide-rail-concepts">Core concepts</NavLink>
          <NavLink href="#theming" indicatorStart ghost sharp secondary data-testid="ae-glide-rail-theming">Theming</NavLink>
        </Col>
        <Col glide noGap tag="nav" aria-label="No current page" style={{ width: 200 }} data-testid="ae-glide-none">
          <NavLink href="#one" data-testid="ae-glide-none-one">One</NavLink>
          <NavLink href="#two" data-testid="ae-glide-none-two">Two</NavLink>
          <Tooltip content="The third page" openDelay={0} noAnimation placeRight data-testid="ae-glide-tooltip">
            <NavLink href="#three" data-testid="ae-glide-none-three">Three</NavLink>
          </Tooltip>
        </Col>
      </Row>
      <Row noGap borderB glide tag="nav" aria-label="Tabs" data-testid="ae-glide-tabs">
        <NavLink href="#docs" indicatorBottom ghost sharp active wFit data-testid="ae-glide-tabs-docs">Docs</NavLink>
        <NavLink href="#api" indicatorBottom ghost sharp secondary wFit data-testid="ae-glide-tabs-api">API reference</NavLink>
        <NavLink href="#blog" indicatorBottom ghost sharp secondary wFit data-testid="ae-glide-tabs-blog">Blog</NavLink>
      </Row>
      {/* a glide Row with a disabled link, next to the Col above (ae-glide-col-help) */}
      <Row glide noGap tag="nav" aria-label="Guide sections" data-testid="ae-glide-row">
        <NavLink href="#overview" active wFit data-testid="ae-glide-row-overview">Overview</NavLink>
        <NavLink href="#usage" wFit data-testid="ae-glide-row-usage">Usage</NavLink>
        <NavLink href="#archive" disabled wFit data-testid="ae-glide-row-archive">Archive</NavLink>
      </Row>
      <div data-theme="dark">
        <Card>
          <Col glide noGap tag="nav" aria-label="Dark sidebar" style={{ width: 200 }} data-testid="ae-glide-dark">
            <NavLink href="#inbox" active data-testid="ae-glide-dark-inbox">Inbox</NavLink>
            <NavLink href="#sent" data-testid="ae-glide-dark-sent">Sent</NavLink>
          </Col>
        </Card>
      </div>
      <Card filled>
        <Col glide noGap tag="nav" aria-label="On a fill" style={{ width: 200 }} data-testid="ae-glide-fill">
          <NavLink href="#a" active data-testid="ae-glide-fill-a">Active on a fill</NavLink>
          <NavLink href="#b" data-testid="ae-glide-fill-b">Another</NavLink>
        </Col>
      </Card>
      <Col skeleton glide noGap tag="nav" aria-label="Loading" style={{ width: 200 }} data-testid="ae-glide-skeleton">
        <NavLink href="#a" active data-testid="ae-glide-skeleton-a">Loading</NavLink>
      </Col>
      <Row flexWrap itemsStart data-testid="ae-squircle">
        <Button rounded data-testid="ae-sq-button-rounded">Rounded</Button>
        <Button squircle data-testid="ae-sq-button">Squircle</Button>
        <Card rounded style={{ width: 160 }} data-testid="ae-sq-card-rounded"><Text>Rounded</Text></Card>
        <Card squircle style={{ width: 160 }} data-testid="ae-sq-card"><Text>Squircle</Text></Card>
        <Card squircle style={{ width: 160, ['--br-scale' as string]: 2 }} data-testid="ae-sq-card-scale-2"><Text>Twice</Text></Card>
        <Input squircle aria-label="Squircle field" style={{ width: 140 }} data-testid="ae-sq-input" />
        <Checkbox squircle aria-label="Squircle box" data-testid="ae-sq-checkbox" />
        <Switch squircle aria-label="Squircle switch" data-testid="ae-sq-switch" />
        <Badge squircle data-testid="ae-sq-badge">New</Badge>
        <Avatar squircle name="Ada Lovelace" data-testid="ae-sq-avatar" />
        <Card squircle style={{ width: 160 }} data-testid="ae-sq-media">
          <Img src={RADIUS_IMG} alt="" height={48} style={{ width: '100%' }} data-testid="ae-sq-media-img" />
          <CardBody><Text>Media</Text></CardBody>
        </Card>
        <Select squircle aria-label="Squircle list" defaultValue="a" data-testid="ae-sq-select">
          <option value="a">Alpha</option>
          <option value="b">Beta</option>
        </Select>
        <SegmentedControl squircle aria-label="Squircle segments" defaultValue="a" data-testid="ae-sq-seg">
          <SegmentedControlItem value="a" data-testid="ae-sq-seg-a">Day</SegmentedControlItem>
          <SegmentedControlItem value="b" data-testid="ae-sq-seg-b">Week</SegmentedControlItem>
        </SegmentedControl>
        <Col glide noGap tag="nav" aria-label="Squircle links" style={{ width: 160 }} data-testid="ae-sq-glide">
          <NavLink href="#a" squircle active data-testid="ae-sq-glide-a">Home</NavLink>
          <NavLink href="#b" squircle data-testid="ae-sq-glide-b">Settings</NavLink>
        </Col>
      </Row>
    </section>
  );
}

function QuickAdditionsFixtures() {
  return (
    <section data-testid="quick-additions-section">
      <Row flexWrap>
        {(['xs', 'sm', 'md', 'lg', 'xl'] as const).map(size => (
          <Avatar key={size} {...{ [size]: true }} name="Ada Lovelace" data-testid={`avatar-${size}`} />
        ))}
        <Avatar src={AVATAR_PHOTO} name="Grace Hopper" data-testid="avatar-image" />
        <Avatar rounded data-testid="avatar-rounded" />
      </Row>
      {/* primary is the page color: it needs an edge to show its shape, on a light and a dark page */}
      {(['light', 'dark'] as const).map(scheme => (
        <div key={scheme} data-theme={scheme}>
          <Section primary sm data-testid={`avatar-primary-${scheme}-surface`}>
            <Avatar primary name="Ada Lovelace" data-testid={`avatar-primary-${scheme}`} />
          </Section>
        </div>
      ))}
      <AvatarGroup aria-label="Editors" max={2} data-testid="avatar-group">
        <Avatar name="Ada Lovelace" data-testid="avatar-group-first" />
        <Avatar name="Alan Turing" data-testid="avatar-group-second" />
        <Avatar name="Grace Hopper" />
      </AvatarGroup>
      <div style={{ fontFamily: 'Georgia, serif' }} data-testid="avatar-serif-page">
        <Avatar name="Ada Lovelace" data-testid="avatar-serif" />
      </div>
      {(['xs', 'md'] as const).map(size => (
        <AvatarGroup key={size} {...{ [size]: true }} aria-label="Team" total={1250} data-testid={`avatar-group-many-${size}`}>
          <Avatar name="Mia Wong" />
          <Avatar name="Will Moore" />
          <Avatar name="Max Walsh" />
        </AvatarGroup>
      ))}
      {(['rowReverse', 'column', 'columnReverse'] as const).map(direction => (
        <AvatarGroup key={direction} {...{ [direction]: true }} aria-label="Team" data-testid={`avatar-group-${direction}`}>
          <Avatar name="Mia Wong" />
          <Avatar name="Will Moore" />
          <Avatar name="Max Walsh" />
        </AvatarGroup>
      ))}

      <Breadcrumb data-testid="breadcrumb">
        <BreadcrumbItem href="#home" data-testid="breadcrumb-link">Home</BreadcrumbItem>
        <BreadcrumbItem href="#docs">Docs</BreadcrumbItem>
        <BreadcrumbItem data-testid="breadcrumb-current">Button</BreadcrumbItem>
      </Breadcrumb>

      <Card style={{ width: 320 }} data-testid="breadcrumb-long-box">
        <Breadcrumb data-testid="breadcrumb-long">
          <BreadcrumbItem href="#settings" data-testid="breadcrumb-long-first">Settings</BreadcrumbItem>
          <BreadcrumbItem href="#security" data-testid="breadcrumb-long-second">Security</BreadcrumbItem>
          <BreadcrumbItem data-testid="breadcrumb-long-last">Configuring single sign-on for your organization</BreadcrumbItem>
        </Breadcrumb>
      </Card>

      <Col itemsStart style={{ width: 320 }}>
        <Input aria-label="plain" data-testid="input-plain" />
        <Input aria-label="start icon" startSection={<StarIcon />} data-testid="input-start-icon" />
        <Input aria-label="start text" startSection="https://" data-testid="input-start-text" />
        <Input aria-label="end text" endSection="kg" data-testid="input-end-text" />
        <Input aria-label="end invalid" invalid endSection="kg" data-testid="input-end-invalid" />
        <Input lg aria-label="lg start icon" startSection={<StarIcon />} data-testid="input-lg-start-icon" />
        <Input aria-label="narrow" startSection={<StarIcon />} style={{ width: 160 }} data-testid="input-start-narrow" />
        <Select aria-label="select start" startSection={<StarIcon />} data-testid="select-start">
          <option>Europe</option>
        </Select>
        <Input aria-label="no focus ring" noFocusVisible data-testid="input-no-focus-visible" />
      </Col>

      {/* flex1 on a sectioned Input or a Select reaches the wrapper, the element that is the flex item */}
      <Row style={{ width: 640 }}>
        <Input aria-label="from" startSection={<StarIcon />} flex1 data-testid="input-start-flex1" />
        <Input aria-label="to" flex1 data-testid="input-plain-flex1" />
      </Row>
      <Row style={{ width: 640 }}>
        <Select aria-label="region" flex1 data-testid="select-flex1"><option>Europe</option></Select>
        <Input aria-label="city" flex1 data-testid="input-next-to-select-flex1" />
      </Row>

      <Col itemsStart style={{ width: 320 }}>
        <Textarea aria-label="textarea resize default" data-testid="textarea-resize-default" />
        <Textarea aria-label="textarea none" resizeNone data-testid="textarea-resize-none" />
        <Textarea aria-label="textarea autosize" autosize rows={1} data-testid="textarea-autosize" />
      </Col>

      <Table striped hoverable data-testid="table-striped">
        <Tbody>
          <Tr data-testid="table-striped-row-1"><Td>1</Td></Tr>
          <Tr data-testid="table-striped-row-2"><Td>2</Td></Tr>
          <Tr data-testid="table-striped-row-3"><Td>3</Td></Tr>
        </Tbody>
      </Table>

      {/* Striped and hoverable on a fill (danger: the fill where a light tint moves the least) */}
      <Table danger filled striped hoverable data-testid="table-striped-filled">
        <Tbody>
          <Tr data-testid="table-striped-filled-row-1"><Td>1</Td></Tr>
          <Tr data-testid="table-striped-filled-row-2"><Td>2</Td></Tr>
          <Tr data-testid="table-striped-filled-row-3"><Td>3</Td></Tr>
        </Tbody>
      </Table>

      {/* A Table that is not filled, on a filled Card, and on an outline Card inside that fill */}
      <Card danger filled data-testid="table-on-fill-card">
        <Table striped hoverable data-testid="table-on-fill">
          <Tbody>
            <Tr data-testid="table-on-fill-row-1"><Td>1</Td></Tr>
            <Tr data-testid="table-on-fill-row-2"><Td>2</Td></Tr>
            <Tr data-testid="table-on-fill-row-3"><Td>3</Td></Tr>
          </Tbody>
        </Table>
        <Card data-testid="table-in-outline-card">
          <Table striped data-testid="table-in-outline">
            <Tbody>
              <Tr><Td>1</Td></Tr>
              <Tr data-testid="table-in-outline-row-2"><Td>2</Td></Tr>
            </Tbody>
          </Table>
        </Card>
      </Card>

      <Row>
        <Badge success dot data-testid="badge-dot">Online</Badge>
        <Badge success dot aria-label="Online" data-testid="badge-dot-only" />
        <Badge success filled dot aria-label="Online" data-testid="badge-dot-only-filled" />
      </Row>

      <Col style={{ width: 300 }}>
        <Progress indeterminate aria-label="loading" data-testid="progress-indeterminate" />
        <div dir="rtl"><Progress indeterminate aria-label="loading rtl" data-testid="progress-indeterminate-rtl" /></div>
        <div dir="rtl">
          <div dir="ltr"><Progress indeterminate aria-label="loading ltr" data-testid="progress-indeterminate-ltr-island" /></div>
        </div>
      </Col>

      <Text srOnly data-testid="text-sr-only">Only for screen readers</Text>
      <Col style={{ width: 300 }}>
        <Label srOnly data-testid="label-sr-only-wrap">Email <Input placeholder="you@example.com" data-testid="label-sr-only-input" /></Label>
        <Label srOnly htmlFor="label-sr-only-for" data-testid="label-sr-only-text">Name</Label>
        <Input id="label-sr-only-for" data-testid="label-sr-only-for" />
      </Col>

      <Row itemsStart>
        <Img aspectSquare src={AVATAR_PHOTO} alt="" style={{ width: 80 }} data-testid="img-aspect-square" />
        <Card aspectVideo style={{ width: 160 }} data-testid="card-aspect-video">16:9</Card>
      </Row>

      <Row sm gapXs data-testid="row-sm-gap-xs"><span>a</span><span>b</span></Row>
      <Row xl gapXs data-testid="row-xl-gap-xs"><span>a</span><span>b</span></Row>
      <Row sm gapXl data-testid="row-sm-gap-xl"><span>a</span><span>b</span></Row>
    </section>
  );
}

/* ════════ FORM-STATE FIXTURES (start) ════════
   One block for the form-control state specs: input-stable-node.spec.ts,
   readonly-toggles.spec.ts, disabled-link.spec.ts, checked-toggle-contrast.spec.ts,
   placeholder-contrast.spec.ts and field-custom-control.spec.ts. The read-only toggles and the plain <input> in a Field also
   stand in front of the axe scan (accessibility.spec.ts). */

/** The themed <input> on its own, with the same Field and Label wiring as Input but none of
    Input's wrapper span: the layout reference a valid Input has to match box for box. */
const BareInput = forwardRef<HTMLInputElement, InputProps>(function BareInput(rawProps, ref) {
  const props = useThemedFieldControlProps(rawProps);
  const labelSize = useLabelSizeContext();
  const theme = useMemo(() => withLabelSizeDefault(defaultInputTheme, labelSize), [labelSize]);
  return <ThemedComponent ref={ref} theme={theme} {...props} />;
});

type InputLike = typeof Input;

/** Each context renders twice at one fixed width: once with Input, once with BareInput. */
const INPUT_LAYOUT_CONTEXTS: { id: string; render: (Control: InputLike, name: string) => React.ReactNode }[] = [
  { id: 'block', render: (Control, name) => <div><Control aria-label={name} /></div> },
  { id: 'inline', render: (Control, name) => <p>Name: <Control wFit aria-label={name} /> (optional)</p> },
  {
    id: 'row',
    render: (Control, name) => <Row><Text>Search</Text><Control aria-label={name} /><Button>Go</Button></Row>,
  },
  { id: 'col', render: (Control, name) => <Col><Control aria-label={name} /><Button>Go</Button></Col> },
  { id: 'label', render: (Control) => <Label>Email<Control placeholder="you@example.com" /></Label> },
  {
    id: 'field',
    render: (Control) => <Field label="Email" description="We never share it."><Control type="email" /></Field>,
  },
  {
    id: 'class-width',
    render: (Control, name) => <Row><Control className="w-64" aria-label={name} /><Button>Go</Button></Row>,
  },
  {
    id: 'style-width',
    render: (Control, name) => <Row><Control style={{ width: 200 }} aria-label={name} /><Button>Go</Button></Row>,
  },
  { id: 'wfit', render: (Control, name) => <Row><Control wFit aria-label={name} /><Button>Go</Button></Row> },
  {
    id: 'mobile-hide',
    render: (Control, name) => <Row><Control mobileHide aria-label={name} /><Button>Go</Button></Row>,
  },
  // a divided grid draws its lines on each cell: an Input cell takes them on the <input>
  { id: 'divided', render: (Control, name) => <Grid2 divided><Control aria-label={name} /><Text>Cell</Text></Grid2> },
];

const isIncompleteEmail = (value: string) => value !== '' && !value.includes('@');

/** Inputs validated on every keystroke: `invalid` flips while the field has focus. */
function LiveValidationFixtures() {
  const [controlled, setControlled] = useState('');
  const [inField, setInField] = useState('');
  const [uncontrolledInvalid, setUncontrolledInvalid] = useState(false);
  return (
    <Col style={{ width: 360 }}>
      <Input
        aria-label="live validated email"
        data-testid="live-input"
        value={controlled}
        invalid={isIncompleteEmail(controlled)}
        onChange={(event) => setControlled(event.target.value)}
      />
      <Input
        aria-label="live validated uncontrolled email"
        data-testid="live-uncontrolled"
        invalid={uncontrolledInvalid}
        onChange={(event) => setUncontrolledInvalid(isIncompleteEmail(event.target.value))}
      />
      <Field label="Live email" error={isIncompleteEmail(inField) ? 'Enter an email address' : undefined} data-testid="live-field">
        <Input data-testid="live-field-input" value={inField} onChange={(event) => setInField(event.target.value)} />
      </Field>
    </Col>
  );
}

/** Controlled read-only toggles; each state span shows what a form would store. The page-wide
    axe scan reads them too: a read-only radio must not carry aria-readonly. */
function ReadOnlyToggleFixtures() {
  const [checkbox, setCheckbox] = useState(false);
  const [switchOn, setSwitchOn] = useState(false);
  const [plan, setPlan] = useState('a');
  return (
    <Col data-testid="readonly-toggles">
      <Label row>
        <Checkbox readOnly checked={checkbox} onChange={(event) => setCheckbox(event.target.checked)} data-testid="ro-checkbox" />
        <span data-testid="ro-checkbox-text">Read-only checkbox</span>
      </Label>
      <span data-testid="ro-checkbox-state">{String(checkbox)}</span>
      <Label row>
        <Switch readOnly checked={switchOn} onChange={(event) => setSwitchOn(event.target.checked)} data-testid="ro-switch" />
        <span data-testid="ro-switch-text">Read-only switch</span>
      </Label>
      <span data-testid="ro-switch-state">{String(switchOn)}</span>
      <RadioGroup readOnly value={plan} onChange={(event) => setPlan(event.target.value)} aria-label="Read-only plan">
        <Label row><Radio value="a" data-testid="ro-radio-a" />Starter</Label>
        <Label row>
          <Radio value="b" data-testid="ro-radio-b" />
          <span data-testid="ro-radio-b-text">Pro</span>
        </Label>
      </RadioGroup>
      <span data-testid="ro-radio-state">{plan}</span>
      {/* a lone read-only Radio, outside any group */}
      <Label row><Radio readOnly defaultChecked name="ro-lone" data-testid="ro-radio-lone" />Read-only radio</Label>
    </Col>
  );
}

const TOGGLE_VARIANTS = ['filled', 'outline', 'ghost'] as const;
const TOGGLE_APPEARANCES = ['primary', 'accent', 'secondary', 'tertiary', 'success', 'danger', 'warning', 'info'] as const;

/** A checked Checkbox, an indeterminate Checkbox, a checked Radio and a checked Switch in every
    variant and appearance, on a light and on a dark page (a primary Section) and on a dark Card
    (`raised`, one step above the dark page): the mark has to show against its box, and the box
    against the surface. An unchecked Checkbox and Radio and an off Switch sit next to them: their
    edge (and the knob of the Switch) has to show against the surface too. */
function CheckedToggleFixtures() {
  return (
    <>
      {(['light', 'card', 'dark', 'raised'] as const).map((scheme) => {
        const toggles = TOGGLE_VARIANTS.map((variant) => (
          <Row key={variant} flexWrap>
            {TOGGLE_APPEARANCES.map((appearance) => {
              const look = { [variant]: true, [appearance]: true };
              const id = `${scheme}-${variant}-${appearance}`;
              const name = `${scheme} ${variant} ${appearance}`;
              return (
                <React.Fragment key={appearance}>
                  <Checkbox {...look} defaultChecked aria-label={`${name} checkbox`} data-testid={`checked-toggle-checkbox-${id}`} />
                  <Checkbox {...look} indeterminate aria-label={`${name} mixed checkbox`} data-testid={`checked-toggle-indeterminate-${id}`} />
                  <Radio {...look} defaultChecked name={`checked-toggle-${id}`} aria-label={`${name} radio`} data-testid={`checked-toggle-radio-${id}`} />
                  <Switch {...look} defaultChecked aria-label={`${name} switch`} data-testid={`checked-toggle-switch-${id}`} />
                  <Checkbox {...look} aria-label={`${name} unchecked checkbox`} data-testid={`unchecked-toggle-checkbox-${id}`} />
                  <Radio {...look} name={`unchecked-toggle-${id}`} aria-label={`${name} unchecked radio`} data-testid={`unchecked-toggle-radio-${id}`} />
                  <Switch {...look} aria-label={`${name} off switch`} data-testid={`unchecked-toggle-switch-${id}`} />
                </React.Fragment>
              );
            })}
          </Row>
        ));
        return (
          <div key={scheme} {...(scheme === 'light' || scheme === 'card' ? undefined : { 'data-theme': 'dark' })}>
            {scheme === 'raised' || scheme === 'card'
              ? <Card data-testid={`checked-toggle-page-${scheme}`}>{toggles}</Card>
              : <Section primary sm data-testid={`checked-toggle-page-${scheme}`}>{toggles}</Section>}
          </div>
        );
      })}
    </>
  );
}

const PLACEHOLDER_VARIANTS = ['outline', 'ghost', 'filled'] as const;

/** An Input, a Textarea and a Select showing their placeholder in every appearance of the outline,
    ghost and filled variants, on a light and on a dark page surface: the placeholder has to read as
    text (4.5:1) against the field. A filled Input with a value sits next to each filled row. */
function PlaceholderContrastFixtures() {
  return (
    <section data-testid="placeholder-contrast-section">
      {(['light', 'dark'] as const).map((scheme) => (
        <div key={scheme} {...(scheme === 'dark' ? { 'data-theme': 'dark' } : undefined)}>
          <Card data-testid={`placeholder-page-${scheme}`}>
            {PLACEHOLDER_VARIANTS.map((variant) => (
              <Row key={variant} flexWrap>
                {TOGGLE_APPEARANCES.map((appearance) => {
                  const look = { [variant]: true, [appearance]: true };
                  const id = `${scheme}-${variant}-${appearance}`;
                  const name = `${scheme} ${variant} ${appearance}`;
                  return (
                    <React.Fragment key={appearance}>
                      <Input {...look} wFit placeholder="Email" aria-label={`${name} input`} data-testid={`placeholder-input-${id}`} />
                      <Textarea {...look} wFit rows={1} placeholder="Notes" aria-label={`${name} textarea`} data-testid={`placeholder-textarea-${id}`} />
                      <Select {...look} wFit placeholder="Country" aria-label={`${name} select`} data-testid={`placeholder-select-${id}`}>
                        <option value="ee">Estonia</option>
                      </Select>
                      {variant === 'filled' && (
                        <Input {...look} wFit defaultValue="Email" aria-label={`${name} input with a value`} data-testid={`value-input-${id}`} />
                      )}
                    </React.Fragment>
                  );
                })}
              </Row>
            ))}
          </Card>
        </div>
      ))}
    </section>
  );
}

/** Text on a tint of its own appearance, on a light page, a dark page and a dark Card (`raised`): a
    tertiary Button, Badge and Chip on the tertiary tint, an active NavLink, a selected NavLink (a tab)
    and a current MenuItem in every appearance on their selection tint, and muted Text inside an
    active NavLink (a conversation list row). Every one has to read as text (4.5:1). */
function TintContrastFixtures() {
  return (
    <section data-testid="tint-contrast-section">
      {(['light', 'dark', 'raised'] as const).map((scheme) => {
        const content = (
          <Col>
            <Row flexWrap>
              <Button tertiary data-testid={`tint-${scheme}-button-tertiary`}>Tertiary</Button>
              <Badge tertiary data-testid={`tint-${scheme}-badge-tertiary`}>Tertiary</Badge>
              <Chip tertiary data-testid={`tint-${scheme}-chip-tertiary`}>Tertiary</Chip>
            </Row>
            <Row flexWrap>
              {TOGGLE_APPEARANCES.map((appearance) => (
                <NavLink key={appearance} {...{ [appearance]: true }} href={`#tint-${appearance}`} active wFit data-testid={`tint-${scheme}-navlink-active-${appearance}`}>{appearance}</NavLink>
              ))}
            </Row>
            <Row flexWrap role="tablist" aria-label={`${scheme} tabs`}>
              {TOGGLE_APPEARANCES.map((appearance) => (
                <NavLink key={appearance} {...{ [appearance]: true }} role="tab" aria-selected="true" wFit data-testid={`tint-${scheme}-navlink-selected-${appearance}`}>{appearance}</NavLink>
              ))}
            </Row>
            <Row flexWrap role="menu" aria-label={`${scheme} menu`}>
              {TOGGLE_APPEARANCES.map((appearance) => (
                <MenuItem key={appearance} {...{ [appearance]: true }} href={`#tint-menu-${appearance}`} aria-current="page" wFit data-testid={`tint-${scheme}-menuitem-current-${appearance}`}>{appearance}</MenuItem>
              ))}
            </Row>
            <Col noGap>
              <NavLink href="#tint-conversation" active data-testid={`tint-${scheme}-navlink-row`}>
                <Col noGap>
                  <Text sm>Ada Lovelace</Text>
                  <Text xs tertiary data-testid={`tint-${scheme}-row-tertiary`}>Sent the draft</Text>
                  <Text xs secondary data-testid={`tint-${scheme}-row-secondary`}>2h</Text>
                </Col>
              </NavLink>
            </Col>
          </Col>
        );
        return (
          <div key={scheme} {...(scheme === 'light' ? undefined : { 'data-theme': 'dark' })}>
            {scheme === 'raised'
              ? <Card data-testid={`tint-page-${scheme}`}>{content}</Card>
              : <Section primary sm data-testid={`tint-page-${scheme}`}>{content}</Section>}
          </div>
        );
      })}
    </section>
  );
}

/** A control the library does not ship: a plain <input> that takes its Field wiring from the public hook. */
function PlainFieldInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...useFieldControlProps(props)} />;
}

function FormStateFixtures() {
  return (
    <section data-testid="form-state-section">
      {INPUT_LAYOUT_CONTEXTS.map(({ id, render }) => (
        <div key={id} style={{ width: 360 }}>
          <div data-testid={`input-layout-${id}-actual`}>{render(Input, `${id} input`)}</div>
          <div data-testid={`input-layout-${id}-reference`}>{render(BareInput as InputLike, `${id} reference input`)}</div>
        </div>
      ))}
    </section>
  );
}

// The two fixtures below, like the live validation, read-only, checked toggle and placeholder
// fixtures, used to render inside FormStateFixtures. Each is now a top-level section, so a spec
// renders only the one it reads (CheckedToggleFixtures alone is about 1,700 elements).

function DisabledLinkFixtures() {
  return (
    // disabled links: focusable placeholders that neither a click nor Enter may follow
    <Row data-testid="disabled-links">
      <Chip href="#followed-chip" disabled data-testid="disabled-link-chip">Chip</Chip>
      <Badge href="#followed-badge" disabled data-testid="disabled-link-badge">Badge</Badge>
      <Code href="#followed-code" disabled data-testid="disabled-link-code">code</Code>
    </Row>
  );
}

function PlainFieldFixtures() {
  return (
    <Col style={{ width: 360 }}>
      <Field label="Start date" description="Any weekday" error="Pick a date">
        <PlainFieldInput data-testid="plain-field-input" />
      </Field>
      <Field label="End date">
        <PlainFieldInput data-testid="plain-field-input-valid" />
      </Field>
    </Col>
  );
}

/* ════════ FORM-STATE FIXTURES (end) ════════ */

// ── Theme engine fixtures (compound Card detection, Table appearance,
//    className against responsive classes) ───────────────────────────────────

/** Card parts that reach the Card through a consumer component, not as its direct React children. */
function WrappedCardParts({ id, staticSizing }: { id: string; staticSizing?: boolean }) {
  const sizing = staticSizing ? { responsiveSizing: false } : {};
  return (
    <>
      <CardHeader data-testid={`${id}-header`} {...sizing}>header</CardHeader>
      <CardBody data-testid={`${id}-body`} {...sizing}>body</CardBody>
      <CardFooter data-testid={`${id}-footer`} {...sizing}>footer</CardFooter>
    </>
  );
}

/** A lazily resolved part type, the shape a part takes when it arrives from a Server Component. */
const LazyCardBody = React.lazy(() => Promise.resolve({ default: CardBody }));

/** One header row and one body row; the Table takes the appearance props, the cells take none. */
function AppearanceTable({ id, ...tableProps }: { id: string } & React.ComponentProps<typeof Table>) {
  return (
    <Table data-testid={id} {...tableProps}>
      <Thead>
        <Tr><Th data-testid={`${id}-th`}>header</Th></Tr>
      </Thead>
      <Tbody>
        <Tr data-testid={`${id}-tr`}>
          <Td data-testid={`${id}-td`}><Text data-testid={`${id}-text`}>cell</Text></Td>
        </Tr>
      </Tbody>
    </Table>
  );
}

/** Components at their default size, side by side, plus the Icon scale. */
function DefaultSizeFixtures() {
  return (
    <section data-testid="default-sizes-section">
      <Row>
        <Input data-testid="ds-input" placeholder="Input" aria-label="Input"/>
        <Select data-testid="ds-select" aria-label="Select"><option>Select</option></Select>
        <Button data-testid="ds-button">Button</Button>
      </Row>
      <Textarea data-testid="ds-textarea" aria-label="Textarea" defaultValue="Textarea"/>
      <Field data-testid="ds-field" label="Field label"><Input data-testid="ds-field-input"/></Field>
      <Badge data-testid="ds-badge">Badge</Badge>
      <Table>
        <Thead><Tr><Th data-testid="ds-th">Head</Th></Tr></Thead>
        <Tbody><Tr><Td data-testid="ds-td">Cell</Td></Tr></Tbody>
      </Table>
      <Row>
        <Icon xs data-testid="ds-icon-xs"><StarIcon/></Icon>
        <Icon sm data-testid="ds-icon-sm"><StarIcon/></Icon>
        <Icon data-testid="ds-icon-md"><StarIcon/></Icon>
        <Icon lg data-testid="ds-icon-lg"><StarIcon/></Icon>
        <Icon xl data-testid="ds-icon-xl"><StarIcon/></Icon>
      </Row>
    </section>
  );
}

function ThemeEngineFixtures() {
  return (
    <section data-testid="theme-engine-section">
      {/* Compound Card: the parts own the inset however they reach the Card. */}
      <Card data-testid="cc-plain">plain</Card>
      {/* a fixed gap step does not put a gap between the parts either; a Row inside keeps its own */}
      <Card gapLg data-testid="cc-gaplg">
        <CardHeader>header</CardHeader>
        <CardBody><Row gapLg data-testid="cc-gaplg-row"><span>a</span><span>b</span></Row></CardBody>
      </Card>
      <Card gapLg data-testid="cc-gaplg-plain">plain</Card>
      <Card data-testid="cc-direct">
        <CardHeader data-testid="cc-direct-header">header</CardHeader>
        <CardBody data-testid="cc-direct-body">body</CardBody>
        <CardFooter data-testid="cc-direct-footer">footer</CardFooter>
      </Card>
      <Card data-testid="cc-fragment">
        <>
          <CardHeader data-testid="cc-fragment-header">header</CardHeader>
          <CardBody data-testid="cc-fragment-body">body</CardBody>
          <CardFooter data-testid="cc-fragment-footer">footer</CardFooter>
        </>
      </Card>
      <Card data-testid="cc-wrapped"><WrappedCardParts id="cc-wrapped"/></Card>
      <React.Suspense fallback={null}>
        <Card data-testid="cc-lazy">
          <LazyCardBody data-testid="cc-lazy-body">body</LazyCardBody>
        </Card>
      </React.Suspense>
      {/* an explicit padding prop keeps the Card's own inset next to its parts */}
      <Card data-testid="cc-own-direct" padding>
        <CardBody data-testid="cc-own-direct-body">body</CardBody>
      </Card>
      <Card data-testid="cc-own-wrapped" padding><WrappedCardParts id="cc-own-wrapped"/></Card>
      {/* responsiveSizing off on both levels: the Card's --py/--px are zeroed, the parts keep theirs */}
      <Card data-testid="cc-static-plain" responsiveSizing={false}>plain</Card>
      <Card data-testid="cc-static-direct" responsiveSizing={false}>
        <CardBody data-testid="cc-static-direct-body" responsiveSizing={false}>body</CardBody>
      </Card>
      <Card data-testid="cc-static-wrapped" responsiveSizing={false}>
        <WrappedCardParts id="cc-static-wrapped" staticSizing/>
      </Card>
      {/* responsiveSizing off on the Card alone: its parts keep one inset at every width too */}
      <Card data-testid="cc-static-card" responsiveSizing={false}>
        <CardHeader data-testid="cc-static-card-header">header</CardHeader>
        <CardBody data-testid="cc-static-card-body">body</CardBody>
        <CardFooter data-testid="cc-static-card-footer">footer</CardFooter>
      </Card>
      <Card data-testid="cc-static-card-wrapped" responsiveSizing={false}><WrappedCardParts id="cc-static-card-wrapped"/></Card>
      {/* a divider line or a filled part keeps the padding on its side of the boundary */}
      <Card data-testid="cc-divided">
        <CardHeader data-testid="cc-divided-header" borderB>header</CardHeader>
        <CardBody data-testid="cc-divided-body">body</CardBody>
        <CardFooter data-testid="cc-divided-footer" secondary filled>footer</CardFooter>
      </Card>
      {/* without a body the header gives up its side and the footer keeps its own */}
      <Card data-testid="cc-nobody">
        <CardHeader data-testid="cc-nobody-header">header</CardHeader>
        <CardFooter data-testid="cc-nobody-footer">footer</CardFooter>
      </Card>
      {/* a className on a part still wins over the dropped side */}
      <Card data-testid="cc-classname">
        <CardHeader data-testid="cc-classname-header" className="py-2">header</CardHeader>
        <CardBody>body</CardBody>
      </Card>
      {/* a part nested deeper than a direct child does not make the Card compound */}
      <Card data-testid="cc-nested">
        <div><CardBody data-testid="cc-nested-body">body</CardBody></div>
      </Card>

      {/* Table appearance: the Table's appearance and variant reach its rows and cells. */}
      <AppearanceTable id="ta-default"/>
      <AppearanceTable id="ta-success" success/>
      <AppearanceTable id="ta-danger-border" danger border/>
      <AppearanceTable id="ta-filled" filled/>
      <AppearanceTable id="ta-filled-success" filled success/>
      <AppearanceTable id="ta-filled-border" filled border/>
      <AppearanceTable id="ta-ghost" ghost/>
      {/* on a fill the nearest row with a variant, or the cell's own appearance, decides the row rule */}
      <Table filled data-testid="ta-filled-mixed">
        <Tbody>
          <Tr secondary outline><Td data-testid="ta-filled-outline-row-td">cell</Td></Tr>
          <Tr><Td danger data-testid="ta-filled-own-td">cell</Td></Tr>
          <Tr><Td data-testid="ta-filled-mixed-td">cell</Td></Tr>
        </Tbody>
      </Table>
      {/* a cell's own appearance wins over the Table's */}
      <Table success data-testid="ta-own">
        <Thead><Tr><Th danger data-testid="ta-own-th">header</Th></Tr></Thead>
        <Tbody><Tr><Td danger data-testid="ta-own-td">cell</Td></Tr></Tbody>
      </Table>
      {/* a row with its own appearance and variant sits between the Table and its cells */}
      <Table data-testid="ta-row">
        <Tbody>
          <Tr filled info data-testid="ta-row-tr">
            <Th data-testid="ta-row-th">header</Th>
            <Td data-testid="ta-row-td">cell</Td>
          </Tr>
          <Tr><Td data-testid="ta-row-plain-td">cell</Td></Tr>
        </Tbody>
      </Table>
      {/* a row or section with an appearance and no variant paints it as outline */}
      <Table data-testid="ta-row-app">
        <Thead info data-testid="ta-row-app-thead"><Tr><Th data-testid="ta-row-app-thead-th">header</Th></Tr></Thead>
        <Tbody>
          <Tr danger data-testid="ta-row-app-tr"><Td data-testid="ta-row-app-td">cell</Td></Tr>
          <Tr danger outline data-testid="ta-row-app-outline-tr"><Td data-testid="ta-row-app-outline-td">cell</Td></Tr>
          <Tr><Td data-testid="ta-row-app-plain-td">cell</Td></Tr>
        </Tbody>
        <Tbody success data-testid="ta-row-app-tbody"><Tr><Td data-testid="ta-row-app-tbody-td">cell</Td></Tr></Tbody>
      </Table>
      {/* a filled cell paints its fill and keeps the row rule of the cells beside it */}
      <Table data-testid="ta-cell-filled">
        <Tbody>
          <Tr>
            <Th success filled data-testid="ta-cell-filled-th">header</Th>
            <Td success filled data-testid="ta-cell-filled-td">cell</Td>
            <Td data-testid="ta-cell-filled-plain-td">cell</Td>
          </Tr>
        </Tbody>
      </Table>
      <Table filled data-testid="ta-cell-filled-on-fill">
        <Tbody><Tr><Td success filled data-testid="ta-cell-filled-on-fill-td">cell</Td></Tr></Tbody>
      </Table>
      {/* cells outside a Table keep the neutral palette, whatever surrounds them */}
      <Card danger data-testid="ta-standalone">
        <table>
          <tbody>
            <tr>
              <Th data-testid="ta-standalone-th">header</Th>
              <Td data-testid="ta-standalone-td">cell</Td>
            </tr>
          </tbody>
        </table>
      </Card>

      {/* className against the theme's responsive classes: an override holds at every width. */}
      <Section data-testid="rp-section-plain"><div>one</div><div>two</div></Section>
      <Section data-testid="rp-section" className="py-8 gap-2"><div>one</div><div>two</div></Section>
      {/* the user's own breakpoint class still applies below its breakpoint */}
      <Section data-testid="rp-section-own" className="py-8 max-mobile:py-(--py-mobile)">
        <div>one</div><div>two</div>
      </Section>
      <PageTitle data-testid="rp-title-plain">Title</PageTitle>
      <PageTitle data-testid="rp-title" className="text-5xl">Title</PageTitle>
    </section>
  );
}

/* ── Panel type scale (panel-type.spec.ts): Title and Text inside a Card or Modal, and the
   Breadcrumb text at every size. The Modal stays closed until the spec opens it. ── */
function PanelTypeFixtures() {
  const [open, setOpen] = useState(false);
  const sizes = ['xs', 'sm', 'md', 'lg', 'xl'] as const;
  return (
    <section data-testid="panel-type-section">
      <Title data-testid="pt-page-title">Page title</Title>
      <Text data-testid="pt-page-text">Page text</Text>
      <List data-testid="pt-page-list"><ListItem>Page list item</ListItem></List>
      <Card data-testid="pt-card">
        <Title data-testid="pt-card-title">Card title</Title>
        <Text data-testid="pt-card-text">Card text</Text>
        <Text sm data-testid="pt-card-text-sm">Small card text</Text>
        <Text lg data-testid="pt-card-text-lg">Large card text</Text>
        <List data-testid="pt-card-list"><ListItem data-testid="pt-card-list-item">Feature</ListItem></List>
        <List lg data-testid="pt-card-list-lg"><ListItem>Large feature</ListItem></List>
        <Blockquote data-testid="pt-card-quote">A quote</Blockquote>
        <Row><Title data-testid="pt-card-row-title">In a Row</Title></Row>
        <Section><Title data-testid="pt-card-section-title">In a Section</Title></Section>
        <span data-testid="pt-card-bare">Bare text</span>
      </Card>
      <Card>
        {sizes.map(size => (
          <Title key={size} {...{ [size]: true }} data-testid={`pt-card-title-${size}`}>Title {size}</Title>
        ))}
      </Card>
      <Card>
        <CardHeader><Title data-testid="pt-parts-title">Parts title</Title></CardHeader>
        <CardBody><Text data-testid="pt-parts-text">Parts text</Text></CardBody>
      </Card>
      {/* layout wrappers nested in the surface still count, up to four deep */}
      <Card>
        <Row>
          <Avatar name="Ada Lovelace" />
          <Col noGap>
            <Title data-testid="pt-row-col-title">Ada Lovelace</Title>
            <Text data-testid="pt-row-col-text">Head of research</Text>
          </Col>
        </Row>
        <Grid2>
          <Title data-testid="pt-grid-title">In a Grid</Title>
          <Text data-testid="pt-grid-text">Grid text</Text>
        </Grid2>
        <Row><Col><Stack><Row><Title data-testid="pt-deep4-title">Four deep</Title></Row></Stack></Col></Row>
        <Row><Col><Stack><Row><Col><Title data-testid="pt-deep5-title">Five deep</Title></Col></Row></Stack></Col></Row>
        <Alert><Col><Title data-testid="pt-alert-col-title">In an Alert</Title></Col></Alert>
      </Card>
      <Card>
        <CardBody><Row><Col><Title data-testid="pt-body-row-col-title">Body row col</Title></Col></Row></CardBody>
      </Card>
      <button data-testid="pt-modal-open" onClick={() => setOpen(true)}>open panel modal</button>
      <Modal open={open} onClose={() => setOpen(false)} noAnimation data-testid="pt-modal">
        <ModalHeader><Title data-testid="pt-modal-title">Modal title</Title></ModalHeader>
        <ModalBody><Text data-testid="pt-modal-text">Modal text</Text></ModalBody>
      </Modal>
      {sizes.map(size => (
        <Breadcrumb key={size} {...{ [size]: true }} data-testid={`pt-breadcrumb-${size}`}>
          <BreadcrumbItem href="#home" data-testid={`pt-breadcrumb-${size}-link`}>Home</BreadcrumbItem>
          <BreadcrumbItem data-testid={`pt-breadcrumb-${size}-current`}>Docs</BreadcrumbItem>
        </Breadcrumb>
      ))}
      <Breadcrumb data-testid="pt-breadcrumb-default">
        <BreadcrumbItem data-testid="pt-breadcrumb-default-current">Docs</BreadcrumbItem>
      </Breadcrumb>
      <Button data-testid="pt-button-default">Save</Button>
    </section>
  );
}

// ── Scroll-driven effects: scrollHighlight, scrollProgress, scrollShadow, scrollFade ──
// The spec scrolls the window and the boxes here and reads the animated values back.
const SCROLL_LINES = Array.from({ length: 40 }, (_, i) => `Line ${i + 1}`);

function ScrollEffectsFixtures() {
  return (
    <section data-testid="scroll-effects-section">
      <Text>
        A sentence with a <Mark scrollHighlight data-testid="scroll-mark">highlight that sweeps in</Mark> as
        it scrolls into view, and a <Mark data-testid="scroll-mark-plain">plain one</Mark>.
      </Text>
      <Text>
        <Mark success filled scrollHighlight data-testid="scroll-mark-success">success fill</Mark>{' '}
        <Mark success filled data-testid="scroll-mark-success-plain">success fill</Mark>
      </Text>
      <div dir="rtl">
        <Text><Mark scrollHighlight data-testid="scroll-mark-rtl">from the right</Mark></Text>
      </div>
      <Progress scrollProgress aria-label="Reading progress" data-testid="scroll-progress" />
      <div dir="rtl"><Progress scrollProgress success data-testid="scroll-progress-rtl" /></div>
      <Row sticky primary scrollShadow data-testid="scroll-shadow-row"><Text>Sticky header</Text></Row>
      <Row primary data-testid="scroll-shadow-row-plain"><Text>Plain header</Text></Row>
      <Card shadow scrollShadow data-testid="scroll-shadow-card"><Text>Card with its own shadow</Text></Card>
      <Card shadow data-testid="scroll-shadow-card-plain"><Text>Card with its own shadow</Text></Card>
      <Col scrollFade overflowYAuto tabIndex={0} role="region" aria-label="Fading list" data-testid="scroll-fade-col" style={{ height: 160 }}>
        {SCROLL_LINES.map(line => <Text key={line}>{line}</Text>)}
      </Col>
      <Col scrollFade overflowYAuto data-testid="scroll-fade-short" style={{ height: 160 }}>
        <Text>Short content that does not scroll</Text>
      </Col>
      <Card scrollFade shadow overflowYAuto tabIndex={0} role="region" aria-label="Fading card" data-testid="scroll-fade-card" style={{ height: 160 }}>
        {SCROLL_LINES.map(line => <Text key={line}>{line}</Text>)}
      </Card>
      <Row scrollFade overflowXAuto tabIndex={0} role="region" aria-label="Fading row" data-testid="scroll-fade-row" style={{ width: 320 }}>
        {SCROLL_LINES.map(line => <Chip key={line} noShrink>{line}</Chip>)}
      </Row>
      <div dir="rtl">
        <Row scrollFade overflowXAuto tabIndex={0} role="region" aria-label="Fading row, right to left" data-testid="scroll-fade-row-rtl" style={{ width: 320 }}>
          {SCROLL_LINES.map(line => <Chip key={line} noShrink>{line}</Chip>)}
        </Row>
      </div>
      <Menu trigger={<Button data-testid="scroll-fade-menu-trigger">Long menu</Button>}>
        {SCROLL_LINES.map(line => <MenuItem key={line}>{line}</MenuItem>)}
      </Menu>
    </section>
  );
}

/** Table cell alignment, tabular digits, minW0 and divided Row/Col/Stack. */
const LONG_LINE = 'An unbroken line of text that is far wider than its box';

/** The props added for the site's blocks: full-viewport height, balanced text, flex items in a
 *  Row, a truncating Code, a centred Input with sections, a clickable Col and a hidden Radio. */
function BlockLayoutPropsFixtures() {
  return (
    <section data-testid="block-props-section">
      <Col minHDvh data-testid="bp-min-h-dvh"><Text>Short</Text></Col>
      <Col hDvh overflowAuto data-testid="bp-h-dvh"><Text>Tall</Text></Col>
      <Title textBalance style={{ width: 320 }} data-testid="bp-balance">Plan the launch of the reports page with the whole team this week</Title>
      <Text textPretty data-testid="bp-pretty">A paragraph that keeps its last word company.</Text>
      <Row style={{ width: 400 }} data-testid="bp-row">
        <Text noShrink data-testid="bp-text-noshrink">Due 12 Dec</Text>
        <Divider flex1 data-testid="bp-divider-flex1" />
        <Text flex1 data-testid="bp-text-flex1">Grows</Text>
      </Row>
      <Row style={{ width: 200 }} data-testid="bp-code-row">
        <Text noShrink>Key</Text>
        <Code truncate minW0 data-testid="bp-code">fn_key_2f9c7e1a-4b6d-8e3f-a0c5-d7b9e1f3</Code>
      </Row>
      <Row itemsStretch style={{ height: 120 }} data-testid="bp-input-row">
        <Col><Text>Title</Text><Text>Two lines</Text></Col>
        <Input aria-label="Search" startSection={<StarIcon />} alignSelfCenter style={{ width: 200 }} data-testid="bp-input" />
      </Row>
      <Col tag="label" cursorPointer data-testid="bp-col-cursor">
        <Radio name="bp-accent" value="blue" srOnly data-testid="bp-radio" />
        <Text tag="span">Blue</Text>
      </Col>
    </section>
  );
}

function NumbersAndDividersFixtures() {
  return (
    <section data-testid="numbers-dividers-section">
      <Table data-testid="va-table-default">
        <Tbody><Tr><Td>One<br />two</Td><Td data-testid="va-default-cell">x</Td></Tr></Tbody>
      </Table>
      <Table alignMiddle data-testid="va-table-middle">
        <Tbody><Tr><Td>One<br />two<br />three</Td><Td data-testid="va-middle-cell">x</Td></Tr></Tbody>
      </Table>
      <Table alignMiddle>
        <Tbody alignBottom>
          <Tr><Td>One<br />two</Td><Td data-testid="va-section-cell">x</Td></Tr>
          <Tr alignTop><Td>One<br />two</Td><Td data-testid="va-row-cell">x</Td><Td alignBaseline data-testid="va-own-cell">x</Td></Tr>
        </Tbody>
      </Table>
      <Table alignBottom>
        <Tbody><Tr><Td>One<br />two<br />three</Td><Td>
          <Table><Tbody><Tr><Td>One<br />two</Td><Td data-testid="va-nested-cell">x</Td></Tr></Tbody></Table>
        </Td></Tr></Tbody>
      </Table>
      <Table>
        <Tbody><Tr><Td>One<br />two</Td><Td className="align-middle" data-testid="va-class-cell">x</Td></Tr></Tbody>
      </Table>

      <Card tabularNums data-testid="tn-card"><Text data-testid="tn-card-text">1,111.11</Text></Card>
      <Text tabularNums data-testid="tn-text">1,111.11</Text>
      <Text data-testid="tn-plain">1,111.11</Text>
      <Table tabularNums><Tbody><Tr><Td data-testid="tn-table-cell">1,111.11</Td></Tr></Tbody></Table>
      <Card tabularNums><Text proportionalNums data-testid="tn-proportional">1,111.11</Text></Card>

      <Row noGap style={{ width: 160 }} data-testid="mw-row">
        <Col data-testid="mw-plain"><Text whitespaceNowrap>{LONG_LINE}</Text></Col>
      </Row>
      <Row noGap style={{ width: 160 }}>
        <Col minW0 data-testid="mw-zero"><Text truncate data-testid="mw-zero-text">{LONG_LINE}</Text></Col>
      </Row>

      <Col divided data-testid="dv-col">
        <Text data-testid="dv-col-first">First</Text>
        <Text data-testid="dv-col-second">Second</Text>
      </Col>
      <Stack divided data-testid="dv-stack">
        <Text>First</Text>
        <Text data-testid="dv-stack-second">Second</Text>
      </Stack>
      <Row divided data-testid="dv-row">
        <Text data-testid="dv-row-first">First</Text>
        <Text data-testid="dv-row-second">Second</Text>
      </Row>
      <Row divided mobileStack data-testid="dv-row-stack">
        <Text>First</Text>
        <Text data-testid="dv-row-stack-second">Second</Text>
      </Row>
      <Col divided>
        <Card data-testid="dv-card-first">First</Card>
        <Card data-testid="dv-card-second">Second</Card>
      </Col>
      <Card filled secondary>
        <Col divided data-testid="dv-col-on-fill">
          <Text>First</Text>
          <Text data-testid="dv-col-on-fill-second">Second</Text>
        </Col>
      </Card>
    </section>
  );
}

/** Text in narrow boxes and nested message blocks (e2e/narrow-content.spec.ts): the Alert's
 *  message one wrapper deeper, inline Code in a sentence, truncated list items, a long token in
 *  a Row, a Label sentence with inline elements and a wrapped Breadcrumb item */
function NarrowContentFixtures() {
  const longItem = 'A list item far longer than the narrow list it sits in, so it has to be cut short';
  return (
    <section data-testid="narrow-content-section">
      {/* the message block one wrapper deeper: Col > Col (title, description) and Row (buttons) */}
      <Alert danger data-testid="nc-alert-nested">
        <Col>
          <Col noGap>
            <Text fontSemibold data-testid="nc-alert-nested-title">Payment failed</Text>
            <Text data-testid="nc-alert-nested-desc">The card ending in 4242 was declined.</Text>
          </Col>
          <Row>
            <Button danger filled data-testid="nc-alert-nested-button">Update card</Button>
          </Row>
        </Col>
      </Alert>
      {/* the same text one wrapper up, as the reference */}
      <Alert danger data-testid="nc-alert-direct">
        <Col noGap>
          <Text fontSemibold data-testid="nc-alert-direct-title">Payment failed</Text>
          <Text data-testid="nc-alert-direct-desc">The card ending in 4242 was declined.</Text>
        </Col>
      </Alert>
      {/* Row > Col: the message and an action in a Row of their own */}
      <Alert danger data-testid="nc-alert-row">
        <Row>
          <Col noGap>
            <Text fontSemibold data-testid="nc-alert-row-title">Payment failed</Text>
            <Text data-testid="nc-alert-row-desc">The card ending in 4242 was declined.</Text>
          </Col>
          <Button danger filled>Update card</Button>
        </Row>
      </Alert>
      {/* a Card in the message block is not part of it: its Text keeps the Card's look */}
      <Alert danger data-testid="nc-alert-card">
        <Col>
          <Text fontSemibold>Payment failed</Text>
          <Card>
            <Col noGap>
              <Text data-testid="nc-alert-card-first">Card on file</Text>
              <Text data-testid="nc-alert-card-second">Visa ending in 4242</Text>
            </Col>
          </Card>
        </Col>
      </Alert>
      <Card data-testid="nc-card-reference">
        <Col noGap>
          <Text data-testid="nc-card-reference-first">Card on file</Text>
          <Text data-testid="nc-card-reference-second">Visa ending in 4242</Text>
        </Col>
      </Card>

      {/* inline Code in a sentence, in a phone's column */}
      <div style={{ width: 238 }} data-testid="nc-code-box">
        <Text data-testid="nc-code-text">Then import it with <Code data-testid="nc-code">{'import { Button } from "@vaneui/ui"'}</Code> in any component file.</Text>
      </div>
      <div style={{ width: 238 }} data-testid="nc-code-token-box">
        <Text data-testid="nc-code-token-text">The key <Code data-testid="nc-code-token">vk_demo_51HxQmZ2eZvKYlo2CkT7dJqL0aVbN3mR8pW4sX9yU6tI1oE5</Code> is secret.</Text>
      </div>
      <div style={{ width: 238 }}>
        <Text>Then <Code whitespaceNowrap data-testid="nc-code-nowrap">{'import { Button } from "@vaneui/ui"'}</Code></Text>
      </div>
      {/* a props table in a phone's column: the prop names keep their width */}
      <div style={{ width: 300 }} data-testid="nc-code-table-box">
        <Table>
          <Tbody>
            <Tr>
              <Td><Code data-testid="nc-code-cell">desktopHide</Code></Td>
              <Td><Text>Hide below 1280px (80rem); the 1280px boundary itself stays visible on wide screens</Text></Td>
            </Tr>
          </Tbody>
        </Table>
      </div>

      {/* truncated and clamped list items keep their markers */}
      <List style={{ width: 240 }} data-testid="nc-list">
        <ListItem data-testid="nc-list-plain">Plain item</ListItem>
        <ListItem truncate data-testid="nc-list-truncate">{longItem}</ListItem>
        <ListItem lineClamp2 data-testid="nc-list-clamp">{longItem}, and it goes on for a third line in this list</ListItem>
      </List>
      <List listDecimal style={{ width: 240 }}>
        <ListItem truncate data-testid="nc-olist-truncate">{longItem}</ListItem>
        <ListItem truncate icon={<StarIcon />} data-testid="nc-list-icon-truncate">{longItem}</ListItem>
      </List>

      {/* a long token next to a label in a Row: the token wraps, the label keeps its words */}
      <Row paddingY justifyBetween style={{ width: 220 }} data-testid="nc-token-row">
        <Text data-testid="nc-token-label">Billing email</Text>
        <Text secondary data-testid="nc-token-value">billing@northwind.example</Text>
      </Row>
      {/* a short label beside a full-width control keeps its word whole */}
      <Row style={{ width: 220 }} data-testid="nc-label-row">
        <Text data-testid="nc-label-row-text">Workspace</Text>
        <Input aria-label="Workspace" wFull />
      </Row>

      {/* a Label sentence with inline Code is one flex item next to the control */}
      <div style={{ width: 280 }}>
        <Label lg row itemsCenter data-testid="nc-label">
          <Checkbox xs data-testid="nc-label-checkbox" />Explicit <Code>xs</Code> checkbox overrides the <Code>lg</Code> label
        </Label>
      </div>

      {/* a wrapped Breadcrumb item: the separator stays on its first line */}
      <div style={{ width: 200 }}>
        <Breadcrumb data-testid="nc-breadcrumb">
          <BreadcrumbItem href="#docs">Docs</BreadcrumbItem>
          <BreadcrumbItem data-testid="nc-breadcrumb-long">Configuring field sections for prefixes and units</BreadcrumbItem>
        </Breadcrumb>
      </div>
    </section>
  );
}

/** The name of a top-level fixture section: the `data-testid` of an inline `<section>`, or the
 *  name of a fixture component (`FormStateFixtures`). Specs list the names they need in
 *  `test.use({ sections: [...] })` (see e2e/base.ts). */
function sectionName(child: React.ReactNode): string | undefined {
  if (!React.isValidElement(child)) return undefined;
  if (typeof child.type === 'string') return (child.props as { 'data-testid'?: string })['data-testid'];
  const type = child.type as { displayName?: string; name?: string };
  return type.displayName ?? type.name;
}

/** The page column. With `only`, it renders just the named sections: every test pays for the
 *  React render, style and layout of what is on the page, and the whole harness costs about 3s
 *  per test where one section costs a few hundred milliseconds. An unknown name throws, so a
 *  typo in a spec fails at once instead of timing out on a missing element.
 *
 *  An empty spacer one viewport tall goes before, between and after the selected sections. On
 *  the whole harness every section has page above and below it and sits far from the others, so
 *  a test can scroll it to any height in the viewport, a page-scroll check (`window.scrollY` kept
 *  after a Modal closes) has something to scroll, and an element of one section is off screen
 *  while another is in view; the spacers keep all three true on a short page. */
function FixtureColumn({ only, children }: { only?: ReadonlySet<string>; children: React.ReactNode }) {
  const style = { padding: 16, display: 'flex', flexDirection: 'column', gap: 32 } as const;
  if (!only) return <div style={style}>{children}</div>;
  const all = React.Children.toArray(children);
  const names = new Set(all.map(sectionName));
  const unknown = [...only].filter(name => !names.has(name));
  if (unknown.length) throw new Error(`Unknown fixture section: ${unknown.join(', ')}`);
  const spacer = (key: string) => <div key={key} aria-hidden="true" style={{ height: '100vh', flexShrink: 0 }} />;
  const content: React.ReactNode[] = [spacer('spacer-0')];
  all.filter(child => only.has(sectionName(child) ?? '')).forEach((child, i) => content.push(child, spacer(`spacer-${i + 1}`)));
  return <div style={style}>{content}</div>;
}

export function TestHarness({ only }: { only?: ReadonlySet<string> }) {
  return (
    <ThemeProvider>
      <FixtureColumn only={only}>

        {/* ── No-global-reset guard: BARE elements outside any VaneUI
            component must keep their user-agent styles — the shipped CSS
            must never reset the consumer's page ── */}
        <section data-testid="no-global-reset">
          <h1 data-testid="bare-h1">Bare heading</h1>
          <button data-testid="bare-button">Bare button</button>
          <ul data-testid="bare-ul"><li>item</li></ul>
        </section>

        {/* ── Appearance inheritance: Card → Text/Title ── */}

        <section data-testid="inherit-primary-outline">
          <Card primary>
            <Text data-testid="inherit-primary-outline-text">Primary outline text</Text>
            <Title data-testid="inherit-primary-outline-title">Primary outline title</Title>
          </Card>
        </section>

        <section data-testid="inherit-danger-filled">
          <Card danger filled>
            <Text data-testid="inherit-danger-filled-text">Danger filled text</Text>
            <Title data-testid="inherit-danger-filled-title">Danger filled title</Title>
          </Card>
        </section>

        <section data-testid="inherit-info-outline">
          <Card info>
            <Text data-testid="inherit-info-outline-text">Info outline text</Text>
            <Title data-testid="inherit-info-outline-title">Info outline title</Title>
          </Card>
        </section>

        <section data-testid="inherit-success-filled">
          <Card success filled>
            <Text data-testid="inherit-success-filled-text">Success filled text</Text>
            <Title data-testid="inherit-success-filled-title">Success filled title</Title>
          </Card>
        </section>

        {/* ── Nested appearance override ── */}

        <section data-testid="nested-override">
          <Card primary>
            <Badge danger data-testid="nested-override-badge">Danger badge</Badge>
            <Text data-testid="nested-override-text">Primary text</Text>
          </Card>
        </section>

        {/* ── Size variants: Button font-size ── */}

        <section data-testid="size-variants-button">
          <Button xs data-testid="button-xs">XS</Button>
          <Button sm data-testid="button-sm">SM</Button>
          <Button md data-testid="button-md">MD</Button>
          <Button lg data-testid="button-lg">LG</Button>
          <Button xl data-testid="button-xl">XL</Button>
        </section>

        {/* ── Size variants: Text font-size ── */}

        <section data-testid="size-variants-text">
          <Text xs data-testid="text-xs">XS text</Text>
          <Text sm data-testid="text-sm">SM text</Text>
          <Text data-testid="text-md">MD text</Text>
          <Text lg data-testid="text-lg">LG text</Text>
          <Text xl data-testid="text-xl">XL text</Text>
        </section>

        {/* ── Button SVG sizing across size variants ── */}

        <section data-testid="icon-sizing">
          <Button xs aria-label="star xs" data-testid="icon-bare-xs"><StarIcon /></Button>
          <Button md aria-label="star md" data-testid="icon-bare-md"><StarIcon /></Button>
          <Button xl aria-label="star xl" data-testid="icon-bare-xl"><StarIcon /></Button>
        </section>

        {/* ── IconButton: square footprint + height across sizes (parity with Button) ── */}

        <section data-testid="icon-button-section">
          <IconButton xs aria-label="icon-button xs" data-testid="icon-button-xs"><StarIcon /></IconButton>
          <IconButton sm aria-label="icon-button sm" data-testid="icon-button-sm"><StarIcon /></IconButton>
          <IconButton md aria-label="icon-button md" data-testid="icon-button-md"><StarIcon /></IconButton>
          <IconButton lg aria-label="icon-button lg" data-testid="icon-button-lg"><StarIcon /></IconButton>
          <IconButton xl aria-label="icon-button xl" data-testid="icon-button-xl"><StarIcon /></IconButton>
        </section>

        {/* ── IconButton inside a flex-column align-items:stretch parent (the demo
             harness shape). wFit must keep the width definite so the button stays
             square instead of stretching to the container width. ── */}

        <section
          data-testid="icon-button-stretch-section"
          style={{ display: 'flex', flexDirection: 'column', alignItems: 'stretch', width: '320px' }}
        >
          <IconButton xs aria-label="icon-button stretch xs" data-testid="icon-button-stretch-xs"><StarIcon /></IconButton>
          <IconButton sm aria-label="icon-button stretch sm" data-testid="icon-button-stretch-sm"><StarIcon /></IconButton>
          <IconButton md aria-label="icon-button stretch md" data-testid="icon-button-stretch-md"><StarIcon /></IconButton>
          <IconButton lg aria-label="icon-button stretch lg" data-testid="icon-button-stretch-lg"><StarIcon /></IconButton>
          <IconButton xl aria-label="icon-button stretch xl" data-testid="icon-button-stretch-xl"><StarIcon /></IconButton>
        </section>

        {/* ── Icon sizing: Badge and Chip ── */}

        <section data-testid="icon-sizing-badge-chip">
          <Badge xs data-testid="badge-icon-xs"><StarIcon /> Badge</Badge>
          <Badge sm data-testid="badge-icon-sm"><StarIcon /> Badge</Badge>
          <Badge md data-testid="badge-icon-md"><StarIcon /> Badge</Badge>
          <Badge lg data-testid="badge-icon-lg"><StarIcon /> Badge</Badge>
          <Badge xl data-testid="badge-icon-xl"><StarIcon /> Badge</Badge>

          <Chip xs data-testid="chip-icon-xs"><StarIcon /> Chip</Chip>
          <Chip sm data-testid="chip-icon-sm"><StarIcon /> Chip</Chip>
          <Chip md data-testid="chip-icon-md"><StarIcon /> Chip</Chip>
          <Chip lg data-testid="chip-icon-lg"><StarIcon /> Chip</Chip>
          <Chip xl data-testid="chip-icon-xl"><StarIcon /> Chip</Chip>
          {/* A clickable Chip is a span with button semantics. The focus sweep draws one only on
              demand, so this one is what the page-wide axe scan reads. */}
          <Chip onClick={() => {}} data-testid="chip-clickable">Filter</Chip>

          {/* Button icons at same sizes for cross-component comparison */}
          <Button xs data-testid="button-icon-xs"><StarIcon /> Button</Button>
          <Button sm data-testid="button-icon-sm"><StarIcon /> Button</Button>
          <Button md data-testid="button-icon-md"><StarIcon /> Button</Button>
          <Button lg data-testid="button-icon-lg"><StarIcon /> Button</Button>
          <Button xl data-testid="button-icon-xl"><StarIcon /> Button</Button>

          {/* Text-only counterparts at the same sizes — used by computed-styles.spec to
              assert padding stays the same whether or not a direct-child SVG is present. */}
          <Button xs data-testid="button-text-xs">Button</Button>
          <Button sm data-testid="button-text-sm">Button</Button>
          <Button md data-testid="button-text-md">Button</Button>
          <Button lg data-testid="button-text-lg">Button</Button>
          <Button xl data-testid="button-text-xl">Button</Button>
        </section>

        {/* ── Typography inherit vs explicit ── */}

        <section data-testid="explicit-override">
          <Card danger>
            <Text data-testid="explicit-override-inherit">Inherits danger</Text>
            <Text primary data-testid="explicit-override-primary">Explicit primary</Text>
          </Card>
        </section>

        {/* ── Blockquote ── */}

        <section data-testid="blockquote-section">
          <Blockquote data-testid="blockquote-default">Default blockquote text</Blockquote>
          <Card info>
            <Blockquote data-testid="blockquote-inherit-info">Inherits info from Card</Blockquote>
            <Text data-testid="blockquote-inherit-info-text">Info text for comparison</Text>
          </Card>
          <Blockquote info data-testid="blockquote-info">Explicit info blockquote</Blockquote>
          <Blockquote xs data-testid="blockquote-xs">XS blockquote</Blockquote>
          <Blockquote sm data-testid="blockquote-sm">SM blockquote</Blockquote>
          <Blockquote data-testid="blockquote-md">MD blockquote</Blockquote>
          <Blockquote lg data-testid="blockquote-lg">LG blockquote</Blockquote>
          <Blockquote xl data-testid="blockquote-xl">XL blockquote</Blockquote>
          {/* cite source line — themed <cite>, muted via tertiary token (not opacity) */}
          <Blockquote cite="Ada Lovelace" data-testid="blockquote-cited">Quoted text</Blockquote>
        </section>

        {/* ── Kbd ── */}

        <section data-testid="kbd-section">
          <Kbd data-testid="kbd-default">Ctrl</Kbd>
          <Kbd xs data-testid="kbd-xs">Ctrl</Kbd>
          <Kbd sm data-testid="kbd-sm">Ctrl</Kbd>
          <Kbd data-testid="kbd-md">Ctrl</Kbd>
          <Kbd lg data-testid="kbd-lg">Ctrl</Kbd>
          <Kbd xl data-testid="kbd-xl">Ctrl</Kbd>
          <Kbd border data-testid="kbd-border">Ctrl</Kbd>
        </section>

        {/* ── Mark ── */}

        {/* Img: an appearance only reaches the border once a variant resolves it,
           and Img shipped 1.1.0 with no variant default, so every appearance
           painted the same neutral border. */}
        <section data-testid="img-section">
          <Img border data-testid="img-default" alt="" />
          <Img border success data-testid="img-success" alt="" />
          <Img border danger data-testid="img-danger" alt="" />
          <Img filled secondary data-testid="img-filled" alt="" />
        </section>

        <section data-testid="mark-section">
          <Mark data-testid="mark-default">Default highlight</Mark>
          <Mark danger data-testid="mark-danger">Danger highlight</Mark>
          <Mark xs data-testid="mark-xs">XS mark</Mark>
          <Mark sm data-testid="mark-sm">SM mark</Mark>
          <Mark data-testid="mark-md">MD mark</Mark>
          <Mark lg data-testid="mark-lg">LG mark</Mark>
          <Mark xl data-testid="mark-xl">XL mark</Mark>
          {/* `rounded` and `pill` on a Mark: rounded took the radius of a control and drew a pill */}
          {(['xs', 'sm', 'md', 'lg', 'xl'] as const).map(size => (
            <Mark key={size} {...{ [size]: true }} rounded data-testid={`mark-rounded-${size}`}>Rounded {size}</Mark>
          ))}
          <Mark pill data-testid="mark-pill">Pill mark</Mark>
          <Card>
            <Text>In a card <Mark rounded data-testid="mark-rounded-in-card">rounded mark</Mark></Text>
          </Card>
        </section>

        {/* ── Inline baseline alignment (Code / Kbd / Mark in running text) ──
           Each row inlines the component inside a Text and carries two zero-size
           baseline struts: one in the parent line, one inside the component. The
           spec compares their top edges — a baseline-aligned inline element must
           share the surrounding text's baseline (regression guard: `align-middle`
           on the padded box used to sink the text below the line). */}

        <section data-testid="inline-align-section">
          {(() => {
            const strut: React.CSSProperties = { display: 'inline-block', width: 0, height: 0, verticalAlign: 'baseline' };
            return (
              <>
                <Text data-testid="align-code-line">
                  press <span style={strut} data-testid="align-code-parentbl" />
                  <Code data-testid="align-code"><span style={strut} data-testid="align-code-innerbl" />const x = 1</Code> now
                </Text>
                <Text data-testid="align-kbd-line">
                  press <span style={strut} data-testid="align-kbd-parentbl" />
                  <Kbd data-testid="align-kbd"><span style={strut} data-testid="align-kbd-innerbl" />Ctrl</Kbd> now
                </Text>
                <Text data-testid="align-mark-line">
                  the <span style={strut} data-testid="align-mark-parentbl" />
                  <Mark data-testid="align-mark"><span style={strut} data-testid="align-mark-innerbl" />important</Mark> word
                </Text>
              </>
            );
          })()}
        </section>

        {/* ── Card gap vs padding ratio ── */}

        <section data-testid="card-gap-padding">
          <Card xs data-testid="card-gap-xs">
            <Text>Item 1</Text>
            <Text>Item 2</Text>
          </Card>
          <Card sm data-testid="card-gap-sm">
            <Text>Item 1</Text>
            <Text>Item 2</Text>
          </Card>
          <Card data-testid="card-gap-md">
            <Text>Item 1</Text>
            <Text>Item 2</Text>
          </Card>
          <Card lg data-testid="card-gap-lg">
            <Text>Item 1</Text>
            <Text>Item 2</Text>
          </Card>
          <Card xl data-testid="card-gap-xl">
            <Text>Item 1</Text>
            <Text>Item 2</Text>
          </Card>
        </section>

        {/* ── Layout primitive (Stack) spacing curve: gap == padding, md→xl doubles ── */}

        <section data-testid="stack-spacing-curve">
          <Stack xs data-testid="stack-spacing-xs"><Text>A</Text><Text>B</Text></Stack>
          <Stack sm data-testid="stack-spacing-sm"><Text>A</Text><Text>B</Text></Stack>
          <Stack data-testid="stack-spacing-md"><Text>A</Text><Text>B</Text></Stack>
          <Stack lg data-testid="stack-spacing-lg"><Text>A</Text><Text>B</Text></Stack>
          <Stack xl data-testid="stack-spacing-xl"><Text>A</Text><Text>B</Text></Stack>
        </section>

        {/* ── Section spacing curve (desktop track at wide viewport): md→xl doubles ── */}

        <section data-testid="section-spacing-curve">
          <Section xs data-testid="section-spacing-xs"><Text>A</Text><Text>B</Text></Section>
          <Section sm data-testid="section-spacing-sm"><Text>A</Text><Text>B</Text></Section>
          <Section data-testid="section-spacing-md"><Text>A</Text><Text>B</Text></Section>
          <Section lg data-testid="section-spacing-lg"><Text>A</Text><Text>B</Text></Section>
          <Section xl data-testid="section-spacing-xl"><Text>A</Text><Text>B</Text></Section>
        </section>

        {/* ── Icon-to-label gap: role-aware curve (controls looser, pills tighter) ── */}

        <section data-testid="icon-gap-curve">
          {/* Control tier (NavLink representative): gap 6/8/10/12/14px */}
          <NavLink xs data-testid="navlink-gap-xs"><StarIcon />XS</NavLink>
          <NavLink sm data-testid="navlink-gap-sm"><StarIcon />SM</NavLink>
          <NavLink md data-testid="navlink-gap-md"><StarIcon />MD</NavLink>
          <NavLink lg data-testid="navlink-gap-lg"><StarIcon />LG</NavLink>
          <NavLink xl data-testid="navlink-gap-xl"><StarIcon />XL</NavLink>
          {/* Pill tier (Badge representative): gap 2/3/4/5/6px */}
          <Badge xs data-testid="badge-gap-xs"><StarIcon />XS</Badge>
          <Badge sm data-testid="badge-gap-sm"><StarIcon />SM</Badge>
          <Badge md data-testid="badge-gap-md"><StarIcon />MD</Badge>
          <Badge lg data-testid="badge-gap-lg"><StarIcon />LG</Badge>
          <Badge xl data-testid="badge-gap-xl"><StarIcon />XL</Badge>
          {/* Default-size spot checks that each component is wired into its tier.
              MenuItem (role="menuitem") needs a role="menu" parent to satisfy ARIA. */}
          <Button data-testid="button-gap-default"><StarIcon />Button</Button>
          <div role="menu" aria-label="gap spot check">
            <MenuItem data-testid="menuitem-gap-default"><StarIcon />Item</MenuItem>
          </div>
          <Chip data-testid="chip-gap-default"><StarIcon />Chip</Chip>
        </section>

        {/* ── MenuLabel vertical padding: strictly-increasing ramp (3/3.5/4/5/6px) ── */}

        <section data-testid="menulabel-pad-section">
          <MenuLabel xs data-testid="menulabel-pad-xs">XS</MenuLabel>
          <MenuLabel sm data-testid="menulabel-pad-sm">SM</MenuLabel>
          <MenuLabel md data-testid="menulabel-pad-md">MD</MenuLabel>
          <MenuLabel lg data-testid="menulabel-pad-lg">LG</MenuLabel>
          <MenuLabel xl data-testid="menulabel-pad-xl">XL</MenuLabel>
        </section>

        {/* ── Border-color inheritance: Divider inside appearance parent ── */}

        <section data-testid="border-color-inherit">
          {/* Standalone Divider — should use default primary border color */}
          <Divider data-testid="divider-standalone" />

          {/* Divider inside Card danger filled — should inherit danger border color */}
          <Card danger filled>
            <Text data-testid="border-inherit-danger-text">Danger card text</Text>
            <Divider data-testid="divider-inherit-danger" />
          </Card>

          {/* Divider inside Card info outline — should inherit info border color */}
          <Card info>
            <Text data-testid="border-inherit-info-text">Info card text</Text>
            <Divider data-testid="divider-inherit-info" />
          </Card>

          {/* Divider inside Card success filled — should inherit success border color */}
          <Card success filled>
            <Divider data-testid="divider-inherit-success" />
          </Card>
        </section>

        {/* ── Link external ── */}

        <section data-testid="link-section">
          <Link href="https://example.com" external data-testid="link-external">External link</Link>
          <Link href="https://example.com" data-testid="link-normal">Normal link</Link>
          {/* Default Link color — uses cascading --link-text */}
          <Link href="#" data-testid="link-appearance-default">Default link</Link>
          {/* Explicit appearances — each must produce a distinct computed color */}
          <Link href="#" primary data-testid="link-appearance-primary">primary</Link>
          <Link href="#" accent data-testid="link-appearance-accent">accent</Link>
          <Link href="#" secondary data-testid="link-appearance-secondary">secondary</Link>
          <Link href="#" tertiary data-testid="link-appearance-tertiary">tertiary</Link>
          <Link href="#" success data-testid="link-appearance-success">success</Link>
          <Link href="#" danger data-testid="link-appearance-danger">danger</Link>
          <Link href="#" warning data-testid="link-appearance-warning">warning</Link>
          <Link href="#" info data-testid="link-appearance-info">info</Link>
          {/* Cascade test: default Link inside a filled Card should pick up
              --link-text from the Card's [data-variant="filled"] rule, which
              binds it to --color-text-filled-link instead of --color-text-link.
              The two should render visibly different colors. */}
          <Card filled primary>
            <Link href="#" data-testid="link-cascade-in-filled-card">cascade link</Link>
          </Card>
        </section>

        {/* ── Z-Index stacking ── */}

        <ZIndexFixtures />

        {/* ── Popup arrow / data-placement flip (B1/B4) ── */}

        <ArrowFlipFixtures />
        <SelectPlacementFixtures />
        <SelectInModalFixtures />

        {/* ── Grid column counts (B10) ── */}

        <GridFixtures />

        {/* ── Nested submenu (B2) ── */}

        <SubmenuFixtures />
        <MenuEdgeFixtures />

        {/* ── PopupTrigger focus group (R9) ── */}

        <PopupTriggerFixtures />

        {/* ── Trigger ARIA: what Menu, PopupTrigger and Tooltip add to each kind of trigger ── */}
        <TriggerAriaFixtures />

        {/* ── Popup positioning + Modal behavior regressions (2026-08-10 fixes) ── */}
        <PopupPositioningFixtures />
        <ModalBehaviorFixtures />

        {/* ── Overlay behavior: lifecycle, anchors, dismissal, focus return, menu scroll, naming, inert ── */}
        <OverlayBehaviorFixtures />
        <OverlayFocusFixtures />

        {/* ── NavLink icon sizing ── */}

        <section data-testid="navlink-icon-section">
          <NavLink xs data-testid="navlink-icon-xs"><StarIcon /> XS NavLink</NavLink>
          <NavLink sm data-testid="navlink-icon-sm"><StarIcon /> SM NavLink</NavLink>
          <NavLink md data-testid="navlink-icon-md"><StarIcon /> MD NavLink</NavLink>
          <NavLink lg data-testid="navlink-icon-lg"><StarIcon /> LG NavLink</NavLink>
          <NavLink xl data-testid="navlink-icon-xl"><StarIcon /> XL NavLink</NavLink>
        </section>

        {/* ── MenuLabel icon sizing ── */}

        <section data-testid="menulabel-icon-section">
          <MenuLabel md data-testid="menulabel-icon-md"><StarIcon /> Label</MenuLabel>
        </section>

        {/* ── NavLink/MenuItem idle background — should be transparent ── */}

        <section data-testid="idle-bg-section">
          <NavLink danger data-testid="navlink-idle-danger">Danger NavLink (idle)</NavLink>
          <NavLink danger filled data-testid="navlink-idle-danger-filled">Danger Filled NavLink (idle)</NavLink>
          <NavLink danger active data-testid="navlink-active-danger">Danger NavLink (active)</NavLink>
          <NavLink danger filled active data-testid="navlink-active-danger-filled">Danger Filled NavLink (active)</NavLink>
          <NavLink href="#current-nav" active data-testid="navlink-active-primary">Primary NavLink (active)</NavLink>
          {/* a phone navigation menu marks its current page with aria-current, as a NavLink does with active */}
          <Col role="menu" noGap>
            <MenuItem href="#current-menu" aria-current="page" data-testid="menu-item-current">Current page</MenuItem>
            <MenuItem href="#not-current-menu" aria-current="false" data-testid="menu-item-not-current">Not current</MenuItem>
            <MenuItem href="#other-menu" data-testid="menu-item-other">Other page</MenuItem>
          </Col>
        </section>

        {/* ── Parts that paint no surface, on a fill: a Breadcrumb trail, a Table's header
            cells and an outline NavLink take the fill's text color. A Breadcrumb's own variant
            does not turn its text into fill text. ── */}
        <section data-testid="fill-parts">
          <Card filled data-testid="fill-parts-primary">
            <Breadcrumb><BreadcrumbItem href="#fp" data-testid="fill-parts-primary-crumb">Home</BreadcrumbItem><BreadcrumbItem data-testid="fill-parts-primary-current">Here</BreadcrumbItem></Breadcrumb>
            <Table><Thead><Tr><Th data-testid="fill-parts-primary-th">Head</Th></Tr></Thead><Tbody><Tr><Td>Cell</Td></Tr></Tbody></Table>
            <NavLink href="#fp-nav" data-testid="fill-parts-primary-nav">Nav</NavLink>
            <NavLink href="#fp-nav-active" active data-testid="fill-parts-primary-nav-active">Active</NavLink>
          </Card>
          <Card success filled data-testid="fill-parts-success">
            <Breadcrumb><BreadcrumbItem href="#fs" data-testid="fill-parts-success-crumb">Home</BreadcrumbItem><BreadcrumbItem data-testid="fill-parts-success-current">Here</BreadcrumbItem></Breadcrumb>
            <Table><Thead><Tr><Th data-testid="fill-parts-success-th">Head</Th></Tr></Thead><Tbody><Tr><Td>Cell</Td></Tr></Tbody></Table>
            <NavLink href="#fs-nav" data-testid="fill-parts-success-nav">Nav</NavLink>
            <NavLink href="#fs-nav-active" active data-testid="fill-parts-success-nav-active">Active</NavLink>
          </Card>
          <Breadcrumb data-testid="bc-own-outline"><BreadcrumbItem href="#oo" data-testid="bc-own-outline-link">Home</BreadcrumbItem><BreadcrumbItem data-testid="bc-own-outline-current">Here</BreadcrumbItem></Breadcrumb>
          <Breadcrumb filled data-testid="bc-own-filled"><BreadcrumbItem href="#of" data-testid="bc-own-filled-link">Home</BreadcrumbItem><BreadcrumbItem data-testid="bc-own-filled-current">Here</BreadcrumbItem></Breadcrumb>
          <Breadcrumb ghost data-testid="bc-own-ghost"><BreadcrumbItem href="#og" data-testid="bc-own-ghost-link">Home</BreadcrumbItem><BreadcrumbItem>Here</BreadcrumbItem></Breadcrumb>
        </section>

        {/* ── Variant inheritance: filled layout → outline children ── */}

        <section data-testid="variant-inherit">
          {/* Standalone Button — stays outline (control) */}
          <Button data-testid="vi-standalone-button">Standalone</Button>

          {/* Filled Card → Button inherits filled */}
          <Card filled data-testid="vi-filled-card">
            <Button data-testid="vi-button-in-filled">Button</Button>
            <Code data-testid="vi-code-in-filled">code</Code>
            <Badge data-testid="vi-badge-in-filled">Badge</Badge>
          </Card>

          {/* Filled danger Card → Button (default primary) gets filled-primary colors */}
          <Card filled danger data-testid="vi-filled-danger-card">
            <Button data-testid="vi-button-in-danger">Button</Button>
            <Button success data-testid="vi-button-success-in-danger">Success</Button>
          </Card>

          {/* Row transparency: filled Card → Row → Button */}
          <Card filled data-testid="vi-row-transparency">
            <Row>
              <Button data-testid="vi-button-through-row">Through Row</Button>
            </Row>
          </Card>

          {/* Divider inside filled Card */}
          <Card filled data-testid="vi-divider-in-filled">
            <Divider data-testid="vi-divider-filled" />
          </Card>

          {/* Nested Cards: filled Card → outline Card → Button */}
          <Card filled data-testid="vi-nested-outer">
            <Card data-testid="vi-nested-inner">
              <Button data-testid="vi-button-nested">Nested</Button>
            </Card>
          </Card>

          {/* Explicit filled on child — should still work normally */}
          <Card filled>
            <Button filled data-testid="vi-button-explicit-filled">Explicit filled</Button>
          </Card>

          {/* Stack/Col transparency: filled Card → Stack/Col → Button */}
          <Card filled data-testid="vi-stack-transparency">
            <Stack>
              <Button data-testid="vi-button-through-stack">Through Stack</Button>
            </Stack>
          </Card>
          <Card filled data-testid="vi-col-transparency">
            <Col>
              <Button data-testid="vi-button-through-col">Through Col</Button>
            </Col>
          </Card>

          {/* Identity components inside filled Card — should keep own colors */}
          <Card filled data-testid="vi-identity-card">
            <Mark data-testid="vi-mark-in-filled">Highlighted</Mark>
            <Chip data-testid="vi-chip-in-filled">Tag</Chip>
            <Link href="#" data-testid="vi-link-in-filled">Link</Link>
          </Card>

          {/* Nested layout inheritance: filled Card → explicit Stack → Text inherits */}
          <Card filled primary data-testid="vi-nested-stack-card">
            <Stack outline primary data-testid="vi-nested-stack-outline">
              <Text data-testid="vi-text-inherits-stack">Inherits from Stack</Text>
            </Stack>
            <Stack filled danger data-testid="vi-nested-stack-danger">
              <Text data-testid="vi-text-inherits-danger-stack">Inherits from danger Stack</Text>
            </Stack>
          </Card>

          {/* Filled text contrast: text on filled backgrounds for each appearance */}
          <Card filled primary data-testid="vi-contrast-primary">
            <Text data-testid="vi-contrast-text-primary">Primary filled</Text>
          </Card>
          <Card filled secondary data-testid="vi-contrast-secondary">
            <Text data-testid="vi-contrast-text-secondary">Secondary filled</Text>
          </Card>
          <Card filled success data-testid="vi-contrast-success">
            <Text data-testid="vi-contrast-text-success">Success filled</Text>
          </Card>
          <Card filled danger data-testid="vi-contrast-danger">
            <Text data-testid="vi-contrast-text-danger">Danger filled</Text>
          </Card>
          <Card filled warning data-testid="vi-contrast-warning">
            <Text data-testid="vi-contrast-text-warning">Warning filled</Text>
          </Card>
          <Card filled info data-testid="vi-contrast-info">
            <Text data-testid="vi-contrast-text-info">Info filled</Text>
          </Card>
          <Card filled accent data-testid="vi-contrast-accent">
            <Text data-testid="vi-contrast-text-accent">Accent filled</Text>
          </Card>
          <Card filled tertiary data-testid="vi-contrast-tertiary">
            <Text data-testid="vi-contrast-text-tertiary">Tertiary filled</Text>
          </Card>
        </section>

        {/* ── Ghost variant: computed styles ── */}

        <section data-testid="ghost-variant">
          {/* Ghost buttons for appearance comparison */}
          <Button ghost data-testid="ghost-primary">Primary Ghost</Button>
          <Button ghost danger data-testid="ghost-danger">Danger Ghost</Button>
          <Button ghost success data-testid="ghost-success">Success Ghost</Button>
          <Button ghost info data-testid="ghost-info">Info Ghost</Button>

          {/* Outline control for color comparison */}
          <Button data-testid="outline-primary-control">Outline Primary</Button>
          <Button danger data-testid="outline-danger-control">Outline Danger</Button>

          {/* Ghost badge */}
          <Badge ghost data-testid="ghost-badge">Ghost Badge</Badge>

          {/* Ghost Card with Text inside — Text inherits from ghost */}
          <Card ghost primary data-testid="ghost-card">
            <Text data-testid="ghost-card-text">Text inside ghost card</Text>
          </Card>

          {/* Ghost inside filled parent — ghost uses its own rule */}
          <Card filled danger data-testid="ghost-in-filled-parent">
            <Button ghost data-testid="ghost-button-in-filled">Ghost in Filled</Button>
          </Card>
        </section>

        {/* ── Menu (after z-index fixtures to avoid affecting stacking counts) ── */}

        <section data-testid="menu-section">
          {/* Size variants - always-open menus for measuring computed styles */}
          <Menu
            defaultOpen
            trigger={<Button data-testid="menu-trigger-default">Menu</Button>}
            noAnimation
            portal={false}
            closeOnClickOutside={false}
            closeOnEscape={false}
            // axe: this menu is artificially long for size measurements; the
            // default max-height would make it a scrollable region whose
            // roving-tabindex items (tabIndex=-1) trip
            // scrollable-region-focusable
            className="max-h-none"
          >
            <MenuItem xs data-testid="menu-item-xs">XS item</MenuItem>
            <MenuItem sm data-testid="menu-item-sm">SM item</MenuItem>
            <MenuItem md data-testid="menu-item-md">MD item</MenuItem>
            <MenuItem lg data-testid="menu-item-lg">LG item</MenuItem>
            <MenuItem xl data-testid="menu-item-xl">XL item</MenuItem>
            <Divider />
            <MenuItem primary data-testid="menu-item-primary">Primary</MenuItem>
            <MenuItem danger data-testid="menu-item-danger">Danger</MenuItem>
            <MenuItem success data-testid="menu-item-success">Success</MenuItem>
            <MenuItem disabled data-testid="menu-item-disabled">Disabled</MenuItem>
            <Divider />
            <MenuItem xs data-testid="menu-item-icon-xs"><StarIcon /> XS Icon</MenuItem>
            <MenuItem sm data-testid="menu-item-icon-sm"><StarIcon /> SM Icon</MenuItem>
            <MenuItem md data-testid="menu-item-icon-md"><StarIcon /> MD Icon</MenuItem>
            <MenuItem lg data-testid="menu-item-icon-lg"><StarIcon /> LG Icon</MenuItem>
            <MenuItem xl data-testid="menu-item-icon-xl"><StarIcon /> XL Icon</MenuItem>
          </Menu>

          {/* Menu size variants — always-open for measuring popup frame +
              MenuItem inherited padding at each size. Each contains a single
              item with no explicit size so it inherits the Menu's size via
              the ThemeProvider propagation in Menu.tsx. */}
          <Menu
            xs
            defaultOpen
            noAnimation
            portal={false}
            closeOnClickOutside={false}
            closeOnEscape={false}
            trigger={<Button data-testid="menu-trigger-size-xs">T</Button>}
            data-testid="menu-frame-xs"
          >
            <MenuItem data-testid="menu-inherit-xs">Item</MenuItem>
          </Menu>
          <Menu
            sm
            defaultOpen
            noAnimation
            portal={false}
            closeOnClickOutside={false}
            closeOnEscape={false}
            trigger={<Button data-testid="menu-trigger-size-sm">T</Button>}
            data-testid="menu-frame-sm"
          >
            <MenuItem data-testid="menu-inherit-sm">Item</MenuItem>
          </Menu>
          <Menu
            md
            defaultOpen
            noAnimation
            portal={false}
            closeOnClickOutside={false}
            closeOnEscape={false}
            trigger={<Button data-testid="menu-trigger-size-md">T</Button>}
            data-testid="menu-frame-md"
          >
            <MenuItem data-testid="menu-inherit-md">Item</MenuItem>
          </Menu>
          <Menu
            lg
            defaultOpen
            noAnimation
            portal={false}
            closeOnClickOutside={false}
            closeOnEscape={false}
            trigger={<Button data-testid="menu-trigger-size-lg">T</Button>}
            data-testid="menu-frame-lg"
          >
            <MenuItem data-testid="menu-inherit-lg">Item</MenuItem>
          </Menu>
          <Menu
            xl
            defaultOpen
            noAnimation
            portal={false}
            closeOnClickOutside={false}
            closeOnEscape={false}
            trigger={<Button data-testid="menu-trigger-size-xl">T</Button>}
            data-testid="menu-frame-xl"
          >
            <MenuItem data-testid="menu-inherit-xl">Item</MenuItem>
          </Menu>
        </section>

        {/* ── Checkbox: border visibility and variant behavior ── */}

        <section data-testid="checkbox-section">
          {/* Default unchecked checkboxes (filled variant) — must show visible border */}
          <Checkbox aria-label="checkbox default" data-testid="checkbox-default" />
          {/* xs — smallest size; its box must clear the 14px floor (was 12px) */}
          <Checkbox xs aria-label="checkbox xs" data-testid="checkbox-xs" />
          <Checkbox primary aria-label="checkbox primary" data-testid="checkbox-primary" />
          <Checkbox success aria-label="checkbox success" data-testid="checkbox-success" />
          <Checkbox danger aria-label="checkbox danger" data-testid="checkbox-danger" />

          {/* Explicit outline variant */}
          <Checkbox outline aria-label="checkbox outline" data-testid="checkbox-outline" />
          <Checkbox outline success aria-label="checkbox outline-success" data-testid="checkbox-outline-success" />

          {/* Checked checkboxes — filled should fill with color */}
          <Checkbox defaultChecked aria-label="checkbox checked-filled" data-testid="checkbox-checked-filled" />
          <Checkbox outline defaultChecked aria-label="checkbox checked-outline" data-testid="checkbox-checked-outline" />

          {/* Indeterminate checkbox — must fill like checked so its (white) dash is visible */}
          <Checkbox indeterminate aria-label="checkbox indeterminate" data-testid="checkbox-indeterminate" />

          {/* Checkbox on dark background — must be visible */}
          <Card filled primary data-testid="checkbox-dark-bg">
            <Label>
              <Checkbox aria-label="checkbox on-dark" data-testid="checkbox-on-dark" />
              Visible on dark
            </Label>
          </Card>

          {/* Reference: a primary-outline Card whose border is --color-border-primary
              (gray-200). Used in checkbox.spec.ts to assert that the Checkbox
              unchecked border (gray-300 via --color-border-secondary) is
              distinguishably darker than the layout default. */}
          <Card primary outline data-testid="checkbox-ref-card-primary-outline" />

          {/* Checkbox with `ring` enabled — used to verify the override sets
              --ring-color (not just --border-color). Default Checkbox has
              `noRing: true`, so ring color stays dormant unless opted in. */}
          <Checkbox insetRing aria-label="checkbox with-ring-unchecked" data-testid="checkbox-with-ring-unchecked" />
          <Checkbox outline insetRing defaultChecked aria-label="checkbox with-ring-checked-outline" data-testid="checkbox-with-ring-checked-outline" />
        </section>

        {/* ── Overlay: visual appearance and computed styles ── */}

        <section data-testid="overlay-visual-section">
          {/* Default overlay — fixed, full viewport, semi-transparent backdrop */}
          <Overlay open noAnimation portal={false} pointerEventsNone data-testid="overlay-default">
            <Card data-testid="overlay-default-content">Content</Card>
          </Overlay>

          {/* Overlay with blur */}
          <Overlay open noAnimation portal={false} pointerEventsNone backdropBlur data-testid="overlay-blur">
            <Card data-testid="overlay-blur-content">Blurred</Card>
          </Overlay>

          {/* Overlay with custom alignment (drawer-style: top-left) */}
          <Overlay open noAnimation portal={false} pointerEventsNone itemsStart justifyStart data-testid="overlay-aligned">
            <Card data-testid="overlay-aligned-content">Drawer</Card>
          </Overlay>
        </section>

        {/* ── Field / Alert / Spinner / Tooltip ── */}

        <section data-testid="tier2-section">
          {/* Field owns the id and links help + error text to the control it wraps. */}
          <Field
            data-testid="tier2-field"
            label="Work email"
            description="Used for billing"
            error="Required"
          >
            <Input data-testid="tier2-field-input" />
          </Field>

          <Field data-testid="tier2-field-plain" label="Plain">
            <Input data-testid="tier2-field-plain-input" />
          </Field>

          {/* --color-text-secondary IS --color-bg-filled-secondary: the pinned help color vanishes here */}
          <Field
            data-testid="tier2-field-filled"
            filled
            secondary
            padding
            label="Filled secondary"
            description="Used for billing"
            error="Required"
          >
            <Input data-testid="tier2-field-filled-input" />
          </Field>

          <Alert data-testid="tier2-alert">assertive alert</Alert>
          <Alert data-testid="tier2-alert-polite" polite success>polite status</Alert>
          {/* A status Alert with an icon keeps its message in the primary text color */}
          <Alert data-testid="alert-status-icon" polite success>
            <svg data-testid="alert-status-icon-svg" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="currentColor" /></svg>
            <Text data-testid="alert-status-icon-text">Saved</Text>
          </Alert>
          {/* Alert sizes: text, radius, gap, padding and a leading icon all follow the size prop.
              The icon carries width/height attributes, as icon libraries render them. */}
          {(['xs', 'sm', 'md', 'lg', 'xl'] as const).map(size => (
            <Alert key={size} data-testid={`alert-${size}`} polite {...{ [size]: true }}>
              <svg data-testid={`alert-${size}-icon`} viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="currentColor" /></svg>
              Alert {size}
            </Alert>
          ))}
          <Alert data-testid="alert-icon-sized" polite>
            <svg data-testid="alert-icon-sized-icon" className="size-8" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="currentColor" /></svg>
            Icon with its own size class
          </Alert>
          {/* A message block next to an action: the block takes the free width */}
          <Alert data-testid="alert-action" warning polite>
            <Col noGap data-testid="alert-action-message">
              <Text fontSemibold data-testid="alert-action-title">Your trial ends in three days</Text>
              <Text sm data-testid="alert-action-detail">Add a payment method to keep your projects running.</Text>
            </Col>
            <Button warning filled data-testid="alert-action-button">Add card</Button>
          </Alert>
          {/* A message in a Text follows the Alert's size, next to a leading icon */}
          {(['xs', 'sm', 'md', 'lg', 'xl'] as const).map(size => (
            <Alert key={size} data-testid={`alert-text-${size}`} polite {...{ [size]: true }}>
              <svg data-testid={`alert-text-${size}-icon`} viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="currentColor" /></svg>
              <Text data-testid={`alert-text-${size}-text`}>Your trial ends soon</Text>
              <Button>Upgrade</Button>
            </Alert>
          ))}
          <Alert data-testid="alert-text-stack" polite lg>
            <Stack noPadding noGap><Text data-testid="alert-text-stack-text">In a Stack</Text></Stack>
          </Alert>

          <Spinner data-testid="tier2-spinner" aria-label="Loading" />
          <Spinner data-testid="tier2-spinner-xl" xl aria-label="Loading large" />
          {/* appearance only reaches the ring through a variant, so both are exercised */}
          <Spinner data-testid="tier2-spinner-sm" sm aria-label="Loading small" />
          <Spinner data-testid="tier2-spinner-danger" danger aria-label="Loading danger" />
          <Spinner data-testid="tier2-spinner-success" success aria-label="Loading success" />
          {/* a bare Spinner has to keep inheriting, or it disappears on a filled surface */}
          <Badge filled info data-testid="tier2-spinner-badge">
            <Spinner xs data-testid="tier2-spinner-on-fill" aria-label="Loading on fill" /> Syncing
          </Badge>
          <Button loading sm data-testid="tier2-button-loading">Saving</Button>
          <Button loading sm filled danger data-testid="tier2-button-loading-filled">Deleting</Button>
          {/* loading keeps the children in place: same box as the idle twin, children transparent */}
          <Row>
            <Button lg data-testid="tier2-button-idle-icon"><StarIcon /> Save draft</Button>
            <Button lg loading data-testid="tier2-button-loading-icon"><StarIcon /> Save draft</Button>
            {/* text in an array next to an element stays bare: only the color can hide it */}
            <Button loading data-testid="tier2-button-loading-bare">{[<StarIcon key="star" />, 'Bare']}</Button>
            <IconButton loading aria-label="Refresh" data-testid="tier2-icon-button-loading"><StarIcon /></IconButton>
          </Row>

          <Tooltip
            content="Tip body"
            openDelay={0}
            popupProps={{ 'data-testid': 'tier2-tooltip' } as Record<string, unknown>}
          >
            <Button data-testid="tier2-tooltip-trigger">tooltip trigger</Button>
          </Tooltip>
        </section>

        {/* ── Progress: bar height per size, fill ratio, fill color per appearance ── */}

        <section data-testid="progress-section">
          <Progress data-testid="progress-xs" xs value={50} aria-label="Progress xs" />
          <Progress data-testid="progress-sm" sm value={50} aria-label="Progress sm" />
          <Progress data-testid="progress-md" md value={50} aria-label="Progress md" />
          <Progress data-testid="progress-lg" lg value={50} aria-label="Progress lg" />
          <Progress data-testid="progress-xl" xl value={50} aria-label="Progress xl" />
          <Progress data-testid="progress-default" value={40} aria-label="Progress default" />
          <Progress data-testid="progress-max" value={3} max={8} aria-label="Progress steps" />
          <Progress data-testid="progress-accent" accent value={60} aria-label="Progress accent" />
          <Progress data-testid="progress-success" success value={60} aria-label="Progress success" />
          <div dir="rtl">
            <Progress data-testid="progress-rtl" value={40} aria-label="Progress RTL" />
          </div>
        </section>

        {/* ── Field self-rendering: data-* routes to the control, so testid goes on a wrapper div ── */}

        <section data-testid="field-self-render-section">
          <div data-testid="field-self-input">
            <Field type="text" label="Self rendered" />
          </div>
          <div data-testid="field-self-checkbox">
            <Field checkbox label="Subscribe" />
          </div>
          <div data-testid="field-self-checkbox-xs">
            <Field xs checkbox label="Subscribe" />
          </div>
          <div data-testid="field-self-checkbox-xl">
            <Field xl checkbox label="Subscribe" />
          </div>
          <div data-testid="field-self-switch">
            <Field switch label="Beta features" />
          </div>
          {(['xs', 'sm', 'md', 'lg', 'xl'] as const).map((size) => (
            <div key={size} data-testid={`field-size-${size}`}>
              <Field {...{ [size]: true }} label="Email" description="No spam" error="Required"><Input /></Field>
            </div>
          ))}
          <Card filled data-testid="field-on-filled-card">
            <Field label="Email" description="No spam" error="Required"><Input /></Field>
          </Card>
          <div data-testid="field-self-amount">
            <Field type="number" label="Amount" textRight defaultValue="42" />
          </div>
          {/* the group's gap follows the Field size, like its label and radios */}
          {(['xs', 'sm', 'xl'] as const).map((size) => (
            <div key={size} data-testid={`field-radiogroup-${size}`}>
              <Field radiogroup {...{ [size]: true }} label="Plan">
                <Radio value="month" aria-label="Monthly" />
                <Radio value="year" aria-label="Yearly" />
              </Field>
            </div>
          ))}
        </section>

        {/* ── Aspect ratio: --aspect-ratio is the declared px:py ratio, asserted on computed values ── */}

        <section data-testid="ratio-section">
          <Button data-testid="ratio-button">btn</Button>
          <IconButton data-testid="ratio-icon-button" aria-label="icon">x</IconButton>
          <Badge data-testid="ratio-badge">badge</Badge>
          <Chip data-testid="ratio-chip">chip</Chip>
          <Code data-testid="ratio-code">code</Code>
          <Kbd data-testid="ratio-kbd">K</Kbd>
          <Input data-testid="ratio-input" aria-label="ratio input" />
          <NavLink data-testid="ratio-nav-link">nav</NavLink>
          <Card data-testid="ratio-card">card</Card>
          <Stack data-testid="ratio-stack">stack</Stack>
          <Container data-testid="ratio-container" padding>container</Container>
          <Divider data-testid="ratio-divider" padding />
          <Table>
            <Tbody>
              <Tr><Td data-testid="ratio-td">cell</Td></Tr>
            </Tbody>
          </Table>
        </section>

        {/* Container gutter caps like Section's; its ratio 2 doubles the inline axis. */}
        <section data-testid="surface-ramp-section">
          <Container data-testid="surface-container-md" md padding>container md</Container>
          <Container data-testid="surface-container-xl" xl padding>container xl</Container>
        </section>

        {/* ── Nesting: a surface's inset is chrome, so it must not starve content on a phone ── */}

        <section data-testid="nesting-section">
          {/* Worst real-world chain from the docs site: page gutter, then two padded surfaces. */}
          <Section data-testid="nesting-outer" xl>
            <Card data-testid="nesting-card" lg wFull>
              <Stack data-testid="nesting-inner" md wFull>
                <Text data-testid="nesting-content">deepest content</Text>
              </Stack>
            </Card>
          </Section>

          {/* Compound Card: sub-parts carry no data-size, so they must re-inherit the Card's ramp. */}
          <Card data-testid="nesting-compound" lg wFull>
            <CardHeader data-testid="nesting-compound-header">header</CardHeader>
            <CardBody data-testid="nesting-compound-body">body</CardBody>
            <CardFooter data-testid="nesting-compound-footer">footer</CardFooter>
          </Card>
        </section>

        {/* ── Responsive: breakpoint props ── */}

        <section data-testid="responsive-section">
          {/* Section gutter cap: vertical rhythm keeps scaling, horizontal stops at 16px on mobile */}
          <Section data-testid="responsive-gutter-xl" xl>gutter xl</Section>
          <Section data-testid="responsive-gutter-md" md>gutter md</Section>

          {/* mobileCol: row on desktop, column on mobile (<768px) */}
          <Row data-testid="responsive-mobileCol" mobileStack>
            <Text data-testid="responsive-mobileCol-child1">A</Text>
            <Text data-testid="responsive-mobileCol-child2">B</Text>
          </Row>

          {/* tabletCol: row on desktop, column on tablet (<1024px) */}
          <Row data-testid="responsive-tabletCol" tabletStack>
            <Text data-testid="responsive-tabletCol-child1">C</Text>
            <Text data-testid="responsive-tabletCol-child2">D</Text>
          </Row>

          {/* mobileHide: visible on desktop, hidden on mobile (<768px) */}
          <Col data-testid="responsive-mobileHide" mobileHide>
            <Text>Visible on desktop</Text>
          </Col>

          {/* tabletHide: visible on desktop, hidden on tablet (<1024px) */}
          <Col data-testid="responsive-tabletHide" tabletHide>
            <Text>Visible on desktop</Text>
          </Col>

          {/* desktopHide: visible on wide screens, hidden on desktop (<1280px) */}
          <Col data-testid="responsive-desktopHide" desktopHide>
            <Text>Visible on wide screens</Text>
          </Col>

          {/* Responsive typography: font-size scales down at breakpoints */}
          <PageTitle responsiveSizing data-testid="responsive-pagetitle">Page Title</PageTitle>
          <SectionTitle responsiveSizing data-testid="responsive-sectiontitle">Section Title</SectionTitle>
          <Title responsiveSizing data-testid="responsive-title">Title</Title>

          {/* BUG-11: mobileStack + tabletStack resolve to the union (column below 1024px) */}
          <Row data-testid="responsive-combo-stack" mobileStack tabletStack>
            <Text>G</Text>
            <Text>H</Text>
          </Row>

          {/* BUG-07: a long unbreakable token wraps inside its Card (no horizontal overflow) */}
          <Card data-testid="responsive-longurl-card">
            <Text data-testid="responsive-longurl-text">https://example.com/very/long/unbreakable/path/token1234567890abcdefghijklmnopqrstuvwxyz</Text>
          </Card>
        </section>

        {/* ── Inherit-size: Link and Code inside headings ── */}

        <section data-testid="inherit-size-section">
          <Title lg data-testid="inherit-size-title">
            Title with <Link href="#" data-testid="inherit-size-link">link</Link> inside
          </Title>
          <SectionTitle data-testid="inherit-size-section-title">
            Section with <Code data-testid="inherit-size-code">code</Code> inside
          </SectionTitle>
        </section>

        {/* ── Icon container mode ── */}

        <section data-testid="icon-container-section">
          <Title>Icon container mode</Title>

          {/* Inline reference — should inherit currentColor, no box */}
          <span style={{ color: 'rgb(255, 0, 0)' }}>
            <Icon data-testid="icon-inline-inherit">
              <svg viewBox="0 0 24 24" width="20" height="20"><path d="M12 2L2 22h20L12 2z" fill="currentColor" /></svg>
            </Icon>
          </span>

          {/* Inline with appearance — should color the SVG via --text-color
              but NOT paint a surface background. Regression guard for the
              outline-variant bg-surface paint that was leaking into inline
              icons before .vane-icon[data-variant=outline] override. */}
          <Icon primary data-testid="icon-inline-primary">
            <svg viewBox="0 0 24 24" width="20" height="20"><path d="M12 2L2 22h20L12 2z" fill="currentColor" /></svg>
          </Icon>

          {/* Filled pill, primary — should paint a background */}
          <Icon padding pill primary filled data-testid="icon-filled-primary">
            <svg viewBox="0 0 24 24" width="20" height="20"><path d="M12 2L2 22h20L12 2z" fill="currentColor" /></svg>
          </Icon>

          {/* Bordered rounded, primary — should paint a border, no background */}
          <Icon padding rounded primary border data-testid="icon-bordered-primary">
            <svg viewBox="0 0 24 24" width="20" height="20"><path d="M12 2L2 22h20L12 2z" fill="currentColor" /></svg>
          </Icon>

          {/* Reference: real VaneUI Button with primary+filled. Used to assert
              Icon's filled bg resolves to the same primary background token
              as Button's filled bg (token-agnostic equality). */}
          <Button primary filled data-testid="icon-bg-reference">ref</Button>

          {/* Size scaling — filled pill primary at each size for padding measurement */}
          <Icon xs padding pill primary filled data-testid="icon-size-xs">
            <svg viewBox="0 0 24 24" width="20" height="20"><path d="M12 2L2 22h20L12 2z" fill="currentColor" /></svg>
          </Icon>
          <Icon sm padding pill primary filled data-testid="icon-size-sm">
            <svg viewBox="0 0 24 24" width="20" height="20"><path d="M12 2L2 22h20L12 2z" fill="currentColor" /></svg>
          </Icon>
          <Icon md padding pill primary filled data-testid="icon-size-md">
            <svg viewBox="0 0 24 24" width="20" height="20"><path d="M12 2L2 22h20L12 2z" fill="currentColor" /></svg>
          </Icon>
          <Icon lg padding pill primary filled data-testid="icon-size-lg">
            <svg viewBox="0 0 24 24" width="20" height="20"><path d="M12 2L2 22h20L12 2z" fill="currentColor" /></svg>
          </Icon>
          <Icon xl padding pill primary filled data-testid="icon-size-xl">
            <svg viewBox="0 0 24 24" width="20" height="20"><path d="M12 2L2 22h20L12 2z" fill="currentColor" /></svg>
          </Icon>

          {/* Shape comparison — same size + appearance, different shapes */}
          <Icon md padding sharp primary filled data-testid="icon-shape-sharp">
            <svg viewBox="0 0 24 24" width="20" height="20"><path d="M12 2L2 22h20L12 2z" fill="currentColor" /></svg>
          </Icon>
          <Icon md padding rounded primary filled data-testid="icon-shape-rounded">
            <svg viewBox="0 0 24 24" width="20" height="20"><path d="M12 2L2 22h20L12 2z" fill="currentColor" /></svg>
          </Icon>
          <Icon md padding pill primary filled data-testid="icon-shape-pill">
            <svg viewBox="0 0 24 24" width="20" height="20"><path d="M12 2L2 22h20L12 2z" fill="currentColor" /></svg>
          </Icon>

          {/* Appearance variety — same size + shape, different appearance */}
          <Icon md padding pill danger filled data-testid="icon-app-danger">
            <svg viewBox="0 0 24 24" width="20" height="20"><path d="M12 2L2 22h20L12 2z" fill="currentColor" /></svg>
          </Icon>
          <Icon md padding pill success filled data-testid="icon-app-success">
            <svg viewBox="0 0 24 24" width="20" height="20"><path d="M12 2L2 22h20L12 2z" fill="currentColor" /></svg>
          </Icon>

          {/* Ring — Icon with ring + appearance (ring should produce a box-shadow) */}
          <Icon md padding pill primary insetRing data-testid="icon-with-ring">
            <svg viewBox="0 0 24 24" width="20" height="20"><path d="M12 2L2 22h20L12 2z" fill="currentColor" /></svg>
          </Icon>

          {/* No-ring control — same Icon without ring (for box-shadow comparison) */}
          <Icon md padding pill primary filled data-testid="icon-no-ring">
            <svg viewBox="0 0 24 24" width="20" height="20"><path d="M12 2L2 22h20L12 2z" fill="currentColor" /></svg>
          </Icon>

          {/* Shadow — Icon with shadow vs without (both filled to make box-shadow comparable) */}
          <Icon padding pill primary filled shadow data-testid="icon-with-shadow">
            <svg viewBox="0 0 24 24" width="20" height="20"><path d="M12 2L2 22h20L12 2z" fill="currentColor" /></svg>
          </Icon>
          <Icon padding pill primary filled data-testid="icon-no-shadow">
            <svg viewBox="0 0 24 24" width="20" height="20"><path d="M12 2L2 22h20L12 2z" fill="currentColor" /></svg>
          </Icon>

          {/* Position absolute */}
          <div style={{ position: 'relative', width: 100, height: 40 }}>
            <Icon absolute padding pill danger filled data-testid="icon-absolute" className="top-0 right-0">
              <svg viewBox="0 0 24 24" width="20" height="20"><path d="M12 2L2 22h20L12 2z" fill="currentColor" /></svg>
            </Icon>
          </div>
        </section>

        {/* ── Text-component appearance backgrounds ──
            Label/List/ListItem are text components: applying an appearance
            (e.g. tertiary) colors the text only and must not paint a background
            box. Label has no bg mapper at all; List/ListItem default to
            `transparent`. */}
        <section data-testid="text-appearance-bg-section">
          {/* Label never paints a background, not even when `filled` */}
          <Label tertiary data-testid="label-outline-tertiary">tertiary label</Label>
          <Label success filled data-testid="label-filled-success">filled label</Label>

          {/* Disabled: explicit on the Label, and inherited from a disabled control */}
          <Label disabled data-testid="label-disabled">disabled label</Label>
          <Label data-testid="label-enabled">enabled label</Label>
          <Label data-testid="label-has-disabled">
            <Input disabled aria-label="disabled input in label" data-testid="label-disabled-input" />
          </Label>

          {/* List / ListItem: an appearance colors text only by default */}
          <List tertiary data-testid="list-outline-tertiary">
            <ListItem>outline list item</ListItem>
          </List>
          <List>
            <ListItem tertiary data-testid="list-item-outline-tertiary">outline item</ListItem>
          </List>
        </section>

        {/* ── Label control alignment (checkbox vs input) ──
            Checkbox must sit centered on the FIRST text row even with
            multi-line content (via the wrapper's selfStart default); an Input
            label stays vertically centered. Uses the exact reported samples. */}
        <section data-testid="label-align-section" style={{ width: 320 }}>
          {/* Sample 1: checkbox + wrapping single-paragraph text (inline → row) */}
          <Col>
            <Label htmlFor="terms" row>
              <Checkbox id="terms" data-testid="s1-checkbox" />
              <span data-testid="s1-text">
                I agree to the <Link href="#">Terms of Service</Link> and{' '}
                <Link href="#">Privacy Policy</Link>.
              </span>
            </Label>

            {/* Sample 2: checkbox + two stacked Text rows (inline → row) */}
            <Label htmlFor="emails" row>
              <Checkbox defaultChecked id="emails" data-testid="s2-checkbox" />
              <Col noGap tag="span">
                <Text data-testid="s2-text-first">Receive product updates</Text>
                <Text xs secondary>Occasional emails about new features</Text>
              </Col>
            </Label>
          </Col>

          {/* Sample 3: text label + input — default Label now stacks (U1) */}
          <Col noGap>
            <Label>
              <span data-testid="s3-label-text">Email</span>
              <Input placeholder="you@example.com" data-testid="s3-input" />
            </Label>
          </Col>
        </section>

        {/* ── Label size propagation: a sized Label flows its size to a nested
            Input/Checkbox via LabelSizeContext. The standalone controls at the
            same sizes are the reference the propagated size must match. ── */}
        {/* aria-label on each control: the Labels carry no text (they exist only
            to provide the size context), so an explicit name keeps the page free
            of axe "form elements must have labels" violations. */}
        <section data-testid="label-size-section">
          <Label lg>
            <Checkbox data-testid="lbl-lg-checkbox" aria-label="large checkbox in label" />
            <Input data-testid="lbl-lg-input" aria-label="large input in label" />
          </Label>
          <Label sm>
            <Checkbox data-testid="lbl-sm-checkbox" aria-label="small checkbox in label" />
            <Input data-testid="lbl-sm-input" aria-label="small input in label" />
          </Label>
          {/* explicit-size references */}
          <Input lg data-testid="std-lg-input" aria-label="large input" />
          <Input sm data-testid="std-sm-input" aria-label="small input" />
          <Checkbox lg data-testid="std-lg-checkbox" aria-label="large checkbox" />
          <Checkbox sm data-testid="std-sm-checkbox" aria-label="small checkbox" />
          {/* read-only vs editable (S5: gray field, full-strength text) */}
          <Input readOnly value="read only" aria-label="readonly input" data-testid="ro-input" />
          <Input value="editable" onChange={() => {}} aria-label="editable input" data-testid="rw-input" />
          {/* error vs normal (A5: non-color alert-icon cue) */}
          <Input invalid aria-label="error input" data-testid="err-input" />
          <Input aria-label="normal input" data-testid="ok-input" />
          {/* sized error inputs — the icon must scale with the size prop */}
          <Input xs invalid aria-label="xs error input" data-testid="err-input-xs" />
          <Input xl invalid aria-label="xl error input" data-testid="err-input-xl" />
        </section>

        {/* ── Dark mode: [data-theme="dark"] token flip ──
            The dark block in tokens.css re-declares the color tokens under
            [data-theme="dark"]. Light references render the SAME elements
            outside the dark wrapper so dark-mode.spec.ts can assert the
            computed colors actually flip. */}
        <section data-testid="dark-mode-section">
          {/* Light reference column */}
          <div data-testid="dm-light">
            <Card data-testid="dm-light-surface">
              <Button data-testid="dm-light-button-primary">Primary</Button>
              <Text data-testid="dm-light-text">Inherited text</Text>
              <Input invalid aria-label="light error input" data-testid="dm-light-error-input" />
            </Card>
            {/* Light control for the bare inherit-mode regression case below */}
            <Text data-testid="dm-light-bare-text">Bare light text</Text>
            <Card shadow data-testid="dm-light-shadow">Shadow</Card>
          </div>

          {/* Dark column — representative components under a data-theme="dark"
              subtree. The root surface is a primary-bg Card, painting the
              dark page surface (gray-950). */}
          <div data-theme="dark" data-testid="dm-dark">
            <Card data-testid="dm-dark-surface">
              <Button data-testid="dm-dark-button-primary">Primary</Button>
              <Button filled data-testid="dm-dark-button-primary-filled">Primary filled</Button>
              <Button danger data-testid="dm-dark-button-danger">Danger</Button>
              <Text data-testid="dm-dark-text">Inherited text</Text>
              <Badge data-testid="dm-dark-badge">Badge</Badge>
              <Chip data-testid="dm-dark-chip">Chip</Chip>
              <Label>
                <Checkbox aria-label="dark checkbox" data-testid="dm-dark-checkbox" />
                Dark checkbox
              </Label>
              <Label>
                <span>Email</span>
                <Input placeholder="you@example.com" aria-label="dark input" data-testid="dm-dark-input" />
              </Label>
              {/* error input — border + icon must use the danger TOKEN, which flips under dark */}
              <Input invalid aria-label="dark error input" data-testid="dm-dark-error-input" />
              <Link href="#" data-testid="dm-dark-link">Dark link</Link>
            </Card>
            <Card shadow data-testid="dm-dark-shadow">Shadow</Card>

            {/* Raised surfaces: a Section paints the page color, a Card and an outline Button sit one step above it */}
            <Section primary data-testid="dm-dark-page-section">
              <Button data-testid="dm-dark-page-button">Outline</Button>
              <Card data-testid="dm-dark-page-card">
                <Button ghost data-testid="dm-dark-page-ghost">Ghost</Button>
              </Card>
            </Section>

            {/* Contrast gate fixtures: all 10 appearances × filled + outline */}
            <Card filled primary data-testid="dm-contrast-filled-primary"><Text data-testid="dm-contrast-filled-text-primary">Primary filled</Text></Card>
            <Card filled accent data-testid="dm-contrast-filled-accent"><Text data-testid="dm-contrast-filled-text-accent">Accent filled</Text></Card>
            <Card filled secondary data-testid="dm-contrast-filled-secondary"><Text data-testid="dm-contrast-filled-text-secondary">Secondary filled</Text></Card>
            <Card filled tertiary data-testid="dm-contrast-filled-tertiary"><Text data-testid="dm-contrast-filled-text-tertiary">Tertiary filled</Text></Card>
            <Card filled success data-testid="dm-contrast-filled-success"><Text data-testid="dm-contrast-filled-text-success">Success filled</Text></Card>
            <Card filled danger data-testid="dm-contrast-filled-danger"><Text data-testid="dm-contrast-filled-text-danger">Danger filled</Text></Card>
            <Card filled warning data-testid="dm-contrast-filled-warning"><Text data-testid="dm-contrast-filled-text-warning">Warning filled</Text></Card>
            <Card filled info data-testid="dm-contrast-filled-info"><Text data-testid="dm-contrast-filled-text-info">Info filled</Text></Card>

            <Card primary data-testid="dm-contrast-outline-primary"><Text data-testid="dm-contrast-outline-text-primary">Primary outline</Text></Card>
            <Card accent data-testid="dm-contrast-outline-accent"><Text data-testid="dm-contrast-outline-text-accent">Accent outline</Text></Card>
            <Card secondary data-testid="dm-contrast-outline-secondary"><Text data-testid="dm-contrast-outline-text-secondary">Secondary outline</Text></Card>
            <Card tertiary data-testid="dm-contrast-outline-tertiary"><Text data-testid="dm-contrast-outline-text-tertiary">Tertiary outline</Text></Card>
            <Card success data-testid="dm-contrast-outline-success"><Text data-testid="dm-contrast-outline-text-success">Success outline</Text></Card>
            <Card danger data-testid="dm-contrast-outline-danger"><Text data-testid="dm-contrast-outline-text-danger">Danger outline</Text></Card>
            <Card warning data-testid="dm-contrast-outline-warning"><Text data-testid="dm-contrast-outline-text-warning">Warning outline</Text></Card>
            <Card info data-testid="dm-contrast-outline-info"><Text data-testid="dm-contrast-outline-text-info">Info outline</Text></Card>
          </div>

          {/* Architect's regression case: bare inherit-mode Text inside a
              data-theme="dark" div with NO appearance-bearing wrapper. The
              :root, [data-theme] defaults block must re-resolve --text-color
              against the dark tokens at this element — without it, this Text
              renders the root-resolved LIGHT color. */}
          <div data-theme="dark" data-testid="dm-dark-bare">
            <Text data-testid="dm-dark-bare-text">Bare dark text</Text>
          </div>

          {/* data-theme="light" re-declares the light tokens: under html dark it is a light island */}
          <div data-theme="light" data-testid="dm-light-pin">
            <Text data-testid="dm-light-pin-text">Pinned light region</Text>
            <Card shadow data-testid="dm-light-pin-shadow">Shadow</Card>
          </div>
          {/* the same island inside a dark subtree wrapper */}
          <div data-theme="dark">
            <div data-theme="light">
              <Card data-testid="dm-light-island-surface">
                <Button data-testid="dm-light-island-button">Primary</Button>
                <Text data-testid="dm-light-island-text">Island text</Text>
              </Card>
              <Card shadow data-testid="dm-light-island-shadow">Shadow</Card>
            </div>
          </div>
        </section>

        {/* ── RTL: logical utilities under dir="rtl" ──
            The theme layer emits logical utilities for start/end-intent styling
            (List indent ps-(--pl), Blockquote accent border-s-3 + ps-(--pl),
            ListItem icon margin me-(--gap), text-start / text-end) so it flips
            correctly under RTL, while textLeft/textRight stay physical by
            policy. The SAME elements render once in LTR (controls) and once
            inside a dir="rtl" wrapper so rtl.spec.ts can assert computed styles
            for both directions side by side. Alignment Texts are wFull because
            the Text default is wFit (a fit-width box makes text-align moot). */}
        <section data-testid="rtl-section">
          {/* LTR controls */}
          <div data-testid="rtl-ltr-controls">
            <List data-testid="ltr-list">
              <ListItem>First item</ListItem>
              <ListItem icon={<StarIcon />} data-testid="ltr-list-item-icon">Icon item</ListItem>
            </List>
            <Blockquote data-testid="ltr-blockquote">Quoted content</Blockquote>
            <Text wFull textStart data-testid="ltr-text-start">Start-aligned text</Text>
            <Text wFull textEnd data-testid="ltr-text-end">End-aligned text</Text>
            <Text wFull textLeft data-testid="ltr-text-left">Left-aligned text</Text>
          </div>

          {/* Same elements under dir="rtl" */}
          <div dir="rtl" data-testid="rtl-wrapper">
            <List data-testid="rtl-list">
              <ListItem>First item</ListItem>
              <ListItem icon={<StarIcon />} data-testid="rtl-list-item-icon">Icon item</ListItem>
            </List>
            <Blockquote data-testid="rtl-blockquote">Quoted content</Blockquote>
            <Text wFull textStart data-testid="rtl-text-start">Start-aligned text</Text>
            <Text wFull textEnd data-testid="rtl-text-end">End-aligned text</Text>
            <Text wFull textLeft data-testid="rtl-text-left">Left-aligned text</Text>
          </div>

          {/* Direction-driven variables (NavLink indicator, Switch thumb travel) follow each
              element's own direction: a dir="ltr" region inside an RTL page stays LTR. */}
          <div data-testid="rtl-direction-vars">
            <NavLink href="#ltr-rail" indicatorStart sharp active data-testid="dir-ltr-nav">LTR rail</NavLink>
            <Switch defaultChecked aria-label="LTR switch" data-testid="dir-ltr-switch" />
            <div dir="rtl">
              <NavLink href="#rtl-rail" indicatorStart sharp active data-testid="dir-rtl-nav">RTL rail</NavLink>
              <Switch defaultChecked aria-label="RTL switch" data-testid="dir-rtl-switch" />
              <div dir="ltr">
                <NavLink href="#island-rail" indicatorStart sharp active data-testid="dir-island-nav">LTR island rail</NavLink>
                <Switch defaultChecked aria-label="LTR island switch" data-testid="dir-island-switch" />
              </div>
            </div>
          </div>
        </section>

        {/* ── Dark portal: PORTALED floating content for the html-level dark
            tests ──
            Modal and Menu here keep portal ENABLED (the component default) so
            their content really lives at the end of document.body, OUTSIDE
            any in-flow [data-theme] wrapper — only <html data-theme="dark">
            (the primary documented mode) can theme it. Every other open
            fixture on this page uses portal={false}. Mounted LAST so the
            stacking-counter z-index values of the earlier always-open
            fixtures stay stable. The overlay is pointerEventsNone and the
            content inherits it, so hit-testing in other specs passes through;
            scrollLock/focusTrap/Escape handling and the inert background are
            off so this fixture never captures page-level interactions from
            other tests. */}
        <section data-testid="dark-portal-section">
          <Modal
            open
            noAnimation
            closeOnOverlayClick={false}
            closeOnEscape={false}
            scrollLock={false}
            focusTrap={false}
            inertBackground={false}
            overlayProps={{
              pointerEventsNone: true,
              'data-testid': 'dark-portal-modal-overlay',
            } as Record<string, unknown>}
            data-testid="dark-portal-modal-content"
          >
            <ModalHeader>Portal dialog</ModalHeader>
            <ModalBody>
              <Text data-testid="dark-portal-modal-text">Portaled modal text</Text>
            </ModalBody>
          </Modal>

          <Menu
            defaultOpen
            noAnimation
            closeOnClickOutside={false}
            closeOnEscape={false}
            trigger={<Button data-testid="dark-portal-menu-trigger">Menu</Button>}
            data-testid="dark-portal-menu-popup"
          >
            <MenuItem data-testid="dark-portal-menu-item">Portaled item</MenuItem>
          </Menu>
        </section>

        {/* ── Table: row-rule borders, muted semibold header, size-scaled
            cell padding. Cells at xs..xl let e2e assert padding growth. ── */}
        <section data-testid="table-section">
          <Table data-testid="table-el">
            <Thead>
              <Tr>
                <Th data-testid="table-th">Header</Th>
                <Th data-testid="table-th-2" textRight>Value</Th>
              </Tr>
            </Thead>
            <Tbody>
              <Tr>
                <Td data-testid="table-td">Body</Td>
                <Td data-testid="table-td-2" textRight>42</Td>
              </Tr>
              <Tr>
                <Td xs data-testid="table-cell-xs">xs</Td>
                <Td sm data-testid="table-cell-sm">sm</Td>
                <Td md data-testid="table-cell-md">md</Td>
                <Td lg data-testid="table-cell-lg">lg</Td>
                <Td xl data-testid="table-cell-xl">xl</Td>
              </Tr>
            </Tbody>
          </Table>

          {/* Size cascade: container size sizes its cells; an explicit cell/row size overrides. */}
          <Table sm data-testid="tbl-sm">
            <Tbody><Tr><Td data-testid="tbl-cascade-sm">sm table cell</Td></Tr></Tbody>
          </Table>
          <Table lg data-testid="tbl-lg">
            <Tbody>
              <Tr><Td data-testid="tbl-cascade-lg">lg table cell</Td></Tr>
              <Tr sm><Td data-testid="tbl-row-override">row-sm cell</Td></Tr>
              <Tr><Td md data-testid="tbl-md-in-lg">md cell in lg table</Td></Tr>
            </Tbody>
          </Table>
          <Table xs data-testid="tbl-xs">
            <Tbody><Tr><Td xl data-testid="tbl-override">xs table, xl cell</Td></Tr></Tbody>
          </Table>
        </section>

        {/* ── Form controls: Textarea / Select / Switch / Radio(Group) geometry.
            Sizes xs..xl let form-controls.spec.ts assert the computed CSS ramps
            (font-size, track/thumb box, trailing-icon reservation). ── */}
        <section data-testid="form-controls-section">
          {/* Textarea: default, size ramp, invalid */}
          <Textarea aria-label="textarea default" data-testid="textarea-default" />
          <Textarea xs aria-label="textarea xs" data-testid="textarea-xs" />
          <Textarea sm aria-label="textarea sm" data-testid="textarea-sm" />
          <Textarea md aria-label="textarea md" data-testid="textarea-md" />
          <Textarea lg aria-label="textarea lg" data-testid="textarea-lg" />
          <Textarea xl aria-label="textarea xl" data-testid="textarea-xl" />
          <Textarea invalid aria-label="textarea invalid" data-testid="textarea-invalid" />

          {/* Select: default, size ramp, invalid. The chevron is always rendered. */}
          <Select aria-label="select default" data-testid="select-default">
            <option value="a">A</option>
            <option value="b">B</option>
          </Select>
          <Select xs aria-label="select xs" data-testid="select-xs"><option value="a">A</option></Select>
          <Select sm aria-label="select sm" data-testid="select-sm"><option value="a">A</option></Select>
          <Select md aria-label="select md" data-testid="select-md"><option value="a">A</option></Select>
          <Select lg aria-label="select lg" data-testid="select-lg"><option value="a">A</option></Select>
          <Select xl aria-label="select xl" data-testid="select-xl"><option value="a">A</option></Select>
          <Select invalid aria-label="select invalid" data-testid="select-invalid"><option value="a">A</option></Select>
          <Select disabled aria-label="select disabled" data-testid="select-disabled"><option value="a">A</option></Select>
          {/* the picker and its options take their colors from the field, so the list follows the variant */}
          <Select filled danger aria-label="select filled" data-testid="select-filled">
            <option value="" disabled>Pick one</option>
            <option value="a">A</option>
            <option value="b">B</option>
          </Select>
          <Select ghost aria-label="select ghost" data-testid="select-ghost">
            <option value="a">A</option>
            <option value="b">B</option>
          </Select>
          {/* the list is a pseudo-element, so the shape reaches it as an attribute */}
          <Select sharp aria-label="select sharp" data-testid="select-sharp">
            <option value="a">A</option>
            <option value="b">B</option>
          </Select>
          <Select pill aria-label="select pill" data-testid="select-pill">
            <option value="a">A</option>
            <option value="b">B</option>
          </Select>
          <Select rounded aria-label="select rounded" data-testid="select-rounded">
            <option value="a">A</option>
            <option value="b">B</option>
          </Select>
          {/* a style width sizes the whole control, so the chevron stays at the field's edge */}
          <div style={{ width: 500 }}>
            <Select style={{ width: 200 }} aria-label="select style width" data-testid="select-style-width">
              <option value="a">Estonia</option>
            </Select>
          </div>
          <div style={{ width: 500 }}>
            <Field select label="Country" style={{ width: 200 }} data-testid="select-field-style-width">
              <option value="a">Estonia</option>
            </Field>
          </div>

          {/* Switch: default, size ramp, checked/unchecked pair, disabled/enabled pair */}
          <Switch aria-label="switch default" data-testid="switch-default" />
          <Switch xs aria-label="switch xs" data-testid="switch-xs" />
          <Switch sm aria-label="switch sm" data-testid="switch-sm" />
          <Switch md aria-label="switch md" data-testid="switch-md" />
          <Switch lg aria-label="switch lg" data-testid="switch-lg" />
          <Switch xl aria-label="switch xl" data-testid="switch-xl" />
          <Switch aria-label="switch unchecked" data-testid="switch-unchecked" />
          <Switch defaultChecked aria-label="switch checked" data-testid="switch-checked" />
          <Switch aria-label="switch enabled" data-testid="switch-enabled" />
          <Switch disabled aria-label="switch disabled" data-testid="switch-disabled" />
          {/* shapes: the thumb has to follow the track, inset by the track padding */}
          <Switch rounded aria-label="switch rounded" data-testid="switch-rounded" />
          <Switch sharp aria-label="switch sharp" data-testid="switch-sharp" />

          {/* Radio: default + size ramp */}
          <Radio aria-label="radio default" data-testid="radio-default" />
          <Radio xs aria-label="radio xs" data-testid="radio-xs" />
          <Radio sm aria-label="radio sm" data-testid="radio-sm" />
          <Radio md aria-label="radio md" data-testid="radio-md" />
          <Radio lg aria-label="radio lg" data-testid="radio-lg" />
          <Radio xl aria-label="radio xl" data-testid="radio-xl" />

          {/* RadioGroup: two Radios sharing a name, second one selected */}
          <RadioGroup name="fc-group" defaultValue="b" data-testid="radiogroup-default">
            <Radio value="a" aria-label="radio group a" data-testid="radiogroup-radio-a" />
            <Radio value="b" aria-label="radio group b" data-testid="radiogroup-radio-b" />
          </RadioGroup>
        </section>

        <FormStateFixtures />
        <LiveValidationFixtures />
        <ReadOnlyToggleFixtures />
        <DisabledLinkFixtures />
        <CheckedToggleFixtures />
        <PlaceholderContrastFixtures />
        <PlaceholderFillFixtures />
        <PlaceholderStateFixtures />
        <TintContrastFixtures />
        <ModalCloseFixtures />
        <SelectOptionStepFixtures />
        <PlainFieldFixtures />

        <LayoutAdditionsFixtures />

        <QuickAdditionsFixtures />

        <PanelTypeFixtures />

        <SkeletonFixtures />
        <SkeletonPlaceholderFixtures />

        <SegmentedControlFixtures />

        <AnchorEffectsFixtures />

        <TextareaAutosizeFixtures />

        <ColorAndFieldFixtures />
        <SeedStepFixtures />
        <BSurfaceFixtures />
        <BSizeFixtures />
        <BTypeScaleFixtures />
        <BHoverFixtures />
        <BPointerHoverFixtures />
        <BDeepFillHoverFixtures />

        <RadiusFixtures />

        <CompositionFixtures />

        <ThemeEngineFixtures />
        <DefaultSizeFixtures />

        <TextRunFixtures />

        <ScrollEffectsFixtures />
        <NumbersAndDividersFixtures />
        <NarrowContentFixtures />
        <PhoneFixtures />
        <ContentStressFixtures />
        <TruncatedMarksFixtures />
        <TruncatedEndsFixtures />
        <ContrastFixtures />
        <CatalogueFixtures />
        <ForcedColorFixtures />
        <PrintFixtures />
        <FillToggleFixtures />
        <ProgressContrastFixtures />
        <FilledTypographyFixtures />
        <FilledPartFixtures />
        <NestedFilledPartFixtures />
        <FilledListFixtures />
        <FilledPartLinkFixtures />
        <BesideFillFixtures />
        <FilledPartContentFixtures />
        <FilledFieldMessageFixtures />
        <FilledItemDotFixtures />
        <FilledItemProgressFixtures />
        <SurfaceBorderFixtures />
        <BlockLayoutPropsFixtures />
        <AccordionFixtures />
        <TopLayerFixtures />
        <PopupKeyboardFixtures />
        <FocusRingClipFixtures />
        <FocusRingFixtures />
        <InvalidFieldFocusFixtures />
        <CustomFocusColorFixtures />
        <ValidFieldFocusFixtures />
        <FocusTransitionFixtures />
        <RtlSweepFixtures />
        <PortalContextFixtures />
        <NativeStateFixtures />
        <DisabledPointerFixtures />
        <InvalidWidthFixtures />
        <PanelWrapperFixtures />
        <PageFontFixtures />
        <SchemeFixtures />
        <PopupEdgeFixtures />
        <PopupScrollFixtures />
        <PopupBesideFixtures />
        <DesignTokenFixtures />
        <SystemSchemeFixtures />
        <SystemColorFixtures />
        <ElevationFixtures />
        <TokenExportFixtures />
        <StatusMarkFixtures />
        <CaptionSurfaceFixtures />
        <FilledTableCaptionFixtures />
        <WarningSegmentFixtures />
        <TextRoleFixtures />
        <PropNameFixtures />
        <AlertTintFixtures />
        <AlertPartFixtures />
        <AlertMarkFixtures />

        {/* ── Tooltip label scale + screen edges (mounted last: opens on demand) ── */}

        <TooltipFixtures />

      </FixtureColumn>
    </ThemeProvider>
  );
}
