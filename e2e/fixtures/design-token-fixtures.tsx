import { useRef, useState } from 'react';
import {
  Alert,
  Button,
  Card,
  Checkbox,
  Col,
  Divider,
  Input,
  Menu,
  MenuItem,
  Modal,
  ModalBody,
  Popup,
  PopupTrigger,
  Radio,
  Row,
  Section,
  Switch,
  Text,
} from '../../src';

/**
 * Role tokens, motion and elevation tokens (design-tokens.spec.ts). The same set of components in
 * three regions: one that follows the page, one `data-theme="dark"` and one `data-theme="light"`.
 * The spec turns the page dark (`<html data-theme="dark">`) for half of its checks, so the regions
 * give the light page, the dark page, a dark subtree in a light page and a light subtree in a dark
 * page. Each token is read where it is declared (a probe the spec adds to the region) and compared
 * with what the component in the same region paints.
 *
 * The `-tw` boxes use the utilities a consumer's Tailwind build generates from the role tokens; the
 * spec reads them in the Tailwind projects only, and leaves them out of the check that the
 * components restyle nothing when a role token is overridden.
 */
export const TOKEN_REGIONS = [
  { id: 'page', theme: undefined },
  { id: 'dark', theme: 'dark' },
  { id: 'light', theme: 'light' },
] as const;

function RoleTokenSet({ id }: { id: string }) {
  const [modalOpen, setModalOpen] = useState(false);
  const t = (name: string) => `tok-${id}-${name}`;
  return (
    <Col>
      <Section primary sm data-testid={t('section')}><Text>Page surface</Text></Section>
      <Card data-testid={t('card')}><Text>Raised surface</Text></Card>
      <Card shadow data-testid={t('card-shadow')}><Text>Raised surface with its shadow</Text></Card>
      <Row flexWrap>
        <Text primary data-testid={t('ink')}>Primary text</Text>
        <Text secondary data-testid={t('ink-secondary')}>Secondary text</Text>
        <Text tertiary data-testid={t('ink-tertiary')}>Tertiary text</Text>
      </Row>
      <Input aria-label={`${id} search`} placeholder="Search the docs" data-testid={t('input')} />
      <Divider data-testid={t('divider')} />
      <Row flexWrap>
        <Checkbox aria-label={`${id} off`} data-testid={t('checkbox-off')} />
        <Radio aria-label={`${id} radio off`} name={`${id}-radio`} data-testid={t('radio-off')} />
        <Switch outline aria-label={`${id} switch off`} data-testid={t('switch-off')} />
        <Checkbox aria-label={`${id} on`} defaultChecked data-testid={t('checkbox-on')} />
      </Row>
      <Row flexWrap>
        <PopupTrigger popup={<Text>Popup content</Text>} popupProps={{ 'data-testid': t('popup') } as Record<string, unknown>}>
          <Button data-testid={t('popup-trigger')}>Popup</Button>
        </PopupTrigger>
        <Menu data-testid={t('menu')} trigger={<Button data-testid={t('menu-trigger')}>Menu</Button>}>
          <MenuItem>Rename</MenuItem>
        </Menu>
        <Button data-testid={t('modal-trigger')} onClick={() => setModalOpen(true)}>Dialog</Button>
        <Modal open={modalOpen} onClose={() => setModalOpen(false)} aria-label={`${id} dialog`} data-testid={t('modal')}>
          <ModalBody><Text>Dialog content</Text></ModalBody>
        </Modal>
      </Row>
      <div data-testid={t('tw')} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <div data-testid={t('tw-box')} className="bg-surface-raised text-ink-secondary border border-line" style={{ padding: 4 }}>
          Utilities
        </div>
        <div data-testid={t('tw-chart')} className="bg-chart-3" style={{ width: 16, height: 16 }} />
      </div>
    </Col>
  );
}

export function DesignTokenFixtures() {
  return (
    <section data-testid="design-tokens-section" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {TOKEN_REGIONS.map(({ id, theme }) => (
        <div key={id} data-testid={`tok-${id}`} {...(theme ? { 'data-theme': theme } : undefined)}>
          <RoleTokenSet id={id} />
        </div>
      ))}
    </section>
  );
}

