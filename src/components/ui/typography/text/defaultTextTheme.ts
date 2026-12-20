import { ComponentTheme } from "../../theme/common/ComponentTheme";
import type { TextProps, TextTheme } from "../common";
import { TEXT_CATEGORIES } from "../common";
import { typographyClassMappers } from "../../theme/common/typographyClassMappers";
import { textDefaults } from "./textDefaults";

/** Text specific theme */
export const defaultTextTheme = new ComponentTheme<TextProps, TextTheme>(
  "p",
  "vane-text p-0",
  typographyClassMappers,
  textDefaults,
  TEXT_CATEGORIES,
  (props: TextProps) => props.href ? "a" : "p",
  'ui'
);

/** Alias for backward compatibility */
export const textTheme = defaultTextTheme;
