import '@testing-library/jest-dom';
import { useState } from 'react';
import { render, fireEvent, act } from '@testing-library/react';

import {
  Menu,
  MenuItem,
  MenuLabel,
  Button,
  Divider,
  Tooltip,
  ThemeProvider,
  defaultTheme
} from '../../index';

// Helper to render menu in a theme provider
function renderMenu(ui: React.ReactElement) {
  return render(
    <ThemeProvider theme={defaultTheme}>
      {ui}
    </ThemeProvider>
  );
}

// Use fake timers for transition-related tests
beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('Menu Component Tests', () => {

  describe('MenuItem', () => {
    it('should render as a button by default with role="menuitem"', () => {
      renderMenu(
        <Menu defaultOpen trigger={<Button>Trigger</Button>}>
          <MenuItem>Edit</MenuItem>
        </Menu>
      );

      const item = document.body.querySelector('[role="menuitem"]');
      expect(item).toBeInTheDocument();
      expect(item!.tagName).toBe('BUTTON');
      expect(item).toHaveAttribute('tabindex', '-1');
      expect(item).toHaveAttribute('data-menu-item', '');
      expect(item).toHaveAttribute('data-vane-type', 'ui');
      expect(item).toHaveAttribute('data-size', 'sm');
      // Default MenuItem has non-inherit appearance → emits data attributes
      expect(item).toHaveAttribute('data-appearance', 'primary');
      expect(item).toHaveAttribute('data-variant', 'outline');
    });

    it('should render as anchor tag when href is provided', () => {
      renderMenu(
        <Menu defaultOpen trigger={<Button>Trigger</Button>}>
          <MenuItem href="/settings">Settings</MenuItem>
        </Menu>
      );

      const item = document.body.querySelector('[role="menuitem"]');
      expect(item).toBeInTheDocument();
      expect(item!.tagName).toBe('A');
      expect(item).toHaveAttribute('href', '/settings');
    });

    it('should support size variants', () => {
      const sizes = ['xs', 'sm', 'md', 'lg', 'xl'] as const;

      sizes.forEach(size => {
        const sizeProps = { [size]: true };
        const { unmount } = renderMenu(
          <Menu defaultOpen trigger={<Button>Trigger</Button>}>
            <MenuItem {...sizeProps}>Item</MenuItem>
          </Menu>
        );

        const item = document.body.querySelector('[role="menuitem"]');
        expect(item).toHaveAttribute('data-size', size);
        unmount();
      });
    });

    it('should support appearance variants', () => {
      const appearances = ['primary', 'secondary', 'success', 'danger', 'warning', 'info'] as const;

      appearances.forEach(appearance => {
        const appearanceProps = { [appearance]: true };
        const { unmount } = renderMenu(
          <Menu defaultOpen trigger={<Button>Trigger</Button>}>
            <MenuItem {...appearanceProps}>Item</MenuItem>
          </Menu>
        );

        const item = document.body.querySelector('[role="menuitem"]');
        expect(item).toHaveAttribute('data-appearance', appearance);
        unmount();
      });
    });

    it('should not leak boolean props to DOM', () => {
      renderMenu(
        <Menu defaultOpen trigger={<Button>Trigger</Button>}>
          <MenuItem danger filled lg>Item</MenuItem>
        </Menu>
      );

      const item = document.body.querySelector('[role="menuitem"]');
      expect(item).toBeInTheDocument();
      // Boolean props should be consumed by theme, not rendered as HTML attributes
      expect(item).not.toHaveAttribute('danger');
      expect(item).not.toHaveAttribute('filled');
      expect(item).not.toHaveAttribute('lg');
    });

    it('should pass through HTML attributes', () => {
      renderMenu(
        <Menu defaultOpen trigger={<Button>Trigger</Button>}>
          <MenuItem data-testid="my-item" aria-label="Edit item">Edit</MenuItem>
        </Menu>
      );

      const item = document.body.querySelector('[data-testid="my-item"]');
      expect(item).toBeInTheDocument();
      expect(item).toHaveAttribute('aria-label', 'Edit item');
    });

    it('should forward refs', () => {
      const ref = { current: null as HTMLElement | null };
      renderMenu(
        <Menu defaultOpen trigger={<Button>Trigger</Button>}>
          <MenuItem ref={ref}>Edit</MenuItem>
        </Menu>
      );

      expect(ref.current).toBeInstanceOf(HTMLElement);
      expect(ref.current!.tagName).toBe('BUTTON');
    });

    it('should set disabled attributes when disabled', () => {
      renderMenu(
        <Menu defaultOpen trigger={<Button>Trigger</Button>}>
          <MenuItem disabled>Disabled Item</MenuItem>
        </Menu>
      );

      const item = document.body.querySelector('[role="menuitem"]');
      // Theme system generates data-disabled="true"
      expect(item).toHaveAttribute('data-disabled', 'true');
      expect(item).toHaveAttribute('aria-disabled', 'true');
    });

    it('should include SVG protection classes', () => {
      renderMenu(
        <Menu defaultOpen trigger={<Button>Trigger</Button>}>
          <MenuItem>Edit</MenuItem>
        </Menu>
      );

      const item = document.body.querySelector('[role="menuitem"]');
      expect(item).toHaveClass('[&_svg]:pointer-events-none');
      expect(item).toHaveClass('[&_svg]:shrink-0');
    });

    it('should include vane-menu-item class for CSS icon sizing', () => {
      renderMenu(
        <Menu defaultOpen trigger={<Button>Trigger</Button>}>
          <MenuItem>Edit</MenuItem>
        </Menu>
      );

      const item = document.body.querySelector('[role="menuitem"]');
      expect(item).toHaveClass('vane-menu-item');
    });

    it('should NOT include bg-(--bg-color) class (transparent idle background)', () => {
      renderMenu(
        <Menu defaultOpen trigger={<Button>Trigger</Button>}>
          <MenuItem>Edit</MenuItem>
        </Menu>
      );

      const item = document.body.querySelector('[role="menuitem"]');
      expect(item).not.toHaveClass('bg-(--bg-color)');
    });

    it('should include hover:bg-(--bg-hover-color) class', () => {
      renderMenu(
        <Menu defaultOpen trigger={<Button>Trigger</Button>}>
          <MenuItem>Edit</MenuItem>
        </Menu>
      );

      const item = document.body.querySelector('[role="menuitem"]');
      expect(item).toHaveClass('hover:bg-(--bg-hover-color)');
    });

    it('should not fire onClick when disabled', () => {
      const onClick = jest.fn();
      renderMenu(
        <Menu defaultOpen trigger={<Button>Trigger</Button>}>
          <MenuItem disabled onClick={onClick}>Disabled</MenuItem>
        </Menu>
      );

      const item = document.body.querySelector('[role="menuitem"]') as HTMLElement;
      fireEvent.click(item);
      expect(onClick).not.toHaveBeenCalled();
    });
  });

  describe('Menu open/close', () => {
    it('should not render menu dropdown when closed', () => {
      renderMenu(
        <Menu trigger={<Button>Trigger</Button>}>
          <MenuItem>Item</MenuItem>
        </Menu>
      );

      const menu = document.body.querySelector('[role="menu"]');
      expect(menu).not.toBeInTheDocument();
    });

    it('should render menu dropdown when defaultOpen is true', () => {
      renderMenu(
        <Menu defaultOpen trigger={<Button>Trigger</Button>}>
          <MenuItem>Item</MenuItem>
        </Menu>
      );

      const menu = document.body.querySelector('[role="menu"]');
      expect(menu).toBeInTheDocument();
    });

    it('should toggle menu on trigger click', () => {
      const { container } = renderMenu(
        <Menu trigger={<Button>Trigger</Button>}>
          <MenuItem>Item</MenuItem>
        </Menu>
      );

      const trigger = container.querySelector('button') as HTMLElement;
      expect(document.body.querySelector('[role="menu"]')).not.toBeInTheDocument();

      // Open
      fireEvent.click(trigger);
      expect(document.body.querySelector('[role="menu"]')).toBeInTheDocument();

      // Close — trigger sets open=false, Popup transitions out
      fireEvent.click(trigger);
      // Advance timers past the transition duration
      act(() => { jest.advanceTimersByTime(300); });
      expect(document.body.querySelector('[role="menu"]')).not.toBeInTheDocument();
    });

    it('should close menu when item is clicked', () => {
      const onClick = jest.fn();
      renderMenu(
        <Menu defaultOpen trigger={<Button>Trigger</Button>}>
          <MenuItem onClick={onClick}>Edit</MenuItem>
        </Menu>
      );

      const item = document.body.querySelector('[role="menuitem"]') as HTMLElement;
      fireEvent.click(item);
      expect(onClick).toHaveBeenCalled();
      act(() => { jest.advanceTimersByTime(300); });
      expect(document.body.querySelector('[role="menu"]')).not.toBeInTheDocument();
    });

    it('should not close menu when closeOnItemClick is false', () => {
      renderMenu(
        <Menu defaultOpen closeOnItemClick={false} trigger={<Button>Trigger</Button>}>
          <MenuItem>Edit</MenuItem>
        </Menu>
      );

      const item = document.body.querySelector('[role="menuitem"]') as HTMLElement;
      fireEvent.click(item);
      expect(document.body.querySelector('[role="menu"]')).toBeInTheDocument();
    });

    it('should support per-item closeMenuOnClick override', () => {
      renderMenu(
        <Menu defaultOpen trigger={<Button>Trigger</Button>}>
          <MenuItem closeMenuOnClick={false}>Stay Open</MenuItem>
          <MenuItem>Close</MenuItem>
        </Menu>
      );

      const items = document.body.querySelectorAll('[role="menuitem"]');
      // Click item with closeMenuOnClick=false — menu stays open
      fireEvent.click(items[0] as HTMLElement);
      expect(document.body.querySelector('[role="menu"]')).toBeInTheDocument();

      // Click second item — menu closes
      fireEvent.click(items[1] as HTMLElement);
      act(() => { jest.advanceTimersByTime(300); });
      expect(document.body.querySelector('[role="menu"]')).not.toBeInTheDocument();
    });
  });

  describe('ARIA', () => {
    it('should set aria-haspopup and aria-expanded on trigger', () => {
      const { container } = renderMenu(
        <Menu trigger={<Button>Trigger</Button>}>
          <MenuItem>Item</MenuItem>
        </Menu>
      );

      const trigger = container.querySelector('button') as HTMLElement;
      expect(trigger).toHaveAttribute('aria-haspopup', 'menu');
      expect(trigger).toHaveAttribute('aria-expanded', 'false');

      fireEvent.click(trigger);
      expect(trigger).toHaveAttribute('aria-expanded', 'true');
    });

    it('should set role="menu" on dropdown', () => {
      renderMenu(
        <Menu defaultOpen trigger={<Button>Trigger</Button>}>
          <MenuItem>Item</MenuItem>
        </Menu>
      );

      const menu = document.body.querySelector('[role="menu"]');
      expect(menu).toBeInTheDocument();
      expect(menu).toHaveAttribute('aria-orientation', 'vertical');
    });

    it('should have aria-controls on trigger matching menu popup id', () => {
      const { container } = renderMenu(
        <Menu defaultOpen trigger={<Button>Trigger</Button>}>
          <MenuItem>Item</MenuItem>
        </Menu>
      );

      const trigger = container.querySelector('[aria-haspopup="menu"]') as HTMLElement;
      const menu = document.body.querySelector('[role="menu"]') as HTMLElement;

      expect(trigger).toHaveAttribute('aria-controls', menu.id);
    });
  });

  describe('Keyboard navigation', () => {
    it('should navigate items with ArrowDown/ArrowUp', () => {
      renderMenu(
        <Menu defaultOpen trigger={<Button>Trigger</Button>}>
          <MenuItem data-testid="item-1">Item 1</MenuItem>
          <MenuItem data-testid="item-2">Item 2</MenuItem>
          <MenuItem data-testid="item-3">Item 3</MenuItem>
        </Menu>
      );

      const items = document.body.querySelectorAll('[role="menuitem"]');
      // Focus on first item
      (items[0] as HTMLElement).focus();

      // Arrow down to second
      fireEvent.keyDown(items[0] as HTMLElement, { key: 'ArrowDown' });
      expect(document.activeElement).toBe(items[1]);

      // Arrow down to third
      fireEvent.keyDown(items[1] as HTMLElement, { key: 'ArrowDown' });
      expect(document.activeElement).toBe(items[2]);

      // Arrow up back to second
      fireEvent.keyDown(items[2] as HTMLElement, { key: 'ArrowUp' });
      expect(document.activeElement).toBe(items[1]);
    });

    it('should loop navigation when loop is true', () => {
      renderMenu(
        <Menu defaultOpen loop trigger={<Button>Trigger</Button>}>
          <MenuItem data-testid="item-1">Item 1</MenuItem>
          <MenuItem data-testid="item-2">Item 2</MenuItem>
        </Menu>
      );

      const items = document.body.querySelectorAll('[role="menuitem"]');

      // Focus last item, ArrowDown should loop to first
      (items[1] as HTMLElement).focus();
      fireEvent.keyDown(items[1] as HTMLElement, { key: 'ArrowDown' });
      expect(document.activeElement).toBe(items[0]);

      // Focus first item, ArrowUp should loop to last
      fireEvent.keyDown(items[0] as HTMLElement, { key: 'ArrowUp' });
      expect(document.activeElement).toBe(items[1]);
    });

    it('should jump to first/last with Home/End', () => {
      renderMenu(
        <Menu defaultOpen trigger={<Button>Trigger</Button>}>
          <MenuItem>Item 1</MenuItem>
          <MenuItem>Item 2</MenuItem>
          <MenuItem>Item 3</MenuItem>
        </Menu>
      );

      const items = document.body.querySelectorAll('[role="menuitem"]');
      (items[1] as HTMLElement).focus();

      // Home jumps to first
      fireEvent.keyDown(items[1] as HTMLElement, { key: 'Home' });
      expect(document.activeElement).toBe(items[0]);

      // End jumps to last
      fireEvent.keyDown(items[0] as HTMLElement, { key: 'End' });
      expect(document.activeElement).toBe(items[2]);
    });

    it('should skip disabled items in navigation', () => {
      renderMenu(
        <Menu defaultOpen trigger={<Button>Trigger</Button>}>
          <MenuItem data-testid="item-1">Item 1</MenuItem>
          <MenuItem disabled data-testid="item-2">Item 2 (disabled)</MenuItem>
          <MenuItem data-testid="item-3">Item 3</MenuItem>
        </Menu>
      );

      const items = document.body.querySelectorAll('[data-menu-item]:not([data-disabled])');
      expect(items).toHaveLength(2);

      // Focus first non-disabled, ArrowDown should skip to third
      (items[0] as HTMLElement).focus();
      fireEvent.keyDown(items[0] as HTMLElement, { key: 'ArrowDown' });
      expect(document.activeElement).toBe(items[1]);
    });

    it('should activate item with Enter', () => {
      const onClick = jest.fn();
      renderMenu(
        <Menu defaultOpen trigger={<Button>Trigger</Button>}>
          <MenuItem onClick={onClick}>Edit</MenuItem>
        </Menu>
      );

      const item = document.body.querySelector('[role="menuitem"]') as HTMLElement;
      (item as HTMLElement).focus();
      fireEvent.keyDown(item, { key: 'Enter' });
      expect(onClick).toHaveBeenCalled();
    });

    it('should open menu on ArrowDown from trigger', () => {
      const { container } = renderMenu(
        <Menu trigger={<Button>Trigger</Button>}>
          <MenuItem>Item</MenuItem>
        </Menu>
      );

      const trigger = container.querySelector('button') as HTMLElement;
      fireEvent.keyDown(trigger, { key: 'ArrowDown' });
      expect(document.body.querySelector('[role="menu"]')).toBeInTheDocument();
    });

    it('should focus first enabled item when opened with ArrowDown', () => {
      const { container } = renderMenu(
        <Menu trigger={<Button>Trigger</Button>}>
          <MenuItem>Item 1</MenuItem>
          <MenuItem>Item 2</MenuItem>
          <MenuItem>Item 3</MenuItem>
        </Menu>
      );

      const trigger = container.querySelector('button') as HTMLElement;
      fireEvent.keyDown(trigger, { key: 'ArrowDown' });

      // focus is applied in a requestAnimationFrame
      act(() => { jest.advanceTimersByTime(50); });
      const items = document.body.querySelectorAll('[role="menuitem"]');
      expect(document.activeElement).toBe(items[0]);
    });

    it('should open menu and focus last enabled item on ArrowUp from trigger', () => {
      const { container } = renderMenu(
        <Menu trigger={<Button>Trigger</Button>}>
          <MenuItem>Item 1</MenuItem>
          <MenuItem>Item 2</MenuItem>
          <MenuItem>Item 3</MenuItem>
        </Menu>
      );

      const trigger = container.querySelector('button') as HTMLElement;
      fireEvent.keyDown(trigger, { key: 'ArrowUp' });
      expect(document.body.querySelector('[role="menu"]')).toBeInTheDocument();

      act(() => { jest.advanceTimersByTime(50); });
      const items = document.body.querySelectorAll('[role="menuitem"]');
      expect(document.activeElement).toBe(items[2]);
    });

    it('should skip a disabled last item when opening with ArrowUp', () => {
      const { container } = renderMenu(
        <Menu trigger={<Button>Trigger</Button>}>
          <MenuItem>Item 1</MenuItem>
          <MenuItem>Item 2</MenuItem>
          <MenuItem disabled>Item 3 (disabled)</MenuItem>
        </Menu>
      );

      const trigger = container.querySelector('button') as HTMLElement;
      fireEvent.keyDown(trigger, { key: 'ArrowUp' });

      act(() => { jest.advanceTimersByTime(50); });
      const items = document.body.querySelectorAll('[role="menuitem"]');
      expect(document.activeElement).toBe(items[1]);
    });

    // Enter and Space reach the trigger as a click.
    it.each<[string, (trigger: HTMLElement) => void, string]>([
      ['a click', (trigger) => fireEvent.click(trigger), 'Item 1'],
      ['ArrowDown', (trigger) => fireEvent.keyDown(trigger, { key: 'ArrowDown' }), 'Item 1'],
      ['ArrowUp', (trigger) => fireEvent.keyDown(trigger, { key: 'ArrowUp' }), 'Item 3'],
    ])('should choose the first focus by %s alone after an ArrowUp that Escape took back', (_, openWith, focused) => {
      const { getByRole } = renderMenu(
        <Menu trigger={<Button>Trigger</Button>}>
          <MenuItem>Item 1</MenuItem>
          <MenuItem>Item 2</MenuItem>
          <MenuItem>Item 3</MenuItem>
        </Menu>
      );
      const trigger = getByRole('button', { name: 'Trigger' });
      trigger.focus();

      // no time passes in between, so the menu closes before the frame that takes the first focus
      fireEvent.keyDown(trigger, { key: 'ArrowUp' });
      expect(getByRole('menu')).toBeInTheDocument();
      fireEvent.keyDown(trigger, { key: 'Escape' });
      act(() => { jest.advanceTimersByTime(400); });
      expect(document.body.querySelector('[role="menu"]')).not.toBeInTheDocument();
      expect(document.activeElement).toBe(trigger);

      openWith(trigger);
      act(() => { jest.advanceTimersByTime(50); });
      expect(document.activeElement).toBe(getByRole('menuitem', { name: focused }));
    });

    // Such an opening sends the trigger no click or key that would choose the first focus again.
    it('should focus the first item when the app opens it after an ArrowUp that Escape took back', () => {
      function OpenedByTheApp() {
        const [open, setOpen] = useState(false);
        return (
          <>
            <Menu open={open} onOpenChange={setOpen} trigger={<Button>Trigger</Button>}>
              <MenuItem>Item 1</MenuItem>
              <MenuItem>Item 2</MenuItem>
              <MenuItem>Item 3</MenuItem>
            </Menu>
            <Button onClick={() => setOpen(true)}>Show the menu</Button>
          </>
        );
      }
      const { getByRole, queryByRole } = renderMenu(<OpenedByTheApp />);
      const trigger = getByRole('button', { name: 'Trigger' });
      trigger.focus();

      // no time passes in between, so the menu closes before the frame that takes the first focus
      fireEvent.keyDown(trigger, { key: 'ArrowUp' });
      expect(getByRole('menu')).toBeInTheDocument();
      fireEvent.keyDown(trigger, { key: 'Escape' });
      act(() => { jest.advanceTimersByTime(400); });
      expect(queryByRole('menu')).not.toBeInTheDocument();

      fireEvent.click(getByRole('button', { name: 'Show the menu' }));
      act(() => { jest.advanceTimersByTime(50); });
      expect(document.activeElement).toBe(getByRole('menuitem', { name: 'Item 1' }));
    });

    it('should focus the first item on a click after an ArrowUp that the app ignored', () => {
      const mayChange = jest.fn((_open: boolean) => true).mockReturnValueOnce(false);
      function IgnoresTheFirstRequest() {
        const [open, setOpen] = useState(false);
        return (
          <Menu
            open={open}
            onOpenChange={(next) => { if (mayChange(next)) setOpen(next); }}
            trigger={<Button>Trigger</Button>}
          >
            <MenuItem>Item 1</MenuItem>
            <MenuItem>Item 2</MenuItem>
            <MenuItem>Item 3</MenuItem>
          </Menu>
        );
      }
      const { getByRole, queryByRole } = renderMenu(<IgnoresTheFirstRequest />);
      const trigger = getByRole('button', { name: 'Trigger' });

      fireEvent.keyDown(trigger, { key: 'ArrowUp' });
      act(() => { jest.advanceTimersByTime(50); });
      expect(mayChange.mock.calls).toEqual([[true]]);
      expect(queryByRole('menu')).not.toBeInTheDocument();

      fireEvent.click(trigger);
      act(() => { jest.advanceTimersByTime(50); });
      expect(document.activeElement).toBe(getByRole('menuitem', { name: 'Item 1' }));
    });
  });

  describe('Typeahead', () => {
    // flush the focus-on-open requestAnimationFrame so focus starts on item 0
    function renderOpenMenu(items: React.ReactNode) {
      const result = renderMenu(
        <Menu defaultOpen trigger={<Button>Trigger</Button>}>
          {items}
        </Menu>
      );
      act(() => { jest.advanceTimersByTime(50); });
      return result;
    }

    it('should focus the next item starting with the typed character', () => {
      renderOpenMenu(
        <>
          <MenuItem>Edit</MenuItem>
          <MenuItem>Duplicate</MenuItem>
          <MenuItem>Delete</MenuItem>
        </>
      );

      const items = document.body.querySelectorAll('[role="menuitem"]');
      expect(document.activeElement).toBe(items[0]);

      fireEvent.keyDown(items[0] as HTMLElement, { key: 'd' });
      expect(document.activeElement).toBe(items[1]);
    });

    it('should advance and wrap on repeated presses of the same character', () => {
      renderOpenMenu(
        <>
          <MenuItem>Edit</MenuItem>
          <MenuItem>Duplicate</MenuItem>
          <MenuItem>Delete</MenuItem>
        </>
      );

      const items = document.body.querySelectorAll('[role="menuitem"]');

      fireEvent.keyDown(items[0] as HTMLElement, { key: 'd' });
      expect(document.activeElement).toBe(items[1]); // Duplicate

      fireEvent.keyDown(items[1] as HTMLElement, { key: 'd' });
      expect(document.activeElement).toBe(items[2]); // Delete

      // wraps back past non-matching Edit
      fireEvent.keyDown(items[2] as HTMLElement, { key: 'd' });
      expect(document.activeElement).toBe(items[1]); // Duplicate again
    });

    it('should be case-insensitive', () => {
      renderOpenMenu(
        <>
          <MenuItem>Edit</MenuItem>
          <MenuItem>Delete</MenuItem>
        </>
      );

      const items = document.body.querySelectorAll('[role="menuitem"]');
      fireEvent.keyDown(items[0] as HTMLElement, { key: 'D' });
      expect(document.activeElement).toBe(items[1]);
    });

    it('should skip disabled items', () => {
      renderOpenMenu(
        <>
          <MenuItem>Edit</MenuItem>
          <MenuItem disabled>Disabled match</MenuItem>
          <MenuItem>Delete</MenuItem>
        </>
      );

      const items = document.body.querySelectorAll('[role="menuitem"]');
      fireEvent.keyDown(items[0] as HTMLElement, { key: 'd' });
      expect(document.activeElement).toBe(items[2]);
    });

    it('should accumulate a multi-character prefix', () => {
      renderOpenMenu(
        <>
          <MenuItem>Edit</MenuItem>
          <MenuItem>Duplicate</MenuItem>
          <MenuItem>Delete</MenuItem>
        </>
      );

      const items = document.body.querySelectorAll('[role="menuitem"]');

      fireEvent.keyDown(items[0] as HTMLElement, { key: 'd' });
      expect(document.activeElement).toBe(items[1]); // 'd' → Duplicate

      fireEvent.keyDown(items[1] as HTMLElement, { key: 'e' });
      expect(document.activeElement).toBe(items[2]); // 'de' → Delete
    });

    it('should reset the buffer after the typeahead timeout', () => {
      renderOpenMenu(
        <>
          <MenuItem>Edit</MenuItem>
          <MenuItem>Duplicate</MenuItem>
          <MenuItem>Delete</MenuItem>
        </>
      );

      const items = document.body.querySelectorAll('[role="menuitem"]');

      fireEvent.keyDown(items[0] as HTMLElement, { key: 'd' });
      expect(document.activeElement).toBe(items[1]);

      // buffer expires — next key starts a fresh prefix
      act(() => { jest.advanceTimersByTime(600); });
      fireEvent.keyDown(items[1] as HTMLElement, { key: 'e' });
      expect(document.activeElement).toBe(items[0]); // 'e' → Edit (not 'de')
    });

    it('should activate the focused item on Space without entering the typeahead buffer', () => {
      const onClick = jest.fn();
      // the menu stays open after Space, so the next key can show what the typeahead holds
      renderOpenMenu(
        <>
          <MenuItem closeMenuOnClick={false} onClick={onClick}>Edit</MenuItem>
          <MenuItem closeMenuOnClick={false}>Duplicate</MenuItem>
          <MenuItem closeMenuOnClick={false}>Delete</MenuItem>
        </>
      );

      const items = document.body.querySelectorAll('[role="menuitem"]');
      expect(document.activeElement).toBe(items[0]);

      // Space activates the focused item (isTypeaheadKey excludes ' ')...
      fireEvent.keyDown(items[0] as HTMLElement, { key: ' ' });
      expect(onClick).toHaveBeenCalledTimes(1);
      // ...without moving focus via typeahead
      expect(document.activeElement).toBe(items[0]);

      // a Space in the typeahead would make this query " d", which matches nothing
      fireEvent.keyDown(items[0] as HTMLElement, { key: 'd' });
      expect(document.activeElement).toBe(items[1]);
    });
  });

  describe('Integration', () => {
    it('should work with Divider separators', () => {
      renderMenu(
        <Menu defaultOpen trigger={<Button>Trigger</Button>}>
          <MenuItem>Edit</MenuItem>
          <MenuItem>Copy</MenuItem>
          <Divider />
          <MenuItem danger>Delete</MenuItem>
        </Menu>
      );

      const items = document.body.querySelectorAll('[role="menuitem"]');
      expect(items).toHaveLength(3);

      // Divider renders with vane-divider class, menu context applies compact styling
      const divider = document.body.querySelector('[data-menu-dropdown] .vane-divider');
      expect(divider).toBeInTheDocument();
    });
  });

  describe('Controlled mode', () => {
    it('should respect controlled open prop', () => {
      const { rerender } = render(
        <ThemeProvider theme={defaultTheme}>
          <Menu open={false} trigger={<Button>Trigger</Button>}>
            <MenuItem>Item</MenuItem>
          </Menu>
        </ThemeProvider>
      );

      expect(document.body.querySelector('[role="menu"]')).not.toBeInTheDocument();

      rerender(
        <ThemeProvider theme={defaultTheme}>
          <Menu open={true} trigger={<Button>Trigger</Button>}>
            <MenuItem>Item</MenuItem>
          </Menu>
        </ThemeProvider>
      );

      expect(document.body.querySelector('[role="menu"]')).toBeInTheDocument();
    });
  });

  describe('Divider in Menu', () => {
    it('should render a Divider between menu items', () => {
      renderMenu(
        <Menu defaultOpen trigger={<Button>Trigger</Button>}>
          <MenuItem>Edit</MenuItem>
          <Divider role="separator" />
          <MenuItem>Delete</MenuItem>
        </Menu>
      );

      const separator = document.body.querySelector('[role="separator"]');
      expect(separator).toBeInTheDocument();
      expect(separator).toHaveClass('vane-divider');
      expect(separator).toHaveAttribute('data-vane-type', 'layout');
    });
  });

  describe('Divider scoped theme', () => {
    it('should apply menu divider theme automatically (sm size, padding)', () => {
      renderMenu(
        <Menu defaultOpen trigger={<Button>Trigger</Button>}>
          <MenuItem>Edit</MenuItem>
          <Divider />
          <MenuItem>Delete</MenuItem>
        </Menu>
      );

      const divider = document.body.querySelector('[data-menu-dropdown] .vane-divider');
      expect(divider).toBeInTheDocument();
      // Menu divider defaults: sm size, padding enabled
      expect(divider).toHaveAttribute('data-size', 'sm');
    });
  });

  describe('MenuLabel', () => {
    it('should render with role="presentation"', () => {
      renderMenu(
        <Menu defaultOpen trigger={<Button>Trigger</Button>}>
          <MenuLabel>Actions</MenuLabel>
          <MenuItem>Edit</MenuItem>
        </Menu>
      );

      const label = document.body.querySelector('[role="presentation"]');
      expect(label).toBeInTheDocument();
      expect(label).toHaveClass('vane-menu-label');
      expect(label).toHaveAttribute('data-vane-type', 'ui');
      expect(label).toHaveTextContent('Actions');
    });

    it('dims with `disabled`, like the disabled items it heads, and leaks no disabled attribute', () => {
      renderMenu(
        <Menu defaultOpen trigger={<Button>Trigger</Button>}>
          <MenuLabel disabled>Archived</MenuLabel>
          <MenuLabel>Active</MenuLabel>
        </Menu>
      );

      const [dimmed, plain] = Array.from(document.body.querySelectorAll('.vane-menu-label'));
      expect(dimmed).toHaveClass('opacity-(--disabled-opacity)');
      expect(dimmed).not.toHaveAttribute('disabled');
      expect(plain).not.toHaveClass('opacity-(--disabled-opacity)');
    });

    it('should render as div by default (non-interactive)', () => {
      renderMenu(
        <Menu defaultOpen trigger={<Button>Trigger</Button>}>
          <MenuLabel>Section</MenuLabel>
        </Menu>
      );

      const label = document.body.querySelector('.vane-menu-label');
      expect(label).toBeInTheDocument();
      expect(label!.tagName).toBe('DIV');
    });

    it('should default to secondary appearance', () => {
      renderMenu(
        <Menu defaultOpen trigger={<Button>Trigger</Button>}>
          <MenuLabel>Section</MenuLabel>
        </Menu>
      );

      const label = document.body.querySelector('.vane-menu-label');
      expect(label).toHaveAttribute('data-appearance', 'secondary');
    });

    it('should default to sm size', () => {
      renderMenu(
        <Menu defaultOpen trigger={<Button>Trigger</Button>}>
          <MenuLabel>Section</MenuLabel>
        </Menu>
      );

      const label = document.body.querySelector('.vane-menu-label');
      expect(label).toHaveAttribute('data-size', 'sm');
    });

    it('should forward refs', () => {
      const ref = { current: null as HTMLElement | null };
      renderMenu(
        <Menu defaultOpen trigger={<Button>Trigger</Button>}>
          <MenuLabel ref={ref}>Section</MenuLabel>
        </Menu>
      );

      expect(ref.current).toBeInstanceOf(HTMLElement);
    });

    it('should not leak boolean props to DOM', () => {
      renderMenu(
        <Menu defaultOpen trigger={<Button>Trigger</Button>}>
          <MenuLabel danger lg>Section</MenuLabel>
        </Menu>
      );

      const label = document.body.querySelector('.vane-menu-label');
      expect(label).toBeInTheDocument();
      expect(label).not.toHaveAttribute('danger');
      expect(label).not.toHaveAttribute('lg');
    });

    it('should include SVG protection classes', () => {
      renderMenu(
        <Menu defaultOpen trigger={<Button>Trigger</Button>}>
          <MenuLabel>Section</MenuLabel>
        </Menu>
      );

      const label = document.body.querySelector('.vane-menu-label');
      expect(label).toHaveClass('[&_svg]:pointer-events-none');
      expect(label).toHaveClass('[&_svg]:shrink-0');
    });

    it('should include vane-menu-label class for CSS icon sizing', () => {
      renderMenu(
        <Menu defaultOpen trigger={<Button>Trigger</Button>}>
          <MenuLabel>Section</MenuLabel>
        </Menu>
      );

      const label = document.body.querySelector('.vane-menu-label');
      expect(label).toHaveClass('vane-menu-label');
    });

    it('should have no background classes (base, hover, or active)', () => {
      renderMenu(
        <Menu defaultOpen trigger={<Button>Trigger</Button>}>
          <MenuLabel>Section</MenuLabel>
        </Menu>
      );

      const label = document.body.querySelector('.vane-menu-label');
      expect(label).not.toHaveClass('bg-(--bg-color)');
      expect(label).not.toHaveClass('hover:bg-(--bg-hover-color)');
      expect(label).not.toHaveClass('active:bg-(--bg-active-color)');
    });

    it('should still apply text color from appearance', () => {
      renderMenu(
        <Menu defaultOpen trigger={<Button>Trigger</Button>}>
          <MenuLabel>Section</MenuLabel>
        </Menu>
      );

      const label = document.body.querySelector('.vane-menu-label');
      expect(label).toHaveClass('text-(--text-color)');
    });

    it('should accept size override', () => {
      renderMenu(
        <Menu defaultOpen trigger={<Button>Trigger</Button>}>
          <MenuLabel lg>Section</MenuLabel>
        </Menu>
      );

      const label = document.body.querySelector('.vane-menu-label');
      expect(label).toHaveAttribute('data-size', 'lg');
    });

    it('should accept appearance override', () => {
      renderMenu(
        <Menu defaultOpen trigger={<Button>Trigger</Button>}>
          <MenuLabel danger>Section</MenuLabel>
        </Menu>
      );

      const label = document.body.querySelector('.vane-menu-label');
      expect(label).toHaveAttribute('data-appearance', 'danger');
    });

    it('should differ from MenuItem which has hover background', () => {
      renderMenu(
        <Menu defaultOpen trigger={<Button>Trigger</Button>}>
          <MenuLabel>Label</MenuLabel>
          <MenuItem>Item</MenuItem>
        </Menu>
      );

      const label = document.body.querySelector('.vane-menu-label');
      const item = document.body.querySelector('[role="menuitem"]');

      // MenuItem has hover bg, MenuLabel does not
      expect(item).toHaveClass('hover:bg-(--bg-hover-color)');
      expect(label).not.toHaveClass('hover:bg-(--bg-hover-color)');
    });
  });

  describe('Menu dropdown', () => {
    it('should render as a popup with data-menu-dropdown attribute', () => {
      renderMenu(
        <Menu defaultOpen trigger={<Button>Trigger</Button>}>
          <MenuItem>Item</MenuItem>
        </Menu>
      );

      const menu = document.body.querySelector('[role="menu"]');
      expect(menu).toBeInTheDocument();
      // Menu renders as Popup with menu-specific defaults and attribute
      expect(menu).toHaveClass('vane-popup');
      expect(menu).toHaveAttribute('data-menu-dropdown');
    });

    it('should apply menu popup defaults from theme (not hardcoded props)', () => {
      renderMenu(
        <Menu defaultOpen trigger={<Button>Trigger</Button>}>
          <MenuItem>Item</MenuItem>
        </Menu>
      );

      const menu = document.body.querySelector('[role="menu"]');
      expect(menu).toBeInTheDocument();
      // from defaultMenuPopupTheme through the provider, not from props on the Popup
      expect(menu).toHaveAttribute('data-size', 'md');
      expect(menu).toHaveAttribute('data-appearance', 'primary');
      expect(menu).toHaveAttribute('data-variant', 'outline');
    });

    it('should apply min-width class by default (from menuPopupDefaults)', () => {
      renderMenu(
        <Menu defaultOpen trigger={<Button>Trigger</Button>}>
          <MenuItem>Item</MenuItem>
        </Menu>
      );

      const menu = document.body.querySelector('[role="menu"]');
      expect(menu).toHaveClass('min-w-(--popup-min-w)');
    });

    it('should allow overriding menu popup defaults via ThemeProvider', () => {
      render(
        <ThemeProvider theme={defaultTheme} themeDefaults={{
          menu: { popup: { lg: true, secondary: true } }
        }}>
          <Menu defaultOpen trigger={<Button>Trigger</Button>}>
            <MenuItem>Item</MenuItem>
          </Menu>
        </ThemeProvider>
      );

      const menu = document.body.querySelector('[role="menu"]');
      expect(menu).toBeInTheDocument();
      expect(menu).toHaveAttribute('data-size', 'lg');
      expect(menu).toHaveAttribute('data-appearance', 'secondary');
    });

    it('should default to bottomStart placement (from menuPopupDefaults)', () => {
      renderMenu(
        <Menu defaultOpen trigger={<Button>Trigger</Button>}>
          <MenuItem>Item</MenuItem>
        </Menu>
      );

      const menu = document.body.querySelector('[role="menu"]');
      expect(menu).toHaveAttribute('data-placement', 'bottom-start');
    });

    it('should allow overriding menu placement via ThemeProvider', () => {
      render(
        <ThemeProvider theme={defaultTheme} themeDefaults={{
          menu: { popup: { placeRightStart: true } }
        }}>
          <Menu defaultOpen trigger={<Button>Trigger</Button>}>
            <MenuItem>Item</MenuItem>
          </Menu>
        </ThemeProvider>
      );

      const menu = document.body.querySelector('[role="menu"]');
      expect(menu).toHaveAttribute('data-placement', 'right-start');
    });
  });

  describe('Full composition', () => {
    it('should render a complete labeled menu', () => {
      renderMenu(
        <Menu defaultOpen trigger={<Button>Trigger</Button>}>
          <MenuLabel>Actions</MenuLabel>
          <MenuItem>Edit</MenuItem>
          <MenuItem>Copy</MenuItem>
          <Divider role="separator" />
          <MenuLabel>Danger Zone</MenuLabel>
          <MenuItem danger>Delete</MenuItem>
        </Menu>
      );

      // Two labels
      const labels = document.body.querySelectorAll('.vane-menu-label');
      expect(labels).toHaveLength(2);
      expect(labels[0]).toHaveTextContent('Actions');
      expect(labels[1]).toHaveTextContent('Danger Zone');

      // One separator
      const separators = document.body.querySelectorAll('[role="separator"]');
      expect(separators).toHaveLength(1);

      // Three menu items
      const items = document.body.querySelectorAll('[role="menuitem"]');
      expect(items).toHaveLength(3);
    });
  });

  describe('Size propagation from Menu to MenuItem / MenuLabel / Divider', () => {
    it('<Menu lg> propagates lg to MenuItem', () => {
      renderMenu(
        <Menu lg defaultOpen trigger={<Button>T</Button>}>
          <MenuItem>Edit</MenuItem>
        </Menu>
      );
      const item = document.body.querySelector('[role="menuitem"]');
      expect(item).toHaveAttribute('data-size', 'lg');
    });

    it('<Menu lg> propagates lg to MenuLabel', () => {
      renderMenu(
        <Menu lg defaultOpen trigger={<Button>T</Button>}>
          <MenuLabel>Section</MenuLabel>
          <MenuItem>Edit</MenuItem>
        </Menu>
      );
      const label = document.body.querySelector('.vane-menu-label');
      expect(label).toHaveAttribute('data-size', 'lg');
    });

    it('<Menu lg> propagates lg to nested Divider', () => {
      renderMenu(
        <Menu lg defaultOpen trigger={<Button>T</Button>}>
          <MenuItem>A</MenuItem>
          <Divider />
          <MenuItem>B</MenuItem>
        </Menu>
      );
      const divider = document.body.querySelector('[role="separator"]');
      expect(divider).toHaveAttribute('data-size', 'lg');
    });

    it('default <Menu> preserves MenuItem sm default (no explicit Menu size → no propagation)', () => {
      renderMenu(
        <Menu defaultOpen trigger={<Button>T</Button>}>
          <MenuItem>Edit</MenuItem>
        </Menu>
      );
      const item = document.body.querySelector('[role="menuitem"]');
      expect(item).toHaveAttribute('data-size', 'sm');
    });

    it('explicit <MenuItem xs/> overrides <Menu lg>', () => {
      renderMenu(
        <Menu lg defaultOpen trigger={<Button>T</Button>}>
          <MenuItem xs>Edit</MenuItem>
        </Menu>
      );
      const item = document.body.querySelector('[role="menuitem"]');
      expect(item).toHaveAttribute('data-size', 'xs');
    });
  });

  describe('Submenu (nested Menu)', () => {
    const renderWithSubmenu = (leafClick = () => {}) =>
      renderMenu(
        <Menu defaultOpen trigger={<Button>File</Button>}>
          <MenuItem>New</MenuItem>
          <Menu trigger={<MenuItem>Open Recent</MenuItem>}>
            <MenuItem onClick={leafClick}>doc1</MenuItem>
            <MenuItem>doc2</MenuItem>
          </Menu>
          <MenuItem>Save</MenuItem>
        </Menu>
      );

    const byText = (text: string) =>
      Array.from(document.body.querySelectorAll('[role="menuitem"]')).find(
        (el) => el.textContent === text
      ) as HTMLElement | undefined;

    it('marks the submenu trigger with aria-haspopup="menu"', () => {
      renderWithSubmenu();
      const trigger = byText('Open Recent')!;
      expect(trigger).toHaveAttribute('aria-haspopup', 'menu');
      expect(trigger).toHaveAttribute('aria-expanded', 'false');
    });

    it('opens the submenu on trigger click WITHOUT closing the parent menu', () => {
      renderWithSubmenu();
      // only the root menu is open initially
      expect(document.body.querySelectorAll('[role="menu"]')).toHaveLength(1);
      expect(byText('doc1')).toBeUndefined();

      fireEvent.click(byText('Open Recent')!);

      // submenu opened → two menus; parent items still present
      expect(document.body.querySelectorAll('[role="menu"]')).toHaveLength(2);
      expect(byText('doc1')).toBeDefined();
      expect(byText('New')).toBeDefined();
      expect(byText('Save')).toBeDefined();
      expect(byText('Open Recent')).toHaveAttribute('aria-expanded', 'true');
    });

    const openMenus = () => document.body.querySelectorAll('[role="menu"]').length;
    const settle = () => act(() => { jest.advanceTimersByTime(500); });

    // a mouse, and a tap, send mouseenter before the click: the item under the pointer has its submenu open by then
    it('leaves a submenu the pointer opened open when its item is clicked', () => {
      renderWithSubmenu();
      const trigger = byText('Open Recent')!;
      fireEvent.mouseEnter(trigger);
      settle();
      expect(openMenus()).toBe(2);

      fireEvent.click(trigger);
      settle();
      expect(openMenus()).toBe(2);
      expect(trigger).toHaveAttribute('aria-expanded', 'true');

      fireEvent.click(trigger);
      settle();
      expect(openMenus()).toBe(2);
      expect(byText('doc1')).toBeDefined();
      expect(byText('New')).toBeDefined();
    });

    it('leaves every level open when the item of a submenu in a submenu is hovered and clicked', () => {
      const changes: string[] = [];
      renderMenu(
        <Menu defaultOpen onOpenChange={open => changes.push(`root ${open}`)} trigger={<Button>File</Button>}>
          <Menu onOpenChange={open => changes.push(`first ${open}`)} trigger={<MenuItem>Share</MenuItem>}>
            <Menu onOpenChange={open => changes.push(`second ${open}`)} trigger={<MenuItem>Export</MenuItem>}>
              <MenuItem>PDF</MenuItem>
            </Menu>
          </Menu>
        </Menu>,
      );
      fireEvent.mouseEnter(byText('Share')!);
      settle();
      fireEvent.click(byText('Share')!);
      settle();
      expect(openMenus()).toBe(2);
      fireEvent.mouseEnter(byText('Export')!);
      settle();
      fireEvent.click(byText('Export')!);
      settle();
      expect(byText('PDF')).toBeDefined();
      expect(openMenus()).toBe(3);
      expect(changes).toEqual(['first true', 'second true']);
    });

    it('keeps the click that opens and closes the root menu', () => {
      renderMenu(<Menu trigger={<Button>File</Button>}><MenuItem>New</MenuItem></Menu>);
      const trigger = document.body.querySelector('button')!;
      fireEvent.click(trigger);
      expect(openMenus()).toBe(1);
      fireEvent.click(trigger);
      settle();
      expect(openMenus()).toBe(0);
    });

    it('calls the handlers the app put on the item that opens a submenu', () => {
      const calls: string[] = [];
      const note = (event: React.SyntheticEvent) => { calls.push(event.type); };
      renderMenu(
        <Menu defaultOpen trigger={<Button>File</Button>}>
          <Menu trigger={<MenuItem onMouseEnter={note} onClick={note} onKeyDown={note}>Open Recent</MenuItem>}>
            <MenuItem>doc1</MenuItem>
          </Menu>
        </Menu>,
      );
      const trigger = byText('Open Recent')!;
      fireEvent.mouseEnter(trigger);
      expect(calls).toEqual(['mouseenter']);
      expect(byText('doc1')).toBeDefined();
      fireEvent.click(trigger);
      fireEvent.keyDown(trigger, { key: 'a' });
      expect(calls).toEqual(['mouseenter', 'click', 'keydown']);
    });

    it('selecting a submenu leaf item closes the WHOLE tree', () => {
      const leafClick = jest.fn();
      renderWithSubmenu(leafClick);
      fireEvent.click(byText('Open Recent')!);
      expect(byText('doc1')).toBeDefined();

      fireEvent.click(byText('doc1')!);
      expect(leafClick).toHaveBeenCalled();

      act(() => { jest.advanceTimersByTime(300); });
      // both root and submenu gone
      expect(document.body.querySelector('[role="menu"]')).not.toBeInTheDocument();
    });

    it('keeps the parent open when the submenu is dismissed (Escape closes only the submenu)', () => {
      renderWithSubmenu();
      fireEvent.click(byText('Open Recent')!);
      expect(document.body.querySelectorAll('[role="menu"]')).toHaveLength(2);

      // Escape on a submenu item closes only the submenu
      fireEvent.keyDown(byText('doc1')!, { key: 'Escape' });
      act(() => { jest.advanceTimersByTime(300); });

      expect(document.body.querySelectorAll('[role="menu"]')).toHaveLength(1);
      expect(byText('New')).toBeDefined(); // parent still open
    });

    const renderRtlSubmenu = (portal: boolean) =>
      renderMenu(
        <div dir="rtl" lang="ar">
          <Menu defaultOpen portal={portal} trigger={<Button>ملف</Button>}>
            <MenuItem>جديد</MenuItem>
            <Menu trigger={<MenuItem>فتح الأخيرة</MenuItem>}>
              <MenuItem>مستند</MenuItem>
            </Menu>
          </Menu>
        </div>
      );

    // jsdom has no layout: a box in the middle of the window, so the submenu keeps the side it asks for
    const placeInMiddle = (el: HTMLElement) => {
      el.getBoundingClientRect = () => ({
        x: 400, y: 100, left: 400, top: 100, right: 600, bottom: 130, width: 200, height: 30, toJSON: () => ({}),
      }) as DOMRect;
    };

    it.each([true, false])(
      'opens toward the inline end in a right-to-left page (portal %s): ArrowLeft opens it on the left, ArrowRight closes it',
      (portal) => {
        renderRtlSubmenu(portal);
        const trigger = byText('فتح الأخيرة')!;
        placeInMiddle(trigger);
        act(() => { trigger.focus(); });

        // the arrow that points back to the start side opens nothing
        fireEvent.keyDown(trigger, { key: 'ArrowRight' });
        expect(byText('مستند')).toBeUndefined();

        fireEvent.keyDown(trigger, { key: 'ArrowLeft' });
        const item = byText('مستند')!;
        expect(item).toBeDefined();
        expect(item.closest('[role="menu"]')).toHaveAttribute('data-placement', 'left-start');

        fireEvent.keyDown(item, { key: 'ArrowRight' });
        act(() => { jest.advanceTimersByTime(300); });
        expect(byText('مستند')).toBeUndefined();
        expect(byText('فتح الأخيرة')).toBeDefined(); // the parent menu stays open
      }
    );

    it('keeps ArrowRight to open and ArrowLeft to close in a left-to-right page', () => {
      renderWithSubmenu();
      const trigger = byText('Open Recent')!;
      placeInMiddle(trigger);
      act(() => { trigger.focus(); });

      fireEvent.keyDown(trigger, { key: 'ArrowLeft' });
      expect(byText('doc1')).toBeUndefined();

      fireEvent.keyDown(trigger, { key: 'ArrowRight' });
      expect(byText('doc1')!.closest('[role="menu"]')).toHaveAttribute('data-placement', 'right-start');

      fireEvent.keyDown(byText('doc1')!, { key: 'ArrowLeft' });
      act(() => { jest.advanceTimersByTime(300); });
      expect(byText('doc1')).toBeUndefined();
    });
  });
});

