/** The left edge a browser draws from these insets. `justify-self` is left out, as Safari before 26 ignores it. */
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
