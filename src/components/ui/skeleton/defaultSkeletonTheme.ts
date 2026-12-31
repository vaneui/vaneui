import { ComponentTheme, defaultSizedLayoutClassMappers } from "../theme/common";
import type { SkeletonProps } from "./SkeletonProps";
import type { SkeletonTheme } from "./SkeletonTheme";
import { RadiusClassMapper, ShrinkClassMapper, AspectClassMapper, MaxWClassMapper } from "../theme/layout";
import { MarginClassMapper } from "../theme/size";
import { SKELETON_CATEGORIES } from "./SkeletonCategories";
import { skeletonDefaults } from "./skeletonDefaults";

// One line of text tall until a prop or a class sets the height. Fill and pulse are in rules.css.
export const defaultSkeletonTheme = new ComponentTheme<SkeletonProps, SkeletonTheme>(
  "div",
  "vane-skeleton min-h-(--min-h)",
  {
    size: {
      margin: new MarginClassMapper(),
    },
    layout: {
      ...defaultSizedLayoutClassMappers,
      maxW: new MaxWClassMapper(),
      radius: new RadiusClassMapper(),
      shrink: new ShrinkClassMapper(),
      aspect: new AspectClassMapper(),
    },
  },
  skeletonDefaults,
  SKELETON_CATEGORIES,
  undefined,
  'ui'
);
