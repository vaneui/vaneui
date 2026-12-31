import { forwardRef, isValidElement, useId, useMemo, Children } from 'react';
import type { FieldProps } from "./FieldProps";
import { ThemedComponent } from "../../themedComponent";
import { useTheme } from "../../themeContext";
import { pickFirstTruthyKeyByCategory, collectTruthyKeysByCategory, MULTI_VALUE_CATEGORIES, resetConflictKey } from "../../utils/componentUtils";
import { keysOfCategories, withoutKeys, withoutWordBreak } from "../../utils/withoutCategories";
import { CanonicalKeys, ComponentKeys, readKey } from "../props";
import { LabelSizeChosenContext, LabelSizeContext } from "../label/LabelSizeContext";
import { SegmentedControl } from "../segmentedControl/SegmentedControl";
import { FieldControlContext } from "./FieldContext";
import { FIELD_CATEGORIES } from "./FieldCategories";
import { resolveControl, FIELD_CONTROLS } from "./fieldControls";
import { defaultFieldTheme } from "./defaultFieldTheme";
import { defaultFieldLabelTheme } from "./defaultFieldLabelTheme";
import { defaultFieldControlRowTheme } from "./defaultFieldControlRowTheme";
import { defaultFieldDescriptionTheme } from "./defaultFieldDescriptionTheme";
import { defaultFieldErrorTheme } from "./defaultFieldErrorTheme";

// Surface props forward to a self-rendered control instead of painting the wrapper.
const SURFACE_CATEGORIES = ['appearance', 'variant', 'shape', 'border', 'ring', 'shadow', 'transparent'] as const;
const SURFACE_KEYS = new Set<string>(SURFACE_CATEGORIES.flatMap(c => ComponentKeys[c]));
const CONTROL_KEYS = new Set<string>(ComponentKeys.control);
const LAYOUT_KEYS = new Set<string>(
  FIELD_CATEGORIES.flatMap(c => ComponentKeys[c] as readonly string[])
    .filter(k => !SURFACE_KEYS.has(k) && !CONTROL_KEYS.has(k))
);
const CONTROL_COMPONENTS = new Set<unknown>(Object.values(FIELD_CONTROLS).map(d => d.Component));
// Children that are a group of radios: not labelable, so the label names them by reference
const GROUP_COMPONENTS = new Set<unknown>([FIELD_CONTROLS.radioGroup.Component, SegmentedControl]);
// A form control does not inherit text-align, so a text field gets it itself and the others on the wrapper.
const TEXT_ALIGN_KEYS = new Set<string>(ComponentKeys.textAlign);
const ALIGNED_CONTROLS = new Set<string>(['textInput', 'textarea', 'select']);

// As large as the label and the control's text: a larger Field is taller, not louder.
const HELP_SIZE: Record<string, string> = { xs: 'xs', sm: 'sm', md: 'sm', lg: 'sm', xl: 'md' };

// In children mode these reach the child control through context; they mean nothing on the wrapper div.
const CONTROL_STATE_KEYS = new Set(['disabled', 'required', 'readOnly', 'invalid']);
// Styles of the control, which the Field hands to the one it renders.
const CONTROL_STYLE_KEYS = keysOfCategories('cursor', 'whitespace', 'focusVisible');
// Props of a Col that do nothing on a Field or its control, except a RadioGroup, which is a Col.
const NO_EFFECT_KEYS = keysOfCategories(
  'aspect', 'divided', 'strongBorder', 'scrollShadow', 'scrollFade', 'glide', 'pointerEvents', 'minW', 'minH',
  'fontVariantNumeric'
);
// Control-only attributes that would be invalid on the wrapper div; in children mode they belong on the child.
const CONTROL_ONLY_KEYS = new Set([
  'placeholder', 'name', 'value', 'defaultValue', 'checked', 'defaultChecked', 'autoComplete',
  'min', 'max', 'step', 'pattern', 'minLength', 'maxLength', 'multiple', 'rows', 'cols', 'accept',
  'prefix', 'startSection', 'suffix', 'endSection', 'autosize', 'resizeY', 'resizeX', 'resize', 'resizeNone',
]);

