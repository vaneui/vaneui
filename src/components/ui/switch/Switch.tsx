import { forwardRef, useCallback, useMemo, useRef, type MouseEvent } from 'react';
import type { SwitchProps } from './SwitchProps';
import { useTheme } from "../../themeContext";
import { useThemedFieldControlProps } from "../field/FieldContext";
import { ThemedComponent } from "../../themedComponent";
import { useMergedRef } from "../../utils/mergedRef";
import { splitToggleBox } from "../../utils/placing";
import { useDisabledInputClickGuard } from "../../utils/disabledLink";
import { usePassedLabelSize, withLabelSizeDefault } from "../label/LabelSizeContext";
import { pickFirstTruthyKeyByCategory } from "../../utils/componentUtils";
import { defaultSwitchTheme } from "./defaultSwitchTheme";
import { defaultSwitchThumbTheme } from "./defaultSwitchThumbTheme";
import { defaultSwitchWrapperTheme } from "./defaultSwitchWrapperTheme";

export const Switch = forwardRef<HTMLInputElement, SwitchProps>(
  function Switch(rawProps, ref) {
    const props = useThemedFieldControlProps(rawProps);
    const theme = useTheme();
    const wrapperThemeBase = theme?.switch.wrapper ?? defaultSwitchWrapperTheme;
    const inputThemeBase = theme?.switch.input ?? defaultSwitchTheme;
    const thumbTheme = theme?.switch.thumb ?? defaultSwitchThumbTheme;
    const inputRef = useRef<HTMLInputElement>(null);
    const mergedInputRef = useMergedRef(ref, inputRef);
    // off, by its prop or a <fieldset disabled>, a click a script dispatches changes nothing
    useDisabledInputClickGuard(inputRef);

    // a Label's size is the default of the wrapper and the input; an explicit size prop wins
    const labelSize = usePassedLabelSize();
    const wrapperTheme = useMemo(
      () => withLabelSizeDefault(wrapperThemeBase, labelSize.size, labelSize.chosen),
      [wrapperThemeBase, labelSize.size, labelSize.chosen]
    );
    const switchInputTheme = useMemo(
      () => withLabelSizeDefault(inputThemeBase, labelSize.size, labelSize.chosen),
      [inputThemeBase, labelSize.size, labelSize.chosen]
    );

    // the wrapper sets the track's size, so it takes the input's; the default would beat a switch.wrapper default
    const inputSize = pickFirstTruthyKeyByCategory(
      rawProps as unknown as Record<string, unknown>,
      switchInputTheme.defaults as unknown as Record<string, unknown>,
      'size'
    );
    const librarySize = pickFirstTruthyKeyByCategory({}, defaultSwitchTheme.defaults as unknown as Record<string, unknown>, 'size');
    const wrapperSize = inputSize && inputSize !== librarySize ? { [inputSize]: true } : undefined;

    const {
      xs, sm, md, lg, xl,
      primary, accent, secondary, tertiary, success, danger, warning, info,
      filled, outline, ghost,
      pill, sharp, rounded, squircle,
      invalid,
      checked, defaultChecked, disabled, name, value, onChange, onBlur, onFocus, onClick, required, readOnly,
      id, className, srOnly, tabIndex, 'aria-label': ariaLabel,
      ...remainingProps
    } = props;
    const { boxProps, boxClasses, inputProps: ownInputProps } = splitToggleBox(remainingProps, switchInputTheme);

    // native readOnly is inert on checkbox inputs — cancel activation so aria-readonly stays truthful
    const handleClick = useCallback((event: MouseEvent<HTMLInputElement>) => {
      if (readOnly) event.preventDefault();
      onClick?.(event);
    }, [readOnly, onClick]);

    const themeProps = {
      xs, sm, md, lg, xl,
      primary, accent, secondary, tertiary, success, danger, warning, info,
      // ghost must reach the wrapper too: the thumb reads --text-color from it
      filled, outline, ghost,
      pill, sharp, rounded, squircle,
      disabled,
      // read-only gives the wrapper the default cursor (ReadOnlyClassMapper)
      readOnly,
    };

    const inputProps = {
      type: "checkbox" as const,
      role: "switch",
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
      <ThemedComponent theme={wrapperTheme} className={wrapperClass} {...wrapperProps} {...wrapperSize}>
        <ThemedComponent theme={switchInputTheme} ref={mergedInputRef} {...inputProps} />
        {/* decorative knob — hidden from AT; shape only, since the rest has no category here and would hit the DOM */}
        <ThemedComponent theme={thumbTheme} aria-hidden="true" {...{ pill, sharp, rounded, squircle }} />
      </ThemedComponent>
    );
  }
);

Switch.displayName = 'Switch';
