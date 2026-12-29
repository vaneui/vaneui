import { ComponentTheme, defaultLayoutClassMappers } from "../theme/common";
import type { InputSectionProps } from "./InputSectionProps";
import { SimpleConsumerClassMapper } from "../theme/appearance";
import { FontSizeClassMapper, GapClassMapper } from "../theme/size";
import { PointerEventsClassMapper, WhitespaceClassMapper } from "../theme/layout";
import { FontFamilyClassMapper, FontWeightClassMapper } from "../theme/typography";
import { INPUT_SECTION_CATEGORIES } from "./InputSectionCategories";
import type { InputSectionTheme } from "./InputSectionTheme";
import { inputSectionDefaults } from "./inputSectionDefaults";

// The prefix / suffix slot, in the field's size and font. Clicks fall through to the field, but not on a button.
export const defaultInputSectionTheme = new ComponentTheme<InputSectionProps, InputSectionTheme>(
  "span",
  "vane-input-section inset-y-0 data-[side=start]:start-0 data-[side=start]:ps-[calc(var(--px)*2/3)] data-[side=end]:end-0 data-[side=end]:pe-[calc(var(--px)*2/3)]",
  {
    size: {
      text: new FontSizeClassMapper(),
      gap: new GapClassMapper(),
    },
    appearance: {
      color: new SimpleConsumerClassMapper({ base: "text-(--color-text-secondary)", alwaysOutput: true }, 'text'),
    },
    layout: {
      ...defaultLayoutClassMappers,
      pointerEvents: new PointerEventsClassMapper(),
      whitespace: new WhitespaceClassMapper(),
    },
    typography: {
      fontFamily: new FontFamilyClassMapper(),
      fontWeight: new FontWeightClassMapper(),
    },
  },
  inputSectionDefaults,
  INPUT_SECTION_CATEGORIES,
  undefined,
  'ui'
);
