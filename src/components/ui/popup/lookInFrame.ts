import { flushSync } from 'react-dom';

/** Looks at one open popup, and returns what has to be done to it, if anything. */
export type Look = () => (() => void) | undefined;

const waiting = new Set<Look>();
let frame = 0;

function run() {
  frame = 0;
  const looks = Array.from(waiting);
  waiting.clear();
  // All of them are measured before any is changed, or the browser lays out the page once for each.
  const changes = looks.map((look) => look()).filter((change) => change !== undefined);
  if (changes.length === 0) return;
  // All of them are looked at again in the next frame: the anchor of a submenu is in a popup that may now move. They
  // are put back before the render, in which a popup that closes or goes away stops its own look.
  looks.forEach(lookInFrame);
  // Rendered in the frame itself, before it is drawn. (An event is too early for that: an app may send one from an
  // effect, where React cannot render.)
  flushSync(() => changes.forEach((change) => change()));
}

/** Looks at a popup in the next animation frame, however often it is asked to before that. */
export function lookInFrame(look: Look): void {
  waiting.add(look);
  frame ||= requestAnimationFrame(run);
}

export function stopLooking(look: Look): void {
  waiting.delete(look);
}
