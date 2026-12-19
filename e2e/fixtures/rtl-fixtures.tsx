import { useRef, useState } from 'react';
import {
  Accordion,
  AccordionItem,
  Alert,
  Blockquote,
  Breadcrumb,
  BreadcrumbItem,
  Button,
  Caption,
  Card,
  Checkbox,
  Code,
  Col,
  Field,
  Kbd,
  Label,
  List,
  ListItem,
  Menu,
  MenuItem,
  MenuLabel,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalHeader,
  NavLink,
  PageTitle,
  Popup,
  PopupTrigger,
  Progress,
  SectionTitle,
  Select,
  Switch,
  Table,
  Tbody,
  Td,
  Text,
  Th,
  Thead,
  Title,
  Tooltip,
  Tr,
} from '../../src';

/**
 * Every text-bearing component with its default alignment, once in a right-to-left region and once
 * in a left-to-right one. `rtl.spec.ts` checks that the text starts at the reading-direction start
 * of its box. Each box is wider than its text, so the side the text sits on shows. Prefixed
 * `align-rtl-` and `align-ltr-`.
 */
function AlignmentSet({ dir }: { dir: 'rtl' | 'ltr' }) {
  const id = (name: string) => `align-${dir}-${name}`;
  const word = dir === 'rtl' ? 'نص قصير' : 'Short text';
  return (
    <Col dir={dir} lang={dir === 'rtl' ? 'ar' : 'en'} itemsStretch style={{ width: 640 }}>
      <Text wFull data-testid={id('text')}>{word}</Text>
      <Title wFull data-testid={id('title')}>{word}</Title>
      <SectionTitle wFull data-testid={id('section-title')}>{word}</SectionTitle>
      <PageTitle wFull data-testid={id('page-title')}>{word}</PageTitle>
      <Blockquote data-testid={id('blockquote')}>{word}</Blockquote>
      <List><ListItem data-testid={id('list-item')}>{word}</ListItem></List>
      <Table>
        <Caption data-testid={id('caption')}>{word}</Caption>
        <Thead><Tr><Th data-testid={id('th')}>{word}</Th><Th>{word}</Th></Tr></Thead>
        <Tbody><Tr><Td data-testid={id('td')}>{word}</Td><Td>{word}</Td></Tr></Tbody>
      </Table>
      <NavLink href={`#${id('nav')}`} data-testid={id('nav-link')}>{word}</NavLink>
      {/* menu items outside a Menu: the same element and classes, without a popup to open */}
      <Col role="menu" aria-label={word} noGap>
        <MenuLabel data-testid={id('menu-label')}>{word}</MenuLabel>
        <MenuItem data-testid={id('menu-item')}>{word}</MenuItem>
      </Col>
      <Field label={word} description={word} error={word} data-testid={id('field')}>
        <input aria-label={word} />
      </Field>
      <Alert data-testid={id('alert')}>{word}</Alert>
      <Card data-testid={id('card')}><Text wFull data-testid={id('card-text')}>{word}</Text></Card>
      <Accordion data-testid={id('accordion')}>
        <AccordionItem title={word} data-testid={id('accordion-item')}><Text>{word}</Text></AccordionItem>
      </Accordion>
      <Label row data-testid={id('label')}><Checkbox />{word}</Label>
      <Select aria-label={word} data-testid={id('select')} defaultValue="a">
        <option value="a">{word}</option>
      </Select>
      <Breadcrumb data-testid={id('breadcrumb')}>
        <BreadcrumbItem href={`#${id('home')}`} data-testid={id('crumb-first')}>{dir === 'rtl' ? 'الرئيسية' : 'Home'}</BreadcrumbItem>
        <BreadcrumbItem data-testid={id('crumb-current')}>{dir === 'rtl' ? 'الإعدادات' : 'Settings'}</BreadcrumbItem>
      </Breadcrumb>
    </Col>
  );
}

/**
 * Components whose direction comes from a custom property (the Switch thumb, the NavLink rail and
 * bar, the Progress fill, the Breadcrumb chevron), in four regions: an Arabic page, a left-to-right
 * island inside it, a right-to-left region of an English page (no `lang` of a right-to-left
 * language), and a right-to-left island in an LTR page whose `lang` is a language a build for older
 * browsers does not list as right to left. Prefixed `island-<region>-`.
 */
