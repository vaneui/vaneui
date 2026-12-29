import { Fragment } from 'react';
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
  Menu,
  MenuItem,
  MenuLabel,
  NavLink,
  PageTitle,
  Progress,
  Row,
  SectionTitle,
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
  Tooltip,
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

      {/* a KPI card with the text roles: a label, a large figure, a caption and a lead under it
          (text-roles.spec.ts reads it at 320px; the role props are spread so this file builds
          before Text takes them) */}
      <Card data-testid="phone-text-roles">
        <Text {...{ label: true }} data-testid="phone-role-label">Recurring revenue this quarter, all workspaces</Text>
        <Text {...{ metric: true }} data-testid="phone-role-metric">$1,284,903.50</Text>
        <Text xl fontSemibold tabularNums data-testid="phone-role-metric-ref">$1,284,903.50</Text>
        <Text {...{ caption: true }} data-testid="phone-role-caption">Updated 3 minutes ago from the billing export of every region</Text>
        <Text {...{ lead: true }} data-testid="phone-role-lead">Revenue grew in every region this quarter, led by the annual plans that renewed in the first two weeks.</Text>
      </Card>
    </section>
  );
}

const URL = 'https://api.example.com/v1/accounts/settings/notifications/preferences';
const TOKEN = 'key_0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMN';
const COMPOUND = 'Donaudampfschifffahrtselektrizitätenhauptbetriebswerk';
const CJK = '设置通知偏好以便在每个共享项目中接收每周活动摘要和提醒';
const VI = 'Ảnh Ứng dụng Ẩn Ổ đĩa Ở Ẫm Ỗ Ặc';
const ORDERED_START = { start: 998 };

/**
 * Content stress (phone-widths.spec.ts, "content stress"): content as long and as varied as real
 * content gets, in every component that shows text, at 320 and 375px. A URL, an API key and a
 * long compound word break inside the box that shows them; CJK text wraps by character; a long
 * selected option stays inside its Select; truncated and clamped text keeps the marks stacked
 * above Vietnamese capitals; the numbers of a long ordered list stay inside their Card; and the
 * open Tooltip and Menu wrap their text instead of cutting it. `data-stress-marks` marks the
 * elements whose stacked marks the spec compares with and without clipping.
 */
