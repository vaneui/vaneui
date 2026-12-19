import React from 'react';
import { Card, Section } from '../../../src';
import { APPEARANCES, axesOf } from './model';
import { RECIPES } from './recipes';

/**
 * The catalogue: every recipe (recipes.tsx) in every appearance, variant and state its theme node
 * accepts (model.ts), on the surface a sweep asks for in `?catalogue=`. Nothing is drawn without
 * it, so the whole harness (accessibility.spec) stays the size it was.
 *
 * Each entry sits in a cell `data-testid="cat-<scope>-<key>"` with its recipe, appearance, variant
 * and state in `data-cat-*`; the specs read the cells, so they need no list of components.
 *
 * Modes (`catalogue.spec.ts`):
 * - `light`, `dark`, `raised`: every entry on the light page, the dark page and a dark Card
 * - `fill-<appearance>`: every entry inside a filled Card of that appearance (one page per fill, so
 *   each stays the size of the light page); `fill-dark-<appearance>` the same on the dark page,
 *   where every fill has its dark-scheme colors
 * - `card`, `nested-<appearance>`: every entry in an outline Card on the light page, and in an outline
 *   Card inside a filled Card of that appearance; a surface that paints its own background on a fill
 *   starts over, so the two look the same
 * - `refill-<appearance>`, `deep-<appearance>`: every entry in a filled Card of that appearance inside
 *   an outline Card on a fill (fill > outline Card > fill), and one level deeper (fill > outline Card >
 *   fill > outline Card > fill). The fill inside the surface that started over hands its text color on
 *   again, so what sits in it is read as on a fill of that appearance. The outer fills are of another
 *   appearance (`outerFillOf`), so what took an outer fill's colors would show.
 * - `forced`, `rtl`: every variant and state (one appearance: the system colors and the reading
 *   direction do not depend on it), on a light and a dark page, or in an LTR and an RTL region
 * - `print`: every entry in a light and a dark region
 * - `phone`: each recipe's base entry and states with long content, in cells as wide as the page
 */

export type Entry = { recipe: string; appearance: string | null; variant: string | null; state: string | null };

export const keyOf = (e: Entry) => [e.recipe, e.appearance ?? '_', e.variant ?? '_', e.state ?? '_'].join('--');

const SHORT = 'Save changes';
const LONG = 'Approve the quarterly invoice for Northwind Traders International INV-2026-000123456789';

/** The entries of one recipe: the base, each appearance with each variant, and every state of each. */
export function entriesOf(recipe: string, { appearances = true, variants = true } = {}): Entry[] {
  const r = RECIPES[recipe];
  const axes = axesOf(r.node);
  const states: (string | null)[] = [null, ...axes.states, ...(r.states ?? [])];
  const as: (string | null)[] = appearances && axes.appearances.length ? [null, ...axes.appearances] : [null];
  const vs: (string | null)[] = variants && axes.variants.length ? [null, ...axes.variants] : [null];
  const out: Entry[] = [];
  for (const appearance of as) for (const variant of vs) for (const state of states) out.push({ recipe, appearance, variant, state });
  return out;
}

const THEME_STATE_FLAGS = new Set(['disabled', 'invalid', 'readOnly']);

function Cell({ scope, entry, label, wide }: { scope: string; entry: Entry; label: string; wide?: boolean }) {
  const id = `cat-${scope}-${keyOf(entry)}`;
  const flags: Record<string, boolean> = {};
  if (entry.appearance) flags[entry.appearance] = true;
  if (entry.variant) flags[entry.variant] = true;
  if (entry.state && THEME_STATE_FLAGS.has(entry.state)) flags[entry.state] = true;
  return (
    <div
      data-testid={id}
      data-cat={entry.recipe}
      data-cat-appearance={entry.appearance ?? ''}
      data-cat-variant={entry.variant ?? ''}
      data-cat-state={entry.state ?? ''}
      style={{ width: wide ? '100%' : 240, minWidth: 0, padding: 6, boxSizing: 'border-box', display: 'flex', alignItems: 'flex-start' }}
    >
      {RECIPES[entry.recipe].draw({ flags, state: entry.state, label, id })}
    </div>
  );
}

const GRID = { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, 240px)', alignItems: 'start', gap: 4 } as const;

function Cells({ scope, entries, label = SHORT, wide }: { scope: string; entries: Entry[]; label?: string; wide?: boolean }) {
  return (
    <div style={wide ? { display: 'flex', flexDirection: 'column', gap: 4, width: '100%', minWidth: 0 } : GRID}>
      {entries.map(e => <Cell key={keyOf(e)} scope={scope} entry={e} label={label} wide={wide} />)}
    </div>
  );
}

