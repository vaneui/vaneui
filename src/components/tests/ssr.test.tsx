/**
 * @jest-environment node
 *
 * SSR smoke test: every exported component must render via renderToString
 * with no DOM available (no window/document). This catches module-scope DOM
 * access, render-time browser API reads, and portal-guard regressions for
 * the whole public API — the rest of the suite runs in jsdom where SSR
 * breakage is structurally invisible.
 */
import * as fs from 'fs';
import * as path from 'path';
import { renderToString } from 'react-dom/server';
import * as VaneUI from '../../index';
import {
  ThemeProvider,
  Button, IconButton, Icon, Badge, Divider, Chip, Code, Kbd, Mark,
  Checkbox, Label, Field, Alert, Spinner, Progress, Tooltip, Img, Input, Textarea, Select, Switch, Radio, RadioGroup, Overlay,
  Modal, ModalHeader, ModalBody, ModalFooter, ModalCloseButton,
  Popup, PopupTrigger, Menu, MenuItem, MenuLabel, NavLink,
  Section, Container, Col, Row, Stack, Grid2, Grid3, Grid4, Grid5, Grid6,
  Card, CardHeader, CardBody, CardFooter,
  Table, Thead, Tbody, Tfoot, Tr, Th, Td, Caption,
  Text, Title, Link, List, ListItem, SectionTitle, PageTitle, Blockquote,
  Avatar, AvatarGroup, Breadcrumb, BreadcrumbItem, Skeleton, SegmentedControl, SegmentedControlItem, Accordion, AccordionItem,
} from '../../index';

const renderSSR = (node: React.ReactNode): string =>
  renderToString(<ThemeProvider>{node}</ThemeProvider>);

