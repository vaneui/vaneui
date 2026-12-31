import { ComponentTheme, defaultLayoutClassMappers } from "../theme/common";
import type { CheckboxProps } from "./CheckboxProps";
import { SimpleConsumerClassMapper, DisabledOpacityClassMapper, ReadOnlyClassMapper } from "../theme/appearance";
import { FocusVisibleClassMapper, AlignSelfClassMapper, SrOnlyClassMapper, WidthClassMapper } from "../theme/layout";
import { SizeClassMapper } from "../theme/size";
import { focusVisibleConsumerClass } from "../classes/appearanceClasses";
import { CHECKBOX_CATEGORIES } from "./CheckboxCategories";
import type { CheckboxWrapperTheme } from "./CheckboxWrapperTheme";
import { checkboxWrapperDefaults } from "./checkboxWrapperDefaults";

export const defaultCheckboxWrapperTheme = new ComponentTheme<CheckboxProps, CheckboxWrapperTheme>(
  "span",
  "",
  {
    size: {
      height: new SizeClassMapper({
        xs: 'h-[calc(var(--lh)*var(--fs))]',
        sm: 'h-[calc(var(--lh)*var(--fs))]',
        md: 'h-[calc(var(--lh)*var(--fs))]',
        lg: 'h-[calc(var(--lh)*var(--fs))]',
        xl: 'h-[calc(var(--lh)*var(--fs))]'
      }) // Uses custom mode for calculated height
    },
    layout: {
      ...defaultLayoutClassMappers,
      focusVisible: new FocusVisibleClassMapper(),
      alignSelf: new AlignSelfClassMapper(),
      width: new WidthClassMapper(),
      srOnly: new SrOnlyClassMapper(),
    },
    appearance: {
      variant: new SimpleConsumerClassMapper({ base: '' }, 'bg'),
      focusVisible: new SimpleConsumerClassMapper({ base: focusVisibleConsumerClass }, 'focusVisible'),
      // read-only toggles take the default cursor and keep their colors; listed before disabled so a disabled cursor wins
      readOnly: new ReadOnlyClassMapper(),
      disabled: new DisabledOpacityClassMapper(),
    }
  },
  checkboxWrapperDefaults,
  CHECKBOX_CATEGORIES,
  undefined,
  'ui'
);