const names = Object.keys(RECIPES);
const all = (opts?: { appearances?: boolean; variants?: boolean }) => names.flatMap(n => entriesOf(n, opts));

/** A page of one scheme: a Section that paints the page color. */
function Page({ dark, testid, children }: { dark?: boolean; testid: string; children: React.ReactNode }) {
  return (
    <div {...(dark ? { 'data-theme': 'dark' } : undefined)}>
      <Section primary sm data-testid={testid}>{children}</Section>
    </div>
  );
}

/** The appearance of the outer fills of the `refill-` and `deep-` modes: the ink fill, or the
 *  accent fill around an ink one. */
const outerFillOf = (appearance: string) => (appearance === 'primary' ? 'accent' : 'primary');

function Mode({ mode }: { mode: string }) {
  const refill = /^(refill|deep)-(\w+)$/.exec(mode);
  if (refill && (APPEARANCES as readonly string[]).includes(refill[2])) {
    const [, depth, appearance] = refill;
    const outer = { [outerFillOf(appearance)]: true, filled: true };
    const inner = (
      <Card {...{ [appearance]: true }} filled data-testid={`cat-fill-${appearance}`}>
        <Cells scope={mode} entries={all()} />
      </Card>
    );
    return (
      <Page testid={`cat-page-${mode}`}>
        <Card {...outer}>
          <Card>{depth === 'deep' ? <Card {...outer}><Card>{inner}</Card></Card> : inner}</Card>
        </Card>
      </Page>
    );
  }
  const darkFill = /^fill-dark-(\w+)$/.exec(mode)?.[1];
  if (darkFill && (APPEARANCES as readonly string[]).includes(darkFill)) {
    return (
      <Page dark testid={`cat-page-${mode}`}>
        <Card {...{ [darkFill]: true }} filled data-testid={`cat-fill-dark-${darkFill}`}>
          <Cells scope={mode} entries={all()} />
        </Card>
      </Page>
    );
  }
  const fill = /^fill-(\w+)$/.exec(mode)?.[1];
  if (fill && (APPEARANCES as readonly string[]).includes(fill)) {
    return (
      <Page testid={`cat-page-${mode}`}>
        <Card {...{ [fill]: true }} filled data-testid={`cat-fill-${fill}`}>
          <Cells scope={mode} entries={all()} />
        </Card>
      </Page>
    );
  }
  const nested = /^nested-(\w+)$/.exec(mode)?.[1];
  if (nested && (APPEARANCES as readonly string[]).includes(nested)) {
    return (
      <Page testid={`cat-page-${mode}`}>
        <Card {...{ [nested]: true }} filled data-testid={`cat-fill-${nested}`}>
          <Card><Cells scope={mode} entries={all()} /></Card>
        </Card>
      </Page>
    );
  }
  switch (mode) {
    case 'card':
      return <Page testid="cat-page-card"><Card><Cells scope="card" entries={all()} /></Card></Page>;
    case 'light':
      return <Page testid="cat-page-light"><Cells scope="light" entries={all()} /></Page>;
    case 'dark':
      return <Page dark testid="cat-page-dark"><Cells scope="dark" entries={all()} /></Page>;
    case 'raised':
      return <Page dark testid="cat-page-raised"><Card><Cells scope="raised" entries={all()} /></Card></Page>;
    case 'forced':
      return (
        <>
          <Page testid="cat-page-forced-light"><Cells scope="fc-light" entries={all({ appearances: false })} /></Page>
          <Page dark testid="cat-page-forced-dark"><Cells scope="fc-dark" entries={all({ appearances: false })} /></Page>
        </>
      );
    case 'print':
      return (
        <>
          <Page testid="cat-page-print-light"><Cells scope="print-light" entries={all()} /></Page>
          <Page dark testid="cat-page-print-dark"><Cells scope="print-dark" entries={all()} /></Page>
        </>
      );
    case 'rtl':
      return (
        <Page testid="cat-page-rtl">
          <div dir="ltr" data-testid="cat-ltr" style={{ width: 1000 }}><Cells scope="ltr" entries={all({ appearances: false })} /></div>
          <div dir="rtl" data-testid="cat-rtl" style={{ width: 1000 }}><Cells scope="rtl" entries={all({ appearances: false })} /></div>
        </Page>
      );
    case 'phone':
      return (
        <Page testid="cat-page-phone">
          <Cells wide scope="phone" label={LONG} entries={names.flatMap(n => entriesOf(n, { appearances: false, variants: false }))} />
        </Page>
      );
    default:
      throw new Error(`Unknown catalogue mode: ${mode}`);
  }
}

export function CatalogueFixtures() {
  const mode = new URLSearchParams(window.location.search).get('catalogue');
  return <section data-testid="catalogue-section">{mode ? <Mode mode={mode} /> : null}</section>;
}
