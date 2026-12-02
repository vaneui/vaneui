/**
 * Clamp-height props for floating components.
 * When enabled, caps the whole box, padding included, at a size-dependent height via the --max-height CSS variable (12rem at xs to 28rem at xl).
 */

export interface MaxHeightProps {
  /** Cap the whole box, padding included, at a size-dependent height (uses --max-height CSS variable). A Popup's content scrolls past that height even without it; a Menu, which otherwise grows to the room beside its trigger, is capped only with it */
  clampHeight?: boolean;
}
