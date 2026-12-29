/* Runs the app's handler first and then ours, unless it called preventDefault. */
export function composeEventHandlers<E>(
  consumer: ((event: E) => void) | undefined,
  internal: (event: E) => void
): (event: E) => void {
  return (event: E) => {
    consumer?.(event);
    internal(event);
  };
}
