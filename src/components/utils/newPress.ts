/** Calls `onPress` with the `mousedown` of each press that begins after this call. Returns the cleanup. */
export function listenForNewPresses(onPress: (event: MouseEvent) => void): () => void {
  let pressBegan = false;
  let counts = false;

  // The mousedown on its way up right now opened the caller. One a script sends alone counts from the next task on.
  const timeoutId = setTimeout(() => { counts = true; }, 0);

  const onPointerDown = () => {
    pressBegan = true;
    counts = true;
  };
  // The end of a press that began before the call. A finger sends the mousedown of that press only after this.
  const onPointerUp = () => {
    if (pressBegan) return;
    clearTimeout(timeoutId);
    counts = false;
  };
  const onMouseDown = (event: MouseEvent) => {
    if (counts) onPress(event);
  };

  document.addEventListener('pointerdown', onPointerDown, true);
  document.addEventListener('pointerup', onPointerUp, true);
  document.addEventListener('mousedown', onMouseDown);
  return () => {
    clearTimeout(timeoutId);
    document.removeEventListener('pointerdown', onPointerDown, true);
    document.removeEventListener('pointerup', onPointerUp, true);
    document.removeEventListener('mousedown', onMouseDown);
  };
}