describe('SSR rendering', () => {
  it('should render every non-portaled component to a string on the server', () => {
    const html = renderSSR(
      <Container>
        <Section>
          <PageTitle>Page</PageTitle>
          <SectionTitle>Section</SectionTitle>
          <Title>Title</Title>
          <Text>Text</Text>
          <Blockquote>Quote</Blockquote>
          <Link href="/x">Link</Link>
          <List>
            <ListItem>Item</ListItem>
          </List>
          <Row>
            <Button>Button</Button>
            <IconButton aria-label="icon"><svg /></IconButton>
            <Icon><svg /></Icon>
            <Badge>Badge</Badge>
            <Chip>Chip</Chip>
            <Code>code</Code>
            <Kbd>K</Kbd>
            <Mark>mark</Mark>
            <NavLink href="/nav">Nav</NavLink>
          </Row>
          <Col>
            <Label>
              Email
              <Input placeholder="email" />
            </Label>
            <Field label="Work email" description="Used for billing" error="Required">
              <Input placeholder="work email" />
            </Field>
            <Alert>Heads up</Alert>
            <Spinner aria-label="Loading" />
            <Progress value={40} aria-label="Upload" />
            <Tooltip content="Tip text"><button type="button">hover me</button></Tooltip>
            <Label>
              <Checkbox />
              Agree
            </Label>
            <Label>
              Bio
              <Textarea placeholder="bio" />
            </Label>
            <Label>
              Country
              <Select defaultValue="cy">
                <option value="cy">Cyprus</option>
              </Select>
            </Label>
            <Label row>
              <Switch />
              Notifications
            </Label>
            <RadioGroup name="plan" defaultValue="pro">
              <Label row>
                <Radio value="pro" />
                Pro
              </Label>
            </RadioGroup>
          </Col>
          <Stack>
            <Card>
              <CardHeader>Header</CardHeader>
              <CardBody>Body</CardBody>
              <CardFooter>Footer</CardFooter>
            </Card>
          </Stack>
          <Grid2><div /><div /></Grid2>
          <Grid3><div /><div /><div /></Grid3>
          <Grid4><div /></Grid4>
          <Grid5><div /></Grid5>
          <Grid6><div /></Grid6>
          <Table>
            <Caption>Cap</Caption>
            <Thead><Tr><Th>H</Th></Tr></Thead>
            <Tbody><Tr><Td>D</Td></Tr></Tbody>
            <Tfoot><Tr><Td>F</Td></Tr></Tfoot>
          </Table>
          <Divider />
          <Img src="/x.png" alt="img" />
          <AvatarGroup max={2}>
            <Avatar name="Ada Lovelace" />
            <Avatar src="/a.png" name="Alan Turing" />
            <Avatar name="Grace Hopper" />
          </AvatarGroup>
          <Breadcrumb>
            <BreadcrumbItem href="/">Home</BreadcrumbItem>
            <BreadcrumbItem>Here</BreadcrumbItem>
          </Breadcrumb>
          <Accordion>
            <AccordionItem title="Q" defaultOpen>A</AccordionItem>
            <AccordionItem title="R" disabled>B</AccordionItem>
          </Accordion>
          <Input startSection={<svg />} endSection="kg" placeholder="weight" />
          <Select startSection={<svg />} defaultValue="a"><option value="a">A</option></Select>
          <Progress indeterminate aria-label="Loading" />
          <Card skeleton><Title>Loading</Title><Button>Save</Button></Card>
          <Skeleton aspectVideo />
          <SegmentedControl aria-label="View" defaultValue="day">
            <SegmentedControlItem value="day">Day</SegmentedControlItem>
            <SegmentedControlItem value="week">Week</SegmentedControlItem>
          </SegmentedControl>
        </Section>
      </Container>
    );

    expect(html.length).toBeGreaterThan(0);
    expect(html).toContain('Button');
    expect(html).toContain('Page');
  });

  it('should render a skeleton with its attributes, inert included', () => {
    const html = renderSSR(<Card skeleton><Avatar name="Ada Lovelace" /></Card>);
    expect(html).toContain('data-skeleton=""');
    expect(html).toContain('aria-busy="true"');
    expect(html).toMatch(/\binert=""/);
  });

  it('should render SSR-open portaled components as null on the server without throwing', () => {
    // portal target (document.body) cannot exist server-side; rendering
    // inline would guarantee a hydration mismatch — these must emit nothing
    const modalHtml = renderSSR(
      <Modal open title="Dialog">Body</Modal>
    );
    expect(modalHtml).not.toContain('role="dialog"');

    const overlayHtml = renderSSR(<Overlay open />);
    expect(overlayHtml).toBe('');

    expect(() =>
      renderSSR(
        <Popup open anchorRef={{ current: null }}>popup</Popup>
      )
    ).not.toThrow();
  });

  it('should SSR-render an open modal inline when portal is disabled', () => {
    const html = renderSSR(
      <Modal open portal={false} title="Server dialog">
        Body content
      </Modal>
    );

    expect(html).toContain('role="dialog"');
    expect(html).toContain('Server dialog');
  });

  it('should SSR-render modal compound mode and menu/popup trigger wiring', () => {
    const html = renderSSR(
      <>
        <Modal open portal={false}>
          <ModalHeader>
            <Title>T</Title>
            <ModalCloseButton />
          </ModalHeader>
          <ModalBody>B</ModalBody>
          <ModalFooter>F</ModalFooter>
        </Modal>
        <Menu trigger={<Button>Actions</Button>}>
          <MenuItem>Edit</MenuItem>
          <MenuLabel>Group</MenuLabel>
        </Menu>
        <PopupTrigger popup={<div>P</div>}>
          <Button>Open</Button>
        </PopupTrigger>
      </>
    );

    expect(html).toContain('Actions');
    expect(html).toContain('Open');
  });

  it('should render the text of a boxed label in its span on the server', () => {
    const html = renderSSR(<Button><svg />Save</Button>);
    expect(html).toContain('<span class="vane-text-run">Save</span>');
    // one span for text nodes that touch, as on the client
    expect(renderSSR(<Badge>{3} new</Badge>)).toMatch(/<span class="vane-text-run">3(<!-- -->)? new<\/span>/);
  });

  it('should reserve the estimated width of a text section of a field, so it does not overprint the value', () => {
    const html = renderSSR(
      <>
        <Input startSection="https://" endSection={7} aria-label="Site" style={{ width: 200 }} />
        <Select startSection="EU" aria-label="Region"><option>West</option></Select>
        <Input startSection={<svg />} aria-label="Search" />
      </>
    );
    const styles = Array.from(html.matchAll(/class="vane-(?:input|select)-wrapper[^"]*"(?: style="([^"]*)")?/g), m => m[1]);
    // one ch a character, resolved in the field's font; rules.css adds the section's inset
    expect(styles[0]).toContain('--field-start-text:8ch');
    expect(styles[0]).toContain('--field-end-text:1ch');
    expect(styles[0]).toContain('width:200px');
    expect(styles[1]).toBe('--field-start-text:2ch');
    // an icon keeps the stylesheet's one-icon reservation
    expect(styles[2]).toBeUndefined();
    // the stylesheet reserves that width, plus the inset, until the measured width replaces it
    const rulesCss = fs.readFileSync(path.resolve(__dirname, '../css/rules.css'), 'utf-8');
    expect(rulesCss).toContain('var(--field-start-section, calc(var(--field-start-text, var(--icon-size))');
    expect(rulesCss).toContain('var(--field-end-section, calc(var(--field-end-text, var(--icon-size))');
  });

  it('should give a field trigger the ARIA of a field in the server markup', () => {
    // aria-expanded is not allowed on a textbox; the first render must not wait for the
    // client to measure the element the Input renders
    const html = renderSSR(
      <PopupTrigger triggerOnFocus popup={<Text>Content</Text>}>
        <Input aria-label="Search" />
      </PopupTrigger>
    );
    expect(html).toContain('<input');
    expect(html).not.toContain('aria-expanded');
    expect(html).not.toContain('aria-haspopup');
  });

  it('should cover every component export of the package in this smoke test', () => {
    const covered = new Set([
      'ThemeProvider', 'Button', 'IconButton', 'Icon', 'Badge', 'Divider', 'Chip', 'Code', 'Kbd',
      'Mark', 'Checkbox', 'Label', 'Field', 'Alert', 'Spinner', 'Progress', 'Tooltip', 'Img', 'Input', 'Textarea', 'Select', 'Switch', 'Radio',
      'RadioGroup', 'Overlay', 'Modal', 'ModalHeader', 'ModalBody',
      'ModalFooter', 'ModalCloseButton', 'Popup', 'PopupTrigger', 'Menu', 'MenuItem', 'MenuLabel',
      'NavLink', 'Section', 'Container', 'Col', 'Row', 'Stack', 'Grid2', 'Grid3', 'Grid4', 'Grid5',
      'Grid6', 'Card', 'CardHeader', 'CardBody', 'CardFooter', 'Text', 'Title', 'Link', 'List',
      'ListItem', 'SectionTitle', 'PageTitle', 'Blockquote',
      'Table', 'Thead', 'Tbody', 'Tfoot', 'Tr', 'Th', 'Td', 'Caption',
      'Avatar', 'AvatarGroup', 'Breadcrumb', 'BreadcrumbItem', 'Skeleton', 'SegmentedControl', 'SegmentedControlItem',
      'Accordion', 'AccordionItem',
    ]);

    const componentExports = Object.entries(VaneUI)
      .filter(([name, value]) => {
        if (!/^[A-Z]/.test(name)) return false; // hooks/values like useTheme, defaultTheme, themeDefaults
        if (name === 'COMPONENT' || name === 'ComponentKeys' || name === 'ComponentCategories') return false;
        const v = value as { $$typeof?: symbol };
        return typeof value === 'function' || (typeof value === 'object' && v !== null && !!v.$$typeof);
      })
      .map(([name]) => name);

    const missing = componentExports.filter(name => !covered.has(name));
    expect(missing).toEqual([]);
  });
});
