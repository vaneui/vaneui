import { ComponentTheme, defaultLayoutClassMappers } from "../theme/common";
import type { ProgressFillProps } from "./ProgressFillProps";
import type { ProgressFillTheme } from "./ProgressFillTheme";
import { SimpleConsumerClassMapper } from "../theme/appearance";
import { HeightClassMapper, RadiusClassMapper, TransitionClassMapper, WidthClassMapper } from "../theme/layout";
import { bgConsumerClasses } from "../classes/appearanceClasses";
import { PROGRESS_FILL_CATEGORIES } from "./ProgressFillCategories";
import { progressFillDefaults } from "./progressFillDefaults";

// a full bar slid back by the unfilled share; --vane-inline-sign follows the nearest dir
const slideClasses = "translate-x-[calc((var(--progress,0)_*_100%_-_100%)_*_var(--vane-inline-sign,1))]";

export const defaultProgressFillTheme = new ComponentTheme<ProgressFillProps, ProgressFillTheme>(
  "div",
  `vane-progress-fill ${slideClasses}`,
  {
    appearance: {
      background: new SimpleConsumerClassMapper({ base: bgConsumerClasses.base, alwaysOutput: true }, 'bg'),
    },
    layout: {
      ...defaultLayoutClassMappers,
      width: new WidthClassMapper(),
      height: new HeightClassMapper(),
      radius: new RadiusClassMapper(),
      transition: new TransitionClassMapper(),
    },
  },
  progressFillDefaults,
  PROGRESS_FILL_CATEGORIES,
  undefined,
  'ui'
);
