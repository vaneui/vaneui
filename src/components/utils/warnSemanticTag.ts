import type { AsProps } from '../ui/props';
import { givenTag } from './givenTag';

// Warns in development when `as` takes away the element a component's meaning rests on, such as a List's <ul>.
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