function DirectionSet({ region }: { region: string }) {
  const id = (name: string) => `island-${region}-${name}`;
  return (
    <Col style={{ width: 320 }}>
      <Switch defaultChecked aria-label={`${region} switch`} data-testid={id('switch')} />
      <NavLink href={`#${id('rail')}`} indicatorStart sharp active data-testid={id('rail')}>Rail</NavLink>
      <NavLink href={`#${id('bar')}`} indicatorStart active data-testid={id('bar')}>Bar</NavLink>
      <Progress value={30} aria-label={`${region} progress`} data-testid={id('progress')} />
      <Breadcrumb data-testid={id('breadcrumb')}>
        <BreadcrumbItem href={`#${id('crumb')}`}>One</BreadcrumbItem>
        <BreadcrumbItem>Two</BreadcrumbItem>
      </Breadcrumb>
    </Col>
  );
}

/** A Menu with a submenu, in a right-to-left region; `portal` picks where the root menu renders. */
function RtlSubmenu({ prefix, portal }: { prefix: string; portal: boolean }) {
  return (
    <Menu portal={portal} noAnimation trigger={<Button data-testid={`${prefix}-root`}>القائمة</Button>}>
      <MenuItem data-testid={`${prefix}-first`}>جديد</MenuItem>
      <Menu noAnimation trigger={<MenuItem data-testid={`${prefix}-trigger`}>فتح الأخيرة</MenuItem>}>
        <MenuItem data-testid={`${prefix}-doc`}>مستند</MenuItem>
        <MenuItem>مستند آخر</MenuItem>
      </Menu>
      <MenuItem>حفظ</MenuItem>
    </Menu>
  );
}

/**
 * Right-to-left sweep (rtl.spec.ts): default alignment of every text-bearing component, the
 * chevrons that point along the reading direction, the submenu keys, components that follow their
 * own direction inside an island of the other one, and code and keys inside right-to-left text.
 */
export function RtlSweepFixtures() {
  return (
    <section data-testid="rtl-sweep-section" style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <AlignmentSet dir="rtl" />
      <AlignmentSet dir="ltr" />

      <div lang="ar" dir="rtl" data-testid="island-ar-page">
        <DirectionSet region="ar-rtl" />
        <div dir="ltr">
          <DirectionSet region="ar-ltr-island" />
        </div>
      </div>
      <div dir="rtl" data-testid="island-en-page">
        <DirectionSet region="en-rtl" />
      </div>
      <div lang="ks" dir="rtl">
        <DirectionSet region="ks-rtl" />
      </div>
      <DirectionSet region="ltr" />

      <div lang="ar" dir="rtl" data-testid="rtl-submenus">
        <RtlSubmenu prefix="rtl-sm-portal" portal />
        <RtlSubmenu prefix="rtl-sm-inplace" portal={false} />
      </div>

      {/* code and keys inside an Arabic sentence read as written */}
      <Text lang="ar" dir="rtl" data-testid="rtl-code-sentence">
        استدعِ <Code data-testid="rtl-code-call">useTheme()</Code> ثم عيّن <Code data-testid="rtl-code-var">--fs-unit</Code> من <Code data-testid="rtl-code-pkg">@vaneui/ui</Code> واضغط <Kbd data-testid="rtl-kbd">Ctrl+/</Kbd> للبحث.
      </Text>
    </section>
  );
}

/**
 * Overlays opened from a region that sets its own direction, language, theme and tokens: the
 * portaled content takes the region with it (portal-context.spec.ts). The region is right to left
 * in an LTR page, dark in a light page, with a violet accent seed and square corners.
 */
