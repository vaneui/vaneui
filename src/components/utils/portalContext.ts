import { createElement, useRef, useState, type ReactNode } from 'react';
import { useIsomorphicLayoutEffect } from './isomorphicLayoutEffect';
import { isRtl } from './direction';

/**
 * The custom properties a portaled overlay takes from the place it was opened from: the seed
 * colours, the corner scales and the font stacks, which the docs let a page set on a wrapper.
 * Rendered at the end of `<body>`, the overlay would otherwise inherit the values of `<body>`.
 */
export const PORTAL_CUSTOM_PROPERTIES = [
  '--seed-accent',
  '--seed-success',
  '--seed-danger',
  '--seed-warning',
  '--seed-info',
  '--br-scale',
  '--squircle-scale',
  '--font-sans',
  '--font-heading',
  '--font-mono',
] as const;

/** What an overlay rendered at the end of `<body>` needs from where it was opened, as the
 *  attributes and inline style of its root. Only what differs from `<body>` is set. */
export interface PortalContext {
  dir?: 'ltr' | 'rtl';
  lang?: string;
  'data-theme'?: string;
  style?: Record<string, string>;
}

const nearest = (el: Element, attribute: string): string | null =>
  el.closest(`[${attribute}]`)?.getAttribute(attribute) ?? null;

/**
 * Reads the direction, language, `data-theme` and carried custom properties at `source`, keeping
 * those that differ from `target` (the portal's parent, `<body>`).
 */
export function readPortalContext(source: Element, target: Element = source.ownerDocument.body): PortalContext {
  const context: PortalContext = {};
  const rtl = isRtl(source);
  if (rtl !== isRtl(target)) context.dir = rtl ? 'rtl' : 'ltr';
  const lang = nearest(source, 'lang');
  if (lang !== null && lang !== nearest(target, 'lang')) context.lang = lang;
  const scheme = nearest(source, 'data-theme');
  if (scheme !== null && scheme !== nearest(target, 'data-theme')) context['data-theme'] = scheme;
  const view = source.ownerDocument.defaultView;
  if (view) {
    const here = view.getComputedStyle(source);
    const there = view.getComputedStyle(target);
    for (const property of PORTAL_CUSTOM_PROPERTIES) {
      const value = here.getPropertyValue(property).trim();
      if (value && value !== there.getPropertyValue(property).trim()) {
        (context.style ??= {})[property] = value;
      }
    }
  }
  return context;
}

const sameContext = (a: PortalContext | undefined, b: PortalContext): boolean =>
  !!a && JSON.stringify(a) === JSON.stringify(b);

/**
 * The context a portaled overlay takes from where it was opened, read before anything of it is
 * styled, so a Menu opened in a right-to-left region lays out right to left and a seed set on a
 * wrapper colours a Modal opened inside it, with no frame (and no colour transition) in between.
 *
 * `active` is true while the overlay is asked to be open and is portaled. The source is the anchor
 * (`getAnchor`, a Popup's trigger), read in the render that opens the overlay. An overlay with no
 * anchor (a Modal, an Overlay) renders `marker` where it is rendered: an empty `<template>`, which
 * renders nothing and may stand in any parent (a list, a table row). It is read in a layout effect
 * and removed in the render that follows, before the browser paints; until then `ready` is false,
 * and the overlay waits for it to open its content. A lasting marker would count as a child of its
 * parent for `:last-child` and the like.
 *
 * Between openings the last context stays, so an overlay that closes with an animation keeps its
 * direction until it is gone.
 */
export function usePortalContext(
  active: boolean,
  getAnchor?: () => Element | null,
): { context: PortalContext | undefined; marker: ReactNode; ready: boolean } {
  const [context, setContext] = useState<PortalContext>();
  const [wasActive, setWasActive] = useState(false);
  const [pending, setPending] = useState(false);
  const update = (source: Element | null | undefined): boolean => {
    if (!source?.ownerDocument) return false;
    const next = readPortalContext(source);
    setContext((previous) => (sameContext(previous, next) ? previous : next));
    return true;
  };
  // derived from `active` during render: the anchor is read before the content first renders,
  // and the marker goes into the same commit as the opening
  if (active !== wasActive) {
    setWasActive(active);
    setPending(active && !(getAnchor && update(getAnchor())));
  }
  const markerRef = useRef<HTMLTemplateElement>(null);

  useIsomorphicLayoutEffect(() => {
    if (!active || !pending) return;
    update(getAnchor?.() ?? markerRef.current);
    setPending(false);
  }, [active, pending]);

  const marker = active && pending && !getAnchor
    ? createElement('template', { ref: markerRef, 'data-vane-portal-source': '' })
    : null;
  return { context, marker, ready: !(active && pending) };
}

/** The attributes of a portal context, for the overlay's root (the consumer's own props win). */
export function portalContextAttributes(context: PortalContext | undefined): Record<string, string> {
  if (!context) return {};
  const attributes: Record<string, string> = {};
  if (context.dir) attributes.dir = context.dir;
  if (context.lang !== undefined) attributes.lang = context.lang;
  if (context['data-theme'] !== undefined) attributes['data-theme'] = context['data-theme'];
  return attributes;
}