export function ContentStressFixtures() {
  return (
    <section data-testid="content-stress-section" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* long tokens in every text-bearing component that wraps */}
      <Card data-testid="stress-tokens">
        <Title>{URL}</Title>
        <SectionTitle>{COMPOUND}</SectionTitle>
        <PageTitle>{TOKEN}</PageTitle>
        <Text>Could not reach {URL} after three tries.</Text>
        <Text>{COMPOUND}</Text>
        <Link href={URL}>{URL}</Link>
        <Blockquote>{TOKEN}</Blockquote>
        <List>
          <ListItem>{URL}</ListItem>
          <ListItem icon={<Icon />}>{TOKEN}</ListItem>
        </List>
        <Breadcrumb>
          <BreadcrumbItem href="#home">Home</BreadcrumbItem>
          <BreadcrumbItem>{TOKEN}</BreadcrumbItem>
        </Breadcrumb>
        <Field label={`Webhook ${URL}`} description={`Calls ${URL} on every change.`} error={`${URL} answered 404.`}>
          <Input defaultValue={URL} />
        </Field>
        <Label row>
          <Checkbox />
          Notify {URL}
        </Label>
        <Accordion>
          <AccordionItem title={`Why does ${URL} fail?`} defaultOpen>
            <Text>{TOKEN}</Text>
          </AccordionItem>
        </Accordion>
      </Card>

      {/* a status message with nothing around its text: the plain message, with an icon, and in CJK */}
      <Alert danger data-testid="stress-alert-url">Could not reach {URL}</Alert>
      <Alert warning data-testid="stress-alert-compound"><Icon />{COMPOUND}</Alert>
      <Alert info data-testid="stress-alert-cjk">{CJK}</Alert>

      {/* CJK text, which has no spaces to wrap at */}
      <Card data-testid="stress-cjk">
        <Title>{CJK}</Title>
        <Text>{CJK}</Text>
        <Blockquote>{CJK}</Blockquote>
        <Label row>
          <Switch />
          {CJK}
        </Label>
      </Card>

      {/* fields with values longer than the field */}
      <Card data-testid="stress-fields">
        <Select aria-label="Country" defaultValue="uk" data-testid="stress-select">
          <option value="uk">United Kingdom of Great Britain and Northern Ireland</option>
          <option value="vc">Saint Vincent and the Grenadines</option>
        </Select>
        <Field select label="Country of residence" defaultValue="uk" data-testid="stress-field-select">
          <option value="uk">United Kingdom of Great Britain and Northern Ireland</option>
          <option value="vc">Saint Vincent and the Grenadines</option>
        </Field>
        <Input aria-label="Key" defaultValue={TOKEN} />
        <Textarea aria-label="Note" defaultValue={`${URL} ${TOKEN}`} />
      </Card>

      {/* truncated and clamped text: Vietnamese capitals stack a tone mark over a vowel mark */}
      <Card data-testid="stress-marks">
        <Text sm truncate data-stress-marks="text-sm">{VI} {VI}</Text>
        <Text truncate data-stress-marks="text">{VI} {VI}</Text>
        <Text lg truncate data-stress-marks="text-lg">{VI} {VI}</Text>
        <Text lineClamp2 data-stress-marks="text-clamp">{VI} {VI} {VI} {VI} {VI}</Text>
        <Title truncate data-stress-marks="title">{VI} {VI}</Title>
        <SectionTitle truncate data-stress-marks="section-title">{VI} {VI}</SectionTitle>
        <PageTitle truncate data-stress-marks="page-title">{VI} {VI}</PageTitle>
        <Link href="#vi" truncate data-stress-marks="link">{VI} {VI}</Link>
        <Link href="#vi" lineClamp2 data-stress-marks="link-clamp">{VI} {VI} {VI} {VI} {VI}</Link>
        <Row>
          <Code truncate minW0 data-stress-marks="code">Ẩn Ổ {VI} {VI}</Code>
        </Row>
        <Label truncate data-stress-marks="label">{VI} {VI}</Label>
        <Label lineClamp2 data-stress-marks="label-clamp">{VI} {VI} {VI} {VI} {VI}</Label>
        <Blockquote lineClamp2 data-stress-marks="blockquote-clamp">{VI} {VI} {VI} {VI} {VI}</Blockquote>
        <List>
          <ListItem truncate data-stress-marks="list-item">{VI} {VI}</ListItem>
          <ListItem lineClamp2 data-stress-marks="list-item-clamp">{VI} {VI} {VI} {VI} {VI}</ListItem>
        </List>
        <Col noGap>
          <NavLink href="#vi" data-stress-marks="nav-link">{VI} {VI}</NavLink>
        </Col>
        <SegmentedControl aria-label="Vietnamese" defaultValue="a" wFull data-stress-marks="segment">
          <SegmentedControlItem value="a">{VI}</SegmentedControlItem>
          <SegmentedControlItem value="b">Ổ đĩa Ẩn</SegmentedControlItem>
        </SegmentedControl>
      </Card>

      {/* an ordered list that counts past 999 */}
      <Card data-testid="stress-ordered">
        <List listDecimal {...ORDERED_START} data-testid="stress-ordered-list">
          <ListItem>Nine hundred ninety-eight</ListItem>
          <ListItem>Nine hundred ninety-nine</ListItem>
          <ListItem>One thousand</ListItem>
          <ListItem>One thousand and one</ListItem>
        </List>
        <List listDecimal {...{ start: 99998 }} data-testid="stress-ordered-list-long">
          <ListItem>Ninety-nine thousand nine hundred ninety-eight</ListItem>
          <ListItem>One hundred thousand</ListItem>
          <ListItem>One hundred thousand and one</ListItem>
        </List>
        <List listLowerRoman {...{ start: 38 }} data-testid="stress-ordered-roman">
          <ListItem>Thirty-eight</ListItem>
          <ListItem>Thirty-nine</ListItem>
        </List>
      </Card>

      {/* an open Tooltip and an open Menu with long tokens */}
      <Row flexWrap>
        <Tooltip content={`Copies ${URL} to the clipboard`} openDelay={0}>
          <Button data-testid="stress-tooltip-trigger">Copy</Button>
        </Tooltip>
        <Menu portal={false} trigger={<Button data-testid="stress-menu-trigger">Endpoints</Button>}>
          <MenuLabel>{URL}</MenuLabel>
          <MenuItem>{TOKEN}</MenuItem>
          <MenuItem>{CJK}</MenuItem>
        </Menu>
      </Row>
    </section>
  );
}

