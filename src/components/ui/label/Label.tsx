import { createContext, forwardRef, useContext, useMemo } from 'react';
import type { LabelProps } from "./LabelProps";
import { ThemedComponent } from "../../themedComponent";
import { useTheme } from "../../themeContext";
import { warnSemanticTagOverride } from "../../utils/warnSemanticTag";
import { LabelSizeChosenContext, LabelSizeContext, resolvePassedSize, usePassedLabelSize, withLabelSizeDefault } from "./LabelSizeContext";
import { defaultLabelTheme } from "./defaultLabelTheme";
import { LABEL_TEXT_CLASS, wrapTextRuns } from "../../utils/textRuns";

// A Label inside another one keeps its own size default, since a Label hands its size down.
const InsideLabelContext = createContext(false);

export const Label = forwardRef<HTMLLabelElement, LabelProps>(
  function Label(props, ref) {
    const theme = useTheme();
    const labelThemeBase = theme?.label ?? defaultLabelTheme;
    // a Label in a Field, also an option of a RadioGroup there, takes the Field's size; an explicit size wins
    const enclosing = usePassedLabelSize();
    const insideLabel = useContext(InsideLabelContext);
    const fieldSize = insideLabel ? null : enclosing.size;
    const labelTheme = useMemo(
      () => withLabelSizeDefault(labelThemeBase, fieldSize, enclosing.chosen),
      [labelThemeBase, fieldSize, enclosing.chosen]
    );
    warnSemanticTagOverride('Label', props, ['label']);

    // a string in a context, so no theme is copied; the built-in sm gives way to a provider default
    const passed = resolvePassedSize(props, labelThemeBase, labelTheme, { size: fieldSize, chosen: enclosing.chosen });
    const resolvedSize = passed.size ?? 'md';

    return (
      <ThemedComponent theme={labelTheme} ref={ref} {...props}>
        <LabelSizeContext.Provider value={resolvedSize}>
          <LabelSizeChosenContext.Provider value={passed.chosen}>
            <InsideLabelContext.Provider value={true}>
              {wrapTextRuns(props.children, LABEL_TEXT_CLASS, { joinInline: true })}
            </InsideLabelContext.Provider>
          </LabelSizeChosenContext.Provider>
        </LabelSizeContext.Provider>
      </ThemedComponent>
    );
  }
);

Label.displayName = 'Label';