// Props that only some controls take: prefix and suffix, autosize, the resize handle.
const TEXT_CONTROL = new Set<string>(['textInput']);
const SECTION_CONTROLS = new Set<string>(['textInput', 'select']);
const TEXTAREA_CONTROL = new Set<string>(['textarea']);
const AUTOSIZE_CONTROLS = new Set<string>(['textInput', 'textarea', 'select']);
const CONTROL_SPECIFIC_KEYS: Record<string, Set<string> | undefined> = {
  prefix: SECTION_CONTROLS,
  startSection: SECTION_CONTROLS,
  suffix: TEXT_CONTROL,
  endSection: TEXT_CONTROL,
  autosize: AUTOSIZE_CONTROLS,
  resizeY: TEXTAREA_CONTROL,
  resizeX: TEXTAREA_CONTROL,
  resize: TEXTAREA_CONTROL,
  resizeNone: TEXTAREA_CONTROL,
};

type FieldElement = HTMLDivElement | HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

// Children mode: the wrapper keeps its own props, control state goes to context, control-only attributes are dropped.
function splitChildrenModeProps(rest: Record<string, unknown>): {
  wrapperProps: Record<string, unknown>; controlState: Record<string, unknown>; dropped: string[];
} {
  const wrapperProps: Record<string, unknown> = {};
  const controlState: Record<string, unknown> = {};
  const dropped: string[] = [];
  for (const [key, value] of Object.entries(rest)) {
    if (CONTROL_STATE_KEYS.has(key)) controlState[key] = value;
    else if (CONTROL_ONLY_KEYS.has(key) || CONTROL_STYLE_KEYS.has(key)) dropped.push(key);
    else wrapperProps[key] = value;
  }
  return { wrapperProps, controlState, dropped };
}

// Partitions incoming props into the self-rendered control's props and the wrapper's props.
function splitFieldProps(
  rest: Record<string, unknown>,
  control: ReturnType<typeof resolveControl>
): { controlProps: Record<string, unknown>; wrapperProps: Record<string, unknown> } {
  if (!control) return { controlProps: {}, wrapperProps: rest };

  const controlProps: Record<string, unknown> = {};
  const wrapperProps: Record<string, unknown> = {};
  const alignsText = ALIGNED_CONTROLS.has(control.key);
  for (const [key, value] of Object.entries(rest)) {
    if (SURFACE_KEYS.has(key) || CONTROL_KEYS.has(key)) continue;
    if (alignsText && TEXT_ALIGN_KEYS.has(key)) { controlProps[key] = value; continue; }
    if (LAYOUT_KEYS.has(key) || key === 'className' || key === 'as' || key === 'tag') { wrapperProps[key] = value; continue; }
    // a slot or option the rendered control does not have is dropped, not leaked onto its element
    const owner = CONTROL_SPECIFIC_KEYS[key];
    if (owner && !owner.has(control.key)) continue;
    controlProps[key] = value;
  }
  if (control.inputType) { controlProps.type = control.inputType; }

  // empty defaults: the wrapper's own sharp/noBorder/noInsetRing must not reach the control
  for (const category of SURFACE_CATEGORIES) {
    if (category === 'border') {
      for (const key of collectTruthyKeysByCategory(rest, {}, 'border')) {
        controlProps[key] = true;
      }
      continue;
    }
    const key = pickFirstTruthyKeyByCategory(rest, {}, category);
    if (key) { controlProps[key] = true; }
  }

  return { controlProps, wrapperProps };
}

