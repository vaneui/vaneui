import { ComponentTheme, defaultLayoutClassMappers } from "../theme/common";
import type { BreadcrumbItemProps } from "./BreadcrumbItemProps";
import type { BreadcrumbItemTheme } from "./BreadcrumbTheme";
import { SimpleConsumerClassMapper } from "../theme/appearance";
import { CursorClassMapper, FocusVisibleClassMapper, TransitionClassMapper, WhitespaceClassMapper } from "../theme/layout";
import { FontWeightClassMapper } from "../theme/typography";
import { focusVisibleConsumerClass } from "../classes/appearanceClasses";
import { BREADCRUMB_ITEM_CATEGORIES } from "./BreadcrumbCategories";
import { breadcrumbItemDefaults } from "./breadcrumbItemDefaults";

// A link, or plain text without an href, in the trail's color. Hover and the current page use the strong one.
export const defaultBreadcrumbItemTheme = new ComponentTheme<BreadcrumbItemProps, BreadcrumbItemTheme>(
  "span",
  "vane-breadcrumb-item underline-offset-2 [&[href]]:hover:underline [&[href]]:hover:text-(--breadcrumb-strong-color) aria-[current=page]:text-(--breadcrumb-strong-color) rounded-[calc(2px*var(--br-scale))]",
  {
    appearance: {
      focusVisible: new SimpleConsumerClassMapper({ base: focusVisibleConsumerClass, alwaysOutput: true }, 'focusVisible'),
    },
    layout: {
      ...defaultLayoutClassMappers,
      focusVisible: new FocusVisibleClassMapper(),
      transition: new TransitionClassMapper(),
      whitespace: new WhitespaceClassMapper(),
      cursor: new CursorClassMapper(),
    },
    typography: {
      fontWeight: new FontWeightClassMapper(),
    },
  },
  breadcrumbItemDefaults,
  BREADCRUMB_ITEM_CATEGORIES,
  (props: BreadcrumbItemProps) => props.href ? "a" : "span",
  'ui'
);
