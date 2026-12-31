/* Runs the app's handler first and then ours, always: ours checks defaultPrevented where the app may stop it. */
export function composeEventHandlers<E>(
  consumer: ((event: E) => void) | undefined,
  internal: (event: E) => void
): (event: E) => void {
  return (event: E) => {
    consumer?.(event);
    internal(event);
  };
}