export const Field = forwardRef<FieldElement, FieldProps>(
  function Field({ label, description, error, children, type, ...given }, ref) {
    const theme = useTheme();
    const fieldTheme = theme?.field.main ?? defaultFieldTheme;
    const labelTheme = theme?.field.label ?? defaultFieldLabelTheme;
    const controlRowTheme = theme?.field.controlRow ?? defaultFieldControlRowTheme;
    const descriptionTheme = theme?.field.description ?? defaultFieldDescriptionTheme;
    const errorTheme = theme?.field.error ?? defaultFieldErrorTheme;

    const control = resolveControl(
      { ...given, type } as Record<string, unknown>,
      fieldTheme.defaults as Record<string, unknown>
    );
    const rest = withoutWordBreak(control?.key === 'radioGroup' ? given : withoutKeys(given, NO_EFFECT_KEYS));

    if (process.env.NODE_ENV !== 'production' && control) {
      const booleanKey = pickFirstTruthyKeyByCategory(rest as Record<string, unknown>, {}, 'control');
      if (type && booleanKey && booleanKey !== control.key) {
        console.warn(`VaneUI: Field has both type="${type}" and ${booleanKey} — type="${type}" wins.`);
      }
      // the split loop hides these categories from the engine's own conflict check, so Field re-runs it
      for (const category of ['control', ...SURFACE_CATEGORIES] as const) {
        const truthyKeys = CanonicalKeys[category].filter(k => readKey(rest as Record<string, unknown>, k) === true);
        if (MULTI_VALUE_CATEGORIES.has(category)) {
          const reset = resetConflictKey(truthyKeys);
          if (reset) {
            console.warn(
              `VaneUI: conflicting ${category} props on <Field>: ${truthyKeys.join(', ')} — "${reset}" resets and wins over the side toggles. Pass either side toggles or a reset, not both.`
            );
          }
          continue;
        }
        if (truthyKeys.length > 1) {
          console.warn(
            `VaneUI: conflicting ${category} props on <Field>: ${truthyKeys.join(', ')} — "${truthyKeys[0]}" wins (canonical key order, not JSX order). Pass only one prop per category.`
          );
        }
      }
      const childrenArray = Children.toArray(children);
      const conflictChild = childrenArray.find(c => isValidElement(c) && CONTROL_COMPONENTS.has(c.type));
      if (conflictChild && isValidElement(conflictChild)) {
        const childType = conflictChild.type as { displayName?: string; name?: string };
        const childName = childType.displayName || childType.name || 'control';
        console.warn(`VaneUI: Field renders its own ${control.key}, so the <${childName}/> child is ignored.`);
      }
    }

    // useId embeds colons, which are not valid in a CSS selector fragment
    const uid = useId().replace(/:/g, '-');
    // in self-rendering mode children are the control's own content, not the control
    const childId = !control && isValidElement(children)
      ? (children.props as { id?: string }).id
      : undefined;
    // an explicit id in self-rendering mode must reach the control, or `for` dangles
    const explicitId = control ? (rest as { id?: string }).id : undefined;
    const controlId = childId ?? explicitId ?? `field-${uid}`;
    const labelId = `${controlId}-label`;
    const descriptionId = `${controlId}-description`;
    const errorId = `${controlId}-error`;

    const hasLabel = label !== undefined && label !== null && label !== false;
    // `error={errors.email ?? ''}` means no message: a valid field, no empty element, no aria-describedby
    const hasDescription = description !== undefined && description !== null && description !== false && description !== '';
    const hasError = error !== undefined && error !== null && error !== false && error !== '';
    // error={true} marks the field invalid without a message, so no empty error element is rendered
    const hasErrorMessage = hasError && error !== true;

    const childrenMode = control ? null : splitChildrenModeProps(rest as Record<string, unknown>);
    if (process.env.NODE_ENV !== 'production' && childrenMode && childrenMode.dropped.length > 0) {
      console.warn(`VaneUI: Field passes ${childrenMode.dropped.join(', ')} to no element in children mode — set them on the child control.`);
    }
    const { disabled, required, readOnly, invalid } = (childrenMode?.controlState ?? {}) as { disabled?: boolean; required?: boolean; readOnly?: boolean; invalid?: boolean };
    // a field is invalid when it has an error or is marked invalid (self-rendered controls take `invalid` as a prop)
    const fieldInvalid = hasError || invalid === true;

    const fieldControlValue = useMemo(() => ({
      id: controlId,
      labelId,
      describedBy: [hasDescription ? descriptionId : null, hasErrorMessage ? errorId : null]
        .filter(Boolean).join(' ') || undefined,
      invalid: fieldInvalid,
      disabled,
      required,
      readOnly,
    }), [controlId, labelId, descriptionId, errorId, hasDescription, hasErrorMessage, fieldInvalid, disabled, required, readOnly]);

    // the label is a sibling of the control, so its :disabled selector can't see it; a disabled field dims it directly
    const childDisabled = !control && isValidElement(children)
      ? (children.props as { disabled?: boolean }).disabled === true
      : false;
    const fieldDisabled = (rest as { disabled?: boolean }).disabled === true || childDisabled;

    // The Field's size is the control's default, handed down the way a Label does it.
    const resolvedSize = pickFirstTruthyKeyByCategory(
      rest as Record<string, unknown>,
      fieldTheme.defaults as Record<string, unknown>,
      'size'
    ) ?? 'sm';
    const helpSize = HELP_SIZE[resolvedSize];
    // chosen by a prop or a provider default; the built-in sm gives way to a provider default for the control
    const sizeChosen = pickFirstTruthyKeyByCategory(rest as Record<string, unknown>, {}, 'size') !== undefined
      || fieldTheme.hasCustomDefault('size');

    const { controlProps, wrapperProps } = childrenMode
      ? { controlProps: {}, wrapperProps: childrenMode.wrapperProps }
      : splitFieldProps(rest as Record<string, unknown>, control);

    const Control = control?.descriptor.Component;

    // an explicit direction means the author wants the plain layout, so the row is dropped
    const authorDirection = pickFirstTruthyKeyByCategory(rest as Record<string, unknown>, {}, 'flexDirection');
    const inline = control?.descriptor.layout === 'inline' && !authorDirection;

    // a radio group is named by aria-labelledby and never takes controlId
    const isRadioGroup = control
      ? control.key === 'radioGroup'
      : Children.toArray(children).some(c => isValidElement(c) && GROUP_COMPONENTS.has(c.type));
    const labelElement = hasLabel && (
      <ThemedComponent
        theme={labelTheme}
        {...{ [resolvedSize]: true, id: labelId, ...(isRadioGroup ? {} : { htmlFor: controlId }), ...(fieldDisabled ? { disabled: true } : {}) }}
      >{label}</ThemedComponent>
    );
    const controlElement = (
      <LabelSizeContext.Provider value={resolvedSize}>
        <LabelSizeChosenContext.Provider value={sizeChosen}>
          <FieldControlContext.Provider value={fieldControlValue}>
            {Control
              ? <Control ref={ref} {...controlProps}>{children}</Control>
              : children}
          </FieldControlContext.Provider>
        </LabelSizeChosenContext.Provider>
      </LabelSizeContext.Provider>
    );

    return (
      <ThemedComponent ref={control ? undefined : ref} theme={fieldTheme} {...wrapperProps}>
        {inline ? (
          <ThemedComponent theme={controlRowTheme} {...{ [resolvedSize]: true }}>
            {controlElement}
            {labelElement}
          </ThemedComponent>
        ) : (
          <>
            {labelElement}
            {controlElement}
          </>
        )}
        {hasDescription && (
          <ThemedComponent theme={descriptionTheme} {...{ [helpSize]: true, id: descriptionId }}>{description}</ThemedComponent>
        )}
        {hasErrorMessage && (
          <ThemedComponent theme={errorTheme} {...{ [helpSize]: true, id: errorId }}>{error}</ThemedComponent>
        )}
      </ThemedComponent>
    );
  }
);

Field.displayName = 'Field';
