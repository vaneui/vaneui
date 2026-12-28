/** Where a browser draws the left edge of a fixed box of this width, in px, from the insets a script gave it: at its
 *  left inset, or held by the right one when it has no other, or when its left margin is `auto`, which takes the room
 *  between the two. (`justify-self` is left out: a browser without anchor positioning, such as Safari before 26, does
 *  not read it on such a box.) */
export function drawnLeft(style: CSSStyleDeclaration, width: number): number {
  const [left, right, before, after] = [style.left, style.right, style.marginLeft, style.marginRight].map((length) => {
    if (/^-?[\d.]+(px)?$/.test(length)) return parseFloat(length);
    if (length === '' || length === 'auto') return undefined;
    throw new Error(`drawnLeft cannot resolve the length "${length}"`);
  });
  const atRight = (document.documentElement.clientWidth || window.innerWidth) - (right ?? 0) - (after ?? 0) - width;
  if (left === undefined) return right === undefined ? 0 : atRight;
  return right !== undefined && style.marginLeft === 'auto' ? atRight : left + (before ?? 0);
}
