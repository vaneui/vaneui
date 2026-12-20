// The pointer and mouse handlers of an element: onPointerEnter, onMouseLeave, onPointerDownCapture...
const POINTER_HANDLER = /^on(Pointer|Mouse)(Enter|Leave|Over|Out|Move|Down|Up)(Capture)?$/;

/**
 * A disabled Checkbox, Radio or Switch lets the pointer through its <input> (`pointer-events: none`,
 * DisabledInteractiveClassMapper): the wrapper around it is what the pointer meets, and shows the
 * not-allowed cursor. The pointer and mouse handlers given to the toggle, a Tooltip's among them
 * (its trigger props land on the <input>, where the ref goes), would never run there, so while it
 * is disabled they go to the wrapper. Enabled, everything stays on the <input>.
 */
export function splitPointerHandlers<P extends Record<string, unknown>>(
  props: P,
  disabled: boolean,
): { inputProps: P; wrapperHandlers: Record<string, unknown> | undefined } {
  if (!disabled) return { inputProps: props, wrapperHandlers: undefined };
  const inputProps: Record<string, unknown> = {};
  const wrapperHandlers: Record<string, unknown> = {};
  for (const key of Object.keys(props)) {
    if (POINTER_HANDLER.test(key)) wrapperHandlers[key] = props[key];
    else inputProps[key] = props[key];
  }
  return { inputProps: inputProps as P, wrapperHandlers };
}
