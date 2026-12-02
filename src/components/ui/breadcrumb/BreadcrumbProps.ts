import type React from 'react';
import type {
  BaseProps,
  SizeProps,
  HideProps,
  ItemsProps,
  JustifyProps,
  PositionProps,
  DisplayProps,
  OverflowProps,
  AppearanceProps,
  MarginProps,
  FontFamilyProps,
  FontWeightProps,
} from "../props";
import type { CleanHTMLProps } from "../props/baseProps";

/** Variant props a Breadcrumb used to take. A trail paints no surface, so they never changed it;
 *  they are accepted and ignored until the next major version. */
export interface DeprecatedBreadcrumbVariantProps {
  /** @deprecated A Breadcrumb has no variant: this prop changes nothing and will be removed */
  filled?: boolean;
  /** @deprecated A Breadcrumb has no variant: this prop changes nothing and will be removed */
  outline?: boolean;
  /** @deprecated A Breadcrumb has no variant: this prop changes nothing and will be removed */
  ghost?: boolean;
}

/** Breadcrumb component props */
export type BreadcrumbProps = BaseProps &
  SizeProps &
  HideProps &
  ItemsProps &
  JustifyProps &
  PositionProps &
  DisplayProps &
  OverflowProps &
  AppearanceProps &
  DeprecatedBreadcrumbVariantProps &
  MarginProps &
  FontFamilyProps &
  FontWeightProps &
  CleanHTMLProps<React.HTMLAttributes<HTMLElement>> & {
  /** Drawn between items instead of the chevron, such as "/" */
  separator?: React.ReactNode;
  /** Custom HTML tag or React component to render as */
  tag?: React.ElementType;
};
