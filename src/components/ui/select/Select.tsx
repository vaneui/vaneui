import { forwardRef, useCallback, useMemo, useRef, type CSSProperties, type KeyboardEvent, type MouseEvent } from 'react';
import type { SelectProps } from "./SelectProps";
import type { SelectChevronProps } from "./SelectChevronProps";
import { ThemedComponent } from "../../themedComponent";
import { useTheme } from "../../themeContext";
import { FieldControlContext, useThemedFieldControlProps } from "../field/FieldContext";
import { usePassedLabelSize, withLabelSizeDefault } from "../label/LabelSizeContext";
import { pickFirstTruthyKeyByCategory } from "../../utils/componentUtils";
import { splitFieldBox } from "../../utils/placing";
import { defaultSelectTheme } from "./defaultSelectTheme";
import { defaultSelectChevronTheme } from "./defaultSelectChevronTheme";
import { defaultSelectWrapperTheme } from "./defaultSelectWrapperTheme";
import { defaultInputSectionTheme } from "../input/defaultInputSectionTheme";
import { fillKeysOf, hasSection, sectionKeysOf, useSectionWidths, withSectionEstimates } from "../input/fieldSections";
import { useDisabledControl } from "../../utils/disabledLink";
import { registerTriggerTag } from '../../utils/triggerAria';
import { withoutWordBreak } from '../../utils/withoutCategories';

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  function Select(rawProps, ref) {
    const controlProps = useThemedFieldControlProps(withoutWordBreak(rawProps));
    // an onClick, also one from a Menu or PopupTrigger, runs only while the field is on, a fieldset included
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
    const fillKeys = fillKeysOf(
      props as unknown as Record<string, unknown>,
      selectTheme.defaults as unknown as Record<string, unknown>
    );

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

    // What sizes and places the control goes on the wrapper, or the chevron would part from the field.
    const { wrapperProps, fieldProps: ownFieldProps } = splitFieldBox(props);
    const {
      onMouseDown, onKeyDown,
      placeholder, children,
      startSection, // the old name of prefix
      prefix = startSection,
      ...rest
    } = ownFieldProps;

    // the end edge belongs to the chevron, so a Select takes a prefix only
    const hasStart = hasSection(prefix);
    const wrapperRef = useRef<HTMLElement | null>(null);
    const startRef = useRef<HTMLElement | null>(null);
    const endRef = useRef<HTMLElement | null>(null);
    useSectionWidths(wrapperRef, startRef, endRef, hasStart, false);

    // <select> has no placeholder, so it is a first empty option, disabled and hidden from the list.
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

    const fieldProps = { ...placeholderDefault, ...rest, onMouseDown: handleMouseDown, onKeyDown: handleKeyDown };

    // the chevron always shows, so the field is always wrapped and the icon overlays its end edge
    return (
      <ThemedComponent
        ref={wrapperRef}
        theme={wrapperTheme}
        {...wrapperProps}
        {...(hasStart ? { style: withSectionEstimates(wrapperProps.style as CSSProperties | undefined, prefix, undefined) } : {})}
        {...(autosize ? { autosize: true } : {})}
        data-start-section={hasStart ? '' : undefined}
      >
        {hasStart ? (
          <ThemedComponent ref={startRef} theme={sectionTheme} data-side="start" {...sectionKeys} {...fillKeys}>
            {/* a control in it is not the Field's: it takes neither its id nor its error */}
            <FieldControlContext.Provider value={null}>{prefix}</FieldControlContext.Provider>
          </ThemedComponent>
        ) : null}
        <ThemedComponent ref={ref} theme={selectTheme} {...fieldProps} data-shape={fieldShape}>
          {showPlaceholder && <option value="" disabled hidden>{placeholder}</option>}
          {children}
        </ThemedComponent>
        <ThemedComponent theme={chevronTheme} aria-hidden="true" {...chevronSize} {...fillKeys}>
          {chevronTheme.themes.chevronElement()}
        </ThemedComponent>
      </ThemedComponent>
    );
  }
);

Select.displayName = 'Select';
// a Menu or PopupTrigger around it gives it the ARIA of a field from the first render
registerTriggerTag(Select, 'select');
