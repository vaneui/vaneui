import { forwardRef, useMemo, useRef, type CSSProperties } from 'react';
import type { InputProps } from "./InputProps";
import { ThemedComponent } from "../../themedComponent";
import { useTheme } from "../../themeContext";
import { useThemedFieldControlProps } from "../field/FieldContext";
import { usePassedLabelSize, withLabelSizeDefault } from "../label/LabelSizeContext";
import { defaultInputTheme } from "./defaultInputTheme";
import { defaultInputErrorIconTheme } from "./defaultInputErrorIconTheme";
import { defaultInputWrapperTheme } from "./defaultInputWrapperTheme";
import { defaultInputSectionTheme } from "./defaultInputSectionTheme";
import { hasSection, sectionKeysOf, splitWrapperProps, useSectionWidths, withSectionEstimates } from "./fieldSections";
import { pickFirstTruthyKeyByCategory } from "../../utils/componentUtils";
import { useDisabledControl } from "../../utils/disabledLink";
import type { InputWrapperProps } from "./InputWrapperProps";
import { registerTriggerTag } from '../../utils/triggerAria';

// The wrapper's state while the input is valid and has no section — a state key, not a visual
// default: its themed box (inputWrapperDefaults) only exists to position the overlays.
const BOXLESS_WRAPPER: Partial<InputWrapperProps> = { contents: true };

export const Input = forwardRef<HTMLInputElement, InputProps>(
  function Input(rawProps, ref) {
    const {
      startSection, endSection, // the old names of prefix and suffix
      prefix = startSection,
      suffix = endSection,
      ...controlProps
    } = useThemedFieldControlProps(rawProps);
    // the onClick (its own, or the one a Menu or PopupTrigger around it adds) stays on the field and
    // runs only while the field is on: a <fieldset disabled> holds back a click a script dispatches too
    const props = useDisabledControl(controlProps, !!controlProps.disabled);
    const theme = useTheme();
    const inputThemeBase = theme?.input ?? defaultInputTheme;
    const errorIconTheme = theme?.inputErrorIcon ?? defaultInputErrorIconTheme;
    const wrapperTheme = theme?.inputWrapper ?? defaultInputWrapperTheme;
    const sectionTheme = theme?.inputSection ?? defaultInputSectionTheme;
    // inside a Label, the Label's resolved size becomes this input's size
    // default; explicit size props on the Input still win at extraction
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

    // The error cue is a real themed element, not a CSS background-image, so the
    // <input> (a void element that can't hold children) sits in a span and the icon
    // overlays its trailing edge — see defaultInputErrorIconTheme.
    //
    // The span is rendered in EVERY state so the <input> keeps its place in the tree:
    // wrapping it only while invalid made React replace the node whenever `invalid`
    // flipped, which dropped focus and the typed text during live validation. The
    // section slots render null when empty, so the <input> stays the second child
    // whichever sections come and go. While valid with no section there is nothing
    // to position, so the span resolves to the display category's `contents` key
    // instead of its themed box: it generates no box and the <input> lays out as a
    // direct child of the span's parent, with every prop (className, style, width,
    // hide, ref) on the <input>. With a section or while invalid, the span is the box the
    // sections and the icon sit in, so it takes the props that size and place the control,
    // like Select's wrapper.
    const invalid = !!props.invalid;
    // the icon takes the size the input resolved (its prop, a Label's or Field's size, a
    // ThemeProvider default), so its --fs/--px scale tracks the field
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

    // an autosize field (own prop, Label size aside, or a theme default) takes its wrapper with it,
    // so a wrapper that is a box (a section, the error icon) fits the field instead of the line
    const autosize = pickFirstTruthyKeyByCategory(
      props as unknown as Record<string, unknown>,
      inputTheme.defaults as unknown as Record<string, unknown>,
      'autosize'
    ) === 'autosize';

    // a wrapper that is a box (a section, or the error icon of an invalid field) takes the props
    // that size and place the control: on the field, a width or a className width narrowed the
    // field inside the full-width wrapper, the icon stayed at the wrapper's far end and the
    // field's neighbours moved when the error appeared
    const boxed = sectioned || invalid;
    const { wrapperProps, fieldProps } = boxed
      ? splitWrapperProps(props as unknown as Record<string, unknown>)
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
          <ThemedComponent ref={startRef} theme={sectionTheme} data-side="start" {...sectionKeys}>
            {prefix}
          </ThemedComponent>
        ) : null}
        <ThemedComponent ref={ref} theme={inputTheme} {...fieldProps} />
        {invalid ? (
          <ThemedComponent theme={errorIconTheme} aria-hidden="true" {...iconSize}>
            {errorIconTheme.themes.errorIconElement()}
          </ThemedComponent>
        ) : null}
        {hasEnd ? (
          <ThemedComponent ref={endRef} theme={sectionTheme} data-side="end" {...sectionKeys}>
            {suffix}
          </ThemedComponent>
        ) : null}
      </ThemedComponent>
    );
  }
);

Input.displayName = 'Input';
// a Menu or PopupTrigger around it gives it the ARIA of a field from the first render
registerTriggerTag(Input, 'input');
