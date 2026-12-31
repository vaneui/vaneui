import React from 'react';
import type {
  BaseProps,
  AsProps,
  CleanHTMLProps,
  FontWeightProps,
  FontStyleProps,
  TextDecorationProps,
  TextTransformProps,
  FontFamilyProps,
  TextAlignProps,
  FontVariantNumericProps,
  SizeProps,
  HideProps,
  ItemsProps,
  JustifyProps,
  PositionProps,
  DisplayProps,
  OverflowProps,
  AppearanceProps,
  VariantProps,
  ResponsiveProps,
  TruncateProps,
  LetterSpacingProps,
  WidthProps,
  MaxWProps,
  HeightProps,
  CursorProps,
  MarginProps,
  WhitespaceProps,
  WordBreakProps,
  SrOnlyProps,
  TextWrapProps,
  FlexProps,
  ShrinkProps,
  InheritSizeProps,
  InheritColorProps,
  TextRoleProps
} from '../../props';

/** Typography props. No `transparent`: only `filled` text paints a background. For highlighted text use `Mark`. */
export type TypographyProps = BaseProps &
  AsProps &
  // only the inherit props typography has categories for; the others would leak to the DOM
  InheritSizeProps &
  InheritColorProps &
  FontWeightProps &
  FontStyleProps &
  TextDecorationProps &
  TextTransformProps &
  FontFamilyProps &
  TextAlignProps &
  FontVariantNumericProps &
  TruncateProps &
  LetterSpacingProps &
  SizeProps &
  HideProps &
  ItemsProps &
  JustifyProps &
  PositionProps &
  DisplayProps &
  OverflowProps &
  AppearanceProps &
  VariantProps &
  ResponsiveProps &
  WidthProps &
  MaxWProps &
  HeightProps &
  CursorProps &
  MarginProps &
  WhitespaceProps &
  WordBreakProps &
  SrOnlyProps &
  TextWrapProps &
  FlexProps &
  ShrinkProps &
  CleanHTMLProps<React.HTMLAttributes<HTMLSpanElement>> &
  Partial<CleanHTMLProps<React.AnchorHTMLAttributes<HTMLAnchorElement>>> & {
  /** URL to navigate to (renders component as anchor tag) */
  href?: string;
};

/** Typography props plus the text roles, which only Text has. */
export type TextProps = TypographyProps & TextRoleProps;
