import { ComponentTheme, interactiveClassMappers } from "../theme/common";
import type { CodeProps } from "./CodeProps";
import type { CodeTheme } from "./CodeTheme";
import { CODE_CATEGORIES } from "../props/categoryBuilders";
import { codeDefaults } from "./codeDefaults";
import { MinWClassMapper } from "../theme/layout";

const codeClassMappers = {
  ...interactiveClassMappers,
  layout: { ...interactiveClassMappers.layout, minW: new MinWClassMapper() },
};

export const defaultCodeTheme = new ComponentTheme<CodeProps, CodeTheme>(
  "code",
  "vane-code",
  codeClassMappers,
  codeDefaults,
  CODE_CATEGORIES,
  (props: CodeProps) => props.href ? "a" : "code",
  'ui'
);
