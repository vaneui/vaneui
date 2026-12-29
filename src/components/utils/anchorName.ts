// One element can anchor several popups, so each adds and removes only its own name in the list.

const PROPERTY = 'anchor-name';
const STYLESHEET_NAME = 'var(--vane-anchor-name, --vane-anchor-none)';

function readAnchorNames(el: HTMLElement): string[] {
  return el.style
    .getPropertyValue(PROPERTY)
    .replace(/var\([^)]*\)/g, '')
    .split(',')
    .map((name) => name.trim())
    .filter((name) => name !== '' && name !== 'none');
}

function writeAnchorNames(el: HTMLElement, names: string[]): void {
  if (names.length > 0) {
    el.style.setProperty(PROPERTY, [STYLESHEET_NAME, ...names].join(', '));
  } else {
    el.style.removeProperty(PROPERTY);
  }
}

/** Adds `name` to the element's inline `anchor-name` list, and returns a function that removes it. */
export function addAnchorName(el: HTMLElement, name: string): () => void {
  const names = readAnchorNames(el);
  if (!names.includes(name)) {
    writeAnchorNames(el, [...names, name]);
  }
  return () => {
    writeAnchorNames(el, readAnchorNames(el).filter((existing) => existing !== name));
  };
}
