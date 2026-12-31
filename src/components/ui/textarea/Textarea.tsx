import type React from 'react';
import { forwardRef, useMemo } from 'react';
import type { TextareaProps } from "./TextareaProps";
import { ThemedComponent } from "../../themedComponent";
import { useTheme } from "../../themeContext";
import { useThemedFieldControlProps } from "../field/FieldContext";
import { usePassedLabelSize, withLabelSizeDefault } from "../label/LabelSizeContext";
import { defaultTextareaTheme } from "./defaultTextareaTheme";
import { useDisabledControl } from "../../utils/disabledLink";
import { registerTriggerTag } from '../../utils/triggerAria';
import { withoutWordBreak } from '../../utils/withoutCategories';

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  function Textarea(rawProps, ref) {
    const controlProps = useThemedFieldControlProps(withoutWordBreak(rawProps));
    // an onClick, also one from a Menu or PopupTrigger, runs only while the field is on, a fieldset included
    const props = useDisabledControl({ ...controlProps }, !!controlProps.disabled);
    const theme = useTheme();
    const textareaThemeBase = theme?.textarea ?? defaultTextareaTheme;
    // a Label's size is this control's default; an explicit size prop wins
    const labelSize = usePassedLabelSize();
    const textareaTheme = useMemo(
      () => withLabelSizeDefault(textareaThemeBase, labelSize.size, labelSize.chosen),
      [textareaThemeBase, labelSize.size, labelSize.chosen]
    );

    // `field-sizing: content` ignores `rows`, so rules.css keeps the minimum height from this variable
    const textareaProps = props.rows !== undefined && Number(props.rows) > 0
      ? { ...props, style: { '--textarea-rows': String(props.rows), ...props.style } as React.CSSProperties }
      : props;

    return <ThemedComponent ref={ref} theme={textareaTheme} {...textareaProps} />
  }
);

Textarea.displayName = 'Textarea';
// a Menu or PopupTrigger around it gives it the ARIA of a field from the first render
registerTriggerTag(Textarea, 'textarea');
