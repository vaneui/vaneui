import React from 'react';
import { Card, Col, List, ListItem } from '../../src';
import { namedInUrl } from './sections';

/** Each marker prop, and the marker it stands for. */
export const LIST_MARKERS = {
  listDisc: 'disc',
  listCircle: 'circle',
  listSquare: 'square',
  listDecimal: 'decimal',
  listLowerAlpha: 'lower-alpha',
  listLowerRoman: 'lower-roman',
} as const;
/** What sits between the outer ListItem and the List in it. */
export const LIST_WRAPPERS = ['item', 'col', 'card'] as const;

function Wrapped({ by, children }: { by: typeof LIST_WRAPPERS[number]; children: React.ReactNode }) {
  if (by === 'col') return <Col>{children}</Col>;
  if (by === 'card') return <Card sm>{children}</Card>;
  return <>{children}</>;
}

/** Lists in lists, whose markers the spec reads. Drawn only when `?sections=` names it. */
export function ListMarkerFixtures() {
  if (!namedInUrl('ListMarkerFixtures')) return <section data-testid="list-marker-section" />;
  return (
    <section data-testid="list-marker-section">
      {LIST_WRAPPERS.map(by => (
        <React.Fragment key={by}>
          {/* four levels, no marker prop on the inner ones */}
          <List data-testid={`lm-${by}-bullets-1`}>
            <ListItem>One<Wrapped by={by}>
              <List data-testid={`lm-${by}-bullets-2`}>
                <ListItem>Two<Wrapped by={by}>
                  <List data-testid={`lm-${by}-bullets-3`}>
                    <ListItem>Three<Wrapped by={by}><List data-testid={`lm-${by}-bullets-4`}><ListItem>Four</ListItem></List></Wrapped></ListItem>
                  </List>
                </Wrapped></ListItem>
              </List>
            </Wrapped></ListItem>
          </List>
          {/* plain HTML lists in a List, as Markdown gives them */}
          <List listDecimal data-testid={`lm-${by}-html-1`}>
            <ListItem>One<Wrapped by={by}>
              <ol data-testid={`lm-${by}-html-2`}><li>Two<ol data-testid={`lm-${by}-html-3`}><li>Three</li></ol></li></ol>
              <ul data-testid={`lm-${by}-html-ul`}><li>Two</li></ul>
            </Wrapped></ListItem>
          </List>
          {/* a marker prop on the inner List, in bullets and in numbers, and two levels down */}
          {Object.keys(LIST_MARKERS).map(marker => (
            <React.Fragment key={marker}>
              <List>
                <ListItem>One<Wrapped by={by}><List {...{ [marker]: true }} data-testid={`lm-${by}-in-bullets-${marker}`}><ListItem>Two</ListItem></List></Wrapped></ListItem>
              </List>
              <List listDecimal>
                <ListItem>One<Wrapped by={by}><List {...{ [marker]: true }} data-testid={`lm-${by}-in-numbers-${marker}`}><ListItem>Two</ListItem></List></Wrapped></ListItem>
              </List>
              <List>
                <ListItem>One<List><ListItem>Two<Wrapped by={by}><List {...{ [marker]: true }} data-testid={`lm-${by}-third-${marker}`}><ListItem>Three</ListItem></List></Wrapped></ListItem></List></ListItem>
              </List>
            </React.Fragment>
          ))}
        </React.Fragment>
      ))}
      {/* a List without a marker prop inside one that has it, and inside an item that shows an icon in place of its marker */}
      <List><ListItem>One<List listDecimal><ListItem>Two<List data-testid="lm-below-decimal"><ListItem>Three</ListItem></List></ListItem></List></ListItem></List>
      <List><ListItem icon={<svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="6" /></svg>}>One<List data-testid="lm-below-icon"><ListItem>Two</ListItem></List></ListItem></List>
    </section>
  );
}
