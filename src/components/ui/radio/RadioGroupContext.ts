import { createContext, useContext, type ChangeEventHandler } from 'react';
import type { SizeKey } from '../props';

export interface RadioGroupContextValue {
  /** Name shared by every Radio in the group, so the browser enforces single selection. */
  name?: string;
  /** A size chosen on the group, the default of its Radios; an explicit Radio size wins. */
  size?: SizeKey;
  /** Selected value when the group is controlled. */
  value?: string;
  /** Initially selected value when the group is uncontrolled. */
  defaultValue?: string;
  /** Called after the Radio's own onChange whenever a Radio in the group changes. */
  onChange?: ChangeEventHandler<HTMLInputElement>;
  /** Set on the group or by an enclosing Field; a Radio's own prop wins. */
  disabled?: boolean;
  required?: boolean;
  readOnly?: boolean;
  invalid?: boolean;
}

/* What a group tells its Radios. A context of plain values, so no theme is copied for it. */
export const RadioGroupContext = createContext<RadioGroupContextValue | null>(null);

export function useRadioGroupContext(): RadioGroupContextValue | null {
  return useContext(RadioGroupContext);
}
