import React from 'react';
import type {
  BaseProps,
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

/**
 * Typography component props (for Text, PageTitle, SectionTitle, Title, Link, Blockquote).
 *
 * Intentionally does NOT include `TransparentProps`. Typography components
 * are background-less by design — see `typographyClassMappers.ts` — so the
 * `transparent` prop has no effect and is excluded from the type. For a
 * highlighted-text effect, use the `Mark` component.
 */
export type TypographyProps = BaseProps &
  // category-backed inherit dimensions only (TYPOGRAPHY_CATEGORIES has
  // inheritSize + inheritColor) — typing the full InheritProps here made
  // inheritBg/inheritBorder dead props that leaked toward the DOM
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
  HeightProps &
  CursorProps &
  MarginProps &
  WhitespaceProps &
  WordBreakProps &
  SrOnlyProps &
  TextWrapProps &
  FlexProps &
  ShrinkProps &
  Omit<React.HTMLAttributes<HTMLSpanElement>, 'className' | 'children'> &
  Partial<Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'className' | 'children'>> & {
  /** URL to navigate to (renders component as anchor tag) */
  href?: string;
  /** Custom HTML tag or React component to render as */
  tag?: React.ElementType;
};

/**
 * Text props: the typography props and the text roles (`lead`, `label`, `caption`, `metric`).
 * The roles are Text's alone; the headings, Link, Blockquote and the lists take none.
 */
export type TextProps = TypographyProps & TextRoleProps;
