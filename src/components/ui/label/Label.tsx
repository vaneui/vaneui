import { createContext, forwardRef, useContext, useMemo } from 'react';
import type { LabelProps } from "./LabelProps";
import { ThemedComponent } from "../../themedComponent";
import { useTheme } from "../../themeContext";
import { warnSemanticTagOverride } from "../../utils/warnSemanticTag";
import { LabelSizeChosenContext, LabelSizeContext, resolvePassedSize, usePassedLabelSize, withLabelSizeDefault } from "./LabelSizeContext";
import { defaultLabelTheme } from "./defaultLabelTheme";
import { LABEL_TEXT_CLASS, wrapTextRuns } from "../../utils/textRuns";

// Set inside a Label: a Label is a size source for its controls, so a (nested) Label inside
// another one keeps its own default instead of taking the outer Label's size
const InsideLabelContext = createContext(false);

export const Label = forwardRef<HTMLLabelElement, LabelProps>(
  function Label(props, ref) {
    const theme = useTheme();
    const labelThemeBase = theme?.label ?? defaultLabelTheme;
    // inside a Field (or a RadioGroup option in one) the Field's size becomes the Label's size
    // default, so an option written as <Label row><Radio/> ...</Label> follows the Field; an
    // explicit size prop still wins
    const enclosing = usePassedLabelSize();
    const insideLabel = useContext(InsideLabelContext);
    const fieldSize = insideLabel ? null : enclosing.size;
    const labelTheme = useMemo(
      () => withLabelSizeDefault(labelThemeBase, fieldSize, enclosing.chosen),
      [labelThemeBase, fieldSize, enclosing.chosen]
    );
    warnSemanticTagOverride('Label', props.tag, ['label']);

    // propagate resolved size to nested Input/Checkbox via LabelSizeContext —
    // a scalar value, so no theme fork and no memo needed (context compares
    // the string by value). Whether it was chosen goes with it: the Label's built-in sm gives
    // way to a size a ThemeProvider set for the control.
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
