import { ComponentTheme, defaultLayoutClassMappers } from "../theme/common";
import type { BreadcrumbListProps } from "./BreadcrumbPartProps";
import type { BreadcrumbListTheme } from "./BreadcrumbTheme";
import { GapClassMapper } from "../theme/size";
import { WrapClassMapper } from "../theme/layout";
import { BREADCRUMB_LIST_CATEGORIES } from "./BreadcrumbCategories";
import { breadcrumbListDefaults } from "./breadcrumbListDefaults";

// The <ol> of the trail. A separator is one line tall, so it stays on the first line of a wrapped item.
export const defaultBreadcrumbListTheme = new ComponentTheme<BreadcrumbListProps, BreadcrumbListTheme>(
  "ol",
  "vane-breadcrumb-list [&>li]:inline-flex [&>li]:items-start [&>li]:gap-(--gap) [&>li]:min-w-0",
  {
    size: {
      gap: new GapClassMapper(),
    },
    layout: {
      ...defaultLayoutClassMappers,
      wrap: new WrapClassMapper(),
    },
  },
  breadcrumbListDefaults,
  BREADCRUMB_LIST_CATEGORIES,
  undefined,
  'ui'
);
