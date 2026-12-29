// The `?sections=` query of the harness page, written by the `sections` option in e2e/base.ts.

/** The sections the page's `?sections=` names, or undefined for the whole harness. */
export function sectionsFromUrl(): ReadonlySet<string> | undefined {
  const param = new URLSearchParams(window.location.search).get('sections');
  return param === null ? undefined : new Set(param.split(',').filter(Boolean));
}

/** A large section that only its own spec reads stays empty unless named, so the whole harness stays small. */
export function namedInUrl(section: string): boolean {
  return sectionsFromUrl()?.has(section) ?? false;
}
