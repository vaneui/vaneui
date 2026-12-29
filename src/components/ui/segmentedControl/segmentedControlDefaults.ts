import type { SegmentedControlProps } from "./SegmentedControlProps";

/** As tall as a Button and as wide as its segments; `wFull` fills the width. */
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