/** Vietnamese capitals that stack a second mark over a circumflex (Ẩ, Ẫ, Ổ, Ỗ): the highest marks
 *  the script draws above its capitals, at the start of the line, where the check reads. */
const VI_STACKED = 'Ẩn Ổ Ẫm Ỗ Ặc Ẩ Ổ Ẫ Ỗ Ảnh Ứng dụng đĩa';
const TYPE_SIZES = ['xs', 'sm', 'md', 'lg', 'xl'] as const;

/**
 * Marks above truncated and clamped text (phone-widths.spec.ts, "marks above truncated and clamped
 * text"): every size of Title, SectionTitle and PageTitle on the page, the Title of a panel (a Card,
 * a Col in a Card, an Accordion's content) and every size of Text in every size of Alert, each with
 * `truncate` and with `lineClamp2`, holding Vietnamese capitals whose stacked marks reach above the
 * line box, and the other components that take the same props: every size of Code, truncated in a
 * Row (with `minW0`, as the docs show it) and clamped, and a Link and a Label holding text only. The
 * spec draws them on a phone, a tablet and a desktop, where the headings take the
 * line of that width, and compares each with and without its own clip and the clips of the boxes
 * around it (an open Accordion's content clips while it animates). `data-marks` names the elements
 * it compares. A last panel holds what the room above the first line must not change: a Title and
 * a Text with a margin or a padding class of the app's own, a filled Text, a Blockquote, a Code
 * (it paints its box) and a Label with a padding class
 * (`data-marks-layout`, compared with and without overflow-clip-margin).
 *
 * The headings sit in plain blocks, not a flex column, so turning a box's clipping off for the
 * comparison changes no layout above it.
 */
