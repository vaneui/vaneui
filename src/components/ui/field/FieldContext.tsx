import { createContext, useContext, type AriaAttributes } from 'react';

/** Ids and validity a Field publishes to whichever control it wraps. */
export interface FieldControlContextValue {
  id: string;
  labelId: string;
  describedBy?: string;
  invalid: boolean;
  /** Control state passed to a child control (children mode); the child's own prop wins. */
  disabled?: boolean;
  required?: boolean;
  readOnly?: boolean;
}

export const FieldControlContext = createContext<FieldControlContextValue | null>(null);

/** Field wiring that is the same for every control: the id and the control state. */
type FieldWiringProps = {
  id?: string;
  disabled?: boolean;
  required?: boolean;
  readOnly?: boolean;
  'aria-describedby'?: string;
};

type ThemedFieldControlProps = FieldWiringProps & {
  invalid?: boolean;
};

/** What a `Field` hands to its control, as attributes any form control accepts. */
export type FieldControlProps = FieldWiringProps & {
  'aria-invalid'?: AriaAttributes['aria-invalid'];
};

/** Joins two ARIA id lists, each id once: a control can get the Field's wiring twice, and would be read twice. */
function join(a: string | undefined, b: string | undefined): string | undefined {
  const ids = new Set(`${a ?? ''} ${b ?? ''}`.split(/\s+/).filter(Boolean));
  return [...ids].join(' ') || undefined;
}

function withFieldWiring<P extends FieldWiringProps>(props: P, field: FieldControlContextValue): P {
  const describedBy = join(props['aria-describedby'], field.describedBy);
  return {
    ...props,
    id: props.id ?? field.id,
    ...(describedBy ? { 'aria-describedby': describedBy } : {}),
    ...(field.disabled && props.disabled === undefined ? { disabled: true } : {}),
    ...(field.required && props.required === undefined ? { required: true } : {}),
    ...(field.readOnly && props.readOnly === undefined ? { readOnly: true } : {}),
  };
}

/** For the library's own controls: the Field's wiring, where the control's props win. `invalid` is a theme prop. */
export function useThemedFieldControlProps<P extends ThemedFieldControlProps>(props: P): P {
  const field = useContext(FieldControlContext);
  if (!field) return props;

  return {
    ...withFieldWiring(props, field),
    ...(field.invalid && props.invalid === undefined ? { invalid: true } : {}),
  };
}

/**
 * The wiring of a `Field` (id, ARIA, state) for a control VaneUI does not ship. The control's own props win.
 * @remarks The label uses `for`: a control that is no native form element needs its own `aria-labelledby`.
 * @example <input type="date" {...useFieldControlProps(props)} />
 */
export function useFieldControlProps<P extends FieldControlProps = FieldControlProps>(props: P = {} as P): P {
  const field = useContext(FieldControlContext);
  if (!field) return props;

  return {
    ...withFieldWiring(props, field),
    ...(field.invalid && props['aria-invalid'] === undefined ? { 'aria-invalid': true } : {}),
  };
}

type FieldGroupProps = {
  'aria-labelledby'?: string;
  'aria-describedby'?: string;
};

/** A group (radiogroup) is not labelable, so it takes the label by reference instead of htmlFor. */
export function useFieldGroupProps<P extends FieldGroupProps>(props: P): P {
  const field = useContext(FieldControlContext);
  if (!field) return props;

  const labelledBy = join(props['aria-labelledby'], field.labelId);
  const describedBy = join(props['aria-describedby'], field.describedBy);
  return {
    ...props,
    ...(labelledBy ? { 'aria-labelledby': labelledBy } : {}),
    ...(describedBy ? { 'aria-describedby': describedBy } : {}),
  };
}
