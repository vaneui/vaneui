import type { AsProps } from '../ui/props';
import { givenTag } from './givenTag';

// Dev-only guard: warn when an `as` override replaces a component's semantic
// element with a non-semantic one (e.g. <List as="div">, <Blockquote as="div">,
// <Label as="div">). Such overrides silently produce invalid / meaningless
// markup — a <li> outside a <ul>/<ol>, a quote with no <blockquote>, a label
// with no <label> association. Only fires for string tags outside the allowed
// semantic set; component tags (e.g. a router Link) are left alone.
export function warnSemanticTagOverride(
  componentName: string,
  props: AsProps,
  allowed: readonly string[],
): void {
  if (process.env.NODE_ENV === 'production') return;
  const tag = givenTag(props);
  if (typeof tag !== 'string' || allowed.includes(tag)) return;
  const prop = props.as !== undefined ? 'as' : 'tag';
  console.warn(
    `VaneUI: <${componentName} ${prop}="${tag}"> drops the component's semantic element ` +
    `(expected ${allowed.map((t) => `<${t}>`).join(' / ')}). The rendered markup loses its ` +
    `${componentName} semantics — keep the default tag or use a semantic equivalent.`
  );
}