export function TruncatedMarksFixtures() {
  const one = `${VI_STACKED} ${VI_STACKED}`;
  const several = `${VI_STACKED} ${VI_STACKED} ${VI_STACKED} ${VI_STACKED} ${VI_STACKED}`;
  return (
    <section data-testid="truncated-marks-section">
      {/* the page's headings, every size, at the line of the screen's width */}
      <div data-testid="marks-headings">
        {TYPE_SIZES.map(size => {
          const sized = { [size]: true };
          return (
            <Fragment key={size}>
              <Title {...sized} truncate data-marks={`title-${size}-truncate`}>{one}</Title>
              <Title {...sized} lineClamp2 data-marks={`title-${size}-clamp`}>{several}</Title>
              <SectionTitle {...sized} truncate data-marks={`section-title-${size}-truncate`}>{one}</SectionTitle>
              <SectionTitle {...sized} lineClamp2 data-marks={`section-title-${size}-clamp`}>{several}</SectionTitle>
              <PageTitle {...sized} truncate data-marks={`page-title-${size}-truncate`}>{one}</PageTitle>
              <PageTitle {...sized} lineClamp2 data-marks={`page-title-${size}-clamp`}>{several}</PageTitle>
            </Fragment>
          );
        })}
      </div>

      {/* the Title of a panel, which takes the panel's line at every width */}
      <Card data-testid="marks-panel-card">
        {TYPE_SIZES.map(size => {
          const sized = { [size]: true };
          return (
            <Fragment key={size}>
              <Title {...sized} truncate data-marks={`panel-title-${size}-truncate`}>{one}</Title>
              <Title {...sized} lineClamp2 data-marks={`panel-title-${size}-clamp`}>{several}</Title>
            </Fragment>
          );
        })}
      </Card>
      {/* one wrapper deeper, and in an Accordion's content, a panel that is drawn open without a click */}
      <Card data-testid="marks-panel-col">
        <Col>
          <Title truncate data-marks="panel-col-title-truncate">{one}</Title>
          <Title lineClamp2 data-marks="panel-col-title-clamp">{several}</Title>
        </Col>
      </Card>
      <Accordion data-testid="marks-panel-accordion">
        <AccordionItem title="Tiêu đề" defaultOpen>
          <Title truncate data-marks="accordion-title-truncate">{one}</Title>
          <Title lineClamp2 data-marks="accordion-title-clamp">{several}</Title>
        </AccordionItem>
      </Accordion>

      {/* every size of Text in every size of Alert, which gives each its own line */}
      {TYPE_SIZES.map(alertSize => (
        <Alert key={alertSize} {...{ [alertSize]: true }} data-testid={`marks-alert-${alertSize}`}>
          <Col>
            {TYPE_SIZES.map(size => {
              const sized = { [size]: true };
              return (
                <Fragment key={size}>
                  <Text {...sized} truncate data-marks={`alert-${alertSize}-text-${size}-truncate`}>{one}</Text>
                  <Text {...sized} lineClamp2 data-marks={`alert-${alertSize}-text-${size}-clamp`}>{several}</Text>
                </Fragment>
              );
            })}
          </Col>
        </Alert>
      ))}

      {/* the other components that take truncate and lineClamp2: inline Code at every size in a Row,
          where minW0 lets it shrink, and a Link (on the page's line and in a Title) and a Label
          holding text only, in a Col */}
      <div data-testid="marks-other">
        {TYPE_SIZES.map(size => {
          const sized = { [size]: true };
          return (
            <Fragment key={size}>
              <Row>
                <Code {...sized} truncate minW0 data-marks={`code-${size}-truncate`}>{one}</Code>
              </Row>
              <Row>
                <Code {...sized} lineClamp2 minW0 data-marks={`code-${size}-clamp`}>{several}</Code>
              </Row>
            </Fragment>
          );
        })}
        <Col>
          <Link href="#marks" truncate data-marks="link-truncate">{one}</Link>
          <Link href="#marks" lineClamp2 data-marks="link-clamp">{several}</Link>
          {/* a Link takes the line height around it: in a heading, the heading's tight line */}
          <Title>
            <Link href="#marks" block truncate data-marks="title-link-truncate">{one}</Link>
          </Title>
          <Title>
            <Link href="#marks" lineClamp2 data-marks="title-link-clamp">{several}</Link>
          </Title>
          <Label truncate data-marks="label-truncate">{one}</Label>
          <Label lineClamp2 data-marks="label-clamp">{several}</Label>
        </Col>
      </div>

      {/* what the room above the first line must leave as it is, in a panel: a margin or a padding
          class of the app's own (Tailwind's mt-4, 16px, and pt-2, 8px, in the utilities layer, as
          an app's build writes them), a filled Text and a Code, which paint their box, a Blockquote,
          whose start border runs the height of its box, and a Label with a padding class. `data-marks-layout` names them for the
          comparison of the two paths (with and without overflow-clip-margin). */}
      <Card data-testid="marks-own-box">
        <Col>
          <Title truncate className="mt-4" data-marks="class-title-margin-truncate" data-marks-layout="margin">{one}</Title>
          <Title lineClamp2 className="mt-4" data-marks="class-title-margin-clamp" data-marks-layout="margin">{several}</Title>
          <Title truncate className="pt-2" data-marks="class-title-padding-truncate" data-marks-layout="padding">{one}</Title>
          <Title lineClamp2 className="pt-2" data-marks="class-title-padding-clamp" data-marks-layout="padding">{several}</Title>
          <Text truncate className="mt-4" data-marks="class-text-margin-truncate" data-marks-layout="margin">{one}</Text>
          <Text lineClamp2 className="mt-4" data-marks="class-text-margin-clamp" data-marks-layout="margin">{several}</Text>
          <Text truncate className="pt-2" data-marks="class-text-padding-truncate" data-marks-layout="padding">{one}</Text>
          <Text lineClamp2 className="pt-2" data-marks="class-text-padding-clamp" data-marks-layout="padding">{several}</Text>
          <Text primary filled truncate data-marks="filled-text-truncate" data-marks-layout="paints">{one}</Text>
          <Text primary filled lineClamp2 data-marks="filled-text-clamp" data-marks-layout="paints">{several}</Text>
          <Blockquote truncate data-marks="blockquote-truncate" data-marks-layout="paints">{one}</Blockquote>
          <Blockquote lineClamp2 data-marks="blockquote-clamp" data-marks-layout="paints">{several}</Blockquote>
          <Code truncate minW0 data-marks="code-truncate" data-marks-layout="paints">{one}</Code>
          <Label lineClamp2 className="pt-2" data-marks="class-label-padding-clamp" data-marks-layout="padding">{several}</Label>
        </Col>
      </Card>
    </section>
  );
}

