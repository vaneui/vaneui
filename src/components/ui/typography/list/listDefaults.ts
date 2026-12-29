import type { ListProps } from "./ListProps";

/** Default props for List component */
export const listDefaults: Partial<ListProps> = {
  md: true,
  fontSans: true,
  fontNormal: true,
  padding: true,
  gap: true,
  listDisc: true,
  listOutside: true,
  outline: true,
  inheritAppearance: true,
  // No background, even when filled, unless `transparent={false}`. For a surface put the list in a Card.
  transparent: true,
};
