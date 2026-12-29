import {
  TYPOGRAPHY_FULL,
  LAYOUT_FULL,
  ALIGN_SELF,
  JUSTIFY_SELF,
  VISUAL_LAYOUT,
  PADDING,
  VARIANT,
  TRANSITION,
  WIDTH,
  HEIGHT,
  COMMON_MODIFIERS,
  PLACEMENT,
  MIN_WIDTH,
  MAX_HEIGHT,
  SCROLL_FADE,
} from "../props/categoryBuilders";

/** Pointer events property for controlling element interactivity */
const POINTER_EVENTS = ['pointerEvents'] as const;
/** Categories of a Popup. alignSelf and justifySelf pin it to its anchor (see Popup.tsx). */
export const POPUP_CATEGORIES = [...TYPOGRAPHY_FULL, ...LAYOUT_FULL, ...ALIGN_SELF, ...JUSTIFY_SELF, ...VISUAL_LAYOUT, ...PADDING, ...VARIANT, ...TRANSITION, ...WIDTH, ...HEIGHT, ...COMMON_MODIFIERS, ...PLACEMENT, ...POINTER_EVENTS, ...MIN_WIDTH, ...MAX_HEIGHT, ...SCROLL_FADE] as const;
