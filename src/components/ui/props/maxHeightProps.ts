/** Height limit of a floating component by its size, 12rem at xs to 28rem at xl (--max-height). */

export interface MaxHeightProps {
  /** Cap the whole box at a height for its size (--max-height). Only this caps a Menu; a Popup scrolls there anyway. */
  clampHeight?: boolean;
}
