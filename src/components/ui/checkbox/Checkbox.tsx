import { forwardRef, useRef, useEffect, useMemo, useCallback, type MouseEvent } from 'react';
import type { CheckboxProps } from './CheckboxProps';
import { useTheme } from "../../themeContext";
import { useThemedFieldControlProps } from "../field/FieldContext";
import { ThemedComponent } from "../../themedComponent";
import { usePassedLabelSize, withLabelSizeDefault } from "../label/LabelSizeContext";
import { useMergedRef } from "../../utils/mergedRef";
import { splitPointerHandlers } from "../../utils/pointerHandlers";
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
    // the forwarded ref lands on the <input>, as for Radio and Switch, so `.checked`, `.focus()`
    // and field registration by ref reach the control; the internal ref still drives `indeterminate`
    const mergedInputRef = useMergedRef(ref, inputRef);

    // inside a Label, the Label's resolved size becomes the size default for
    // the sized sub-themes (wrapper + input; check/indeterminate have no size
    // category — they scale via CSS variables). Explicit size props still win.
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

    // A click clears `indeterminate` in the browser, and React only puts `checked` back. A controlled
    // checkbox shows its props: the dash comes back when the owner keeps the mixed state (a "select
    // all" over rows that cannot all be selected) or takes no change; the effect below clears it
    // when the owner does. An uncontrolled checkbox is left to the browser.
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
      invalid,
      disabled,
      // read-only gives the wrapper the default cursor (ReadOnlyClassMapper)
      readOnly,
    };

    // disabled, the <input> takes no pointer: the pointer handlers (a Tooltip's) go to the wrapper
    const { inputProps: inputRest, wrapperHandlers } = splitPointerHandlers(remainingProps, !!disabled);

    const inputProps = {
      type: "checkbox" as const,
      checked, defaultChecked, name, value, onBlur, onFocus, required,
      // read-only reports no change: React builds onChange from the click, which carries the
      // flipped `checked` before handleClick cancels it, so a controlled form would store it
      onChange: readOnly ? undefined : onChange,
      onClick: handleClick,
      id, tabIndex, 'aria-label': ariaLabel,
      ...inputRest,
      ...themeProps
    };

    // srOnly hides the whole control (the wrapper); the input stays in the tab order
    const wrapperProps = { ...themeProps, srOnly };

    return (
      <ThemedComponent theme={wrapperTheme} className={className} {...wrapperHandlers} {...wrapperProps}>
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
