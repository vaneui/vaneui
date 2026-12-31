import type React from 'react';
import type { ColProps } from "../col/ColProps";
import type { BaseProps, ControlProps, AutosizeProps, ResizeProps, AspectProps } from "../props";
import type { CleanHTMLProps } from "../props/baseProps";

/** Which control a Field renders: a control kind, or a native input type. */
export type FieldControlType =
  | 'select' | 'textarea' | 'checkbox' | 'switch' | 'radioGroup' | 'radiogroup'
  | 'text' | 'password' | 'email' | 'number' | 'search' | 'tel' | 'url'
  | 'date' | 'time' | 'datetime-local' | 'month' | 'week'
  | 'file' | 'range' | 'color';

// No native `size`, a number next to the xs-xl scale, and no native `radioGroup`, which is a control here.
type ControlAttributes =
  CleanHTMLProps<React.InputHTMLAttributes<HTMLInputElement>, 'type' | 'size' | 'onChange' | 'onBlur' | 'onFocus' | 'radioGroup'>
  & Pick<React.TextareaHTMLAttributes<HTMLTextAreaElement>, 'rows' | 'cols'>
  & Pick<React.SelectHTMLAttributes<HTMLSelectElement>, 'multiple'>;

type ControlElement = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

/** Props of a Col for which a Field has no use: it fits its parts, scrolls nothing and has no NavLinks. */
export interface DeprecatedFieldColProps {
  /** @deprecated Does nothing on a Field, except one with `radioGroup`. */
  divided?: boolean;
  /** @deprecated Does nothing on a Field, except one with `radioGroup`. */
  strongBorder?: boolean;
  /** @deprecated Does nothing on a Field, except one with `radioGroup`. */
  scrollShadow?: boolean;
  /** @deprecated Does nothing on a Field, except one with `radioGroup`. */
  scrollFade?: boolean;
  /** @deprecated Does nothing on a Field, except one with `radioGroup`. */
  glide?: boolean;
  /** @deprecated Does nothing on a Field, except one with `radioGroup`. */
  pointerEventsAuto?: boolean;
  /** @deprecated Does nothing on a Field, except one with `radioGroup`. */
  pointerEventsNone?: boolean;
  /** @deprecated Does nothing on a Field, except one with `radioGroup`. */
  minW0?: boolean;
  /** @deprecated Does nothing on a Field, except one with `radioGroup`. */
  minHDvh?: boolean;
  /** @deprecated Does nothing on a Field, except one with `radioGroup`. */
  tabularNums?: boolean;
  /** @deprecated Does nothing on a Field, except one with `radioGroup`. */
  proportionalNums?: boolean;
}

// FieldProps declares the events, BaseProps children and className. An aspect, which does nothing, never was a prop here.
type CleanedColProps = Omit<
  CleanHTMLProps<ColProps, 'type' | 'onChange' | 'onBlur' | 'onFocus' | 'radioGroup'>, keyof DeprecatedFieldColProps | keyof AspectProps
>;

/** Field component props */
export type FieldProps = BaseProps & CleanedColProps & DeprecatedFieldColProps & ControlProps & ControlAttributes & AutosizeProps & ResizeProps & {
  /** Label text, associated with the control via htmlFor */
  label?: React.ReactNode;
  /** Help text below the control, linked with aria-describedby. An empty string renders nothing */
  description?: React.ReactNode;
  /** Error text below the control, which it marks invalid. `true` marks it with no text; an empty string is no error. */
  error?: React.ReactNode;
  /** Marks the control invalid without showing error text (cross-field checks, server errors shown elsewhere) */
  invalid?: boolean;
  /** Which control to render; leave it out to pass one as a child. `radiogroup` is the old name of `radioGroup`. */
  type?: FieldControlType;
  /** Change handler for the rendered control */
  onChange?: React.ChangeEventHandler<ControlElement>;
  /** Blur handler for the rendered control */
  onBlur?: React.FocusEventHandler<ControlElement>;
  /** Focus handler for the rendered control */
  onFocus?: React.FocusEventHandler<ControlElement>;
  /** Start-edge content of the rendered Input or Select (an icon, a text such as "https://") */
  prefix?: React.ReactNode;
  /** @deprecated Use `prefix`. It does the same, and `prefix` wins when both are given. */
  startSection?: React.ReactNode;
  /** End-edge content of the rendered Input (an icon, a unit, a small button) */
  suffix?: React.ReactNode;
  /** @deprecated Use `suffix`. It does the same, and `suffix` wins when both are given. */
  endSection?: React.ReactNode;
};
