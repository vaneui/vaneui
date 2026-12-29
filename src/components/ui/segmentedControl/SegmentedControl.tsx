import { forwardRef, useContext, useId, useMemo } from 'react';
import type { SegmentedControlProps } from "./SegmentedControlProps";
import { ThemedComponent } from "../../themedComponent";
import { useTheme } from "../../themeContext";
import { pickFirstTruthyKeyByCategory } from "../../utils/componentUtils";
import { FieldControlContext, useFieldGroupProps } from "../field/FieldContext";
import { usePassedLabelSize, withLabelSizeDefault } from "../label/LabelSizeContext";
import { SegmentedControlContext } from "./SegmentedControlContext";
import { defaultSegmentedControlTheme } from "./defaultSegmentedControlTheme";
import { segmentedControlDefaults } from "./segmentedControlDefaults";

// a segment takes what is set on the control or changed in its theme, so an item default still applies
const ITEM_CATEGORIES = ['size', 'appearance', 'variant', 'shape'] as const;

export const SegmentedControl = forwardRef<HTMLDivElement, SegmentedControlProps>(
  function SegmentedControl(rawProps, ref) {
    // inside a Field the label and the help text name and describe the group
    const props = useFieldGroupProps(rawProps);
    const field = useContext(FieldControlContext);
    const theme = useTheme();
    const mainThemeBase = theme?.segmentedControl?.main ?? defaultSegmentedControlTheme;
    // a Field's or Label's size is the default of the control and its segments; an explicit size prop wins
    const labelSize = usePassedLabelSize();
    const mainTheme = useMemo(
      () => withLabelSizeDefault(mainThemeBase, labelSize.size, labelSize.chosen),
      [mainThemeBase, labelSize.size, labelSize.chosen]
    );
    const { name, value, defaultValue, onChange, disabled: ownDisabled, readOnly: ownReadOnly, required: ownRequired, invalid: ownInvalid, ...rest } = props;
    const disabled = ownDisabled ?? field?.disabled;
    const required = ownRequired ?? field?.required;
    // readOnly keeps the selection, invalid marks the group; the control's own props win over the Field's
    const readOnly = (ownReadOnly ?? field?.readOnly) || undefined;
    const invalid = (ownInvalid ?? field?.invalid) || undefined;
    // radios are only mutually exclusive when they share a name
    const generatedName = useId();

    const raw = rest as unknown as Record<string, unknown>;
    const themeDefaults = mainTheme.defaults as unknown as Record<string, unknown>;
    const libraryDefaults = segmentedControlDefaults as unknown as Record<string, unknown>;
    const itemKeyList: string[] = [];
    for (const category of ITEM_CATEGORIES) {
      const key = pickFirstTruthyKeyByCategory(raw, themeDefaults, category);
      const explicit = pickFirstTruthyKeyByCategory(raw, {}, category);
      if (key && (explicit || key !== pickFirstTruthyKeyByCategory({}, libraryDefaults, category))) {
        itemKeyList.push(`${category}:${key}`);
      }
    }
    const itemKeySignature = itemKeyList.join(' ');

    const group = useMemo(() => ({
      name: name ?? generatedName,
      value,
      defaultValue,
      onChange,
      disabled,
      readOnly,
      required,
      itemKeys: Object.fromEntries(
        itemKeySignature ? itemKeySignature.split(' ').map(entry => entry.split(':')) : []
      ) as Record<string, string>,
    }), [name, generatedName, value, defaultValue, onChange, disabled, readOnly, required, itemKeySignature]);

    return (
      <SegmentedControlContext.Provider value={group}>
        <FieldControlContext.Provider value={null}>
          <ThemedComponent
            ref={ref}
            theme={mainTheme}
            role="radiogroup"
            aria-disabled={disabled || undefined}
            // a radiogroup may have these states in ARIA 1.2; how they look is in rules.css
            aria-readonly={readOnly}
            aria-required={required || undefined}
            aria-invalid={invalid}
            {...rest}
          />
        </FieldControlContext.Provider>
      </SegmentedControlContext.Provider>
    );
  }
);

SegmentedControl.displayName = 'SegmentedControl';
