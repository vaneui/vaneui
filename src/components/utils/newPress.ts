const maySendMousedownAfterLift = ({ pointerType }: PointerEvent) => pointerType === 'touch' || pointerType === 'pen';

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
  // The end of a press begun before the call: a finger, and some pens, send its mousedown only after the lift.
  const onPointerUp = (event: PointerEvent) => {
    if (pressBegan || !maySendMousedownAfterLift(event)) return;
    clearTimeout(timeoutId);
    counts = false;
  };
  const onMouseDown = (event: MouseEvent) => {
    if (counts) onPress(event);
  };

  // On window, so a call made while window handles a pointerdown does not count that press as a new one.
  window.addEventListener('pointerdown', onPointerDown, true);
  window.addEventListener('pointerup', onPointerUp, true);
  document.addEventListener('mousedown', onMouseDown);
  return () => {
    clearTimeout(timeoutId);
    window.removeEventListener('pointerdown', onPointerDown, true);
    window.removeEventListener('pointerup', onPointerUp, true);
    document.removeEventListener('mousedown', onMouseDown);
  };
}
