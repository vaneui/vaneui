import '@testing-library/jest-dom';
import { render } from '@testing-library/react';
import * as fs from 'fs';
import * as path from 'path';

import {
  Text,
  Title,
  SectionTitle,
  PageTitle,
  Card,
  Label,
  List,
  ListItem,
  Divider,
  Row,
  Stack,
  Section,
  Container,
  Link,
  Code,
  Kbd,
  Mark,
  ThemeProvider,
  defaultTheme,
  type ThemeProviderProps,
  type TypographyProps
} from '../../index';
import { FONT_SIZE_CLASS } from './utils/classAssertions';

// Load rules.css for CSS rule verification tests (vars.css is now a barrel import)
const varsCSS = fs.readFileSync(
  path.resolve(__dirname, '../css/rules.css'),
  'utf-8'
);

describe('Inherit Appearance Prop', () => {

  describe('Core mechanism', () => {
    it('component with inherit should NOT have data-appearance attribute', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <Text inheritAppearance>Inherit text</Text>
        </ThemeProvider>
      );

      const text = container.querySelector('p');
      expect(text).not.toHaveAttribute('data-appearance');
    });

    it('component with inherit should NOT have data-variant attribute', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <Text inheritAppearance>Inherit text</Text>
        </ThemeProvider>
      );

      const text = container.querySelector('p');
      expect(text).not.toHaveAttribute('data-variant');
    });

    it('component with inherit should have text-(--text-color) consumer class', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <Text inheritAppearance>Inherit text</Text>
        </ThemeProvider>
      );

      const text = container.querySelector('p');
      expect(text).toHaveClass('text-(--text-color)');
    });

    it('inherit prop should not leak to DOM', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <Text inheritAppearance>Inherit text</Text>
        </ThemeProvider>
      );

      const text = container.querySelector('p');
      expect(text).not.toHaveAttribute('inheritAppearance');
    });
  });

  describe('Typography defaults (inherit is default)', () => {
    it('Text should NOT have data-appearance by default (inherit)', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <Text>Default text</Text>
        </ThemeProvider>
      );

      const text = container.querySelector('p');
      expect(text).not.toHaveAttribute('data-appearance');
      expect(text).not.toHaveAttribute('data-variant');
    });

    it('Text should have text-(--text-color) class by default', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <Text>Default text</Text>
        </ThemeProvider>
      );

      const text = container.querySelector('p');
      expect(text).toHaveClass('text-(--text-color)');
    });

    it('Title should NOT have data-appearance by default (inherit)', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <Title>Default title</Title>
        </ThemeProvider>
      );

      const title = container.querySelector('h3');
      expect(title).not.toHaveAttribute('data-appearance');
      expect(title).not.toHaveAttribute('data-variant');
    });

    it('SectionTitle should NOT have data-appearance by default (inherit)', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <SectionTitle>Default section title</SectionTitle>
        </ThemeProvider>
      );

      const sectionTitle = container.querySelector('h2');
      expect(sectionTitle).not.toHaveAttribute('data-appearance');
      expect(sectionTitle).not.toHaveAttribute('data-variant');
    });

    it('PageTitle should NOT have data-appearance by default (inherit)', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <PageTitle>Default page title</PageTitle>
        </ThemeProvider>
      );

      const pageTitle = container.querySelector('h1');
      expect(pageTitle).not.toHaveAttribute('data-appearance');
      expect(pageTitle).not.toHaveAttribute('data-variant');
    });

    it('Text with explicit primary should have data-appearance="primary"', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <Text primary>Primary text</Text>
        </ThemeProvider>
      );

      const text = container.querySelector('p');
      expect(text).toHaveAttribute('data-appearance', 'primary');
      expect(text).toHaveClass('text-(--text-color)');
    });

    it('Text with explicit danger should have data-appearance="danger" and data-variant="outline"', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <Text danger>Danger text</Text>
        </ThemeProvider>
      );

      const text = container.querySelector('p');
      expect(text).toHaveAttribute('data-appearance', 'danger');
      expect(text).toHaveAttribute('data-variant', 'outline');
      expect(text).toHaveClass('text-(--text-color)');
    });

    it('Text with inherit={false} should NOT have data-appearance or text-(--text-color)', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <Text inheritAppearance={false}>No appearance text</Text>
        </ThemeProvider>
      );

      const text = container.querySelector('p');
      expect(text).not.toHaveAttribute('data-appearance');
      // Without any appearance, consumer classes are not output (alwaysOutput=false for text)
      expect(text).not.toHaveClass('text-(--text-color)');
    });
  });

  describe('Card behavior', () => {
    // Any appearance but inherit writes data-appearance and data-variant.
    it('Card should have data-appearance="primary" by default', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <Card>Default card</Card>
        </ThemeProvider>
      );

      const card = container.querySelector('div.vane-card');
      expect(card).toHaveAttribute('data-appearance', 'primary');
      expect(card).toHaveAttribute('data-variant', 'outline');
    });

    it('Card should have consumer classes and data attributes by default', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <Card>Default card</Card>
        </ThemeProvider>
      );

      const card = container.querySelector('div.vane-card');
      expect(card).toHaveClass('text-(--text-color)');
      expect(card).toHaveClass('bg-(--bg-color)');
      expect(card).toHaveAttribute('data-appearance', 'primary');
      expect(card).toHaveAttribute('data-variant', 'outline');
    });

    it('Card with explicit primary filled should emit data attributes', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <Card primary filled>Explicit card</Card>
        </ThemeProvider>
      );

      const card = container.querySelector('div.vane-card');
      expect(card).toHaveAttribute('data-appearance', 'primary');
      expect(card).toHaveAttribute('data-variant', 'filled');
    });

    it('Card with explicit inherit should NOT have data-appearance', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <Card inheritAppearance>Inherit card</Card>
        </ThemeProvider>
      );

      const card = container.querySelector('div.vane-card');
      expect(card).not.toHaveAttribute('data-appearance');
      expect(card).not.toHaveAttribute('data-variant');
    });

    it('Card with inherit should have consumer classes', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <Card inheritAppearance>Inherit card</Card>
        </ThemeProvider>
      );

      const card = container.querySelector('div.vane-card');
      expect(card).toHaveClass('text-(--text-color)');
      expect(card).toHaveClass('bg-(--bg-color)');
    });
  });

  describe('Label defaults (inherit is default)', () => {
    it('Label should NOT have data-appearance by default (inherit)', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <Label>Email</Label>
        </ThemeProvider>
      );

      const label = container.querySelector('label');
      expect(label).not.toHaveAttribute('data-appearance');
      expect(label).not.toHaveAttribute('data-variant');
    });

    it('Label should have text-(--text-color) class by default', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <Label>Email</Label>
        </ThemeProvider>
      );

      const label = container.querySelector('label');
      expect(label).toHaveClass('text-(--text-color)');
    });

    it('Label with explicit danger should have data-appearance="danger"', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <Label danger>Required field</Label>
        </ThemeProvider>
      );

      const label = container.querySelector('label');
      expect(label).toHaveAttribute('data-appearance', 'danger');
      expect(label).toHaveClass('text-(--text-color)');
    });
  });

  describe('List defaults (inherit is default)', () => {
    it('List should NOT have data-appearance by default (inherit)', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <List><ListItem>Item</ListItem></List>
        </ThemeProvider>
      );

      const list = container.querySelector('ul');
      expect(list).not.toHaveAttribute('data-appearance');
      expect(list).not.toHaveAttribute('data-variant');
    });

    it('List should have text-(--text-color) class by default', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <List><ListItem>Item</ListItem></List>
        </ThemeProvider>
      );

      const list = container.querySelector('ul');
      expect(list).toHaveClass('text-(--text-color)');
    });

    it('List with explicit danger should have data-appearance="danger"', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <List danger><ListItem>Warning item</ListItem></List>
        </ThemeProvider>
      );

      const list = container.querySelector('ul');
      expect(list).toHaveAttribute('data-appearance', 'danger');
    });
  });

  describe('Divider defaults (inherit is default)', () => {
    it('Divider should NOT have data-appearance by default (inherit)', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <Divider />
        </ThemeProvider>
      );

      const divider = container.querySelector('div.vane-divider');
      expect(divider).not.toHaveAttribute('data-appearance');
      expect(divider).not.toHaveAttribute('data-variant');
    });

    it('Divider should have bg-(--divider-color) class by default', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <Divider />
        </ThemeProvider>
      );

      const divider = container.querySelector('div.vane-divider');
      expect(divider).toHaveClass('bg-(--divider-color)');
    });

    it('Divider with explicit danger should have data-appearance="danger"', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <Divider danger />
        </ThemeProvider>
      );

      const divider = container.querySelector('div.vane-divider');
      expect(divider).toHaveAttribute('data-appearance', 'danger');
    });
  });

  describe('Interaction with transparent', () => {
    it('Card with inherit and transparent should have text-(--text-color) but NOT bg-(--bg-color)', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <Card inheritAppearance transparent>Transparent inherit card</Card>
        </ThemeProvider>
      );

      const card = container.querySelector('div.vane-card');
      expect(card).toHaveClass('text-(--text-color)');
      expect(card).not.toHaveClass('bg-(--bg-color)');
    });
  });

  // jsdom resolves no CSS, so these check the DOM: attributes on the parent, only the color class on the child.

  describe('Composition: inherit children inside appearance parents', () => {

    describe('Text inside Card', () => {
      it('filled Card sets appearance; Text inherits via CSS variables', () => {
        const { container } = render(
          <ThemeProvider theme={defaultTheme}>
            <Card primary filled>
              <Text>Should inherit white text</Text>
            </Card>
          </ThemeProvider>
        );

        const card = container.querySelector('div.vane-card');
        const text = container.querySelector('p');

        // Parent: Card defines the appearance context
        expect(card).toHaveAttribute('data-appearance', 'primary');
        expect(card).toHaveAttribute('data-variant', 'filled');

        // Child: Text has consumer class but no own appearance → inherits
        expect(text).toHaveClass('text-(--text-color)');
        expect(text).not.toHaveAttribute('data-appearance');
        expect(text).not.toHaveAttribute('data-variant');
      });

      it('danger filled Card sets appearance; all typography inherits', () => {
        const { container } = render(
          <ThemeProvider theme={defaultTheme}>
            <Card danger filled>
              <Title>Title</Title>
              <Text>Body text</Text>
              <Label>Form label</Label>
            </Card>
          </ThemeProvider>
        );

        const card = container.querySelector('div.vane-card');
        expect(card).toHaveAttribute('data-appearance', 'danger');
        expect(card).toHaveAttribute('data-variant', 'filled');

        // All children inherit — none set their own appearance
        for (const selector of ['h3', 'p', 'label']) {
          const el = container.querySelector(selector);
          expect(el).toHaveClass('text-(--text-color)');
          expect(el).not.toHaveAttribute('data-appearance');
        }
      });

      it('explicit appearance on child overrides inherit', () => {
        const { container } = render(
          <ThemeProvider theme={defaultTheme}>
            <Card primary filled>
              <Text success>Success text breaks inheritance</Text>
            </Card>
          </ThemeProvider>
        );

        const text = container.querySelector('p');
        // Child with explicit appearance sets its own context
        expect(text).toHaveAttribute('data-appearance', 'success');
        expect(text).toHaveAttribute('data-variant', 'outline');
        expect(text).toHaveClass('text-(--text-color)');
      });

      // An explicit look inside a filled layout keeps its own attributes; e2e/variant-inheritance.spec.ts reads the color.
      it('Text primary outline inside filled Card keeps its outline attributes', () => {
        const { container } = render(
          <ThemeProvider theme={defaultTheme}>
            <Card filled primary>
              <Text primary outline>t1</Text>
            </Card>
          </ThemeProvider>
        );

        const text = container.querySelector('p');
        expect(text).toHaveAttribute('data-appearance', 'primary');
        expect(text).toHaveAttribute('data-variant', 'outline');
      });

      it('Text primary filled inside filled Card keeps its filled attributes', () => {
        const { container } = render(
          <ThemeProvider theme={defaultTheme}>
            <Card filled primary>
              <Text primary filled>t2</Text>
            </Card>
          </ThemeProvider>
        );

        const text = container.querySelector('p');
        expect(text).toHaveAttribute('data-appearance', 'primary');
        expect(text).toHaveAttribute('data-variant', 'filled');
      });

      it('Stack outline primary inside filled Card keeps its outline attributes', () => {
        const { container } = render(
          <ThemeProvider theme={defaultTheme}>
            <Card filled primary>
              <Stack outline primary>
                <Text>t3</Text>
              </Stack>
            </Card>
          </ThemeProvider>
        );

        const stack = container.querySelector('div.vane-stack');
        expect(stack).toHaveAttribute('data-appearance', 'primary');
        expect(stack).toHaveAttribute('data-variant', 'outline');
        // it has no attributes of its own and takes the Stack's color through the custom properties
        const text = container.querySelector('p');
        expect(text).not.toHaveAttribute('data-appearance');
        expect(text).not.toHaveAttribute('data-variant');
      });

      it('Stack filled primary inside filled Card keeps its filled attributes', () => {
        const { container } = render(
          <ThemeProvider theme={defaultTheme}>
            <Card filled primary>
              <Stack filled primary>
                <Text>t4</Text>
              </Stack>
            </Card>
          </ThemeProvider>
        );

        const stack = container.querySelector('div.vane-stack');
        expect(stack).toHaveAttribute('data-appearance', 'primary');
        expect(stack).toHaveAttribute('data-variant', 'filled');
        const text = container.querySelector('p');
        expect(text).not.toHaveAttribute('data-appearance');
        expect(text).not.toHaveAttribute('data-variant');
      });
    });

    describe('Text inside Row/Stack', () => {
      it('Text inside Row (no appearance) uses root CSS variable defaults', () => {
        const { container } = render(
          <ThemeProvider theme={defaultTheme}>
            <Row>
              <Text>Row text</Text>
            </Row>
          </ThemeProvider>
        );

        const text = container.querySelector('p');
        // Row has no appearance by default, so the text falls back to the root's color
        expect(text).toHaveClass('text-(--text-color)');
        expect(text).not.toHaveAttribute('data-appearance');
      });

      it('Text inside filled Stack inherits Stack appearance', () => {
        const { container } = render(
          <ThemeProvider theme={defaultTheme}>
            <Stack info filled>
              <Text>Stacked text</Text>
            </Stack>
          </ThemeProvider>
        );

        const stack = container.querySelector('div.vane-stack');
        const text = container.querySelector('p');

        expect(stack).toHaveAttribute('data-appearance', 'info');
        expect(stack).toHaveAttribute('data-variant', 'filled');
        expect(text).toHaveClass('text-(--text-color)');
        expect(text).not.toHaveAttribute('data-appearance');
      });
    });

    describe('Nested layout containers', () => {
      it('deepest appearance-setting ancestor wins via CSS cascade', () => {
        const { container } = render(
          <ThemeProvider theme={defaultTheme}>
            <Section primary filled>
              <Card danger filled>
                <Text>Should use danger context (nearest parent)</Text>
              </Card>
            </Section>
          </ThemeProvider>
        );

        const section = container.querySelector('div.vane-section');
        const card = container.querySelector('div.vane-card');
        const text = container.querySelector('p');

        // Both ancestors set appearance
        expect(section).toHaveAttribute('data-appearance', 'primary');
        expect(card).toHaveAttribute('data-appearance', 'danger');

        // Text inherits — nearest parent (Card danger) wins via CSS cascade
        expect(text).toHaveClass('text-(--text-color)');
        expect(text).not.toHaveAttribute('data-appearance');
      });
    });

    describe('Divider and List inside appearance parent', () => {
      it('Divider inside filled Card inherits border color', () => {
        const { container } = render(
          <ThemeProvider theme={defaultTheme}>
            <Card info filled>
              <Text>Above divider</Text>
              <Divider />
              <Text>Below divider</Text>
            </Card>
          </ThemeProvider>
        );

        const card = container.querySelector('div.vane-card');
        const divider = container.querySelector('div.vane-divider');

        expect(card).toHaveAttribute('data-appearance', 'info');
        expect(card).toHaveAttribute('data-variant', 'filled');
        expect(divider).toHaveClass('bg-(--divider-color)');
        expect(divider).not.toHaveAttribute('data-appearance');
      });

      it('List inside filled Card inherits text color', () => {
        const { container } = render(
          <ThemeProvider theme={defaultTheme}>
            <Card success filled>
              <List>
                <ListItem>Item 1</ListItem>
                <ListItem>Item 2</ListItem>
              </List>
            </Card>
          </ThemeProvider>
        );

        const card = container.querySelector('div.vane-card');
        const list = container.querySelector('ul');

        expect(card).toHaveAttribute('data-appearance', 'success');
        expect(card).toHaveAttribute('data-variant', 'filled');
        expect(list).toHaveClass('text-(--text-color)');
        expect(list).not.toHaveAttribute('data-appearance');
      });
    });

    describe('Full page composition', () => {
      it('complex nested layout: all typography inherits from nearest appearance parent', () => {
        const { container } = render(
          <ThemeProvider theme={defaultTheme}>
            <Container>
              <Section>
                <PageTitle>Page heading</PageTitle>
                <Card primary filled>
                  <Title>Card title</Title>
                  <Text>Card body</Text>
                  <Label>Card label</Label>
                  <Divider />
                  <List>
                    <ListItem>List item</ListItem>
                  </List>
                </Card>
              </Section>
            </Container>
          </ThemeProvider>
        );

        const card = container.querySelector('div.vane-card');
        expect(card).toHaveAttribute('data-appearance', 'primary');
        expect(card).toHaveAttribute('data-variant', 'filled');

        // All children inside Card: have consumer classes, no own appearance
        const title = card!.querySelector('h3');
        const text = card!.querySelector('p');
        const label = card!.querySelector('label');
        const divider = card!.querySelector('div.vane-divider');
        const list = card!.querySelector('ul');

        for (const el of [title, text, label, list]) {
          expect(el).toHaveClass('text-(--text-color)');
          expect(el).not.toHaveAttribute('data-appearance');
        }
        expect(divider).toHaveClass('bg-(--divider-color)');
        expect(divider).not.toHaveAttribute('data-appearance');

        // PageTitle outside Card: also inherits (no appearance parent → root default)
        const pageTitle = container.querySelector('h1');
        expect(pageTitle).toHaveClass('text-(--text-color)');
        expect(pageTitle).not.toHaveAttribute('data-appearance');
      });
    });
  });

  // The tests above cover the DOM; these check that the rules it relies on are in vars.css.

  describe('CSS rule verification (vars.css)', () => {

    it('root should define --text-color fallback', () => {
      expect(varsCSS).toMatch(/:root,\s*\[data-theme\]\s*\{[^}]*--text-color:\s*var\(--color-text-primary\)/);
    });

    it('root should define --border-color fallback', () => {
      expect(varsCSS).toMatch(/:root,\s*\[data-theme\]\s*\{[^}]*--border-color:\s*var\(--color-border-primary\)/);
    });

    it('appearance rules should set --app-text intermediates', () => {
      // An appearance rule sets --app-*, and a variant rule turns those into --text-color and the others.
      expect(varsCSS).toMatch(
        /\[data-appearance="primary"\]\s*\{[^}]*--app-text:\s*var\(--color-text-primary\)/
      );
    });

    it('variant outline rule should map --app-text to --text-color', () => {
      expect(varsCSS).toMatch(
        /\[data-variant="outline"\]\s*\{[^}]*--text-color:\s*var\(--app-text\)/
      );
    });

    it('variant filled rule should map --app-text-filled to --text-color', () => {
      expect(varsCSS).toMatch(
        /\[data-variant="filled"\]\s*\{[^}]*--text-color:\s*var\(--app-text-filled\)/
      );
    });

    it('every appearance should have its own [data-appearance] rule', () => {
      const appearances = ['primary', 'secondary', 'tertiary', 'accent', 'success', 'danger', 'warning', 'info'];
      for (const appearance of appearances) {
        expect(varsCSS).toContain(`[data-appearance="${appearance}"]`);
      }
    });

    it('every variant should have its own [data-variant] rule', () => {
      const variants = ['outline', 'filled', 'ghost'];
      for (const variant of variants) {
        expect(varsCSS).toContain(`[data-variant="${variant}"]`);
      }
    });

    it('filled rules should NOT include a descendant inheritance selector', () => {
      // No descendant selector: a filled parent sets variables, and an explicit prop on a child always wins.
      const appearances = ['primary', 'secondary', 'tertiary', 'accent', 'success', 'danger', 'warning', 'info'];
      for (const appearance of appearances) {
        expect(varsCSS).not.toContain(
          `[data-vane-type="layout"][data-variant="filled"] [data-variant="outline"][data-appearance="${appearance}"]`
        );
      }
    });

    it('root should define the full outline-primary palette for inherit-mode fallback', () => {
      // A component without the attributes reads :root, so it has to look like primary outline.
      expect(varsCSS).toMatch(/:root,\s*\[data-theme\]\s*\{[^}]*--text-color:\s*var\(--color-text-primary\)/);
      expect(varsCSS).toMatch(/:root,\s*\[data-theme\]\s*\{[^}]*--bg-color:\s*var\(--color-bg-primary\)/);
      expect(varsCSS).toMatch(/:root,\s*\[data-theme\]\s*\{[^}]*--border-color:\s*var\(--color-border-primary\)/);
      expect(varsCSS).toMatch(/:root,\s*\[data-theme\]\s*\{[^}]*--ring-color:\s*var\(--color-border-primary\)/);
    });

    it('root defaults also re-resolve at [data-theme] subtree roots', () => {
      // A custom property resolves where it is declared, so a data-theme wrapper has to declare these again.
      expect(varsCSS).toMatch(/:root,\s*\[data-theme\]\s*\{/);
    });

    it('no CSS rule should reference data-appearance="inherit"', () => {
      // inherit should NEVER appear as a CSS selector — it works by absence
      expect(varsCSS).not.toContain('data-appearance="inherit"');
    });
  });

  describe('Granular inherit flags', () => {
    it('Link with inheritSize emits text-(length:--fs-em) while keeping link color', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <Link href="/test">Link text</Link>
        </ThemeProvider>
      );
      const link = container.querySelector('a');
      expect(link).not.toHaveAttribute('data-appearance');
      expect(link).toHaveClass('text-(length:--fs-em)');
      expect(link).toHaveClass('leading-[inherit]');
    });

    it('Link with noInheritSize keeps own font-size', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <Link href="/test" noInheritSize>Link text</Link>
        </ThemeProvider>
      );
      const link = container.querySelector('a');
      expect(link).toHaveClass(FONT_SIZE_CLASS);
      expect(link).toHaveClass('leading-(--lh)');
    });

    it('inherit appearance takes the color around it but NOT its size', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <Text inheritAppearance>Text</Text>
        </ThemeProvider>
      );
      const text = container.querySelector('p');
      // inheritColor suppresses data-appearance
      expect(text).not.toHaveAttribute('data-appearance');
      // the size is its own --fs variable
      expect(text).toHaveClass(FONT_SIZE_CLASS);
      expect(text).toHaveClass('leading-(--lh)');
    });

    it('inherit appearance + explicit inheritSize enables size inheritance', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <Text inheritAppearance inheritSize>Text</Text>
        </ThemeProvider>
      );
      const text = container.querySelector('p');
      // inheritColor from inherit expansion
      expect(text).not.toHaveAttribute('data-appearance');
      // explicit inheritSize enables size inheritance
      expect(text).toHaveClass('text-(length:--fs-em)');
      expect(text).toHaveClass('leading-[inherit]');
    });

    it('Code uses em-based geometry via local --spacing override and keeps secondary appearance', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <Code>code</Code>
        </ThemeProvider>
      );
      const code = container.querySelector('code');
      expect(code).toHaveAttribute('data-appearance', 'secondary');
      // .vane-code sets --spacing to 0.25em, so its size, padding and corners follow the text around it.
      expect(code).toHaveClass(FONT_SIZE_CLASS);
    });

    it('Title keeps its own responsive size without inheritSize', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <Title>Title</Title>
        </ThemeProvider>
      );
      const title = container.querySelector('h3');
      expect(title).not.toHaveAttribute('data-appearance');
      expect(title).toHaveClass('text-(length:--fs-desktop)');
      expect(title).not.toHaveClass('text-(length:--fs-em)');
      expect(title).not.toHaveClass(FONT_SIZE_CLASS);
    });

    describe.each([
      ['Title', Title, 'title'],
      ['SectionTitle', SectionTitle, 'sectionTitle'],
      ['PageTitle', PageTitle, 'pageTitle'],
    ] as const)('%s with inheritSize', (_, Heading, node) => {
      const headingIn = (props: TypographyProps, themeDefaults?: ThemeProviderProps['themeDefaults']) => {
        const { container } = render(<ThemeProvider themeDefaults={themeDefaults}><Heading {...props}>Text</Heading></ThemeProvider>);
        return container.querySelector('h1, h2, h3')!;
      };
      const expectInherited = (heading: Element) => {
        const sizes = [...heading.classList].filter(c => c.includes('text-(length:'));
        expect(sizes).toEqual(['text-(length:--fs-em)']);
        expect(heading).toHaveClass('leading-[inherit]');
        expect(heading).not.toHaveClass('leading-(--lh)');
        // its rules in the stylesheet set the line height of the title's own size
        expect(heading).not.toHaveAttribute('data-responsive');
      };

      it('takes the size and the line of the text around it', () => {
        expectInherited(headingIn({ inheritSize: true }));
      });

      it('takes them with a size prop too, as a Text does', () => {
        expectInherited(headingIn({ inheritSize: true, lg: true }));
      });

      it('takes them from a provider default', () => {
        expectInherited(headingIn({}, { [node]: { inheritSize: true } }));
      });

      it('has its own size again with noInheritSize, and without the prop', () => {
        for (const own of [headingIn({}), headingIn({ inheritSize: false }), headingIn({ noInheritSize: true }, { [node]: { inheritSize: true } })]) {
          expect(own).toHaveClass('text-(length:--fs-desktop)', 'max-tablet:text-(length:--fs-tablet)', 'max-mobile:text-(length:--fs-mobile)', 'leading-(--lh)');
          expect(own).toHaveAttribute('data-responsive');
        }
      });
    });

    it('inheritColor suppresses data-appearance even with explicit appearance', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <Text primary inheritColor>Inheriting color despite primary</Text>
        </ThemeProvider>
      );
      const text = container.querySelector('p');
      // inheritColor wins — data-appearance is suppressed
      expect(text).not.toHaveAttribute('data-appearance');
    });

    it('Kbd uses em-based geometry via local --spacing override and keeps secondary appearance', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <Kbd>Ctrl+C</Kbd>
        </ThemeProvider>
      );
      const kbd = container.querySelector('kbd');
      expect(kbd).toHaveAttribute('data-appearance', 'secondary');
      // Same em-relative geometry pattern as Code.
      expect(kbd).toHaveClass(FONT_SIZE_CLASS);
    });

    it('Mark with inheritSize default inherits font-size but keeps warning appearance', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <Mark>highlighted</Mark>
        </ThemeProvider>
      );
      const mark = container.querySelector('mark');
      expect(mark).toHaveAttribute('data-appearance', 'warning');
      expect(mark).toHaveClass('text-(length:--fs-em)');
    });
  });
});
