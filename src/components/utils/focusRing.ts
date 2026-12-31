import { pickFirstTruthyKeyByCategory } from './componentUtils';

/** Turns the focus ring on for a box that is a link or a button, unless a prop or a provider default turns it off. */
export function focusRingProps(theme: { defaults: object }, props: object, interactive: boolean): { focusVisible: true } | undefined {
  if (!interactive) return undefined;
  const resolved = pickFirstTruthyKeyByCategory(
    props as Record<string, unknown>, theme.defaults as Record<string, unknown>, 'focusVisible');
  return resolved === 'noFocusVisible' ? undefined : { focusVisible: true };
}
