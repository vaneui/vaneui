import React from 'react';
import {
  Avatar,
  Badge,
  Button,
  Card,
  Col,
  Field,
  IconButton,
  Input,
  Link,
  Menu,
  MenuItem,
  PopupTrigger,
  Row,
  Text,
  Textarea,
  Tooltip,
} from '../../src';

/** How the spec opens a case: a click, keyboard focus (Tab) or the pointer over the trigger. */
type OpenWith = 'click' | 'focus' | 'hover';

/** One trigger. The spec finds the trigger by `ta-<id>` and its popup by `ta-<id>-popup`. */
function Case({ id, open, children }: { id: string; open: OpenWith; children: React.ReactNode }) {
  return (
    <Row data-trigger-case={id} data-open={open}>
      {children}
    </Row>
  );
}

const popupOf = (id: string) => ({ 'data-testid': `ta-${id}-popup` }) as Record<string, unknown>;
const panel = <Text>Popup content</Text>;

/**
 * Trigger ARIA: the attributes a Menu, PopupTrigger or Tooltip adds to the element that opens it
 * depend on what that element is. A button gets aria-expanded and aria-haspopup, a text field only
 * aria-controls (a combobox gets the full set), and a Tooltip goes to the button of a Menu or a
 * PopupTrigger it wraps. Every case renders closed; trigger-aria.spec.ts opens each one and scans it.
 */
