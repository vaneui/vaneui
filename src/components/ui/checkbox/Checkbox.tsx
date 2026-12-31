import { forwardRef, useRef, useEffect, useMemo, useCallback, type MouseEvent } from 'react';
import type { CheckboxProps } from './CheckboxProps';
import { useTheme } from "../../themeContext";
import { useThemedFieldControlProps } from "../field/FieldContext";
import { ThemedComponent } from "../../themedComponent";
import { usePassedLabelSize, withLabelSizeDefault } from "../label/LabelSizeContext";
import { useMergedRef } from "../../utils/mergedRef";
import { splitToggleBox } from "../../utils/placing";
import { useDisabledInputClickGuard } from "../../utils/disabledLink";
import { defaultCheckboxTheme } from "./defaultCheckboxTheme";
import { defaultCheckboxCheckTheme } from "./defaultCheckboxCheckTheme";
import { defaultCheckboxIndeterminateTheme } from "./defaultCheckboxIndeterminateTheme";
import { defaultCheckboxWrapperTheme } from "./defaultCheckboxWrapperTheme";

export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(
  function Checkbox(rawProps, ref) {
    const props = useThemedFieldControlProps(rawProps);
    const theme = useTheme();
    const wrapperThemeBase = theme?.checkbox.wrapper ?? defaultCheckboxWrapperTheme;
    const inputThemeBase = theme?.checkbox.input ?? defaultCheckboxTheme;
    const checkTheme = theme?.checkbox.check ?? defaultCheckboxCheckTheme;
    const indeterminateTheme = theme?.checkbox.indeterminate ?? defaultCheckboxIndeterminateTheme;
    const inputRef = useRef<HTMLInputElement>(null);
    // the ref is the <input>, so `.checked`, `.focus()` and form libraries work; ours sets `indeterminate`
    const mergedInputRef = useMergedRef(ref, inputRef);
    // off, by its prop or a <fieldset disabled>, a click a script dispatches changes nothing
    useDisabledInputClickGuard(inputRef);

    // a Label's size is the default of the wrapper and the input; an explicit size prop wins
    const labelSize = usePassedLabelSize();
    const wrapperTheme = useMemo(
      () => withLabelSizeDefault(wrapperThemeBase, labelSize.size, labelSize.chosen),
      [wrapperThemeBase, labelSize.size, labelSize.chosen]
    );
    const checkboxInputTheme = useMemo(
      () => withLabelSizeDefault(inputThemeBase, labelSize.size, labelSize.chosen),
      [inputThemeBase, labelSize.size, labelSize.chosen]
    );

    const {
      xs, sm, md, lg, xl,
      primary, accent, secondary, tertiary, success, danger, warning, info,
      filled, outline, ghost,
      pill, sharp, rounded, squircle,
      invalid,
      indeterminate,
      checked, defaultChecked, disabled, name, value, onChange, onBlur, onFocus, onClick, required, readOnly,
      id, className, srOnly, tabIndex, 'aria-label': ariaLabel,
      ...remainingProps
    } = props;
    const { boxProps, boxClasses, inputProps: ownInputProps } = splitToggleBox(remainingProps, checkboxInputTheme);

    // A click clears `indeterminate` in the browser, so a controlled checkbox puts back what its props say.
    const controlled = checked !== undefined;
    // native readOnly is inert on checkbox inputs — cancel activation so aria-readonly stays truthful
    const handleClick = useCallback((event: MouseEvent<HTMLInputElement>) => {
      if (readOnly) event.preventDefault();
      if (controlled && indeterminate) event.currentTarget.indeterminate = true;
      onClick?.(event);
    }, [readOnly, onClick, controlled, indeterminate]);

    // indeterminate can only be set via JS, not as an HTML attribute
    useEffect(() => {
      if (inputRef.current) {
        inputRef.current.indeterminate = !!indeterminate;
      }
    }, [indeterminate]);

    const themeProps = {
      xs, sm, md, lg, xl,
      primary, accent, secondary, tertiary, success, danger, warning, info,
      // every variant must reach the wrapper too: the check mark reads --text-color from it
      filled, outline, ghost,
      pill, sharp, rounded, squircle,
      disabled,
      // read-only gives the wrapper the default cursor (ReadOnlyClassMapper)
      readOnly,
    };

    const inputProps = {
      type: "checkbox" as const,
      checked, defaultChecked, name, value, onBlur, onFocus, required,
      // React takes onChange from the click before it is cancelled, so a read-only one gets none
      onChange: readOnly ? undefined : onChange,
      onClick: handleClick,
      id, tabIndex, 'aria-label': ariaLabel,
      ...ownInputProps,
      ...themeProps,
      // validity belongs on the input only, never duplicated onto the wrapper
      invalid,
    };

    // srOnly hides the whole control (the wrapper); the input stays in the tab order
    const wrapperProps = { ...themeProps, srOnly, ...boxProps };
    const wrapperClass = [...boxClasses, className].filter(Boolean).join(' ') || undefined;

    return (
      <ThemedComponent theme={wrapperTheme} className={wrapperClass} {...wrapperProps}>
        <ThemedComponent theme={checkboxInputTheme} ref={mergedInputRef} {...inputProps} />
        {/* decorative overlays — the real state lives on the <input>; hide them from AT */}
        <ThemedComponent theme={checkTheme} aria-hidden="true">
          {checkTheme.themes.checkElement()}
        </ThemedComponent>
        <ThemedComponent theme={indeterminateTheme} aria-hidden="true">
          {indeterminateTheme.themes.indeterminateElement()}
        </ThemedComponent>
      </ThemedComponent>
    );
  }
);

Checkbox.displayName = 'Checkbox';
