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
  // Looked at again in the next frame, since the anchor of a submenu may be in a popup that moves now.
  looks.forEach(lookInFrame);
  // In the frame, not in an event: an app may send one from an effect, where React cannot render.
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