export function PortalContextFixtures() {
  const [modalOpen, setModalOpen] = useState(false);
  const region = {
    '--seed-accent': '#7c3aed',
    '--br-scale': '0',
  } as React.CSSProperties;
  return (
    <section data-testid="portal-context-section">
      <div dir="rtl" lang="ar" data-theme="dark" style={region} data-testid="pc-region">
        <Col>
          <Button accent filled data-testid="pc-region-button">زر</Button>
          {/* the accent item as it looks in the region, for the one in the Menu to match */}
          <Col role="menu" aria-label="مرجع" noGap>
            <MenuItem accent data-testid="pc-ref-item">عنصر</MenuItem>
          </Col>
          <Menu noAnimation trigger={<Button data-testid="pc-menu-trigger">القائمة</Button>}>
            <MenuItem accent data-testid="pc-menu-item">عنصر</MenuItem>
            <MenuItem>عنصر آخر</MenuItem>
          </Menu>
          <Tooltip content={<span data-testid="pc-tooltip-text">تلميح</span>} openDelay={0}>
            <Button data-testid="pc-tooltip-trigger">تلميح</Button>
          </Tooltip>
          <PopupTrigger popup={<Col><Text data-testid="pc-popup-text">محتوى</Text><Button accent filled data-testid="pc-popup-button">زر</Button></Col>} popupProps={{ 'data-testid': 'pc-popup' } as Record<string, unknown>}>
            <Button data-testid="pc-popup-trigger">نافذة</Button>
          </PopupTrigger>
          <Button data-testid="pc-modal-trigger" onClick={() => setModalOpen(true)}>حوار</Button>
          <Modal
            open={modalOpen}
            onClose={() => setModalOpen(false)}
            noAnimation
            data-testid="pc-modal"
            overlayProps={{ 'data-testid': 'pc-modal-overlay' } as Record<string, unknown>}
          >
            <ModalHeader><Title data-testid="pc-modal-title">عنوان</Title><ModalCloseButton /></ModalHeader>
            <ModalBody>
              <Button accent filled data-testid="pc-modal-button">زر</Button>
            </ModalBody>
          </Modal>
        </Col>
      </div>
      {/* a Modal open from the start, with no opener: it still takes the region it is rendered in */}
      <PortalContextOpenModal />
      {/* one click opens a Modal and a tip beside its opener */}
      <PortalContextOpenedTogether />
    </section>
  );
}

function PortalContextOpenedTogether() {
  const anchorRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [steps, setSteps] = useState(0);
  return (
    <div dir="rtl" lang="ar" data-theme="dark" style={{ '--seed-accent': '#7c3aed', '--br-scale': '0' } as React.CSSProperties} data-testid="pc-pair-region">
      <Col>
        <Button accent filled data-testid="pc-pair-region-button">زر</Button>
        <Button ref={anchorRef} data-testid="pc-pair-open" onClick={() => setOpen(true)}>جولة</Button>
        <Modal
          open={open}
          onClose={() => setOpen(false)}
          noAnimation
          aria-label="ترحيب"
          data-testid="pc-pair-modal"
          overlayProps={{ 'data-testid': 'pc-pair-overlay' } as Record<string, unknown>}
        >
          <ModalBody>
            <Button accent filled data-testid="pc-pair-modal-button">زر</Button>
          </ModalBody>
        </Modal>
        <Popup anchorRef={anchorRef} open={open} onClose={() => setOpen(false)} placeBottom noAnimation aria-label="تلميح" data-testid="pc-pair-tip">
          <Button data-testid="pc-pair-next" onClick={() => setSteps(n => n + 1)}>التالي</Button>
        </Popup>
        <Text data-testid="pc-pair-steps">{steps}</Text>
      </Col>
    </div>
  );
}

function PortalContextOpenModal() {
  const [open, setOpen] = useState(false);
  return (
    <div>
      {/* the switch sits outside the region, so the Modal cannot take the region from its opener */}
      <Label row><Checkbox data-testid="pc-mount-modal" checked={open} onChange={(e) => setOpen(e.target.checked)} />Mount a dialog</Label>
      <div dir="rtl" style={{ '--seed-accent': '#0d9488', '--br-scale': '0' } as React.CSSProperties} data-testid="pc-mounted-region">
        {open && (
          <Modal open onClose={() => setOpen(false)} noAnimation data-testid="pc-mounted-modal" aria-label="مفتوح">
            <ModalBody>
              <Button accent filled data-testid="pc-mounted-modal-button">زر</Button>
            </ModalBody>
          </Modal>
        )}
      </div>
    </div>
  );
}