describe('MenuItem role', () => {
  it('should keep a passed role, so checkable items can be menuitemcheckbox or menuitemradio', () => {
    renderMenu(
      <Menu defaultOpen trigger={<Button>View</Button>}>
        <MenuItem role="menuitemcheckbox" aria-checked="true">Show grid</MenuItem>
        <MenuItem role="menuitemradio" aria-checked="false">Compact</MenuItem>
        <MenuItem>Plain</MenuItem>
      </Menu>
    );

    const checkbox = document.body.querySelector('[role="menuitemcheckbox"]');
    const radio = document.body.querySelector('[role="menuitemradio"]');
    expect(checkbox).toHaveAttribute('aria-checked', 'true');
    expect(radio).toHaveAttribute('aria-checked', 'false');
    expect(document.body.querySelectorAll('[role="menuitem"]')).toHaveLength(1);
  });

  it('should keep a checkable item in the arrow-key order', () => {
    renderMenu(
      <Menu defaultOpen trigger={<Button>View</Button>}>
        <MenuItem>First</MenuItem>
        <MenuItem role="menuitemcheckbox" aria-checked="false">Second</MenuItem>
      </Menu>
    );

    const items = Array.from(document.body.querySelectorAll('[data-menu-item]')) as HTMLElement[];
    items[0].focus();
    fireEvent.keyDown(items[0], { key: 'ArrowDown' });
    expect(document.activeElement).toBe(items[1]);
  });
});