export function TriggerAriaFixtures() {
  return (
    <Col tag="section" data-testid="trigger-aria-section">
      {/* PopupTrigger around each kind of element */}
      <Case id="pt-button" open="click">
        <PopupTrigger popup={panel} popupProps={popupOf('pt-button')}>
          <Button data-testid="ta-pt-button">Filters</Button>
        </PopupTrigger>
      </Case>
      <Case id="pt-input" open="focus">
        <PopupTrigger triggerOnFocus popup={panel} popupProps={popupOf('pt-input')}>
          <Input data-testid="ta-pt-input" aria-label="Search" placeholder="Search" />
        </PopupTrigger>
      </Case>
      <Case id="pt-input-section" open="focus">
        <PopupTrigger triggerOnFocus popup={panel} popupProps={popupOf('pt-input-section')}>
          <Input data-testid="ta-pt-input-section" aria-label="Amount" startSection="$" />
        </PopupTrigger>
      </Case>
      <Case id="pt-textarea" open="focus">
        <PopupTrigger triggerOnFocus popup={panel} popupProps={popupOf('pt-textarea')}>
          <Textarea data-testid="ta-pt-textarea" aria-label="Comment" />
        </PopupTrigger>
      </Case>
      <Case id="pt-field" open="focus">
        <Field label="City">
          <PopupTrigger triggerOnFocus popup={panel} popupProps={popupOf('pt-field')}>
            <Input data-testid="ta-pt-field" />
          </PopupTrigger>
        </Field>
      </Case>
      <Case id="pt-combobox" open="focus">
        <PopupTrigger triggerOnFocus popup={panel} popupProps={popupOf('pt-combobox')}>
          <Input data-testid="ta-pt-combobox" role="combobox" aria-label="Country" />
        </PopupTrigger>
      </Case>
      <Case id="pt-native-combobox" open="focus">
        <PopupTrigger triggerOnFocus popup={panel} popupProps={popupOf('pt-native-combobox')}>
          <input data-testid="ta-pt-native-combobox" role="combobox" aria-label="Language" />
        </PopupTrigger>
      </Case>
      <Case id="pt-badge" open="click">
        <PopupTrigger popup={panel} popupProps={popupOf('pt-badge')}>
          <Badge data-testid="ta-pt-badge">3 new</Badge>
        </PopupTrigger>
      </Case>
      <Case id="pt-card" open="click">
        <PopupTrigger popup={panel} popupProps={{ ...popupOf('pt-card'), 'aria-label': 'Card details' }}>
          <Card data-testid="ta-pt-card">Card</Card>
        </PopupTrigger>
      </Case>
      <Case id="pt-avatar" open="hover">
        <PopupTrigger triggerOnHover popup={panel} popupProps={{ ...popupOf('pt-avatar'), 'aria-label': 'Ada Lovelace' }}>
          <Avatar data-testid="ta-pt-avatar" name="Ada Lovelace" />
        </PopupTrigger>
      </Case>
      <Case id="pt-link" open="click">
        <PopupTrigger popup={panel} popupProps={popupOf('pt-link')}>
          <Link data-testid="ta-pt-link" href="#preview">Preview</Link>
        </PopupTrigger>
      </Case>
      <Case id="pt-alertdialog" open="click">
        <PopupTrigger popup={panel} popupProps={{ ...popupOf('pt-alertdialog'), role: 'alertdialog' }}>
          <Button data-testid="ta-pt-alertdialog" danger>Delete</Button>
        </PopupTrigger>
      </Case>
      <Case id="pt-region" open="click">
        <PopupTrigger popup={panel} popupProps={{ ...popupOf('pt-region'), role: 'region', 'aria-label': 'Details' } as Record<string, unknown>}>
          <Button data-testid="ta-pt-region">Details</Button>
        </PopupTrigger>
      </Case>

      {/* Menu around each kind of element */}
      <Case id="menu-button" open="click">
        <Menu data-testid="ta-menu-button-popup" trigger={<Button data-testid="ta-menu-button">Actions</Button>}>
          <MenuItem>Edit</MenuItem>
        </Menu>
      </Case>
      <Case id="menu-badge" open="click">
        <Menu data-testid="ta-menu-badge-popup" aria-label="Status" trigger={<Badge data-testid="ta-menu-badge">Draft</Badge>}>
          <MenuItem>Publish</MenuItem>
        </Menu>
      </Case>
      <Case id="menu-avatar" open="click">
        <Menu data-testid="ta-menu-avatar-popup" aria-label="Account" trigger={<Avatar data-testid="ta-menu-avatar" name="Ada Lovelace" />}>
          <MenuItem>Sign out</MenuItem>
        </Menu>
      </Case>
      <Case id="menu-avatar-button" open="click">
        <Menu
          data-testid="ta-menu-avatar-button-popup"
          trigger={<IconButton data-testid="ta-menu-avatar-button" aria-label="Account" pill><Avatar sm name="Ada Lovelace" alt="" /></IconButton>}
        >
          <MenuItem>Sign out</MenuItem>
        </Menu>
      </Case>

      {/* A Tooltip one wrapper away from the button it describes */}
      <Case id="tooltip-in-menu" open="click">
        <Menu
          data-testid="ta-tooltip-in-menu-popup"
          trigger={(
            <Tooltip content="More actions" popupProps={popupOf('tooltip-in-menu-tip')}>
              <IconButton data-testid="ta-tooltip-in-menu" aria-label="More">⋯</IconButton>
            </Tooltip>
          )}
        >
          <MenuItem>Rename</MenuItem>
        </Menu>
      </Case>
      <Case id="tooltip-around-menu" open="click">
        <Tooltip content="More actions" popupProps={popupOf('tooltip-around-menu-tip')}>
          <Menu data-testid="ta-tooltip-around-menu-popup" trigger={<IconButton data-testid="ta-tooltip-around-menu" aria-label="More">⋯</IconButton>}>
            <MenuItem>Rename</MenuItem>
          </Menu>
        </Tooltip>
      </Case>
      <Case id="tooltip-around-popup" open="click">
        <Tooltip content="Saved filters" popupProps={popupOf('tooltip-around-popup-tip')}>
          <PopupTrigger popup={panel} popupProps={popupOf('tooltip-around-popup')}>
            <Button data-testid="ta-tooltip-around-popup">Filters</Button>
          </PopupTrigger>
        </Tooltip>
      </Case>
      <Case id="tooltip-input" open="focus">
        <Tooltip content="Press Enter to search" popupProps={popupOf('tooltip-input')}>
          <Input data-testid="ta-tooltip-input" aria-label="Find" />
        </Tooltip>
      </Case>
    </Col>
  );
}
