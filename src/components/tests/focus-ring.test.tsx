import '@testing-library/jest-dom';
import { render } from '@testing-library/react';

import {
  Badge,
  Card,
  Chip,
  Code,
  Col,
  Link,
  NavLink,
  MenuItem,
  Row,
  Stack,
  ThemeProvider,
  defaultTheme,
  type ThemeProviderProps,
} from '../../index';

/** Always on for NavLink, MenuItem and Link; on the others only with `href`, since a span takes no focus. */

const FOCUS_RING_CLASSES = ['focus-visible:outline-2', 'focus-visible:outline-offset-2'];

const wrap = (ui: React.ReactElement) => (
  <ThemeProvider theme={defaultTheme}>{ui}</ThemeProvider>
);

describe('Focus ring defaults — always-on (NavLink, MenuItem, Link)', () => {
  it('NavLink renders focus-visible outline classes by default', () => {
    const { container } = render(wrap(<NavLink href="/docs">Docs</NavLink>));
    const a = container.querySelector('a');
    expect(a).toBeInTheDocument();
    expect(a).toHaveClass(...FOCUS_RING_CLASSES);
  });

  it('NavLink without href (renders as button) still has focus ring', () => {
    const { container } = render(wrap(<NavLink>Action</NavLink>));
    const button = container.querySelector('button');
    expect(button).toBeInTheDocument();
    expect(button).toHaveClass(...FOCUS_RING_CLASSES);
  });

  it('NavLink opt-out via noFocusVisible removes the outline classes', () => {
    const { container } = render(
      wrap(<NavLink href="/docs" noFocusVisible>Docs</NavLink>)
    );
    const a = container.querySelector('a');
    expect(a).not.toHaveClass(...FOCUS_RING_CLASSES);
  });

  it('MenuItem renders focus-visible outline classes by default', () => {
    // Without a <Menu>, which would portal it out of the container.
    const { container } = render(wrap(<MenuItem>Edit</MenuItem>));
    const menuItem = container.querySelector('.vane-menu-item');
    expect(menuItem).toBeInTheDocument();
    expect(menuItem).toHaveClass(...FOCUS_RING_CLASSES);
  });

  it('MenuItem opt-out via noFocusVisible removes the outline classes', () => {
    const { container } = render(wrap(<MenuItem noFocusVisible>Edit</MenuItem>));
    const menuItem = container.querySelector('.vane-menu-item');
    expect(menuItem).not.toHaveClass(...FOCUS_RING_CLASSES);
  });

  it('Link renders focus-visible outline classes by default', () => {
    const { container } = render(wrap(<Link href="/page">Read more</Link>));
    const a = container.querySelector('a');
    expect(a).toBeInTheDocument();
    expect(a).toHaveClass(...FOCUS_RING_CLASSES);
  });

  it('Link opt-out via noFocusVisible removes the outline classes', () => {
    const { container } = render(
      wrap(<Link href="/page" noFocusVisible>Read more</Link>)
    );
    const a = container.querySelector('a');
    expect(a).not.toHaveClass(...FOCUS_RING_CLASSES);
  });
});

