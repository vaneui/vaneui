import { UI_ELEMENT_CATEGORIES } from "../props/categoryBuilders";

/** No `transparent`, since a MenuLabel paints no background. */
export const MENU_LABEL_CATEGORIES =
  UI_ELEMENT_CATEGORIES.filter(c => c !== 'transparent') as readonly Exclude<typeof UI_ELEMENT_CATEGORIES[number], 'transparent'>[];