describe('Tooltip as the Menu trigger', () => {
  const renderTooltipMenu = (onItem = jest.fn()) => renderMenu(
    <Menu trigger={<Tooltip content="More actions" openDelay={0}><Button>Actions</Button></Tooltip>}>
      <MenuItem onClick={onItem}>Edit</MenuItem>
    </Menu>
  );

  it('should put the menu trigger attributes on the button, not on the tooltip', () => {
    renderTooltipMenu();
    const button = document.body.querySelector('button') as HTMLElement;
    expect(button).toHaveAttribute('aria-haspopup', 'menu');
    expect(button).toHaveAttribute('aria-expanded', 'false');
  });

  it('should open the menu on click', () => {
    renderTooltipMenu();
    const button = document.body.querySelector('button') as HTMLElement;
    act(() => { fireEvent.click(button); });
    act(() => { jest.runAllTimers(); });
    expect(document.body.querySelector('[role="menu"]')).toBeInTheDocument();
    expect(button).toHaveAttribute('aria-expanded', 'true');
  });

  it('should open the menu with the keyboard', () => {
    renderTooltipMenu();
    const button = document.body.querySelector('button') as HTMLElement;
    act(() => { fireEvent.keyDown(button, { key: 'ArrowDown' }); });
    act(() => { jest.runAllTimers(); });
    expect(document.body.querySelector('[role="menu"]')).toBeInTheDocument();
  });

  it('should still show the tooltip on hover and describe the button', () => {
    renderTooltipMenu();
    const button = document.body.querySelector('button') as HTMLElement;
    act(() => { fireEvent.mouseEnter(button); });
    act(() => { jest.runAllTimers(); });
    const tooltip = document.body.querySelector('[role="tooltip"]') as HTMLElement;
    expect(tooltip).toHaveTextContent('More actions');
    expect(button.getAttribute('aria-describedby')).toContain(tooltip.id);
  });

  it('should anchor the menu to the button', () => {
    renderTooltipMenu();
    const button = document.body.querySelector('button') as HTMLElement;
    act(() => { fireEvent.click(button); });
    act(() => { jest.runAllTimers(); });
    // Escape closes the menu and hands focus back to the anchor; a missing anchor ref would lose it
    const menu = document.body.querySelector('[role="menu"]') as HTMLElement;
    act(() => { fireEvent.keyDown(menu, { key: 'Escape' }); });
    act(() => { jest.runAllTimers(); });
    expect(document.activeElement).toBe(button);
  });
});

