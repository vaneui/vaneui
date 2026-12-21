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

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  function Textarea(rawProps, ref) {
    const controlProps = useThemedFieldControlProps(rawProps);
    // the onClick (its own, or the one a Menu or PopupTrigger around it adds) runs only while the
    // field is on: a <fieldset disabled> holds back a click a script dispatches too
    const props = useDisabledControl({ ...controlProps }, !!controlProps.disabled);
    const theme = useTheme();
    const textareaThemeBase = theme?.textarea ?? defaultTextareaTheme;
    // inside a Label, the Label's resolved size becomes this control's size
    // default; an explicit size prop still wins at extraction
    const labelSize = usePassedLabelSize();
    const textareaTheme = useMemo(
      () => withLabelSizeDefault(textareaThemeBase, labelSize.size, labelSize.chosen),
      [textareaThemeBase, labelSize.size, labelSize.chosen]
    );

    // `field-sizing: content` ignores `rows`, so the stylesheet keeps the box at least that many
    // lines tall from this variable when `autosize` is on (rules.css)
    const textareaProps = props.rows !== undefined && Number(props.rows) > 0
      ? { ...props, style: { '--textarea-rows': String(props.rows), ...props.style } as React.CSSProperties }
      : props;

    return <ThemedComponent ref={ref} theme={textareaTheme} {...textareaProps} />
  }
);

Textarea.displayName = 'Textarea';
// a Menu or PopupTrigger around it gives it the ARIA of a field from the first render
registerTriggerTag(Textarea, 'textarea');