describe('Focus ring defaults — conditional on href (Badge, Card, Chip, Code, Row, Col, Stack)', () => {
  describe('Badge', () => {
    it('without href (rendered as span) has NO focus-visible classes', () => {
      const { container } = render(wrap(<Badge>Active</Badge>));
      const span = container.querySelector('span');
      expect(span).toBeInTheDocument();
      expect(span).not.toHaveClass(...FOCUS_RING_CLASSES);
    });

    it('with href (rendered as anchor) has focus-visible classes', () => {
      const { container } = render(
        wrap(<Badge href="/filter?status=active">Active</Badge>)
      );
      const a = container.querySelector('a');
      expect(a).toBeInTheDocument();
      expect(a).toHaveClass(...FOCUS_RING_CLASSES);
    });

    it('with href + noFocusVisible opt-out removes the classes', () => {
      const { container } = render(
        wrap(<Badge href="/filter" noFocusVisible>Active</Badge>)
      );
      const a = container.querySelector('a');
      expect(a).not.toHaveClass(...FOCUS_RING_CLASSES);
    });
  });

  describe('Card', () => {
    it('without href (rendered as div) has NO focus-visible classes', () => {
      const { container } = render(wrap(<Card>Content</Card>));
      const div = container.querySelector('div.vane-card');
      expect(div).toBeInTheDocument();
      expect(div).not.toHaveClass(...FOCUS_RING_CLASSES);
    });

    it('with href (rendered as anchor) has focus-visible classes', () => {
      const { container } = render(
        wrap(<Card href="/details">Clickable card</Card>)
      );
      const a = container.querySelector('a.vane-card');
      expect(a).toBeInTheDocument();
      expect(a).toHaveClass(...FOCUS_RING_CLASSES);
    });

    it('with href + noFocusVisible opt-out removes the classes', () => {
      const { container } = render(
        wrap(<Card href="/details" noFocusVisible>Clickable card</Card>)
      );
      const a = container.querySelector('a.vane-card');
      expect(a).not.toHaveClass(...FOCUS_RING_CLASSES);
    });

    it('without href but with explicit focusVisible enables the ring', () => {
      // Edge case: user opts in even for non-anchor render.
      const { container } = render(
        wrap(<Card focusVisible>Card with explicit focus ring</Card>)
      );
      const div = container.querySelector('div.vane-card');
      expect(div).toHaveClass(...FOCUS_RING_CLASSES);
    });
  });

  describe('Chip', () => {
    it('without href (rendered as span) has NO focus-visible classes', () => {
      const { container } = render(wrap(<Chip>Tag</Chip>));
      const span = container.querySelector('span');
      expect(span).toBeInTheDocument();
      expect(span).not.toHaveClass(...FOCUS_RING_CLASSES);
    });

    it('with href (rendered as anchor) has focus-visible classes', () => {
      const { container } = render(
        wrap(<Chip href="/filter?tag=js">JavaScript</Chip>)
      );
      const a = container.querySelector('a');
      expect(a).toBeInTheDocument();
      expect(a).toHaveClass(...FOCUS_RING_CLASSES);
    });

    it('with href + noFocusVisible opt-out removes the classes', () => {
      const { container } = render(
        wrap(<Chip href="/filter" noFocusVisible>Tag</Chip>)
      );
      const a = container.querySelector('a');
      expect(a).not.toHaveClass(...FOCUS_RING_CLASSES);
    });
  });

  describe('Code', () => {
    it('without href (rendered as code) has NO focus-visible classes', () => {
      const { container } = render(wrap(<Code>npm install</Code>));
      const code = container.querySelector('code');
      expect(code).toBeInTheDocument();
      expect(code).not.toHaveClass(...FOCUS_RING_CLASSES);
    });

    it('with href (rendered as anchor) has focus-visible classes', () => {
      const { container } = render(
        wrap(<Code href="https://npmjs.com">@vaneui/ui</Code>)
      );
      const a = container.querySelector('a');
      expect(a).toBeInTheDocument();
      expect(a).toHaveClass(...FOCUS_RING_CLASSES);
    });

    it('with href + noFocusVisible opt-out removes the classes', () => {
      const { container } = render(
        wrap(<Code href="https://example.com" noFocusVisible>code</Code>)
      );
      const a = container.querySelector('a');
      expect(a).not.toHaveClass(...FOCUS_RING_CLASSES);
    });
  });

  describe('Row', () => {
    it('without href (rendered as div) has NO focus-visible classes', () => {
      const { container } = render(wrap(<Row>content</Row>));
      const div = container.querySelector('div.vane-row');
      expect(div).toBeInTheDocument();
      expect(div).not.toHaveClass(...FOCUS_RING_CLASSES);
    });

    it('with href (rendered as anchor) has focus-visible classes', () => {
      const { container } = render(
        wrap(<Row href="/dashboard">Dashboard</Row>)
      );
      const a = container.querySelector('a.vane-row');
      expect(a).toBeInTheDocument();
      expect(a).toHaveClass(...FOCUS_RING_CLASSES);
    });

    it('with href + noFocusVisible opt-out removes the classes', () => {
      const { container } = render(
        wrap(<Row href="/dashboard" noFocusVisible>Dashboard</Row>)
      );
      const a = container.querySelector('a.vane-row');
      expect(a).not.toHaveClass(...FOCUS_RING_CLASSES);
    });
  });

  describe('Col', () => {
    it('without href (rendered as div) has NO focus-visible classes', () => {
      const { container } = render(wrap(<Col>content</Col>));
      const div = container.querySelector('div.vane-col');
      expect(div).toBeInTheDocument();
      expect(div).not.toHaveClass(...FOCUS_RING_CLASSES);
    });

    it('with href (rendered as anchor) has focus-visible classes', () => {
      const { container } = render(
        wrap(<Col href="/feature/auth">Feature</Col>)
      );
      const a = container.querySelector('a.vane-col');
      expect(a).toBeInTheDocument();
      expect(a).toHaveClass(...FOCUS_RING_CLASSES);
    });

    it('with href + noFocusVisible opt-out removes the classes', () => {
      const { container } = render(
        wrap(<Col href="/feature/auth" noFocusVisible>Feature</Col>)
      );
      const a = container.querySelector('a.vane-col');
      expect(a).not.toHaveClass(...FOCUS_RING_CLASSES);
    });
  });

  describe('Stack', () => {
    it('without href (rendered as div) has NO focus-visible classes', () => {
      const { container } = render(wrap(<Stack>content</Stack>));
      const div = container.querySelector('div.vane-stack');
      expect(div).toBeInTheDocument();
      expect(div).not.toHaveClass(...FOCUS_RING_CLASSES);
    });

    it('with href (rendered as anchor) has focus-visible classes', () => {
      const { container } = render(
        wrap(<Stack href="/tile/billing">Tile</Stack>)
      );
      const a = container.querySelector('a.vane-stack');
      expect(a).toBeInTheDocument();
      expect(a).toHaveClass(...FOCUS_RING_CLASSES);
    });

    it('with href + noFocusVisible opt-out removes the classes', () => {
      const { container } = render(
        wrap(<Stack href="/tile/billing" noFocusVisible>Tile</Stack>)
      );
      const a = container.querySelector('a.vane-stack');
      expect(a).not.toHaveClass(...FOCUS_RING_CLASSES);
    });
  });
});

