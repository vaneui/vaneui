import { ComponentTheme } from "../../theme/common/ComponentTheme";
import type { ListProps } from "./ListProps";
import type { ListTheme } from "./ListTheme";
import { typographyClassMappers } from "../../theme/common/typographyClassMappers";
import { PlClassMapper } from "../../theme/size/plClassMapper";
import { ListStyleClassMapper } from "../../theme/list/listStyleClassMapper";
import { ListPositionClassMapper } from "../../theme/list/listPositionClassMapper";
import { ListGapClassMapper } from "../../theme/list/listGapClassMapper";
import { bgAppearance } from "../../theme/common/appearanceClassMappers";
import { LIST_CATEGORIES } from "../common";
import { listDefaults } from "./listDefaults";

/** The shared typography mappers. It has a background, which the `transparent` default turns off. */
export const defaultListTheme: ComponentTheme<ListProps, ListTheme> = new ComponentTheme<ListProps, ListTheme>(
  "ul",
  "vane-list [&_ul]:list-[circle] [&_ul_ul]:list-[square] [&_ol]:list-[lower-alpha] [&_ol_ol]:list-[lower-roman]",
  {
    size: {
      text: typographyClassMappers.size.text,
      lineHeight: typographyClassMappers.size.lineHeight,
      // no `letterSpacing`: its mapper writes a class without the prop too. The start padding makes room for markers
      paddingLeft: new PlClassMapper(),
    },
    appearance: {
      ...typographyClassMappers.appearance,
      // delta: List wires a background mapper (dormant under the transparent default), unlike background-less typography
      background: bgAppearance,
    },
    typography: typographyClassMappers.typography,
    // the shared group; its `cursor` mapper does nothing here, as List has no such category
    layout: typographyClassMappers.layout,
    // deltas: list-only categories — marker style, marker position, inter-item gap
    listStyle: new ListStyleClassMapper(),
    listPosition: new ListPositionClassMapper(),
    listGap: new ListGapClassMapper(),
  },
  listDefaults,
  LIST_CATEGORIES,
  (props: ListProps) => {
    const componentProps = props as unknown as Record<string, boolean>;
    const isOrdered = componentProps?.listDecimal || componentProps?.listLowerAlpha || componentProps?.listLowerRoman;
    return isOrdered ? "ol" : "ul";
  },
  'ui'
);

/** Alias for backward compatibility */
export const listTheme = defaultListTheme;
