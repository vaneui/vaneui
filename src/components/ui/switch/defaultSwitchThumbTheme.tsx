import { ComponentTheme, defaultLayoutClassMappers } from "../theme/common";
import type { SwitchThumbProps } from "./SwitchThumbProps";
import { SimpleConsumerClassMapper } from "../theme/appearance";
import { RadiusClassMapper, TransitionClassMapper, JustifySelfClassMapper, PointerEventsClassMapper } from "../theme/layout";
import { SWITCH_THUMB_CATEGORIES } from "./SwitchThumbCategories";
import type { SwitchThumbTheme } from "./SwitchThumbTheme";
import { switchThumbDefaults } from "./switchThumbDefaults";

// the knob's color follows the track (--vane-switch-knob in rules.css); checked, it is the fill's text color
const thumbColorClasses = "bg-(--vane-switch-knob) peer-checked:bg-(--text-color)";

export const defaultSwitchThumbTheme = new ComponentTheme<SwitchThumbProps, SwitchThumbTheme>(
  "span",
  "vane-switch-thumb col-start-1 row-start-1 peer-checked:translate-x-(--switch-travel)",
  {
    layout: {
      ...defaultLayoutClassMappers,
      radius: new RadiusClassMapper(),
      transition: new TransitionClassMapper(),
      justifySelf: new JustifySelfClassMapper(),
      pointerEvents: new PointerEventsClassMapper(),
    },
    appearance: {
      background: new SimpleConsumerClassMapper({ base: thumbColorClasses, alwaysOutput: true }, 'bg'),
    },
  },
  switchThumbDefaults,
  SWITCH_THUMB_CATEGORIES,
  undefined,
  'ui'
);
