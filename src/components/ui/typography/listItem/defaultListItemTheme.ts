import { ComponentTheme, bgAppearance } from "../../theme/common";
import type { TypographyProps } from "../common";
import type { ListItemTheme } from "./ListItemTheme";
import { typographyClassMappers } from "../../theme/common/typographyClassMappers";
import { SimpleConsumerClassMapper } from "../../theme/appearance/simpleConsumerClassMapper";
import { textConsumerClass } from "../../classes/appearanceClasses";
import { LIST_ITEM_CATEGORIES } from "./ListItemCategories";
import { listItemDefaults } from "./listItemDefaults";

/** The shared typography mappers, plus a background for `<ListItem danger filled>`. */
export const defaultListItemTheme: ComponentTheme<TypographyProps, ListItemTheme> = new ComponentTheme<TypographyProps, ListItemTheme>(
  "li",
  "vane-list-item [&[data-has-icon='true']]:list-none",
  {
    size: {
      text: typographyClassMappers.size.text,
      lineHeight: typographyClassMappers.size.lineHeight,
      // no `letterSpacing`: its mapper would write a class on every ListItem
    },
    appearance: {
      ...typographyClassMappers.appearance,
      // delta: list items support `filled`/`transparent` backgrounds, unlike background-less typography
      background: bgAppearance,
      // `alwaysOutput`, since an item has no appearance of its own and takes the List's color
      text: new SimpleConsumerClassMapper({ base: textConsumerClass, alwaysOutput: true }, 'text'),
    },
    typography: typographyClassMappers.typography,
    // the shared group; its `cursor` mapper does nothing here, as ListItem has no such category
    layout: typographyClassMappers.layout,
  },
  listItemDefaults,
  LIST_ITEM_CATEGORIES,
  undefined,
  'ui'
);

/** Alias for backward compatibility */
export const listItemTheme = defaultListItemTheme;
