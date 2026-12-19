// The `?sections=` query of the harness page, written by the `sections` option in e2e/base.ts.

/** The sections the page's `?sections=` names, or undefined for the whole harness. */
export function sectionsFromUrl(): ReadonlySet<string> | undefined {
  const param = new URLSearchParams(window.location.search).get('sections');
  return param === null ? undefined : new Set(param.split(',').filter(Boolean));
}

/**
 * Whether the page's `?sections=` names this fixture section. A large section that only its own
 * spec reads draws its content only then and keeps its empty `<section data-testid>` otherwise, so
 * the whole harness (no `?sections=`), which the phone-width pass and the page-wide axe scan load,
 * does not pay for it. See "Fixture sections" in .claude/rules/e2e-testing.md.
 */
export function namedInUrl(section: string): boolean {
  return sectionsFromUrl()?.has(section) ?? false;
}
