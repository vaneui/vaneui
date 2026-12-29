import { createElement, isValidElement } from 'react';
import type { ReactNode } from 'react';

/** Class of the span a component renders around each run of its own text. */
export const TEXT_RUN_CLASS = 'vane-text-run';

/** The span around a Label's own text. Not trimmed, since a trim reaches past the Label's edge. */
export const LABEL_TEXT_CLASS = 'vane-label-text';

type Kind = 'text' | 'inline' | 'empty' | 'other' | 'mixed';

// With `joinInline` these stay inside the sentence. No `span` or `svg`: it is often an icon or a box.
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

// White space a flex container drops; a span around it would add an item and a gap.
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

/** Puts each run of bare text in a span the stylesheet can trim, without changing the layout of the children. */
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
      // the rest of the run becomes null, so that every other child keeps its index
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