/** Plain text for the ends of truncated and clamped lines: no punctuation, no marks above the
 *  letters and no letter that reaches below the baseline (g, j, p, q, y), so the last ink of a line
 *  is its ellipsis and no line reaches into the line below it. */
const ENDS_TEXT = 'Each release note tells which modules were added at the start of the month and how the tests were run on the last build of the site';

/**
 * The ends of truncated and clamped text (phone-widths.spec.ts, "the ends of truncated and clamped
 * text"), in boxes 15rem wide on the page, so what is past their inline end is the page. A
 * truncated Text, Title, NavLink label, ListItem and segment labels with no room (`data-ends`)
 * draw an ellipsis and no text past their box. A `lineClamp2` Text, Title and ListItem holding
 * four lines and more (`data-ends-clamp`) draw nothing below their box and end their second line
 * in an ellipsis. A Col and a Card with a fixed height that scroll (`data-ends-scroll`) end in a
 * `lineClamp2` Text holding many lines (`data-ends-scroll-clamp`): the lines it hides add no room
 * to scroll. In the Card the content before the clamp is a `noShrink` Col taller than the Card, and
 * the clamp is `noShrink`, so the Card scrolls in every engine and font, whatever the engine does
 * with the minimum height of a flex item.
 */
export function TruncatedEndsFixtures() {
  const many = `${ENDS_TEXT} ${ENDS_TEXT}`;
  return (
    <section data-testid="truncated-ends-section">
      <Col data-testid="ends-truncate" style={{ width: '15rem' }}>
        <Text truncate data-ends="text">{ENDS_TEXT}</Text>
        <Title truncate data-ends="title">{ENDS_TEXT}</Title>
        <Col noGap>
          <NavLink href="#ends" data-ends="nav-link">{ENDS_TEXT}</NavLink>
        </Col>
        <List>
          <ListItem truncate data-ends="list-item">{ENDS_TEXT}</ListItem>
        </List>
        <SegmentedControl aria-label="Release notes" defaultValue="modules" wFull data-ends="segment">
          <SegmentedControlItem value="modules">Modules added this month</SegmentedControlItem>
          <SegmentedControlItem value="tests">Tests run on the last build</SegmentedControlItem>
          <SegmentedControlItem value="site">Notes about the site</SegmentedControlItem>
        </SegmentedControl>
      </Col>

      <Col data-testid="ends-clamp" style={{ width: '15rem' }}>
        <Text lineClamp2 data-ends-clamp="text">{many}</Text>
        <Title lineClamp2 data-ends-clamp="title">{many}</Title>
        <List>
          <ListItem lineClamp2 data-ends-clamp="list-item">{many}</ListItem>
        </List>
      </Col>

      <Col overflowYAuto tabIndex={0} role="region" aria-label="Release notes in a column" data-ends-scroll="col" style={{ width: '15rem', height: '8rem' }}>
        <Text>Each release note tells which modules were added this month</Text>
        <Text>The tests were run on the last build of the site</Text>
        <Text lineClamp2 data-ends-scroll-clamp>{many}</Text>
      </Col>
      <Card overflowYAuto tabIndex={0} role="region" aria-label="Release notes in a card" data-ends-scroll="card" style={{ width: '15rem', height: '10rem' }}>
        <Col noShrink style={{ height: '12rem' }}>
          <Title>Release notes</Title>
          <Text>Each release note tells which modules were added this month</Text>
        </Col>
        <Text lineClamp2 noShrink data-ends-scroll-clamp>{many}</Text>
      </Card>
    </section>
  );
}
