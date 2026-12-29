import { createElement, useRef, useState, type ReactNode } from 'react';
import { useIsomorphicLayoutEffect } from './isomorphicLayoutEffect';
import { isRtl } from './direction';

/** What a page may set on a wrapper. At the end of `<body>` an overlay would not inherit it. */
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

/** What the root of a portaled overlay takes from where it was opened, where that differs from `<body>`. */
export interface PortalContext {
  dir?: 'ltr' | 'rtl';
  lang?: string;
  'data-theme'?: string;
  style?: Record<string, string>;
}

const nearest = (el: Element, attribute: string): string | null =>
  el.closest(`[${attribute}]`)?.getAttribute(attribute) ?? null;

/** Reads the direction, language, theme and properties at `source` that differ from `target`. */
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

/** The context at the anchor, or at `marker`, which is in place for one commit. The overlay opens once `ready`. */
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
  // during render, so that the content is right the first time and the marker comes with the opening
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
