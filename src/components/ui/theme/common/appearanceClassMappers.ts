import { SimpleConsumerClassMapper } from "../appearance/simpleConsumerClassMapper";
import { ShadowAppearanceClassMapper } from "../appearance/shadowAppearanceClassMapper";
import { FilledSurfaceClassMapper } from "../appearance/filledSurfaceClassMapper";
import {
  bgConsumerClasses,
  textConsumerClass,
  borderConsumerClass,
  ringConsumerClass,
  focusVisibleConsumerClass,
  accentConsumerClass,
  checkedBgConsumerClass,
  checkedOnlyBgConsumerClass
} from "../../classes/appearanceClasses";

/** Background appearance — base color only */
export const bgAppearance = new SimpleConsumerClassMapper({ base: bgConsumerClasses.base }, 'bg');

/** Background appearance — base + hover */
export const bgHoverAppearance = new SimpleConsumerClassMapper({ base: bgConsumerClasses.base, hover: bgConsumerClasses.hover }, 'bg');

/** Background appearance — hover only, no idle bg */
export const bgHoverOnlyAppearance = new SimpleConsumerClassMapper({ hover: bgConsumerClasses.hover }, 'bg');

/** Background appearance — hover and pressed, no idle bg (MenuItem, NavLink) */
export const bgHoverActiveOnlyAppearance = new SimpleConsumerClassMapper({ hover: bgConsumerClasses.hover, active: bgConsumerClasses.active }, 'bg');

/** Background appearance — base + hover + active (Button) */
export const bgActiveAppearance = new SimpleConsumerClassMapper({ base: bgConsumerClasses.base, hover: bgConsumerClasses.hover, active: bgConsumerClasses.active }, 'bg');

/** Text color appearance */
export const textAppearance = new SimpleConsumerClassMapper({ base: textConsumerClass }, 'text');

/** Border color appearance — alwaysOutput so border has a color even without an explicit appearance prop */
export const borderAppearance = new SimpleConsumerClassMapper({ base: borderConsumerClass, alwaysOutput: true }, 'border');

/** always written, as for a border, so a ring has a color without an appearance too */
export const ringAppearance = new SimpleConsumerClassMapper({ base: ringConsumerClass, alwaysOutput: true }, 'ring');

/** Focus-visible outline appearance */
export const focusVisibleAppearance = new SimpleConsumerClassMapper({ base: focusVisibleConsumerClass }, 'focusVisible');

/** Focus-visible outline of a box that has no appearance by default (Row, Col, Stack, Img), so always written */
export const focusVisibleBoxAppearance = new SimpleConsumerClassMapper({ base: focusVisibleConsumerClass, alwaysOutput: true }, 'focusVisible');

/** Accent color appearance (Checkbox) */
export const accentAppearance = new SimpleConsumerClassMapper({ base: accentConsumerClass }, 'accent');

/** Checked background appearance (Checkbox) */
export const checkedBgAppearance = new SimpleConsumerClassMapper({ base: checkedBgConsumerClass }, 'bg');

/** Checked-only background appearance (Radio) */
export const checkedOnlyBgAppearance = new SimpleConsumerClassMapper({ base: checkedOnlyBgConsumerClass }, 'bg');

/** Background and text for the `filled` variant only (Table: outline colors the lines, filled fills the surface) */
export const filledSurfaceAppearance = new FilledSurfaceClassMapper();

/** Shadow appearance (static — differentiation between UI/layout happens via CSS variables) */
export const shadowAppearance = new ShadowAppearanceClassMapper();