/**
 * The scheme groups of system-scheme.spec.ts. Every group holds the same components; a group's
 * colors are read element by element and compared with another group's. `ref-light` and
 * `ref-dark` are the references; `system` follows the operating system, and holds a dark and a
 * light island of its own; `page` has no scheme of its own and follows the page.
 */
function SchemeProbeSet({ id }: { id: string }) {
  return (
    <Col data-probe-set={id}>
      <Text>Body copy</Text>
      <Text secondary>Secondary copy</Text>
      <Row flexWrap>
        <Button>Outline</Button>
        <Button filled>Filled</Button>
        <Button accent filled>Accent</Button>
        <Button accent>Accent outline</Button>
        <Button ghost>Ghost</Button>
      </Row>
      <Input aria-label={`${id} field`} defaultValue="Value" />
      <Input aria-label={`${id} empty field`} placeholder="Placeholder" />
      <Row flexWrap>
        <Checkbox aria-label={`${id} checked`} defaultChecked />
        <Checkbox aria-label={`${id} unchecked`} />
        <Switch aria-label={`${id} switch`} />
        <Radio aria-label={`${id} radio`} name={`${id}-scheme-radio`} />
      </Row>
      <Divider />
      <Card shadow><Text>Card copy</Text></Card>
      {/* an Alert's surface mixes two tokens by the scheme, and the gray on it follows the scheme too */}
      <Alert danger><Col><Text>Alert title</Text><Text>Alert copy</Text></Col></Alert>
      <Alert><Text>Neutral alert</Text><Button secondary>Dismiss</Button></Alert>
      <Section primary sm><Text>Section copy</Text></Section>
      {/* native controls the page did not style: the browser paints them in the scheme's system colors */}
      <Row flexWrap>
        <input aria-label={`${id} native field`} defaultValue="Native" />
        <select aria-label={`${id} native select`} defaultValue="a"><option value="a">Native</option></select>
      </Row>
    </Col>
  );
}

export function SystemSchemeFixtures() {
  const [modalOpen, setModalOpen] = useState(false);
  const [popupOpen, setPopupOpen] = useState(false);
  const anchorRef = useRef<HTMLButtonElement>(null);
  return (
    <section data-testid="system-scheme-section" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div data-scheme="page"><SchemeProbeSet id="page" /></div>
      <div data-scheme="ref-light" data-theme="light"><SchemeProbeSet id="ref-light" /></div>
      <div data-scheme="ref-dark" data-theme="dark"><SchemeProbeSet id="ref-dark" /></div>
      <div data-scheme="system" data-theme="system">
        <SchemeProbeSet id="system" />
        <Row flexWrap>
          <Button ref={anchorRef} data-testid="sys-popup-trigger" onClick={() => setPopupOpen(true)}>Popup</Button>
          <Popup anchorRef={anchorRef} open={popupOpen} onClose={() => setPopupOpen(false)} noAnimation aria-label="System popup" data-testid="sys-popup">
            <Text data-testid="sys-popup-text">Popup content</Text>
          </Popup>
          <Button data-testid="sys-modal-trigger" onClick={() => setModalOpen(true)}>Dialog</Button>
          <Modal open={modalOpen} onClose={() => setModalOpen(false)} noAnimation aria-label="System dialog" data-testid="sys-modal">
            <ModalBody><Text data-testid="sys-modal-text">Dialog content</Text></ModalBody>
          </Modal>
        </Row>
        <div data-scheme="system-dark" data-theme="dark"><SchemeProbeSet id="system-dark" /></div>
        <div data-scheme="system-light" data-theme="light"><SchemeProbeSet id="system-light" /></div>
      </div>
      {/* reference surfaces for the overlays: what a Card paints in each scheme */}
      <div data-theme="light"><Card data-testid="sys-ref-light-card"><Text data-testid="sys-ref-light-text">Light</Text></Card></div>
      <div data-theme="dark"><Card data-testid="sys-ref-dark-card"><Text data-testid="sys-ref-dark-text">Dark</Text></Card></div>
    </section>
  );
}
