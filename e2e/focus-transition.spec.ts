import { test, expect } from './base';

// The fixture sections this spec reads (see `sections` in ./base).
test.use({ sections: ['FocusTransitionFixtures'] });

// A focus ring shows where the keyboard is the moment focus arrives. The components fade their
// colors on hover and press (the `transition` default: --transition-duration, 200ms), and that
// transition took the outline color and the box-shadow with it, so a ring faded in from the
// control's text color, and a field's halo from nothing, over 200ms after every Tab: a reader who
// tabs on before it settles sees no ring. Here every component whose theme gives it a transition
// (fixtures/focus-ring-fixtures.tsx, FocusTransitionFixtures), in the light and the dark scheme:
// - focused from the keyboard, its outline, its halo and every other box-shadow around it read the
//   same at the first frame as after every transition has finished, and no transition runs on them;
// - its colors still fade: it transitions background-color (the ones that paint one) and never
//   the outline color or `all`; a text field never its box-shadow, which draws its focus.

const SCHEMES = ['light', 'dark'] as const;
const FOCUS_PROPERTIES = /^(outline|outline-color|outline-width|outline-offset|outline-style|box-shadow|all)$/;
/** The kinds that paint a background of their own, whose fade on hover and press stays. */
const PAINTS = ['button', 'button-filled', 'button-ghost', 'icon-button', 'nav-link', 'menu-item', 'chip', 'badge', 'code', 'kbd', 'mark',
  'breadcrumb-item', 'input', 'input-filled', 'textarea', 'select', 'switch', 'segment', 'accordion-summary'];
const FIELDS = ['input', 'input-filled', 'textarea', 'select'];

for (const scheme of SCHEMES) {
  test(`a focus ring is at its color in the first frame, no transition on it (${scheme})`, async ({ page, testPage }) => {
    await page.goto(testPage);
    await page.waitForSelector(`[data-focus-transition="${scheme}/button"]`);
    // a key press first, so that focus from script shows the ring (:focus-visible) as Tab would
    await page.keyboard.press('Shift');
    const results = await page.evaluate((root) => {
      const focusable = 'a[href], button, input, select, textarea, summary, [tabindex]';
      const marked = Array.from(document.querySelectorAll<HTMLElement>(`[data-focus-transition^="${root}/"]`));
      const out: { kind: string; note?: string; running: string[]; changed: string[] }[] = [];
      for (const el of marked) {
        const kind = el.dataset.focusTransition!.split('/')[1];
        const target = el.matches(focusable) ? el : el.querySelector<HTMLElement>(focusable);
        if (!target) continue; // not focusable (Kbd, Mark, Progress): the property check below covers it
        document.getAnimations().forEach((a) => a.finish());
        // the elements that can draw the ring: the target, the label or wrapper around it, their pseudo-elements
        const chain = [target, target.parentElement, target.parentElement?.parentElement].filter((x): x is HTMLElement => !!x);
        const read = () => chain.flatMap((node) => [null, '::before', '::after'].map((pseudo) => {
          const s = getComputedStyle(node, pseudo);
          return `${node.tagName}${pseudo ?? ''} outline ${s.outlineStyle} ${s.outlineWidth} ${s.outlineColor} | shadow ${s.boxShadow}`;
        }));
        target.focus();
        if (document.activeElement !== target || !target.matches(':focus-visible')) {
          out.push({ kind, note: 'no keyboard focus', running: [], changed: [] });
          continue;
        }
        const first = read();
        const running = document.getAnimations()
          .filter((a): a is CSSTransition => a instanceof CSSTransition && a.playState === 'running')
          .map((a) => a.transitionProperty)
          .filter((p) => /^(outline|box-shadow)/.test(p));
        document.getAnimations().forEach((a) => a.finish());
        const settled = read();
        const changed = first.flatMap((line, i) => (line === settled[i] ? [] : [`${line} -> ${settled[i]}`]));
        out.push({ kind, running, changed: changed.slice(0, 2) });
        target.blur();
      }
      return out;
    }, scheme);

    expect(results.length).toBeGreaterThanOrEqual(18);
    expect(results.filter((r) => r.note).map((r) => `${r.kind}: ${r.note}`)).toEqual([]);
    const late = results.filter((r) => r.running.length > 0 || r.changed.length > 0)
      .map((r) => `${r.kind}: ${r.running.length ? `transitions ${[...new Set(r.running)].join(', ')}` : ''} ${r.changed.join('; ')}`.trim());
    expect(late).toEqual([]);
  });

  test(`colors still fade, the focus ring does not: what each component transitions (${scheme})`, async ({ page, testPage }) => {
    await page.goto(testPage);
    await page.waitForSelector(`[data-focus-transition="${scheme}/button"]`);
    const props = await page.evaluate((root) => Array.from(document.querySelectorAll<HTMLElement>(`[data-focus-transition^="${root}/"]`)).map((el) => {
      // the element the transition sits on: the marked one, or the first inside it with a duration
      const candidates = [el, ...Array.from(el.querySelectorAll<HTMLElement>('*'))];
      const withDuration = candidates.find((node) => getComputedStyle(node).transitionDuration.split(',').some((d) => parseFloat(d) > 0)) ?? el;
      const s = getComputedStyle(withDuration);
      return { kind: el.dataset.focusTransition!.split('/')[1], properties: s.transitionProperty.split(',').map((p) => p.trim()), duration: s.transitionDuration };
    }), scheme);

    expect(props.length).toBeGreaterThanOrEqual(22);
    const problems = props.flatMap(({ kind, properties }) => [
      ...properties.filter((p) => FOCUS_PROPERTIES.test(p) && (p !== 'box-shadow' || FIELDS.includes(kind))).map((p) => `${kind} transitions ${p}`),
      ...(PAINTS.includes(kind) && !properties.some((p) => p === 'background-color' || p === 'all') ? [`${kind} no longer fades its background-color (${properties.join(', ')})`] : []),
    ]);
    expect(problems).toEqual([]);
  });
}
