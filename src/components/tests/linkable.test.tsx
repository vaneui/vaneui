import '@testing-library/jest-dom';
import { render } from '@testing-library/react';

import {
  Badge,
  Button,
  Card,
  Chip,
  Col,
  Container,
  Grid3,
  Grid4,
  Row,
  Section,
  Stack,
  ThemeProvider,
  defaultTheme
} from '../../index';
import { focusRingFadeProblems } from './utils/classAssertions';

describe('Linkable Components Tests', () => {

  describe('Badge Component', () => {
    it('should render as span when no href prop is provided', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Badge primary>Status Badge</Badge>
        </ThemeProvider>
      );

      const span = container.querySelector('span');
      expect(span).toBeInTheDocument();
      expect(span).toHaveClass('w-fit', 'h-fit');
      expect(focusRingFadeProblems(span!)).toEqual([]); // its colors fade, a focus ring would not
      expect(span).toHaveTextContent('Status Badge');
      
      const anchor = container.querySelector('a');
      expect(anchor).not.toBeInTheDocument();
    });

    it('should render as anchor when href prop is provided', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Badge href="/filter?status=active" primary>Active Status</Badge>
        </ThemeProvider>
      );

      const anchor = container.querySelector('a');
      expect(anchor).toBeInTheDocument();
      expect(anchor).toHaveClass('w-fit', 'h-fit');
      expect(focusRingFadeProblems(anchor!)).toEqual([]); // its colors fade on hover, its focus ring shows at once
      expect(anchor).toHaveAttribute('href', '/filter?status=active');
      expect(anchor).toHaveTextContent('Active Status');
      
      // the root is the anchor; the only span left is the one around the text
      expect(anchor?.tagName).toBe('A');
      expect(container.querySelector('span:not(.vane-text-run)')).not.toBeInTheDocument();
    });
  });

  describe('Button Component', () => {
    it('should render as button when no href prop is provided', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Button primary>Click Me</Button>
        </ThemeProvider>
      );

      const button = container.querySelector('button');
      expect(button).toBeInTheDocument();
      expect(button).toHaveClass('w-fit', 'h-fit', 'cursor-pointer');
      
      const anchor = container.querySelector('a');
      expect(anchor).not.toBeInTheDocument();
    });

    it('should render as anchor when href prop is provided', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Button href="/action" primary>Link Button</Button>
        </ThemeProvider>
      );

      const anchor = container.querySelector('a');
      expect(anchor).toBeInTheDocument();
      expect(anchor).toHaveClass('w-fit', 'h-fit', 'cursor-pointer');
      expect(anchor).toHaveAttribute('href', '/action');
      
      const button = container.querySelector('button');
      expect(button).not.toBeInTheDocument();
    });
  });

  describe('Card Component', () => {
    it('should render as div when no href prop is provided', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Card>Card Content</Card>
        </ThemeProvider>
      );

      const div = container.querySelector('div');
      expect(div).toBeInTheDocument();
      expect(div).toHaveTextContent('Card Content');
      
      const anchor = container.querySelector('a');
      expect(anchor).not.toBeInTheDocument();
    });

  });

  describe('Chip Component', () => {
    it('should render as span when no href prop is provided', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Chip>Tag Chip</Chip>
        </ThemeProvider>
      );

      const span = container.querySelector('span');
      expect(span).toBeInTheDocument();
      expect(span).toHaveTextContent('Tag Chip');
      
      const anchor = container.querySelector('a');
      expect(anchor).not.toBeInTheDocument();
    });

    it('should render as anchor when href prop is provided', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Chip href="/tag/react">React Chip</Chip>
        </ThemeProvider>
      );

      const anchor = container.querySelector('a');
      expect(anchor).toBeInTheDocument();
      expect(anchor).toHaveAttribute('href', '/tag/react');
      expect(anchor).toHaveTextContent('React Chip');
      
      // the root is the anchor; the only span left is the one around the text
      expect(anchor?.tagName).toBe('A');
      expect(container.querySelector('span:not(.vane-text-run)')).not.toBeInTheDocument();
    });
  });

  describe('Layout Components', () => {
    it('should render Row as div when no href prop is provided', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Row>Row Content</Row>
        </ThemeProvider>
      );

      const div = container.querySelector('div');
      expect(div).toBeInTheDocument();
      expect(div).toHaveTextContent('Row Content');
      
      const anchor = container.querySelector('a');
      expect(anchor).not.toBeInTheDocument();
    });


    it('should render Col as div when no href prop is provided', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Col>Column Content</Col>
        </ThemeProvider>
      );

      const div = container.querySelector('div');
      expect(div).toBeInTheDocument();
      expect(div).toHaveTextContent('Column Content');
      
      const anchor = container.querySelector('a');
      expect(anchor).not.toBeInTheDocument();
    });


    it('should render Container as div when no href prop is provided', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Container>Container Content</Container>
        </ThemeProvider>
      );

      const div = container.querySelector('div');
      expect(div).toBeInTheDocument();
      expect(div).toHaveTextContent('Container Content');
      
      const anchor = container.querySelector('a');
      expect(anchor).not.toBeInTheDocument();
    });

  });

  describe('Grid Components', () => {
    it('should render Grid3 as div when no href prop is provided', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Grid3>Grid Content</Grid3>
        </ThemeProvider>
      );

      const div = container.querySelector('div');
      expect(div).toBeInTheDocument();
      expect(div).toHaveTextContent('Grid Content');
      
      const anchor = container.querySelector('a');
      expect(anchor).not.toBeInTheDocument();
    });


    it('should render Grid4 as div when no href prop is provided', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Grid4>Grid4 Content</Grid4>
        </ThemeProvider>
      );

      const div = container.querySelector('div');
      expect(div).toBeInTheDocument();
      expect(div).toHaveTextContent('Grid4 Content');
      
      const anchor = container.querySelector('a');
      expect(anchor).not.toBeInTheDocument();
    });

  });

  describe('Other Layout Components', () => {
    it('should render Stack as div when no href prop is provided', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Stack>Stack Content</Stack>
        </ThemeProvider>
      );

      const div = container.querySelector('div');
      expect(div).toBeInTheDocument();
      expect(div).toHaveTextContent('Stack Content');
      
      const anchor = container.querySelector('a');
      expect(anchor).not.toBeInTheDocument();
    });


    it('should render Section as div when no href prop is provided', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Section>Section Content</Section>
        </ThemeProvider>
      );

      const div = container.querySelector('div');
      expect(div).toBeInTheDocument();
      expect(div).toHaveTextContent('Section Content');

      const anchor = container.querySelector('a');
      expect(anchor).not.toBeInTheDocument();
    });


  });

  describe('Row / Col / Stack — href tag-switching', () => {
    // Row/Col/Stack gained href support so they can act as click targets
    // (feature tiles, clickable list rows, etc.). Negative cases above cover
    // the no-href path; these cover the positive path + attribute pass-through.

    it('should render Row as anchor when href is provided', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Row href="/dashboard">Dashboard Row</Row>
        </ThemeProvider>
      );

      const anchor = container.querySelector('a.vane-row');
      expect(anchor).toBeInTheDocument();
      expect(anchor).toHaveAttribute('href', '/dashboard');
      expect(anchor).toHaveTextContent('Dashboard Row');

      // Should not render as div
      const div = container.querySelector('div.vane-row');
      expect(div).not.toBeInTheDocument();
    });

    it('should render Col as anchor when href is provided', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Col href="/feature/billing">Billing Feature</Col>
        </ThemeProvider>
      );

      const anchor = container.querySelector('a.vane-col');
      expect(anchor).toBeInTheDocument();
      expect(anchor).toHaveAttribute('href', '/feature/billing');
      expect(anchor).toHaveTextContent('Billing Feature');

      const div = container.querySelector('div.vane-col');
      expect(div).not.toBeInTheDocument();
    });

    it('should render Stack as anchor when href is provided', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Stack href="/tile/auth">Auth Tile</Stack>
        </ThemeProvider>
      );

      const anchor = container.querySelector('a.vane-stack');
      expect(anchor).toBeInTheDocument();
      expect(anchor).toHaveAttribute('href', '/tile/auth');
      expect(anchor).toHaveTextContent('Auth Tile');

      const div = container.querySelector('div.vane-stack');
      expect(div).not.toBeInTheDocument();
    });

    it('should pass anchor HTML attributes through (target, rel, download)', () => {
      // Single representative case — all three share the same Anchor attr
      // surface via Partial<AnchorHTMLAttributes>.
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Row
            href="https://example.com"
            target="_blank"
            rel="noopener noreferrer"
            download="file.pdf"
          >
            External
          </Row>
        </ThemeProvider>
      );

      const anchor = container.querySelector('a.vane-row');
      expect(anchor).toBeInTheDocument();
      expect(anchor).toHaveAttribute('href', 'https://example.com');
      expect(anchor).toHaveAttribute('target', '_blank');
      expect(anchor).toHaveAttribute('rel', 'noopener noreferrer');
      expect(anchor).toHaveAttribute('download', 'file.pdf');
    });

    it('should support tag prop to override anchor rendering (e.g. for Next.js Link)', () => {
      // Users wrapping with Next.js Link via tag={Link} — the custom tag
      // wins over the href-driven tagFunction default. We can't import
      // next/link in tests, so use a fake component as the tag override.
      const FakeLink = ({ href, children, ...props }: { href?: string; children?: React.ReactNode }) => (
        <a data-testid="fake-link" href={href} {...props}>{children}</a>
      );
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Stack href="/internal" tag={FakeLink}>Tile</Stack>
        </ThemeProvider>
      );

      const fakeLink = container.querySelector('[data-testid="fake-link"]');
      expect(fakeLink).toBeInTheDocument();
      expect(fakeLink).toHaveAttribute('href', '/internal');
    });
  });

  describe('Anchor-specific attributes', () => {

    it('should support onClick handlers on linkable components', () => {
      const handleClick = jest.fn();
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Badge href="/badge-link" onClick={handleClick}>
            Clickable Badge
          </Badge>
        </ThemeProvider>
      );

      const anchor = container.querySelector('a') as HTMLAnchorElement;
      anchor.click();
      expect(handleClick).toHaveBeenCalled();
    });

    it('should maintain theme classes when rendered as anchors', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <Chip href="/chip-link" primary pill>
            Themed Chip Link
          </Chip>
        </ThemeProvider>
      );

      const anchor = container.querySelector('a');
      expect(anchor).toBeInTheDocument();
      expect(anchor).toHaveAttribute('href', '/chip-link');
      // Should maintain theme classes
      expect(anchor).toHaveClass('text-(--text-color)');
      expect(anchor).toHaveClass('rounded-full');
    });
  });
});