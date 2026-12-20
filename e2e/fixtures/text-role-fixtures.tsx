import { Card, Col, Section, Text, ThemeProvider } from '../../src';

/**
 * Text roles (text-roles.spec.ts). Each role Text stands next to a reference Text written with the
 * props the role stands for, in the same place: on the page, in a Card, one wrapper deeper in a
 * Card, and on a dark page Section and a dark Card. The spec reads both and compares what a reader
 * sees (size, line height, weight, color, numerals).
 *
 * Until `Text` takes the role props they reach the DOM as unknown attributes and the Text renders
 * at its plain size and color, so every pair differs: the specs fail there by design.
 */
// The roles and the props each stands for, as the ask defines them.
export const TEXT_ROLES = {
  lead: { lg: true, secondary: true },
  label: { sm: true, fontMedium: true },
  caption: { xs: true, secondary: true },
  metric: { xl: true, fontSemibold: true, tabularNums: true },
} as const;

export type TextRole = keyof typeof TEXT_ROLES;

const COPY: Record<TextRole, string> = {
  lead: 'A lead paragraph that opens the page and says what it is about.',
  label: 'Monthly revenue',
  caption: 'Updated 3 minutes ago',
  metric: '$48,210.00',
};

// A role prop as JSX would pass it (`<Text lead>`), written as an object so this file builds while
// `Text` does not know the props yet.
const role = (name: string) => ({ [name]: true }) as Record<string, boolean>;

function RolePairs({ ctx }: { ctx: string }) {
  return (
    <>
      {(Object.keys(TEXT_ROLES) as TextRole[]).map(name => (
        <Col noGap key={name}>
          <Text {...role(name)} data-testid={`role-${ctx}-${name}`}>{COPY[name]}</Text>
          <Text {...TEXT_ROLES[name]} data-testid={`role-${ctx}-${name}-ref`}>{COPY[name]}</Text>
        </Col>
      ))}
    </>
  );
}

export function TextRoleFixtures() {
  return (
    <section data-testid="text-roles-section" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div data-testid="role-page"><RolePairs ctx="page" /></div>
      <Card data-testid="role-card"><RolePairs ctx="card" /></Card>
      <Card data-testid="role-nested">
        <Col><RolePairs ctx="nested" /></Col>
      </Card>

      {/* a prop of the role's own category, set next to the role, wins over the role */}
      <Card data-testid="role-overrides">
        <Text {...role('caption')} danger data-testid="role-ov-caption-danger">Payment failed</Text>
        <Text xs danger data-testid="role-ov-caption-danger-ref">Payment failed</Text>
        <Text {...role('caption')} sm data-testid="role-ov-caption-sm">Updated 3 minutes ago</Text>
        <Text sm secondary data-testid="role-ov-caption-sm-ref">Updated 3 minutes ago</Text>
        <Text {...role('metric')} fontBold data-testid="role-ov-metric-bold">1,284</Text>
        <Text xl fontBold tabularNums data-testid="role-ov-metric-bold-ref">1,284</Text>
        <Text {...role('lead')} primary data-testid="role-ov-lead-primary">A lead in the primary text color.</Text>
        <Text lg primary data-testid="role-ov-lead-primary-ref">A lead in the primary text color.</Text>
        {/* two roles: the first in the category's order wins, as with any other category */}
        <Text {...role('caption')} {...role('lead')} data-testid="role-ov-two">Two roles</Text>
        <Text {...role('lead')} data-testid="role-ov-two-ref">Two roles</Text>
        {/* a provider default turns a role on for every Text below it */}
        <ThemeProvider themeDefaults={{ text: role('caption') }}>
          <Text data-testid="role-ov-provider">From the provider</Text>
        </ThemeProvider>
        <Text xs secondary data-testid="role-ov-provider-ref">From the provider</Text>
      </Card>

      {/* the dark scheme: every role on the dark page color and on the dark raised Card */}
      <div data-theme="dark" data-testid="role-dark">
        <Section primary sm data-testid="role-dark-page">
          {(Object.keys(TEXT_ROLES) as TextRole[]).map(name => (
            <Text key={name} {...role(name)} data-testid={`role-dark-page-${name}`}>{COPY[name]}</Text>
          ))}
          <Card data-testid="role-dark-card">
            {(Object.keys(TEXT_ROLES) as TextRole[]).map(name => (
              <Text key={name} {...role(name)} data-testid={`role-dark-card-${name}`}>{COPY[name]}</Text>
            ))}
          </Card>
        </Section>
      </div>
    </section>
  );
}
