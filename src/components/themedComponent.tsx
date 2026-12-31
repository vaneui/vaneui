import React, { forwardRef } from "react";
import { jsx, jsxs } from "react/jsx-runtime";
import { INERT_PROPS } from "./utils/inertProps";
import { ComponentTheme } from "./ui/theme/common";
import type { AsProps } from "./ui/props";

type ComponentProps = AsProps & { className?: string; children?: React.ReactNode; };
type AnyComponentTheme = ComponentTheme<ComponentProps, object>;

export type ThemedComponentProps<P extends ComponentProps, T extends object> = P & {
  theme: ComponentTheme<P, T>;
};

const VOID_ELEMENTS = new Set([
  'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input',
  'link', 'meta', 'param', 'source', 'track', 'wbr',
]);

/**
 * The element a component renders: `props` resolved by `theme`, or by the `theme` in them.
 * @param children what goes in it, one argument for each; `props.children` without any
 */
export function themedElement(
  theme: AnyComponentTheme,
  props: object,
  ref?: React.Ref<HTMLElement>,
  ...children: React.ReactNode[]
): React.ReactElement {
  const given = props as ComponentProps & { theme?: AnyComponentTheme };
  const { Tag, finalClasses, finalProps } = (given.theme ?? theme).getComponentConfig(given);

  const elementProps: Record<string, unknown> = { ref, className: finalClasses, ...finalProps };
  // A placeholder and everything in it take no focus, click or reading. The app's own `inert` wins.
  if ('data-skeleton' in elementProps && !('inert' in elementProps)) {
    Object.assign(elementProps, INERT_PROPS);
  }
  if (typeof Tag === 'string' && VOID_ELEMENTS.has(Tag)) {
    return jsx(Tag, elementProps);
  }
  // called by hand: children written side by side need no keys, as in JSX
  if (children.length > 1) {
    elementProps.children = children;
    return jsxs(Tag, elementProps);
  }
  elementProps.children = children.length === 1 ? children[0] : given.children;
  return jsx(Tag, elementProps);
}

/** `themedElement` as a component, for a part drawn inside the element of another one. */
export const ThemedComponent = forwardRef<HTMLElement, ThemedComponentProps<ComponentProps, object>>(
  function ThemedComponent(props, ref) {
    return themedElement(props.theme, props, ref);
  }
);
