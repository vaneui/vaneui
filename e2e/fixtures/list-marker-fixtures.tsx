import React from 'react';
import { Card, Col, List, ListItem, ThemeProvider } from '../../src';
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

/** Lists in lists by the marker prop of each (`-` is none), and the markers that version 1.20.2 draws for them. */
export const NESTED_MARKERS: Record<string, string> = {
  '- > - > -': 'disc > circle > square',
  '- > - > listDisc': 'disc > circle > square',
  '- > - > listDecimal': 'disc > circle > lower-alpha',
  '- > listDisc > -': 'disc > circle > square',
  '- > listDisc > listDisc': 'disc > circle > square',
  '- > listDisc > listDecimal': 'disc > circle > lower-alpha',
  '- > listDecimal > -': 'disc > lower-alpha > circle',
  '- > listDecimal > listDisc': 'disc > lower-alpha > circle',
  '- > listDecimal > listDecimal': 'disc > lower-alpha > lower-roman',
  'listDisc > - > -': 'disc > circle > square',
  'listDisc > - > listDisc': 'disc > circle > square',
  'listDisc > - > listDecimal': 'disc > circle > lower-alpha',
  'listDisc > listDisc > -': 'disc > circle > square',
  'listDisc > listDisc > listDisc': 'disc > circle > square',
  'listDisc > listDisc > listDecimal': 'disc > circle > lower-alpha',
  'listDisc > listDecimal > -': 'disc > lower-alpha > circle',
  'listDisc > listDecimal > listDisc': 'disc > lower-alpha > circle',
  'listDisc > listDecimal > listDecimal': 'disc > lower-alpha > lower-roman',
  'listDecimal > - > -': 'decimal > circle > square',
  'listDecimal > - > listDisc': 'decimal > circle > square',
  'listDecimal > - > listDecimal': 'decimal > circle > lower-alpha',
  'listDecimal > listDisc > -': 'decimal > circle > square',
  'listDecimal > listDisc > listDisc': 'decimal > circle > square',
  'listDecimal > listDisc > listDecimal': 'decimal > circle > lower-alpha',
  'listDecimal > listDecimal > -': 'decimal > lower-alpha > circle',
  'listDecimal > listDecimal > listDisc': 'decimal > lower-alpha > circle',
  'listDecimal > listDecimal > listDecimal': 'decimal > lower-alpha > lower-roman',
  // a fourth level keeps the last marker, and a level counts the lists of its own kind above it
  'listDecimal > listDecimal > listDecimal > listDecimal': 'decimal > lower-alpha > lower-roman > lower-roman',
  '- > listDecimal > - > listDecimal': 'disc > lower-alpha > circle > lower-roman',
  'listDecimal > - > - > listDecimal': 'decimal > circle > square > lower-alpha',
  // around it a List with one of the other markers
  'listLowerAlpha > listDecimal > listDecimal': 'lower-alpha > lower-alpha > lower-roman',
  'listSquare > listDisc > -': 'square > circle > square',
  // between two Lists one of the other markers counts as a level (1.20.2 drew the listSquare one as a circle)
  '- > listSquare > -': 'disc > square > square',
  '- > listLowerAlpha > -': 'disc > lower-alpha > circle',
  '- > listLowerAlpha > listDecimal': 'disc > lower-alpha > lower-roman',
};

/** The same below a provider that sets the marker of every List: `provider | the marker prop of each`. */
export const PROVIDER_MARKERS: Record<string, string> = {
  'listDisc | - > - > -': 'disc > circle > square',
  'listDisc | - > listDecimal > -': 'disc > lower-alpha > circle',
  'listDisc | listDecimal > listDecimal > listDecimal': 'decimal > lower-alpha > lower-roman',
  'listDecimal | - > listDisc > listDisc': 'decimal > circle > square',
  'listDecimal | - > listDecimal > listDecimal': 'decimal > lower-alpha > lower-roman',
  'listDecimal | listDecimal > listDecimal > listDecimal': 'decimal > lower-alpha > lower-roman',
  'listSquare | - > listDisc > listDisc': 'square > circle > square',
  'listSquare | listDecimal > listDecimal > listDecimal': 'decimal > lower-alpha > lower-roman',
};

/** A provider's `listDecimal` alone: 1.20.2 numbers the first level and draws bullets below it. */
export const PROVIDER_NUMBERS = 'listDecimal | - > - > -';

/** Lists the spec gives CSS of an app: a class around them, on the outer List, and through a provider's `extraClasses`. */
export const APP_LISTS = ['- > - > -', 'listDisc > listDisc > listDisc', 'listDecimal > listDecimal > listDecimal'] as const;

const markerProp = (name: string) => (name === '-' ? {} : { [name]: true });

/** The Lists of `- > listDisc > listDecimal`, each at `<at>/<level>`. */
function NestedLists({ props, at, by = 'item', className, level = 1 }: {
  props: string; at: string; by?: typeof LIST_WRAPPERS[number]; className?: string; level?: number;
}) {
  const [own, ...inner] = props.split(' > ');
  return (
    <List {...markerProp(own)} className={className} data-testid={`${at}/${level}`}>
      <ListItem>
        Item
        {inner.length > 0 && <Wrapped by={by}><NestedLists props={inner.join(' > ')} at={at} by={by} level={level + 1} /></Wrapped>}
      </ListItem>
    </List>
  );
}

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
      {/* every marker that has levels, three and four levels deep */}
      {LIST_WRAPPERS.map(by => Object.keys(NESTED_MARKERS).map(props => (
        <NestedLists key={`${by} ${props}`} props={props} by={by} at={`lm-${by} ${props}`} />
      )))}
      {[...Object.keys(PROVIDER_MARKERS), PROVIDER_NUMBERS].map((name) => {
        const [marker, props] = name.split(' | ');
        return (
          <ThemeProvider key={name} themeDefaults={{ list: { [marker]: true } }}>
            <NestedLists props={props} at={`lm-provider ${name}`} />
          </ThemeProvider>
        );
      })}
      {/* classes of the app: the spec adds the CSS */}
      {APP_LISTS.map(props => (
        <React.Fragment key={props}>
          <div className="toc"><NestedLists props={props} at={`lm-app-around ${props}`} /></div>
          <NestedLists className="toc" props={props} at={`lm-app-on ${props}`} />
          <ThemeProvider extraClasses={{ list: { listDisc: 'no-marker', listDecimal: 'no-marker' } }}>
            <NestedLists props={props} at={`lm-app-extra ${props}`} />
          </ThemeProvider>
        </React.Fragment>
      ))}
      {/* a List without a marker prop inside one that has it, and inside an item that shows an icon in place of its marker */}
      <List><ListItem>One<List listDecimal><ListItem>Two<List data-testid="lm-below-decimal"><ListItem>Three</ListItem></List></ListItem></List></ListItem></List>
      <List><ListItem icon={<svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="6" /></svg>}>One<List data-testid="lm-below-icon"><ListItem>Two</ListItem></List></ListItem></List>
    </section>
  );
}
