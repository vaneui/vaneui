/** Justify props for controlling flex content alignment (justify-content) */

export interface JustifyProps {
  /** Pack items toward the start of the main axis */
  justifyStart?: boolean;
  /** Pack items toward the end of the main axis */
  justifyEnd?: boolean;
  /** Center items along the main axis */
  justifyCenter?: boolean;
  /** Distribute items with space between them */
  justifyBetween?: boolean;
  /** Distribute items with space around them */
  justifyAround?: boolean;
  /** Distribute items with equal space around them */
  justifyEvenly?: boolean;
  /** Lay items out from the start, as justifyStart does; in a grid it stretches the auto-sized columns */
  justifyStretch?: boolean;
  /** @deprecated It does nothing: the items stay at the start. To line up their text use `itemsBaseline`. */
  justifyBaseline?: boolean;
}
