import {
  ThemeProvider,
  defaultTheme,
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  Checkbox,
  Chip,
  Code,
  Container,
  Divider,
  Input,
  Label,
  Link,
  PageTitle,
  Row,
  Section,
  SectionTitle,
  Text,
  Title,
} from '../../src';
import { DataLayoutShowcase } from './DataLayoutShowcase';
import { AnchorEffectsShowcase } from './AnchorEffectsShowcase';
import { ColorAndFieldShowcase } from './ColorAndFieldShowcase';
import { AccordionShowcase } from './AccordionShowcase';
import { ScaleShowcase } from './ScaleShowcase';

/* Identical composition rendered once per color scheme — Buttons across
   appearances/variants, a nested Card with Badge + Chip, form controls,
   and a Link. Rendered inside the light wrapper and inside the
   data-theme="dark" wrapper for a one-to-one comparison. */
function ThemeShowcase() {
  return (
    <Card className="flex-1">
      <Title>Project settings</Title>
      <Text sm secondary>
        Buttons, badges, forms and links under the active scheme.
      </Text>

      <Row flexWrap>
        <Button>Primary</Button>
        <Button filled>Primary filled</Button>
        <Button danger>Danger</Button>
        <Button danger filled>Danger filled</Button>
        <Button info filled>Info filled</Button>
        <Button success>Success</Button>
      </Row>

      <Card sm>
        <CardHeader>
          <Title sm>Deployment</Title>
          <Badge success filled>Live</Badge>
        </CardHeader>
        <CardBody>
          <Text sm>Build 412 shipped to production 12 minutes ago.</Text>
          <Row flexWrap>
            <Chip sm>v2.4.0</Chip>
            <Chip sm info>europe-west</Chip>
          </Row>
        </CardBody>
      </Card>

      <Label>
        Email
        <Input placeholder="you@example.com" />
      </Label>
      <Label>
        <Checkbox defaultChecked />
        Email me release notes
      </Label>

      <Text sm>
        Need help? Read the <Link href="https://vaneui.com">documentation</Link>.
      </Text>
    </Card>
  );
}

function App() {
  return (
    <ThemeProvider theme={defaultTheme}>
      <Section className="w-full">
        <Container itemsCenter className="w-full">

          <PageTitle>VaneUI Playground</PageTitle>
          <Text secondary>
            The light and dark schemes side by side, the props for data screens (table alignment, tabular
            digits, minW0, divided), then anchor positioning, seed colours with field states, the Accordion, and
            the one scale for sizes, surfaces and hover steps.
          </Text>

          {/* ═══ 1. DARK MODE ════════════════════════════════════════════════ */}
          <Divider />
          <SectionTitle>1. Dark mode</SectionTitle>

          <Card>
            <Title>Light vs data-theme="dark"</Title>
            <Text sm secondary>
              The same composition rendered side by side. The right column is
              wrapped in <Code sm>{'<div data-theme="dark">'}</Code> — the dark
              block in <Code sm>tokens.css</Code> re-declares the color tokens
              and every component re-resolves against them. The dark column's
              root surface is a primary-bg <Code sm>Card</Code>, which paints
              the dark page surface.
            </Text>
            <Row itemsStretch tabletStack>
              <div className="flex flex-1">
                <ThemeShowcase />
              </div>
              <div data-theme="dark" className="flex flex-1">
                <ThemeShowcase />
              </div>
            </Row>
          </Card>

          {/* ═══ 2. DATA LAYOUT ═════════════════════════════════════════════ */}
          <Divider />
          <SectionTitle>2. Data screens: table alignment, digits, minW0, divided, grid columns, block props</SectionTitle>

          <DataLayoutShowcase />

          {/* ═══ 3. ANCHOR EFFECTS ══════════════════════════════════════════ */}
          <Divider />
          <SectionTitle>3. Anchor effects</SectionTitle>

          <AnchorEffectsShowcase />

          {/* ═══ 4. SEED COLOURS AND FIELD STATES ═══════════════════════════ */}
          <Divider />
          <SectionTitle>4. Seed colours and field states</SectionTitle>

          <ColorAndFieldShowcase />

          {/* ═══ 5. ACCORDION ═══════════════════════════════════════════════ */}
          <Divider />
          <SectionTitle>5. Accordion</SectionTitle>

          <AccordionShowcase />

          {/* ═══ 6. ONE SCALE ═══════════════════════════════════════════════ */}
          <Divider />
          <SectionTitle>6. One scale: sizes, surfaces and hover steps</SectionTitle>

          <ScaleShowcase />

        </Container>
      </Section>
    </ThemeProvider>
  );
}

export default App;
