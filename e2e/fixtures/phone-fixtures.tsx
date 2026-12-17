import {
  Accordion,
  AccordionItem,
  Alert,
  Avatar,
  AvatarGroup,
  Badge,
  Blockquote,
  Breadcrumb,
  BreadcrumbItem,
  Button,
  Card,
  CardBody,
  CardFooter,
  CardHeader,
  Checkbox,
  Chip,
  Code,
  Col,
  Divider,
  Field,
  Grid2,
  Grid3,
  IconButton,
  Input,
  Kbd,
  Label,
  Link,
  List,
  ListItem,
  Mark,
  NavLink,
  Progress,
  Row,
  SegmentedControl,
  SegmentedControlItem,
  Select,
  Switch,
  Table,
  Tbody,
  Td,
  Text,
  Textarea,
  Th,
  Thead,
  Title,
  Tr,
} from '../../src';

const Icon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
    <circle cx="12" cy="12" r="9" />
  </svg>
);

/**
 * Phone pass: components the way a page puts them on a phone, with the long names, tokens and
 * labels real data has. `phone-widths.spec.ts` renders this section at 320 and 375px and checks
 * that nothing runs out of its box. Each block follows the docs: where they say how to make a
 * pattern fit a phone (`minW0` with `truncate`, `flexWrap`, `mobileStack`), the block does that;
 * everywhere else the library is expected to fit on its own.
 *
 * A new component or prop adds its everyday use here, with content as long as real content gets.
 */
