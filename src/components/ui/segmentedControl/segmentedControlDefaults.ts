import type { SegmentedControlProps } from "./SegmentedControlProps";

/** Default props for the SegmentedControl track: a control of Button height at `sm`, as wide as its
 *  segments (`wFull` stretches them to fill the width) */
export const segmentedControlDefaults: Partial<SegmentedControlProps> = {
  sm: true,
  primary: true,
  outline: true,
  squircle: true,
  inlineFlex: true,
  itemsStretch: true,
  padding: true,
  wFit: true,
};
