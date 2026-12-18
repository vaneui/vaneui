import { ComponentTheme, defaultSizedLayoutClassMappers, defaultTypographyClassMappers, textAppearance, borderAppearance, ringAppearance, shadowAppearance } from "../theme/common";
import type { LabelProps } from "./LabelProps";
import { GapClassMapper, FontSizeClassMapper, LineHeightClassMapper } from "../theme/size";
import { BorderClassMapper, RingClassMapper, WrapClassMapper, DirectionClassMapper, CursorClassMapper, FlexClassMapper, ShrinkClassMapper, SrOnlyClassMapper } from "../theme/layout";
import { DisabledOpacityClassMapper } from "../theme/appearance";
import { LABEL_CATEGORIES } from "./LabelCategories";
import type { LabelTheme } from "./LabelTheme";
import { labelDefaults } from "./labelDefaults";

export const defaultLabelTheme = new ComponentTheme<LabelProps, LabelTheme>(
  "label",
  // dims for a disabled control too: authors disable the field, not its label
  "vane-label has-[input]:cursor-pointer has-[:is(input,select,textarea,button):disabled]:cursor-not-allowed has-[:is(input,select,textarea,button):disabled]:opacity-(--disabled-opacity)",
  {
    size: {
      text: new FontSizeClassMapper(),
      lineHeight: new LineHeightClassMapper(),
      gap: new GapClassMapper(),
    },
    // No `background` mapper: Label is a form label, not a filled surface, so
    // an appearance (e.g. `tertiary`) colors the text/border only and never
    // paints a background box. Matches MenuLabel; use Badge/Chip for filled
    // pill-style labels.
    appearance: {
      text: textAppearance,
      border: borderAppearance,
      ring: ringAppearance,
      shadow: shadowAppearance,
    },
    typography: defaultTypographyClassMappers,
    layout: {
      ...defaultSizedLayoutClassMappers,
      border: new BorderClassMapper(),
      ring: new RingClassMapper(),
      wrap: new WrapClassMapper(),
      flexDirection: new DirectionClassMapper(),
      cursor: new CursorClassMapper(),
      flex: new FlexClassMapper(),
      shrink: new ShrinkClassMapper(),
      // opacity only: a Label wraps its control, so pointer-events-none would kill it too
      disabled: new DisabledOpacityClassMapper(),
      srOnly: new SrOnlyClassMapper(),
    },
  },
  labelDefaults,
  LABEL_CATEGORIES,
  undefined,
  'ui'
);
