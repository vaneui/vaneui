import { createContext, forwardRef, useContext, useMemo } from 'react';
import type { LabelProps } from "./LabelProps";
import { ThemedComponent } from "../../themedComponent";
import { useTheme } from "../../themeContext";
import { pickFirstTruthyKeyByCategory } from "../../utils/componentUtils";
import { warnSemanticTagOverride } from "../../utils/warnSemanticTag";
import { LabelSizeContext, useLabelSizeContext, withLabelSizeDefault } from "./LabelSizeContext";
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
    const enclosingSize = useLabelSizeContext();
    const insideLabel = useContext(InsideLabelContext);
    const fieldSize = insideLabel ? null : enclosingSize;
    const labelTheme = useMemo(
      () => withLabelSizeDefault(labelThemeBase, fieldSize),
      [labelThemeBase, fieldSize]
    );
    warnSemanticTagOverride('Label', props.tag, ['label']);

    // propagate resolved size to nested Input/Checkbox via LabelSizeContext —
    // a scalar value, so no theme fork and no memo needed (context compares
    // the string by value)
    const resolvedSize = pickFirstTruthyKeyByCategory(
      props as Record<string, unknown>,
      labelTheme.defaults as Record<string, unknown>,
      'size'
    ) ?? 'md';

    return (
      <ThemedComponent theme={labelTheme} ref={ref} {...props}>
        <LabelSizeContext.Provider value={resolvedSize}>
          <InsideLabelContext.Provider value={true}>
            {wrapTextRuns(props.children, LABEL_TEXT_CLASS, { joinInline: true })}
          </InsideLabelContext.Provider>
        </LabelSizeContext.Provider>
      </ThemedComponent>
    );
  }
);

Label.displayName = 'Label';
