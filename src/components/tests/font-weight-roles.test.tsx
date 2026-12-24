import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';

import {
  Chip,
  IconButton,
  Menu,
  MenuLabel,
  MenuItem,
  Button,
  ThemeProvider,
  ComponentKeys,
  defaultTheme,
} from '../../index';

// One weight per role: text on a control or a token is 500, a label is 500, a body-like item is 400.
type Defaults = Record<string, boolean | undefined>;

const weightOf = (defaults: Defaults): string | undefined =>
  ComponentKeys.fontWeight.find((key) => defaults[key] === true);

const defaultsOf = (node: { defaults: unknown }) => node.defaults as Defaults;

describe('Font weight by role, through the defaults files', () => {
  const MEDIUM: Array<[string, Defaults]> = [
    ['Button', defaultsOf(defaultTheme.button.main)],
    ['IconButton', defaultsOf(defaultTheme.iconButton)],
    ['SegmentedControlItem', defaultsOf(defaultTheme.segmentedControl.item)],
    ['Badge', defaultsOf(defaultTheme.badge)],
    ['Chip', defaultsOf(defaultTheme.chip)],
    ['Kbd', defaultsOf(defaultTheme.kbd)],
    ['Label', defaultsOf(defaultTheme.label)],
    ['Field label', defaultsOf(defaultTheme.field.label)],
    ['Th', defaultsOf(defaultTheme.table.th)],
    ['Accordion summary', defaultsOf(defaultTheme.accordion.summary)],
    ['MenuLabel', defaultsOf(defaultTheme.menu.label)],
  ];

  it.each(MEDIUM)('%s defaults to fontMedium (500)', (_name, defaults) => {
    expect(weightOf(defaults)).toBe('fontMedium');
  });

  // body-like items: 400, set as fontNormal or left to the page's body weight
  const NORMAL: Array<[string, Defaults]> = [
    ['NavLink', defaultsOf(defaultTheme.navLink.root)],
    ['MenuItem', defaultsOf(defaultTheme.menu.item)],
    ['Tooltip', defaultsOf(defaultTheme.tooltip)],
    ['Code', defaultsOf(defaultTheme.code)],
  ];

  it.each(NORMAL)('%s stays at the body weight (400)', (_name, defaults) => {
    expect([undefined, 'fontNormal']).toContain(weightOf(defaults));
  });
});

describe('Chip, IconButton and MenuLabel render at 500 and still take another weight', () => {
  it('a Chip renders font-medium by default', () => {
    render(<Chip>Design</Chip>);
    const chip = screen.getByText('Design').closest('.vane-chip')!;
    expect(chip).toHaveClass('font-medium');
    expect(chip).not.toHaveClass('font-normal');
  });

  it('an IconButton renders font-medium by default, like a Button', () => {
    render(
      <>
        <Button>Label</Button>
        <IconButton aria-label="Add">+</IconButton>
      </>
    );
    expect(screen.getByRole('button', { name: 'Label' })).toHaveClass('font-medium');
    expect(screen.getByRole('button', { name: 'Add' })).toHaveClass('font-medium');
  });

  it('a MenuLabel renders font-medium by default', () => {
    render(
      <Menu defaultOpen trigger={<Button>Actions</Button>}>
        <MenuLabel>Section</MenuLabel>
        <MenuItem>Edit</MenuItem>
      </Menu>
    );
    const label = document.body.querySelector('.vane-menu-label')!;
    expect(label).toHaveClass('font-medium');
    expect(label).not.toHaveClass('font-normal');
  });

  it('a weight prop wins over the default on each', () => {
    render(
      <>
        <Chip fontNormal>Plain chip</Chip>
        <IconButton aria-label="Plain" fontNormal>+</IconButton>
        <Menu defaultOpen trigger={<Button>Actions</Button>}>
          <MenuLabel fontSemibold>Strong section</MenuLabel>
        </Menu>
      </>
    );
    const chip = screen.getByText('Plain chip').closest('.vane-chip')!;
    expect(chip).toHaveClass('font-normal');
    expect(chip).not.toHaveClass('font-medium');
    const icon = screen.getByRole('button', { name: 'Plain' });
    expect(icon).toHaveClass('font-normal');
    expect(icon).not.toHaveClass('font-medium');
    const label = document.body.querySelector('.vane-menu-label')!;
    expect(label).toHaveClass('font-semibold');
    expect(label).not.toHaveClass('font-medium');
  });

  it('a ThemeProvider default wins over the built-in weight on each', () => {
    render(
      <ThemeProvider
        themeDefaults={{
          chip: { fontNormal: true },
          iconButton: { fontNormal: true },
          menu: { label: { fontNormal: true } },
        }}
      >
        <Chip>Provider chip</Chip>
        <IconButton aria-label="Provider">+</IconButton>
        <Menu defaultOpen trigger={<Button>Actions</Button>}>
          <MenuLabel>Provider section</MenuLabel>
        </Menu>
      </ThemeProvider>
    );
    const chip = screen.getByText('Provider chip').closest('.vane-chip')!;
    expect(chip).toHaveClass('font-normal');
    expect(chip).not.toHaveClass('font-medium');
    const icon = screen.getByRole('button', { name: 'Provider' });
    expect(icon).toHaveClass('font-normal');
    expect(icon).not.toHaveClass('font-medium');
    const label = document.body.querySelector('.vane-menu-label')!;
    expect(label).toHaveClass('font-normal');
    expect(label).not.toHaveClass('font-medium');
  });
});
