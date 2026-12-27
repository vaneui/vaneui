import { useRef, useState } from 'react';
import {
  Badge,
  Button,
  Card,
  Code,
  Col,
  Container,
  Kbd,
  Mark,
  Menu,
  MenuItem,
  Modal,
  ModalBody,
  PageTitle,
  Popup,
  Row,
  Section,
  SectionTitle,
  Select,
  Text,
  Title,
  Tooltip,
} from '../../src';
import { namedInUrl } from './sections';

/**
 * The system's colors, read as a reader tells them apart (system-colors.spec.ts), and the
 * system's elevation and exported tokens compared with what the components paint
 * (elevation.spec.ts, token-export.spec.ts).
 *
 * Each set is drawn in a light and a dark `data-theme` region on a primary Section, the page
 * surface. Both sections draw only when `?sections=` names them (`namedInUrl`): the elevation set
 * keeps popups open, and neither is needed by the whole-page passes.
 */
export const SYSTEM_REGIONS = ['light', 'dark'] as const;
export const STATUS = ['accent', 'success', 'danger', 'warning', 'info'] as const;
export const SIZES = ['xs', 'sm', 'md', 'lg', 'xl'] as const;
type Size = typeof SIZES[number];
const size = (s: Size) => ({ [s]: true });

function ColorSet({ region }: { region: string }) {
  const t = (name: string) => `sys-${region}-${name}`;
  return (
    <Section primary data-testid={t('page')}>
      <Row flexWrap>
        {STATUS.map(a => (
          <Col key={a} noGap>
            <Badge {...{ [a]: true }} filled data-testid={t(`filled-badge-${a}`)}>{a} filled</Badge>
            <Button {...{ [a]: true }} filled data-testid={t(`filled-button-${a}`)}>{a} action</Button>
            <Badge {...{ [a]: true }} data-testid={t(`tint-badge-${a}`)}>{a} tint</Badge>
            <Text {...{ [a]: true }} data-testid={t(`text-${a}`)}>{a} text</Text>
          </Col>
        ))}
      </Row>
      <Row flexWrap>
        <Text primary data-testid={t('ink-primary')}>Primary text</Text>
        <Text secondary data-testid={t('ink-secondary')}>Secondary text</Text>
        <Text tertiary data-testid={t('ink-tertiary')}>Tertiary text</Text>
      </Row>
      <Card data-testid={t('card')}>
        <Text primary data-testid={t('card-ink-primary')}>Primary text on a Card</Text>
        <Text secondary data-testid={t('card-ink-secondary')}>Secondary text on a Card</Text>
        <Text tertiary data-testid={t('card-ink-tertiary')}>Tertiary text on a Card</Text>
      </Card>
      <Row flexWrap>
        <Card secondary data-testid={t('tint-secondary')}><Text data-testid={t('tint-secondary-text')}>Secondary text on its own tint</Text></Card>
        <Card tertiary data-testid={t('tint-tertiary')}><Text data-testid={t('tint-tertiary-text')}>Tertiary text on its own tint</Text></Card>
        <Card secondary href="#secondary" data-testid={t('link-secondary')}><Text data-testid={t('link-secondary-text')}>A linked secondary Card</Text></Card>
        <Card tertiary href="#tertiary" data-testid={t('link-tertiary')}><Text data-testid={t('link-tertiary-text')}>A linked tertiary Card</Text></Card>
      </Row>
      <div data-testid={t('small')}>
        <Code xs data-testid={t('code-xs')}>npm i</Code>{' '}
        <Kbd xs data-testid={t('kbd-xs')}>Ctrl</Kbd>{' '}
        <Mark xs data-testid={t('mark-xs')}>marked</Mark>
      </div>
    </Section>
  );
}

/** Colors: status fills, tints and text, the three text levels, the smallest code, key and mark. */
export function SystemColorFixtures() {
  if (!namedInUrl('SystemColorFixtures')) return <section data-testid="system-color-section" />;
  return (
    <section data-testid="system-color-section" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {SYSTEM_REGIONS.map(region => (
        <div key={region} data-testid={`sys-${region}`} data-theme={region}>
          <ColorSet region={region} />
        </div>
      ))}
    </section>
  );
}

function OpenPopup({ id, s }: { id: string; s: Size }) {
  const anchor = useRef<HTMLButtonElement>(null);
  return (
    <>
      <Button ref={anchor} data-testid={`${id}-anchor`}>Popup {s}</Button>
      <Popup {...size(s)} anchorRef={anchor} open noAnimation portal={false} aria-label={`Popup ${s}`} data-testid={id}>
        <Text>Popup {s}</Text>
      </Popup>
    </>
  );
}