describe('MenuItem in a form', () => {
  const inForm = (onSubmit: () => void, items: React.ReactNode) => renderMenu(
    <form onSubmit={(event) => { event.preventDefault(); onSubmit(); }}>
      <Menu defaultOpen portal={false} noAnimation trigger={<Button type="button">Actions</Button>}>{items}</Menu>
    </form>,
  );
  const itemOf = (text: string) => Array.from(document.body.querySelectorAll<HTMLElement>('[role^="menuitem"]'))
    .find(el => el.textContent === text)!;

  it('does not submit the form around a menu rendered in place', () => {
    const onSubmit = jest.fn();
    const onClick = jest.fn();
    inForm(onSubmit, <MenuItem onClick={onClick}>Duplicate</MenuItem>);
    fireEvent.click(itemOf('Duplicate'));
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it.each(['Enter', ' '])('does not submit the form when the key %p picks the item', (key) => {
    const onSubmit = jest.fn();
    inForm(onSubmit, <MenuItem>Duplicate</MenuItem>);
    fireEvent.keyDown(itemOf('Duplicate'), { key });
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('does not submit the form when the item opens a submenu', () => {
    const onSubmit = jest.fn();
    inForm(onSubmit, <Menu portal={false} trigger={<MenuItem>Share</MenuItem>}><MenuItem>Copy link</MenuItem></Menu>);
    fireEvent.click(itemOf('Share'));
    expect(itemOf('Copy link')).toBeInTheDocument();
    fireEvent.click(itemOf('Copy link'));
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('submits it when the item asks for that with its own type', () => {
    const onSubmit = jest.fn();
    inForm(onSubmit, <MenuItem type="submit">Save</MenuItem>);
    fireEvent.click(itemOf('Save'));
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it('gives no type to an item that is a link, whose type names a media type', () => {
    inForm(() => {}, <><MenuItem href="/settings">Settings</MenuItem><MenuItem href="/off" disabled>Off</MenuItem></>);
    expect(itemOf('Settings').tagName).toBe('A');
    expect(itemOf('Settings')).not.toHaveAttribute('type');
    expect(itemOf('Off')).not.toHaveAttribute('type');
  });
});