export function PhoneFixtures() {
  return (
    <section data-testid="phone-section" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* a profile header: avatar, a long name and email, an action */}
      <Card data-testid="phone-profile">
        <Row>
          <Avatar name="Maximiliana Okonkwo-Fairweather" />
          <Col noGap minW0 flex1>
            <Text truncate fontSemibold>Maximiliana Okonkwo-Fairweather</Text>
            <Text sm secondary truncate>maximiliana.okonkwo-fairweather@example-company.com</Text>
          </Col>
          <Button>Follow</Button>
        </Row>
      </Card>

      {/* a page trail with a long last item */}
      <Breadcrumb data-testid="phone-breadcrumb">
        <BreadcrumbItem href="#home">Home</BreadcrumbItem>
        <BreadcrumbItem href="#settings">Workspace settings</BreadcrumbItem>
        <BreadcrumbItem>Notification preferences for shared projects</BreadcrumbItem>
      </Breadcrumb>

      {/* a filter bar: a segmented control with four choices, a search field */}
      <Card data-testid="phone-filters">
        <SegmentedControl aria-label="Period" defaultValue="month">
          <SegmentedControlItem value="year">This year</SegmentedControlItem>
          <SegmentedControlItem value="quarter">Quarter</SegmentedControlItem>
          <SegmentedControlItem value="month">Month</SegmentedControlItem>
          <SegmentedControlItem value="week">Week</SegmentedControlItem>
        </SegmentedControl>
        <SegmentedControl wFull aria-label="Status" defaultValue="open">
          <SegmentedControlItem value="all">All</SegmentedControlItem>
          <SegmentedControlItem value="open">Open</SegmentedControlItem>
          <SegmentedControlItem value="closed">Closed</SegmentedControlItem>
        </SegmentedControl>
        <Input aria-label="Search" placeholder="Search invoices, customers and products" startSection={<Icon />} />
      </Card>

      {/* prose with inline code, a long token, a long link, a key and a highlight */}
      <Card data-testid="phone-prose">
        <Title>Connect the API</Title>
        <Text>Install the client with <Code>npm install @example/api-client-for-node</Code> and set the key.</Text>
        <Text>Your key is <Code>example_token_0123456789abcdefghijklmnopqrstuvwxyz0123456789</Code> and it is secret.</Text>
        <Text>Read <Link href="https://docs.example.com/guides/authentication/service-accounts-and-tokens">https://docs.example.com/guides/authentication/service-accounts-and-tokens</Link> first.</Text>
        <Text>Press <Kbd>Ctrl</Kbd> <Kbd>Shift</Kbd> <Kbd>P</Kbd> and type <Mark>Rotate the signing key for this workspace</Mark>.</Text>
        <Blockquote>Supercalifragilisticexpialidocious configuration options deserve a sentence of their own.</Blockquote>
      </Card>

      {/* a status message with a title, a description and actions under it */}
      <Alert danger data-testid="phone-alert">
        <Col>
          <Col noGap>
            <Text fontSemibold>Your payment method was declined by the bank</Text>
            <Text>Update the card on file within seven days to keep your workspace active.</Text>
          </Col>
          <Row flexWrap>
            <Button danger filled>Update payment method</Button>
            <Button danger ghost>Contact support</Button>
          </Row>
        </Col>
      </Alert>

      {/* a settings form */}
      <Card data-testid="phone-form">
        <CardHeader>
          <Title>Organization profile</Title>
        </CardHeader>
        <CardBody>
          <Field label="Website" description="Shown on invoices and the public profile page.">
            <Input startSection="https://" defaultValue="www.example-organization-with-a-long-name.com" />
          </Field>
          <Field label="Monthly budget">
            <Input type="number" endSection="USD per month" defaultValue="12000" />
          </Field>
          <Field label="Billing region">
            <Select defaultValue="eu">
              <option value="eu">European Union and the European Economic Area</option>
              <option value="us">United States of America</option>
            </Select>
          </Field>
          <Field label="About">
            <Textarea defaultValue="A cooperative of independent designers and engineers working on accessible software." />
          </Field>
          <Label row>
            <Checkbox defaultChecked />
            Send me a weekly summary of the activity in every shared project
          </Label>
          <Label row>
            <Switch />
            Allow members of other organizations to request access
          </Label>
        </CardBody>
        <CardFooter>
          <Row mobileStack itemsStretch wFull>
            <Button mobileWFull>Cancel</Button>
            <Button filled mobileWFull>Save organization profile</Button>
          </Row>
        </CardFooter>
      </Card>

      {/* tags and statuses that wrap */}
      <Card data-testid="phone-tags">
        <Row flexWrap>
          <Badge success dot>Operational</Badge>
          <Badge warning>Degraded performance</Badge>
          <Badge danger>Partial outage in two regions</Badge>
          <Chip>Design systems</Chip>
          <Chip>Accessibility</Chip>
          <Chip>Internationalization</Chip>
        </Row>
        <AvatarGroup aria-label="Editors" max={4}>
          <Avatar name="Ada Lovelace" />
          <Avatar name="Grace Hopper" />
          <Avatar name="Katherine Johnson" />
          <Avatar name="Margaret Hamilton" />
          <Avatar name="Hedy Lamarr" />
          <Avatar name="Radia Perlman" />
        </AvatarGroup>
      </Card>

      {/* figures: three short ones stay across, longer ones collapse */}
      <Card data-testid="phone-stats">
        <Grid3 noCollapse divided>
          <Col itemsCenter paddingY><Title>18</Title><Text sm secondary>Reports</Text></Col>
          <Col itemsCenter paddingY><Title>6</Title><Text sm secondary>Boards</Text></Col>
          <Col itemsCenter paddingY><Title>142</Title><Text sm secondary>Notes</Text></Col>
        </Grid3>
        <Grid2>
          <Card><Text sm secondary>Monthly recurring revenue</Text><Title tabularNums>$128,430.00</Title></Card>
          <Card><Text sm secondary>Average revenue per account</Text><Title tabularNums>$1,204.18</Title></Card>
        </Grid2>
        <Col noGap>
          <Row justifyBetween><Text sm>Storage used</Text><Text sm secondary tabularNums>48.2 of 50 GB</Text></Row>
          <Progress value={96} aria-label="Storage used" />
        </Col>
      </Card>

      {/* a small table */}
      <Card data-testid="phone-table">
        <Table alignMiddle tabularNums>
          <Thead><Tr><Th>Customer</Th><Th textRight>Amount</Th></Tr></Thead>
          <Tbody>
            <Tr><Td>Halcyon Labs</Td><Td textRight>$12,480.00</Td></Tr>
            <Tr><Td>Northwind Traders</Td><Td textRight>$9,215.50</Td></Tr>
          </Tbody>
        </Table>
      </Card>

      {/* navigation: a sidebar list and a toolbar */}
      <Card data-testid="phone-nav">
        <Col noGap>
          <NavLink href="#overview" active><Icon />Overview</NavLink>
          <NavLink href="#integrations"><Icon />Integrations and connected applications</NavLink>
          <NavLink href="#billing" indicatorStart><Icon />Billing</NavLink>
        </Col>
        <Divider />
        <Row justifyBetween>
          <Row>
            <IconButton aria-label="Bold"><Icon /></IconButton>
            <IconButton aria-label="Italic"><Icon /></IconButton>
            <IconButton aria-label="Link"><Icon /></IconButton>
          </Row>
          <Button>Publish</Button>
        </Row>
      </Card>

      {/* questions with long titles */}
      <Accordion data-testid="phone-accordion">
        <AccordionItem title="Can I move my workspace to another region after it was created?" defaultOpen>
          <Text>Yes. Moving takes up to a day and keeps every project, member and integration.</Text>
        </AccordionItem>
        <AccordionItem title="What happens to shared links when a member leaves?">
          <Text>They keep working until an owner turns them off.</Text>
        </AccordionItem>
      </Accordion>

      {/* a loading card: the placeholders keep inside it */}
      <Card skeleton data-testid="phone-skeleton">
        <Row>
          <Avatar />
          <Col noGap minW0 flex1>
            <Title />
            <Text sm />
          </Col>
        </Row>
        <Text>A line of placeholder text about as long as the description that loads here.</Text>
        <Button filled />
      </Card>

      {/* a list with icons and a long item */}
      <List data-testid="phone-list">
        <ListItem icon={<Icon />}>Unlimited projects and members</ListItem>
        <ListItem icon={<Icon />}>Single sign-on with any identity provider that supports the standard protocols</ListItem>
      </List>
    </section>
  );
}
