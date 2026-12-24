import type React from 'react';
import type {
  BaseProps,
  AsProps,
  CleanHTMLProps,
  SizeProps,
  AppearanceProps,
  VariantProps,
  DisplayProps,
  HideProps,
  MarginProps
} from "../props";

/** Spinner component props */
export type SpinnerProps = BaseProps &
  AsProps &
  SizeProps &
  AppearanceProps &
  VariantProps &
  DisplayProps &
  HideProps &
  MarginProps &
  CleanHTMLProps<React.HTMLAttributes<HTMLSpanElement>>;
