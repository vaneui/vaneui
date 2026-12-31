import {
  Avatar,
  Badge,
  Button,
  Card,
  Code,
  Col,
  Divider,
  Field,
  Grid2,
  Grid3,
  Grid4,
  Input,
  Radio,
  Row,
  Table,
  Tbody,
  Td,
  Text,
  Th,
  Thead,
  Title,
  Tr,
} from '../../src';

const INVOICES = [
  { customer: 'Halcyon Labs', plan: 'Enterprise', amount: '$12,480.00', status: 'Paid' },
  { customer: 'Northwind', plan: 'Business', amount: '$1,111.10', status: 'Paid' },
  { customer: 'Bluefin Analytics', plan: 'Pro', amount: '$980.75', status: 'Due' },
];

const PLANS = [
  { name: 'Enterprise', value: '$59,070', share: '46%' },
  { name: 'Business', value: '$39,810', share: '31%' },
  { name: 'Pro', value: '$21,830', share: '17%' },
  { name: 'Starter', value: '$7,720', share: '6%' },
];

/* Table cell alignment, tabular digits, minW0, maximum widths, divided boxes and the columns of a Grid. */
export function DataLayoutShowcase() {
  return (
    <Col itemsStretch className="w-full">
      <Card>
        <Title>Table: alignMiddle and tabularNums, set once</Title>
        <Text sm secondary>
          The cells follow the Table: an avatar row stays centered, and the amounts line up digit by digit.
        </Text>
        <Table alignMiddle tabularNums wFull>
          <Thead>
            <Tr><Th>Customer</Th><Th>Plan</Th><Th textRight>Amount</Th><Th>Status</Th></Tr>
          </Thead>
          <Tbody>
            {INVOICES.map(row => (
              <Tr key={row.customer}>
                <Td>
                  <Row sm>
                    <Avatar sm name={row.customer} />
                    {row.customer}
                  </Row>
                </Td>
                <Td>{row.plan}</Td>
                <Td textRight>{row.amount}</Td>
                <Td><Badge success={row.status === 'Paid'} warning={row.status === 'Due'}>{row.status}</Badge></Td>
              </Tr>
            ))}
          </Tbody>
        </Table>
      </Card>

      <Grid2>
        <Card>
          <Title>Col divided</Title>
          <Text sm secondary>A line between the rows instead of the gap; each row brings its own padding.</Text>
          <Col divided tabularNums>
            {PLANS.map(plan => (
              <Row key={plan.name} sm justifyBetween paddingY>
                <Text>{plan.name}</Text>
                <Text secondary>{plan.value} · {plan.share}</Text>
              </Row>
            ))}
          </Col>
        </Card>

        <Card>
          <Title>minW0 and truncate</Title>
          <Text sm secondary>
            The Col in the narrow row shrinks with minW0, so the email truncates instead of pushing the row wider.
          </Text>
          <Card sm style={{ width: 240 }}>
            <Row>
              <Avatar name="Maya Okafor" />
              <Col noGap minW0>
                <Text truncate>Maya Okafor</Text>
                <Text sm secondary truncate>maya.okafor@halcyon-labs.example</Text>
              </Col>
            </Row>
          </Card>
        </Card>
      </Grid2>

      <Card>
        <Title>Row divided, stacked on mobile</Title>
        <Text sm secondary>Vertical lines between the figures; below 768px the row stacks and the lines turn horizontal.</Text>
        <Row divided mobileStack itemsStretch tabularNums>
          {[['MRR', '$128,430'], ['Customers', '1,284'], ['NRR', '112%'], ['Churn', '1.9%']].map(([label, value]) => (
            <Col key={label} flex1 padding noGap>
              <Text sm secondary>{label}</Text>
              <Title>{value}</Title>
            </Col>
          ))}
        </Row>
      </Card>

      <Grid2>
        <Card>
          <Title>Grid3 noCollapse</Title>
          <Text sm secondary>Three short figures stay three across on a phone.</Text>
          <Grid3 noCollapse divided tabularNums>
            {[['18', 'Reports'], ['6', 'Dashboards'], ['142', 'Comments']].map(([value, label]) => (
              <Col key={label} noGap itemsCenter paddingY>
                <Title>{value}</Title>
                <Text sm secondary>{label}</Text>
              </Col>
            ))}
          </Grid3>
        </Card>
        <Card>
          <Title>Grid4 autoFit</Title>
          <Text sm secondary>Columns at least 12rem wide, as many as fit this card, at most four.</Text>
          <Grid4 autoFit sm>
            {['Starter', 'Pro', 'Business', 'Enterprise'].map((plan) => (
              <Card key={plan} sm secondary filled>
                <Text>{plan}</Text>
              </Card>
            ))}
          </Grid4>
        </Card>
      </Grid2>

      <Card>
        <Title>Grid4 mobileCols1</Title>
        <Text sm secondary>Four figures across, two on a tablet, and one instead of two on a phone.</Text>
        <Grid4 mobileCols1>
          {PLANS.map(plan => (
            <Card key={plan.name} sm>
              <Text label>{plan.name}</Text>
              <Text metric>{plan.value}</Text>
            </Card>
          ))}
        </Grid4>
      </Card>

      <Card>
        <Title>maxWMd and maxWProse</Title>
        <Text sm secondary maxWProse>
          A sign-in card at most 28rem wide, which still fills a phone, and a note whose lines end at about 80 characters.
        </Text>
        <Card wFull maxWMd>
          <Title>Sign in</Title>
          <Field type="email" label="Email" />
          <Button filled>Continue</Button>
        </Card>
      </Card>

      <Grid2>
        <Card>
          <Title textBalance>Balanced headings, flex items and a truncating key in a narrow card</Title>
          <Text sm secondary textPretty>textBalance evens out the heading lines; flex1 and noShrink share a Row; Code truncate minW0 ends in an ellipsis.</Text>
          <Row>
            <Text sm secondary noShrink>12 Dec</Text>
            <Divider flex1 />
            <Text sm secondary noShrink>Today</Text>
          </Row>
          <Row>
            <Text noShrink>Key</Text>
            <Code truncate minW0>fn_key_2f9c7e1a-4b6d-8e3f-a0c5-d7b9e1f3a6c2</Code>
          </Row>
        </Card>
        <Card>
          <Title>alignSelfCenter and srOnly radios</Title>
          <Text sm secondary>The search box sits centred in a stretching Row; each swatch is a label with a hidden Radio.</Text>
          <Row itemsStretch>
            <Col flex1 noGap>
              <Text fontMedium>Alerts and API</Text>
              <Text sm secondary>When to speak up, and how other tools reach it.</Text>
            </Col>
            <Input aria-label="Search settings" placeholder="Search" prefix="⌕" alignSelfCenter className="w-40" />
          </Row>
          <Row as="fieldset" sm aria-label="Accent colour">
            {['#2563eb', '#16a34a', '#db2777'].map((color, i) => (
              <Col key={color} as="label" pill noShrink cursorPointer className="size-8 has-checked:outline-2 has-checked:outline-offset-2" style={{ background: color, outlineColor: color }}>
                <Radio name="playground-accent" value={color} defaultChecked={i === 0} srOnly aria-label={color} />
              </Col>
            ))}
          </Row>
        </Card>
      </Grid2>
    </Col>
  );
}
