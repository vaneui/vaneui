import {
  LAYOUT_CORE,
  WIDTH,
  HEIGHT,
  COMMON_MODIFIERS,
} from "../props/categoryBuilders";

/** Blur effect property for backdrop blur */
const BLUR = ['blur'] as const;
/** Pointer events property for controlling element interactivity */
const POINTER_EVENTS = ['pointerEvents'] as const;
/** No appearance, variant, shadow or ring, which show nothing on a full-screen scrim. */
export const OVERLAY_CATEGORIES = [
  ...LAYOUT_CORE,
  ...BLUR,
  ...POINTER_EVENTS,
  ...WIDTH,
  ...HEIGHT,
  ...COMMON_MODIFIERS,
] as const;
