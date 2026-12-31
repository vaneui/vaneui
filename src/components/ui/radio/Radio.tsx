import { forwardRef, useCallback, useMemo, useRef, type ChangeEvent, type MouseEvent } from 'react';
import type { RadioProps } from './RadioProps';
import { useTheme } from "../../themeContext";
import { useThemedFieldControlProps } from "../field/FieldContext";
import { ThemedComponent } from "../../themedComponent";
import { useMergedRef } from "../../utils/mergedRef";
import { splitToggleBox } from "../../utils/placing";
import { useDisabledInputClickGuard } from "../../utils/disabledLink";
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
    const inputRef = useRef<HTMLInputElement>(null);
    const mergedInputRef = useMergedRef(ref, inputRef);
    // off, by its prop, its group or a <fieldset disabled>, a click a script dispatches selects nothing
    useDisabledInputClickGuard(inputRef);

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
    const { boxProps, boxClasses, inputProps: ownInputProps } = splitToggleBox(remainingProps, radioInputTheme);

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

    const inputProps = {
      type: "radio" as const,
      checked: resolvedChecked,
      defaultChecked: resolvedDefaultChecked,
      name: name ?? group?.name,
      value, onBlur, onFocus, required: required ?? group?.required,
      // React takes onChange from the click before it is cancelled, so a read-only radio gets none
      onChange: !resolvedReadOnly && (onChange || groupOnChange) ? handleChange : undefined,
      onClick: handleClick,
      id, tabIndex, 'aria-label': ariaLabel,
      ...ownInputProps,
      ...themeProps,
      // validity belongs on the input only, never duplicated onto the wrapper
      invalid: resolvedInvalid,
    };

    // srOnly hides the whole control (the wrapper); the input stays in the tab order
    const wrapperProps = { ...themeProps, srOnly, ...boxProps };
    const wrapperClass = [...boxClasses, className].filter(Boolean).join(' ') || undefined;

    return (
      <ThemedComponent theme={wrapperTheme} className={wrapperClass} {...wrapperProps}>
        <ThemedComponent theme={radioInputTheme} ref={mergedInputRef} {...inputProps} />
        {/* decorative dot — the real state lives on the <input>; hide it from AT */}
        <ThemedComponent theme={dotTheme} aria-hidden="true">
          {dotTheme.themes.dotElement()}
        </ThemedComponent>
      </ThemedComponent>
    );
  }
);

Radio.displayName = 'Radio';
