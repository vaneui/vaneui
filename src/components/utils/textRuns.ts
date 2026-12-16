import { createElement, isValidElement } from 'react';
import type { ReactNode } from 'react';

/** Class of the span a component renders around each run of its own text. */
export const TEXT_RUN_CLASS = 'vane-text-run';

/**
 * Class of the span Label renders around each run of its own text. It carries no styles: the
 * span only gives the text a box of its own (see `wrapTextRuns`), without the trim of
 * `vane-text-run`, which reaches past a Label's edge and can scroll an unpadded box.
 */
export const LABEL_TEXT_CLASS = 'vane-label-text';

type Kind = 'text' | 'inline' | 'empty' | 'other' | 'mixed';

// Elements that sit inside a line of text: with `joinInline`, a run of text takes them in, so a
// sentence with a code word or a link stays one flex item instead of splitting into columns. A
// plain `span` or `svg` is left out: it is often an icon or a box of its own next to the text.
const INLINE_TAGS = new Set([
  'a', 'abbr', 'b', 'bdi', 'bdo', 'br', 'cite', 'code', 'data', 'del', 'dfn', 'em', 'i', 'ins',
  'kbd', 'mark', 'q', 's', 'samp', 'small', 'strong', 'sub', 'sup', 'time', 'u', 'var', 'wbr',
]);
// VaneUI's own inline components, by display name
const INLINE_COMPONENTS = new Set(['Code', 'Kbd', 'Mark', 'Link']);

function isInlineElement(node: ReactNode): boolean {
  if (!isValidElement(node)) return false;
  const { type } = node;
  if (typeof type === 'string') return INLINE_TAGS.has(type);
  const name = (type as { displayName?: unknown }).displayName;
  return typeof name === 'string' && INLINE_COMPONENTS.has(name);
}

// White space a flex container drops: text made only of these characters produces no flex item,
// so a span around it would add an item (and a gap) that is not there today.
const BLANK = /^[ \t\n\r\f]*$/;

function kindOf(node: ReactNode, joinInline: boolean): Kind {
  if (typeof node === 'string') return node === '' ? 'empty' : 'text';
  if (typeof node === 'number' || typeof node === 'bigint') return 'text';
  if (node == null || typeof node === 'boolean') return 'empty';
  if (Array.isArray(node)) {
    let text = false;
    let inline = false;
    let other = false;
    for (const child of node as ReactNode[]) {
      const kind = kindOf(child, joinInline);
      if (kind === 'mixed') return 'mixed';
      if (kind === 'text') text = true;
      else if (kind === 'inline') inline = true;
      else if (kind === 'other') other = true;
    }
    if ((text || inline) && other) return 'mixed';
    if (text) return 'text';
    if (inline) return 'inline';
    return other ? 'other' : 'empty';
  }
  return joinInline && isInlineElement(node) ? 'inline' : 'other';
}

function textOf(node: ReactNode): string {
  if (Array.isArray(node)) return (node as ReactNode[]).map(textOf).join('');
  return typeof node === 'string' || typeof node === 'number' || typeof node === 'bigint' ? String(node) : '';
}

/**
 * Wraps each run of text among `children` in a `<span class="vane-text-run">` (or the class
 * passed as `className`).
 *
 * A flex container puts bare text in an anonymous box that no selector reaches. The browser
 * centers that box by the font's line box, which is rarely symmetric around the letters, so
 * the text of a Button or Badge sits a little high or low. The span gives the text a box the
 * stylesheet can trim to the capital height (see the `.vane-text-run` rule in rules.css). The
 * span also lets a text decoration on the container draw at its own thickness: WebKit takes the
 * thickness of a decoration from the box that holds the text, and an anonymous box has none, so
 * the line-through bars of a `skeleton` drew as hairlines on bare text in a Label.
 *
 * The layout of the children does not change:
 * - text nodes that touch (`{count} items`) share one span, as they share one flex item today;
 * - white space on its own stays bare, because a flex container renders nothing for it;
 * - elements are returned untouched and at the same index, so their state and keys hold;
 * - text that sits in a nested array next to elements is left as it is.
 *
 * With `joinInline`, a run also takes in the inline elements between and around its text
 * (`<code>`, `<strong>`, a link, VaneUI's `Code`, `Kbd`, `Mark` and `Link`), so `Use <Code>xs</Code>
 * here` is one span, one flex item that wraps as a sentence. A run of inline elements with no text
 * stays as it is. Label uses it: its text sits next to a control in a flex row or column.
 */
export function wrapTextRuns(
  children: ReactNode,
  className: string = TEXT_RUN_CLASS,
  { joinInline = false }: { joinInline?: boolean } = {},
): ReactNode {
  if (!Array.isArray(children)) {
    return kindOf(children, false) === 'text' && !BLANK.test(textOf(children))
      ? createElement('span', { className }, children)
      : children;
  }

  const items = children as ReactNode[];
  const kinds = items.map(child => kindOf(child, joinInline));
  if (kinds.includes('mixed') || !kinds.includes('text')) return children;

  const result = items.slice();
  let wrapped = false;
  let start = -1;
  const closeRun = (end: number) => {
    if (start < 0) return;
    const run = items.slice(start, end);
    if (!BLANK.test(textOf(run))) {
      // the span takes the place of the run's first node and the rest of the run becomes null,
      // so every other child keeps its index
      result[start] = createElement('span', { key: `${className}-${start}`, className }, ...run);
      for (let i = start + 1; i < end; i++) result[i] = null;
      wrapped = true;
    }
    start = -1;
  };

  kinds.forEach((kind, index) => {
    if (kind === 'text' || kind === 'inline') {
      if (start < 0) start = index;
    } else if (kind === 'other') {
      closeRun(index);
    }
    // an empty child (null, false, '') renders nothing, so it neither starts nor ends a run
  });
  closeRun(items.length);

  return wrapped ? result : children;
}