function ModalAt({ id, s }: { id: string; s: Size }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button data-testid={`${id}-trigger`} onClick={() => setOpen(true)}>Dialog {s}</Button>
      <Modal {...size(s)} open={open} onClose={() => setOpen(false)} noAnimation aria-label={`Dialog ${s}`} data-testid={id}>
        <ModalBody><Text>Dialog {s}</Text></ModalBody>
      </Modal>
    </>
  );
}

function ElevationSet({ region }: { region: string }) {
  const t = (name: string) => `elev-${region}-${name}`;
  return (
    <Section primary data-testid={t('page')}>
      <Row flexWrap itemsStart>
        {SIZES.map(s => <Card key={s} {...size(s)} shadow data-testid={t(`card-${s}`)}><Text>Card {s}</Text></Card>)}
      </Row>
      <Row flexWrap>
        {(['sm', 'md', 'lg'] as const).map(s => (
          <Menu key={s} {...size(s)} data-testid={t(`menu-${s}`)} trigger={<Button data-testid={t(`menu-${s}-trigger`)}>Menu {s}</Button>}>
            <MenuItem>Rename</MenuItem>
            <MenuItem>Duplicate</MenuItem>
          </Menu>
        ))}
      </Row>
      <Row flexWrap>
        {(['xs', 'md', 'xl'] as const).map(s => (
          <Select key={s} {...size(s)} aria-label={`Select ${s}`} data-testid={t(`select-${s}`)}>
            <option>One</option>
            <option>Two</option>
          </Select>
        ))}
      </Row>
      <Row flexWrap>
        {(['xs', 'md', 'xl'] as const).map(s => <ModalAt key={s} id={t(`modal-${s}`)} s={s} />)}
      </Row>
      {/* the open floating surfaces go last, with room around them, so they cover no trigger */}
      <div style={{ padding: '120px 0 240px' }}>
        <Row flexWrap>
          {(['xs', 'md', 'xl'] as const).map(s => <OpenPopup key={s} id={t(`popup-${s}`)} s={s} />)}
          <Tooltip content="A hint" open portal={false} popupProps={{ 'data-testid': t('tooltip') } as Record<string, unknown>}>
            <Button data-testid={t('tooltip-trigger')}>Tooltip</Button>
          </Tooltip>
        </Row>
      </div>
    </Section>
  );
}

/** Elevation: a <Card shadow> at every size, open Popups, Menus, a Tooltip, Select lists and Modals. */
export function ElevationFixtures() {
  if (!namedInUrl('ElevationFixtures')) return <section data-testid="elevation-section" />;
  return (
    <section data-testid="elevation-section" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {SYSTEM_REGIONS.map(region => (
        <div key={region} data-testid={`elev-${region}`} data-theme={region}>
          <ElevationSet region={region} />
        </div>
      ))}
    </section>
  );
}

/** What tokens.json says, painted: type at every size, controls, corners, the disabled dimming. */
export function TokenExportFixtures() {
  if (!namedInUrl('TokenExportFixtures')) return <section data-testid="token-export-section" />;
  return (
    <section data-testid="token-export-section" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <Col>
        {SIZES.map(s => (
          <Col key={s}>
            <Text {...size(s)} data-testid={`tx-text-${s}`}>Text {s}</Text>
            <Title {...size(s)} data-testid={`tx-title-${s}`}>Title {s}</Title>
            <SectionTitle {...size(s)} data-testid={`tx-section-title-${s}`}>SectionTitle {s}</SectionTitle>
            <PageTitle {...size(s)} data-testid={`tx-page-title-${s}`}>PageTitle {s}</PageTitle>
          </Col>
        ))}
      </Col>
      <Row flexWrap itemsStart>
        {SIZES.map(s => <Button key={s} {...size(s)} data-testid={`tx-button-${s}`}>Button {s}</Button>)}
      </Row>
      <Row flexWrap itemsStart>
        {SIZES.map(s => <Card key={s} {...size(s)} rounded data-testid={`tx-card-${s}`}><Text>Card {s}</Text></Card>)}
      </Row>
      <Row flexWrap itemsStart>
        {SIZES.map(s => <Button key={s} {...size(s)} rounded data-testid={`tx-button-rounded-${s}`}>Rounded {s}</Button>)}
      </Row>
      <Col>
        {SIZES.map(s => <Container key={s} {...size(s)} data-testid={`tx-container-${s}`}><Text>Container {s}</Text></Container>)}
      </Col>
      <Row>
        <Button disabled data-testid="tx-button-disabled">Disabled</Button>
        <Button data-testid="tx-button-focus">Focus me</Button>
      </Row>
    </section>
  );
}
