import { useState } from 'react';
import {
  Button,
  Card,
  Code,
  Col,
  Input,
  NavLink,
  Row,
  SegmentedControl,
  SegmentedControlItem,
  Text,
  Title,
} from '../../src';

const PAGES = ['Overview', 'Members', 'Billing and invoices', 'Security'];
const TABS = ['Code', 'Issues', 'Pull requests', 'Actions'];

/* Effects drawn with CSS anchor positioning, and the squircle shape (corner-shape). A browser
   without them shows the plain look: the selected segment paints its own surface, and a squircle
   is rounded. */
export function AnchorEffectsShowcase() {
  const [period, setPeriod] = useState('week');
  const [page, setPage] = useState('Members');
  const [tab, setTab] = useState('Code');
  return (
    <>
      <Card>
        <Title>Sliding segment</Title>
        <Text sm secondary>
          The selected surface slides to the segment picked next, and grows or shrinks to its width.
          It keeps the look of each variant; with reduced motion it moves at once.
        </Text>
        <SegmentedControl aria-label="Period" value={period} onChange={event => setPeriod(event.target.value)}>
          <SegmentedControlItem value="day">Day</SegmentedControlItem>
          <SegmentedControlItem value="week">Week</SegmentedControlItem>
          <SegmentedControlItem value="quarter">Quarter to date</SegmentedControlItem>
          <SegmentedControlItem value="year">Year</SegmentedControlItem>
        </SegmentedControl>
        <Row flexWrap>
          <SegmentedControl md accent filled aria-label="View" defaultValue="board">
            <SegmentedControlItem value="list">List</SegmentedControlItem>
            <SegmentedControlItem value="board">Board</SegmentedControlItem>
            <SegmentedControlItem value="timeline">Timeline</SegmentedControlItem>
          </SegmentedControl>
          <SegmentedControl secondary ghost pill aria-label="Sort" defaultValue="new">
            <SegmentedControlItem value="new">Newest</SegmentedControlItem>
            <SegmentedControlItem value="top">Top</SegmentedControlItem>
            <SegmentedControlItem value="old">Oldest</SegmentedControlItem>
          </SegmentedControl>
        </Row>
      </Card>

      <Card>
        <Title>Glide</Title>
        <Text sm secondary>
          <Code sm>glide</Code> on a Row or Col draws one pill for its NavLinks. It follows the pointer
          and the keyboard focus and goes back to the current link, in each link's own tint. Rails,
          bars and focus rings stay on the links.
        </Text>
        <Row itemsStart flexWrap>
          <Col tag="nav" aria-label="Settings" noGap glide style={{ width: 220 }}>
            {PAGES.map(name => (
              <NavLink key={name} href={`#${name}`} active={page === name}
                onClick={event => { event.preventDefault(); setPage(name); }}>
                {name}
              </NavLink>
            ))}
            <NavLink href="#danger" danger>Delete workspace</NavLink>
          </Col>
          <Col tag="nav" aria-label="Guides" noGap glide style={{ width: 220 }}>
            {PAGES.map(name => (
              <NavLink key={name} href={`#${name}`} indicatorStart ghost secondary={page !== name} active={page === name}
                onClick={event => { event.preventDefault(); setPage(name); }}>
                {name}
              </NavLink>
            ))}
          </Col>
        </Row>
        <Row tag="nav" aria-label="Repository" noGap borderB glide>
          {TABS.map(name => (
            <NavLink key={name} href={`#${name}`} indicatorBottom ghost sharp wFit secondary={tab !== name} active={tab === name}
              onClick={event => { event.preventDefault(); setTab(name); }}>
              {name}
            </NavLink>
          ))}
        </Row>
      </Card>

      <Card squircle>
        <Title>Squircle</Title>
        <Text sm secondary>
          <Code sm>squircle</Code> draws smooth corners at 1.8 times the <Code sm>rounded</Code> radius,
          so they read as round. This Card is one. Without <Code sm>corner-shape</Code> it looks
          like <Code sm>rounded</Code>.
        </Text>
        <Row flexWrap>
          <Button filled>Rounded</Button>
          <Button squircle filled>Squircle</Button>
          <Input squircle aria-label="Search" placeholder="Search" style={{ width: 180 }} />
          <SegmentedControl squircle aria-label="Range" defaultValue="month">
            <SegmentedControlItem value="week">Week</SegmentedControlItem>
            <SegmentedControlItem value="month">Month</SegmentedControlItem>
          </SegmentedControl>
        </Row>
      </Card>
    </>
  );
}
