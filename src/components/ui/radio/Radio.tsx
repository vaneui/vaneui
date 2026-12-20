import { forwardRef, useCallback, useMemo, type ChangeEvent, type MouseEvent } from 'react';
import type { RadioProps } from './RadioProps';
import { useTheme } from "../../themeContext";
import { useThemedFieldControlProps } from "../field/FieldContext";
import { ThemedComponent } from "../../themedComponent";
import { splitPointerHandlers } from "../../utils/pointerHandlers";
import { usePassedLabelSize, withLabelSizeDefault } from "../label/LabelSizeContext";
import { useRadioGroupContext } from "./RadioGroupContext";
import { defaultRadioTheme } from "./defaultRadioTheme";
import { defaultRadioDotTheme } from "./defaultRadioDotTheme";
import { defaultRadioWrapperTheme } from "./defaultRadioWrapperTheme";

/* RadioProps['value'] widens to string | number | readonly string[], so compare as strings. */
const matchesGroupValue = (groupValue: string, value: RadioProps['value']): boolean =>
  value !== undefined && String(value) === groupValue;

export const Radio = forwardRef<HTMLInputElement, RadioProps>(
  function Radio(rawProps, ref) {
    const props = useThemedFieldControlProps(rawProps);
    const theme = useTheme();
    const wrapperThemeBase = theme?.radio.wrapper ?? defaultRadioWrapperTheme;
    const inputThemeBase = theme?.radio.input ?? defaultRadioTheme;
    const dotTheme = theme?.radio.dot ?? defaultRadioDotTheme;

    const group = useRadioGroupContext();
    // the size a RadioGroup chose, else the enclosing Label's, seeds the sized sub-themes; own size prop wins
    const labelSize = usePassedLabelSize();
    const inheritedSize = group?.size ?? labelSize.size;
    const inheritedChosen = group?.size ? true : labelSize.chosen;
    const wrapperTheme = useMemo(
      () => withLabelSizeDefault(wrapperThemeBase, inheritedSize, inheritedChosen),
      [wrapperThemeBase, inheritedSize, inheritedChosen]
    );
    const radioInputTheme = useMemo(
      () => withLabelSizeDefault(inputThemeBase, inheritedSize, inheritedChosen),
      [inputThemeBase, inheritedSize, inheritedChosen]
    );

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

    const groupOnChange = group?.onChange;
    const handleChange = useCallback((event: ChangeEvent<HTMLInputElement>) => {
      onChange?.(event);
      groupOnChange?.(event);
    }, [onChange, groupOnChange]);

    // a group (or the Field around it) can make every Radio read-only or invalid; the Radio's own prop wins
    const resolvedReadOnly = readOnly ?? group?.readOnly;
    const resolvedInvalid = invalid ?? group?.invalid;

    // native readOnly is inert on radio inputs — cancel activation so aria-readonly stays truthful
    const handleClick = useCallback((event: MouseEvent<HTMLInputElement>) => {
      if (resolvedReadOnly) event.preventDefault();
      onClick?.(event);
    }, [resolvedReadOnly, onClick]);

    // a group `value` makes every Radio controlled; `defaultValue` only seeds the uncontrolled one
    const resolvedChecked = checked ?? (group?.value !== undefined ? matchesGroupValue(group.value, value) : undefined);
    const resolvedDefaultChecked = resolvedChecked !== undefined
      ? undefined
      : defaultChecked ?? (group?.defaultValue !== undefined ? matchesGroupValue(group.defaultValue, value) : undefined);

    const themeProps = {
      xs, sm, md, lg, xl,
      primary, accent, secondary, tertiary, success, danger, warning, info,
      filled, outline, ghost,
      pill, sharp, rounded, squircle,
      disabled: disabled ?? group?.disabled,
      // read-only gives the wrapper the default cursor (ReadOnlyClassMapper)
      readOnly: resolvedReadOnly,
    };

    // disabled, the <input> takes no pointer: the pointer handlers (a Tooltip's) go to the wrapper
    const { inputProps: inputRest, wrapperHandlers } = splitPointerHandlers(remainingProps, !!themeProps.disabled);

    const inputProps = {
      type: "radio" as const,
      checked: resolvedChecked,
      defaultChecked: resolvedDefaultChecked,
      name: name ?? group?.name,
      value, onBlur, onFocus, required: required ?? group?.required,
      // read-only reports no change, to the Radio or its group: React builds onChange from the
      // click, which carries `checked` before handleClick cancels it, so a controlled group would store it
      onChange: !resolvedReadOnly && (onChange || groupOnChange) ? handleChange : undefined,
      onClick: handleClick,
      id, tabIndex, 'aria-label': ariaLabel,
      ...inputRest,
      ...themeProps,
      // validity belongs on the input only, never duplicated onto the wrapper
      invalid: resolvedInvalid,
    };

    // srOnly hides the whole control (the wrapper); the input stays in the tab order
    const wrapperProps = { ...themeProps, srOnly };

    return (
      <ThemedComponent theme={wrapperTheme} className={className} {...wrapperHandlers} {...wrapperProps}>
        <ThemedComponent theme={radioInputTheme} ref={ref} {...inputProps} />
        {/* decorative dot — the real state lives on the <input>; hide it from AT */}
        <ThemedComponent theme={dotTheme} aria-hidden="true">
          {dotTheme.themes.dotElement()}
        </ThemedComponent>
      </ThemedComponent>
    );
  }
);

Radio.displayName = 'Radio';
