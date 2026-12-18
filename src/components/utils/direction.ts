/**
 * Whether an element lays out right to left: its computed `direction`. Where the environment
 * computes none (jsdom), the nearest `dir` attribute decides, and `dir="auto"` its `:dir()` match.
 */
export function isRtl(el: Element | null | undefined): boolean {
  if (!el) return false;
  const direction = el.ownerDocument?.defaultView?.getComputedStyle(el).direction;
  if (direction === 'rtl' || direction === 'ltr') return direction === 'rtl';
  const holder = el.closest('[dir]');
  const dir = holder?.getAttribute('dir')?.toLowerCase();
  if (dir !== 'auto') return dir === 'rtl';
  try {
    return holder!.matches(':dir(rtl)');
  } catch {
    return false;
  }
}
