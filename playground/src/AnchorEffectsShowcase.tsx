import { useState } from 'react';
import {
  Card,
  Row,
  SegmentedControl,
  SegmentedControlItem,
  Text,
  Title,
} from '../../src';

/* Effects drawn with CSS anchor positioning. A browser without it shows the plain look: the
   selected segment paints its own surface. */
export function AnchorEffectsShowcase() {
  const [period, setPeriod] = useState('week');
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
    </>
  );
}
