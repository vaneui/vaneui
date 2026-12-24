import { forwardRef, useCallback, useMemo, useRef, type KeyboardEvent, type MouseEvent } from 'react';
import type { SelectProps } from "./SelectProps";
import type { SelectChevronProps } from "./SelectChevronProps";
import { ThemedComponent } from "../../themedComponent";
import { useTheme } from "../../themeContext";
import { useThemedFieldControlProps } from "../field/FieldContext";
import { usePassedLabelSize, withLabelSizeDefault } from "../label/LabelSizeContext";
import { pickFirstTruthyKeyByCategory } from "../../utils/componentUtils";
import { defaultSelectTheme } from "./defaultSelectTheme";
import { defaultSelectChevronTheme } from "./defaultSelectChevronTheme";
import { defaultSelectWrapperTheme } from "./defaultSelectWrapperTheme";
import { defaultInputSectionTheme } from "../input/defaultInputSectionTheme";
import { hasSection, sectionKeysOf, splitStyle, useSectionWidths, withSectionEstimates } from "../input/fieldSections";
import { useDisabledControl } from "../../utils/disabledLink";
import { registerTriggerTag } from '../../utils/triggerAria';

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  function Select(rawProps, ref) {
    const controlProps = useThemedFieldControlProps(rawProps);
    // the onClick (its own, or the one a Menu or PopupTrigger around it adds) stays on the field and
    // runs only while the field is on: a <fieldset disabled> holds back a click a script dispatches too
    const props = useDisabledControl({ ...controlProps }, !!controlProps.disabled);
    const theme = useTheme();
    const selectThemeBase = theme?.select ?? defaultSelectTheme;
    const chevronTheme = theme?.selectChevron ?? defaultSelectChevronTheme;
    const wrapperTheme = theme?.selectWrapper ?? defaultSelectWrapperTheme;
    const sectionTheme = theme?.inputSection ?? defaultInputSectionTheme;
    // inside a Label, the Label's size becomes this control's size default; an explicit prop wins
    const labelSize = usePassedLabelSize();
    const selectTheme = useMemo(
      () => withLabelSizeDefault(selectThemeBase, labelSize.size, labelSize.chosen),
      [selectThemeBase, labelSize.size, labelSize.chosen]
    );
    // chevron tracks the field's RESOLVED size (explicit prop > Label size > theme defaults)
    const fieldSize = pickFirstTruthyKeyByCategory(
      props as unknown as Record<string, unknown>,
      selectTheme.defaults as unknown as Record<string, unknown>,
      'size'
    );
    const chevronSize = (fieldSize ? { [fieldSize]: true } : {}) as Partial<SelectChevronProps>;
    // a start section takes the field's size, font family and weight
    const sectionKeys = sectionKeysOf(
      props as unknown as Record<string, unknown>,
      selectTheme.defaults as unknown as Record<string, unknown>
    );

    // The dropdown is a pseudo-element, so it cannot take the shape prop's class; publish the
    // resolved shape as an attribute the picker rules can read.
    // an autosize field takes its wrapper with it, so the chevron stays at the end of the field
    const autosize = pickFirstTruthyKeyByCategory(
      props as unknown as Record<string, unknown>,
      selectTheme.defaults as unknown as Record<string, unknown>,
      'autosize'
    ) === 'autosize';

    const fieldShape = pickFirstTruthyKeyByCategory(
      props as unknown as Record<string, unknown>,
      selectTheme.defaults as unknown as Record<string, unknown>,
      'shape'
    );

    // Width, flex grow and shrink, self-alignment, visibility and className size and place the whole control, so they belong on the
    // wrapper: left on the field they would narrow it while the wrapper stayed full width, and
    // the absolutely-positioned chevron would detach from the field's edge. The same goes for
    // the sizing part of `style` (see splitStyle).
    const {
      className, style,
      wFull, wFit, wAuto, wScreen,
      mobileWFull, tabletWFull, laptopWFull, desktopWFull,
      mobileHide, tabletHide, laptopHide, desktopHide,
      mobileShow, tabletShow, laptopShow, desktopShow,
      flex1, flexAuto, flexNone,
      noShrink,
      alignSelfAuto, alignSelfStart, alignSelfEnd, alignSelfCenter, alignSelfStretch, alignSelfBaseline,
      disabled,
      onMouseDown, onKeyDown,
      placeholder, children,
      startSection, // the old name of prefix
      prefix = startSection,
      ...rest
    } = props;

    // the end edge belongs to the chevron, so a Select takes a prefix only
    const hasStart = hasSection(prefix);
    const wrapperRef = useRef<HTMLElement | null>(null);
    const startRef = useRef<HTMLElement | null>(null);
    const endRef = useRef<HTMLElement | null>(null);
    useSectionWidths(wrapperRef, startRef, endRef, hasStart, false);

    // <select> has no placeholder attribute: the prompt is a first empty option, disabled so it can't be
    // picked again and hidden from the list. An uncontrolled select starts on it instead of the first real option.
    const showPlaceholder = placeholder !== undefined && !rest.multiple;
    const placeholderDefault = showPlaceholder && rest.value === undefined && rest.defaultValue === undefined
      ? { defaultValue: '' }
      : undefined;

    // <select> has no native readOnly, so block opening and keyboard changes (Tab still moves focus)
    const readOnly = (rest as { readOnly?: boolean }).readOnly;
    const handleMouseDown = useCallback((event: MouseEvent<HTMLSelectElement>) => {
      if (readOnly) event.preventDefault();
      onMouseDown?.(event);
    }, [readOnly, onMouseDown]);
    const handleKeyDown = useCallback((event: KeyboardEvent<HTMLSelectElement>) => {
      if (readOnly && event.key !== 'Tab') event.preventDefault();
      onKeyDown?.(event);
    }, [readOnly, onKeyDown]);

    const { wrapperStyle, fieldStyle } = splitStyle(style);

    // disabled stays on the field too, so the native attribute is still emitted
    const fieldProps = { ...placeholderDefault, ...rest, style: fieldStyle, disabled, onMouseDown: handleMouseDown, onKeyDown: handleKeyDown };

    const wrapperProps = {
      className, style: hasStart ? withSectionEstimates(wrapperStyle, prefix, undefined) : wrapperStyle,
      wFull, wFit, wAuto, wScreen,
      mobileWFull, tabletWFull, laptopWFull, desktopWFull,
      mobileHide, tabletHide, laptopHide, desktopHide,
      mobileShow, tabletShow, laptopShow, desktopShow,
      flex1, flexAuto, flexNone, // the wrapper is the flex item, so grow and shrink belong on it
      noShrink,
      alignSelfAuto, alignSelfStart, alignSelfEnd, alignSelfCenter, alignSelfStretch, alignSelfBaseline, // the wrapper is the item its parent aligns
      disabled, // dims the chevron with the field; the field also keeps the native attribute
      ...(autosize ? { autosize: true } : {}),
    };

    // the chevron always shows, so the field is always wrapped and the icon overlays its end edge
    return (
      <ThemedComponent ref={wrapperRef} theme={wrapperTheme} {...wrapperProps} data-start-section={hasStart ? '' : undefined}>
        {hasStart ? (
          <ThemedComponent ref={startRef} theme={sectionTheme} data-side="start" {...sectionKeys}>
            {prefix}
          </ThemedComponent>
        ) : null}
        <ThemedComponent ref={ref} theme={selectTheme} {...fieldProps} data-shape={fieldShape}>
          {showPlaceholder && <option value="" disabled hidden>{placeholder}</option>}
          {children}
        </ThemedComponent>
        <ThemedComponent theme={chevronTheme} aria-hidden="true" {...chevronSize}>
          {chevronTheme.themes.chevronElement()}
        </ThemedComponent>
      </ThemedComponent>
    );
  }
);

Select.displayName = 'Select';
// a Menu or PopupTrigger around it gives it the ARIA of a field from the first render
registerTriggerTag(Select, 'select');
