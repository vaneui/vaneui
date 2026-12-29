/** Height limit of a floating component by its size, 12rem at xs to 28rem at xl (--max-height). */

export interface MaxHeightProps {
  /** Cap the whole box at its size's --max-height. A Popup scrolls there anyway, a Menu only where its room ends. */
  clampHeight?: boolean;
}