describe('noFocusVisible as a provider default (Badge, Card, Chip, Code, Row, Col, Stack)', () => {
  type Defaults = NonNullable<ThemeProviderProps['themeDefaults']>;
  type Case = { ui: (own: { focusVisible?: true }) => React.ReactElement; off: Defaults };
  const OFF = { noFocusVisible: true } as const;
  const cases: Record<string, Case> = {
    Badge: { ui: own => <Badge href="/x" {...own}>x</Badge>, off: { badge: OFF } },
    Card: { ui: own => <Card href="/x" {...own}>x</Card>, off: { card: { main: OFF } } },
    Chip: { ui: own => <Chip href="/x" {...own}>x</Chip>, off: { chip: OFF } },
    'Chip with onClick': { ui: own => <Chip onClick={() => {}} {...own}>x</Chip>, off: { chip: OFF } },
    Code: { ui: own => <Code href="/x" {...own}>x</Code>, off: { code: OFF } },
    Row: { ui: own => <Row href="/x" {...own}>x</Row>, off: { row: OFF } },
    Col: { ui: own => <Col href="/x" {...own}>x</Col>, off: { col: OFF } },
    Stack: { ui: own => <Stack href="/x" {...own}>x</Stack>, off: { stack: OFF } },
  };
  const ringClasses = (el: React.ReactElement, provider: Omit<ThemeProviderProps, 'children'>) => {
    const { container } = render(<ThemeProvider {...provider}>{el}</ThemeProvider>);
    return [...container.firstElementChild!.classList].filter(c => c.startsWith('focus-visible:outline-') && FOCUS_RING_CLASSES.includes(c));
  };

  it.each(Object.entries(cases))('%s has a ring by default and none under that provider', (_, { ui, off }) => {
    expect(ringClasses(ui({}), {})).toEqual(FOCUS_RING_CLASSES);
    expect(ringClasses(ui({}), { themeDefaults: off })).toEqual([]);
  });

  it.each(Object.entries(cases))('%s with a focusVisible of its own has the ring back', (_, { ui, off }) => {
    expect(ringClasses(ui({ focusVisible: true }), { themeDefaults: off })).toEqual(FOCUS_RING_CLASSES);
  });

  it('an override of the defaults turns it off as well', () => {
    const themeOverride: ThemeProviderProps['themeOverride'] = (t) => { t.row.defaults = { ...t.row.defaults, noFocusVisible: true }; return t; };
    expect(ringClasses(<Row href="/x">x</Row>, { themeOverride })).toEqual([]);
  });

  it('a nested provider that turns it on again gives the ring back', () => {
    const { container } = render(
      <ThemeProvider themeDefaults={{ row: OFF }}>
        <ThemeProvider themeDefaults={{ row: { focusVisible: true } }}><Row href="/x">x</Row></ThemeProvider>
      </ThemeProvider>
    );
    expect(container.firstElementChild).toHaveClass(...FOCUS_RING_CLASSES);
  });
});
