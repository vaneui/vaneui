import {
  LAYOUT_CORE,
  ALIGN_SELF,
  VISUAL_CORE,
  BORDER,
  VISUAL_DECORATION,
  SHAPE,
  VARIANT,
  CURSOR,
  TRANSITION,
  STATUS,
  WIDTH,
  HEIGHT,
  COMMON_MODIFIERS,
  DISABLED,
  READONLY,
  SR_ONLY,
} from "../props/categoryBuilders";

/** Categories for checkbox form components.
 *
 * Includes `alignSelf` so the wrapper can pin itself to the top of a flex line
 * (`alignSelfStart`), keeping the box centered on the first text row inside a Label
 * with multi-line content, and `srOnly` so the control can stay in the tab order while a
 * picker swatch or a card around it shows the choice. */
export const CHECKBOX_CATEGORIES = [
  ...LAYOUT_CORE,
  ...ALIGN_SELF,
  ...VISUAL_CORE,
  ...BORDER,
  ...VISUAL_DECORATION,
  ...SHAPE,
  ...VARIANT,
  ...CURSOR,
  ...TRANSITION,
  ...STATUS,
  ...WIDTH,
  ...HEIGHT,
  ...COMMON_MODIFIERS,
  ...DISABLED,
  ...READONLY,
  ...SR_ONLY,
] as const;
