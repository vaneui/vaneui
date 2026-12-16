/**
 * Finds content that runs out of its box: what a phone shows as text past a button's edge, a
 * control wider than its card, or a page that scrolls sideways. Runs in the page
 * (`page.evaluate(findSpills, { selector, scope })`), so it uses nothing from outside its body.
 *
 * - `scope: 'components'` checks the inside of every `ui` component (`data-vane-type="ui"`) under
 *   the selector: its text and the boxes it renders must stay inside it. The layout around it is
 *   the fixture's, so a component that is wider than its parent is not reported here.
 * - `scope: 'all'` checks every box and text under the selector against the box that holds it,
 *   for fixtures written the way a page lays out content on a phone.
 *
 * A box that clips or scrolls (`overflow-x` other than `visible`) holds whatever is inside it, so
 * nothing under it is checked against it. Out-of-flow boxes (absolute, fixed), hidden ones and
 * `srOnly` content are skipped. A `ListItem` icon hangs in the list's indent like a marker, so it
 * is checked against the list.
 */
export function findSpills({ selector, scope }: { selector: string; scope: 'components' | 'all' }) {
  // sub-pixel rounding, and the cloned padding of an inline box (Code) at the end of a wrapped line
  const TOLERANCE = 2;
  const roots = Array.from(document.querySelectorAll(selector));
  const found: { owner: string; content: string; by: number }[] = [];

  const name = (el: Element) => {
    const id = el.getAttribute('data-testid');
    const vane = Array.from(el.classList).find(c => c.startsWith('vane-') && c !== 'vane-squircle');
    return `${el.tagName.toLowerCase()}${id ? `[data-testid="${id}"]` : ''}${vane ? `.${vane}` : ''}`;
  };
  const isSkipped = (el: Element) => {
    const s = getComputedStyle(el);
    return s.display === 'none' || s.visibility === 'hidden' || s.position === 'absolute' || s.position === 'fixed'
      || el.classList.contains('vane-sr-only') || el.closest('.vane-sr-only, [hidden], details:not([open]) > :not(summary)') !== null;
  };
  const clips = (el: Element) => getComputedStyle(el).overflowX !== 'visible';
  /** The box `node` must fit in, or null when it needs no check. */
  const holderOf = (node: Node): Element | null => {
    const start = node instanceof Element ? node : node.parentElement;
    if (!start) return null;
    if (start.closest('.vane-list-item-icon')) return start.closest('ul, ol');
    // text is held by its own element; a box by its parent (skipping display: contents)
    let holder: Element | null = node instanceof Element ? start.parentElement : start;
    while (holder && getComputedStyle(holder).display === 'contents') holder = holder.parentElement;
    if (!holder) return null;
    if (scope === 'all') return clips(holder) ? null : holder;
    // components: the nearest component above, with nothing that clips in between
    for (let n: Element | null = holder; n; n = n.parentElement) {
      if (clips(n)) return null;
      const s = getComputedStyle(n);
      if (s.display === 'contents' || n.classList.contains('vane-sr-only')) continue;
      if (n.hasAttribute('data-vane-type')) return n.getAttribute('data-vane-type') === 'ui' ? n : null;
    }
    return null;
  };
  const record = (rects: Iterable<DOMRect>, holder: Element, content: string) => {
    const box = holder.getBoundingClientRect();
    let by = 0;
    for (const r of rects) {
      if (r.width === 0 && r.height === 0) continue;
      by = Math.max(by, r.right - box.right, box.left - r.left);
    }
    if (by > TOLERANCE) found.push({ owner: name(holder), content, by: Math.round(by) });
  };

  for (const root of roots) {
    for (const el of Array.from(root.querySelectorAll('*'))) {
      if (scope === 'components' && !el.parentElement?.closest('[data-vane-type="ui"]')) continue;
      if (isSkipped(el)) continue;
      const holder = holderOf(el);
      if (holder && root.contains(holder)) record([el.getBoundingClientRect()], holder, name(el));
    }
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    for (let t = walker.nextNode(); t; t = walker.nextNode()) {
      const text = t.textContent?.trim();
      if (!text || !t.parentElement || isSkipped(t.parentElement)) continue;
      const holder = holderOf(t);
      if (!holder || clips(holder)) continue;
      range.selectNodeContents(t);
      record(Array.from(range.getClientRects()), holder, `"${text.slice(0, 40)}"`);
    }
  }
  return found;
}
