import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';

import { Menu, MenuItem, Button, PopupTrigger, Tooltip, Text, ThemeProvider, defaultTheme } from '../../index';
import { resetStackCount } from '../utils/stackingContext';
import { resetOverlayStack } from '../utils/overlayStack';
import { resetEscapeStack } from '../utils/escapeStack';

// An id given to a Menu, or to a PopupTrigger's or Tooltip's popup, becomes the popup's id; the
// trigger's aria-controls / aria-describedby must point at that id, not at the generated one.

const wrap = (ui: React.ReactElement) => <ThemeProvider theme={defaultTheme}>{ui}</ThemeProvider>;

beforeEach(() => {
  resetStackCount();
  resetOverlayStack();
  resetEscapeStack();
});

describe('Trigger references to a popup with its own id', () => {
  it('should point a Menu trigger at the id given to the Menu', () => {
    render(wrap(
      <Menu id="actions" open onOpenChange={() => {}} trigger={<Button>Actions</Button>}>
        <MenuItem>Edit</MenuItem>
      </Menu>
    ));
    expect(screen.getByRole('menu')).toHaveAttribute('id', 'actions');
    expect(screen.getByRole('button', { name: 'Actions' })).toHaveAttribute('aria-controls', 'actions');
  });

  it('should point a PopupTrigger trigger at popupProps.id', () => {
    render(wrap(
      <PopupTrigger open onOpenChange={() => {}} popup={<Text>Paid only</Text>} popupProps={{ id: 'filters' }}>
        <Button>Filters</Button>
      </PopupTrigger>
    ));
    expect(screen.getByRole('dialog')).toHaveAttribute('id', 'filters');
    expect(screen.getByRole('button', { name: 'Filters' })).toHaveAttribute('aria-controls', 'filters');
  });

  it.each([
    ['popupProps', { popupProps: { id: 'save-tip' } }],
    ['a direct id', { id: 'save-tip' }],
  ])('should describe a Tooltip trigger by the id given through %s', (_, idProps) => {
    render(wrap(
      <Tooltip content="Save the draft" open onOpenChange={() => {}} {...idProps}>
        <Button>Save</Button>
      </Tooltip>
    ));
    expect(screen.getByRole('tooltip')).toHaveAttribute('id', 'save-tip');
    expect(screen.getByRole('button', { name: 'Save' })).toHaveAttribute('aria-describedby', 'save-tip');
  });
});
