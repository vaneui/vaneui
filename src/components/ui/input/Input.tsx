import { forwardRef, useMemo, useRef, type CSSProperties } from 'react';
import type { InputProps } from "./InputProps";
import { ThemedComponent } from "../../themedComponent";
import { useTheme } from "../../themeContext";
import { FieldControlContext, useThemedFieldControlProps } from "../field/FieldContext";
import { usePassedLabelSize, withLabelSizeDefault } from "../label/LabelSizeContext";
import { defaultInputTheme } from "./defaultInputTheme";
import { defaultInputErrorIconTheme } from "./defaultInputErrorIconTheme";
import { defaultInputWrapperTheme } from "./defaultInputWrapperTheme";
import { defaultInputSectionTheme } from "./defaultInputSectionTheme";
import { fillKeysOf, hasSection, sectionKeysOf, useSectionWidths, withSectionEstimates } from "./fieldSections";
import { pickFirstTruthyKeyByCategory } from "../../utils/componentUtils";
import { splitFieldBox } from "../../utils/placing";
import { useDisabledControl } from "../../utils/disabledLink";
import type { InputWrapperProps } from "./InputWrapperProps";
import { registerTriggerTag } from '../../utils/triggerAria';
import { withoutWordBreak } from '../../utils/withoutCategories';

// While valid and without a section the wrapper is no box, as it has nothing to place.
const BOXLESS_WRAPPER: Partial<InputWrapperProps> = { contents: true };

export const Input = forwardRef<HTMLInputElement, InputProps>(
  function Input(rawProps, ref) {
    const {
      startSection, endSection, // the old names of prefix and suffix
      prefix = startSection,
      suffix = endSection,
      ...controlProps
    } = useThemedFieldControlProps(withoutWordBreak(rawProps));
    // an onClick, also one from a Menu or PopupTrigger, runs only while the field is on, a fieldset included
    const props = useDisabledControl(controlProps, !!controlProps.disabled);
    const theme = useTheme();
    const inputThemeBase = theme?.input ?? defaultInputTheme;
    const errorIconTheme = theme?.inputErrorIcon ?? defaultInputErrorIconTheme;
    const wrapperTheme = theme?.inputWrapper ?? defaultInputWrapperTheme;
    const sectionTheme = theme?.inputSection ?? defaultInputSectionTheme;
    // a Label's size is this input's default; an explicit size prop wins
    const labelSize = usePassedLabelSize();
    const inputTheme = useMemo(
      () => withLabelSizeDefault(inputThemeBase, labelSize.size, labelSize.chosen),
      [inputThemeBase, labelSize.size, labelSize.chosen]
    );

    const hasStart = hasSection(prefix);
    const hasEnd = hasSection(suffix);
    const sectioned = hasStart || hasEnd;
    const wrapperRef = useRef<HTMLElement | null>(null);
    const startRef = useRef<HTMLElement | null>(null);
    const endRef = useRef<HTMLElement | null>(null);
    useSectionWidths(wrapperRef, startRef, endRef, hasStart, hasEnd);

    // The span is there in every state: adding it only while invalid would replace the <input> and drop the focus.
    const invalid = !!props.invalid;
    // the icon follows the size the input resolved
    const inputSize = pickFirstTruthyKeyByCategory(
      props as unknown as Record<string, unknown>,
      inputTheme.defaults as unknown as Record<string, unknown>,
      'size'
    );
    const iconSize = inputSize ? { [inputSize]: true } : undefined;
    const sectionKeys = sectionKeysOf(
      props as unknown as Record<string, unknown>,
      inputTheme.defaults as unknown as Record<string, unknown>
    );
    const fillKeys = fillKeysOf(
      props as unknown as Record<string, unknown>,
      inputTheme.defaults as unknown as Record<string, unknown>
    );

    // an autosize field takes its wrapper with it, so that a wrapper that is a box fits the field
    const autosize = pickFirstTruthyKeyByCategory(
      props as unknown as Record<string, unknown>,
      inputTheme.defaults as unknown as Record<string, unknown>,
      'autosize'
    ) === 'autosize';

    // a wrapper that is a box takes the props that size and place the control, or the icon would part from it
    const boxed = sectioned || invalid;
    const { wrapperProps, fieldProps } = boxed
      ? splitFieldBox(props)
      : { wrapperProps: BOXLESS_WRAPPER, fieldProps: props };
    // until the sections are measured (server markup), a text section reserves its estimated width
    const wrapperStyle = sectioned
      ? withSectionEstimates((wrapperProps as { style?: CSSProperties }).style, prefix, suffix)
      : undefined;

    return (
      <ThemedComponent
        ref={wrapperRef}
        theme={wrapperTheme}
        {...wrapperProps}
        {...(sectioned ? { style: wrapperStyle } : {})}
        {...(autosize ? { autosize: true } : {})}
        data-start-section={hasStart ? '' : undefined}
        data-end-section={hasEnd ? '' : undefined}
      >
        {hasStart ? (
          <ThemedComponent ref={startRef} theme={sectionTheme} data-side="start" {...sectionKeys} {...fillKeys}>
            {/* a control in it is not the Field's: it takes neither its id nor its error */}
            <FieldControlContext.Provider value={null}>{prefix}</FieldControlContext.Provider>
          </ThemedComponent>
        ) : null}
        <ThemedComponent ref={ref} theme={inputTheme} {...fieldProps} />
        {invalid ? (
          <ThemedComponent theme={errorIconTheme} aria-hidden="true" {...iconSize} {...fillKeys}>
            {errorIconTheme.themes.errorIconElement()}
          </ThemedComponent>
        ) : null}
        {hasEnd ? (
          <ThemedComponent ref={endRef} theme={sectionTheme} data-side="end" {...sectionKeys} {...fillKeys}>
            <FieldControlContext.Provider value={null}>{suffix}</FieldControlContext.Provider>
          </ThemedComponent>
        ) : null}
      </ThemedComponent>
    );
  }
);

Input.displayName = 'Input';
// a Menu or PopupTrigger around it gives it the ARIA of a field from the first render
registerTriggerTag(Input, 'input');
