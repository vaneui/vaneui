import { ComponentTheme, defaultLayoutClassMappers } from "../theme/common";
import type { ProgressProps } from "./ProgressProps";
import type { ProgressTheme } from "./ProgressTheme";
import { SimpleConsumerClassMapper } from "../theme/appearance";
import { FlexClassMapper, OverflowClassMapper, RadiusClassMapper, ScrollProgressClassMapper, TransitionClassMapper, WidthClassMapper, MaxWClassMapper } from "../theme/layout";
import { MarginClassMapper } from "../theme/size";
import { PROGRESS_CATEGORIES } from "./ProgressCategories";
import { progressDefaults } from "./progressDefaults";

export const defaultProgressTheme = new ComponentTheme<ProgressProps, ProgressTheme>(
  "div",
  "vane-progress h-(--size)",
  {
    size: {
      margin: new MarginClassMapper(),
    },
    appearance: {
      // a neutral track whatever the appearance (a tint of the fill's text on a fill, rules.css); the fill carries the color
      background: new SimpleConsumerClassMapper({ base: 'bg-(--vane-progress-track)', alwaysOutput: true }, 'bg'),
    },
    layout: {
      ...defaultLayoutClassMappers,
      width: new WidthClassMapper(),
      maxW: new MaxWClassMapper(),
      flex: new FlexClassMapper(),
      radius: new RadiusClassMapper(),
      overflow: new OverflowClassMapper(),
      transition: new TransitionClassMapper(),
      scrollProgress: new ScrollProgressClassMapper(),
    },
  },
  progressDefaults,
  PROGRESS_CATEGORIES,
  undefined,
  'ui'
);
