import type { CSSProperties } from 'react';
import { ComponentKeys, readKey, type ComponentCategoryKey } from '../ui/props';
import { pickFirstTruthyKeyByCategory } from './componentUtils';

// A control drawn in a box of its own (a mark, a chevron, a "$") is placed by that box, or its parts come apart.
const PLACING_CATEGORIES = [
  'alignSelf', 'hide', 'show', 'position', 'width', 'responsiveWidth', 'flex', 'shrink', 'display',
] as const satisfies readonly ComponentCategoryKey[];

/** Every prop of those categories; of the displays only `hidden`, as the others lay out what is inside. */
const PLACING_KEYS: ReadonlySet<string> = new Set([
  ...PLACING_CATEGORIES.filter(category => category !== 'display').flatMap(category => [...ComponentKeys[category]]),
  'hidden',
]);

const PLACING_STYLES: ReadonlySet<string> = new Set([
  'width', 'minWidth', 'maxWidth', 'inlineSize', 'minInlineSize', 'maxInlineSize',
  'flex', 'flexBasis', 'flexGrow', 'flexShrink', 'alignSelf', 'justifySelf', 'placeSelf', 'order',
  'gridArea', 'gridColumn', 'gridColumnStart', 'gridColumnEnd', 'gridRow', 'gridRowStart', 'gridRowEnd',
  'margin', 'marginTop', 'marginRight', 'marginBottom', 'marginLeft',
  'marginInline', 'marginInlineStart', 'marginInlineEnd', 'marginBlock', 'marginBlockStart', 'marginBlockEnd',
  'position', 'zIndex', 'top', 'right', 'bottom', 'left',
  'inset', 'insetInline', 'insetInlineStart', 'insetInlineEnd', 'insetBlock', 'insetBlockStart', 'insetBlockEnd',
]);

const HEIGHT_STYLES: ReadonlySet<string> = new Set([
  'height', 'minHeight', 'maxHeight', 'blockSize', 'minBlockSize', 'maxBlockSize',
]);

type Untyped = Record<string, unknown>;

/** The props of a control apart: those that place it, for its outer box, and the rest, for the field inside. */
function splitPlacing<P extends object>(props: P, isBoxStyle: (name: string, value: unknown) => boolean) {
  const boxProps: Untyped = {};
  const fieldProps: Untyped = {};
  for (const [name, value] of Object.entries(props)) {
    (PLACING_KEYS.has(name) ? boxProps : fieldProps)[name] = value;
  }
  const style = Object.entries((props as { style?: CSSProperties }).style ?? {});
  const styleOf = (onBox: boolean) => {
    const entries = style.filter(([name, value]) => isBoxStyle(name, value) === onBox);
    return entries.length > 0 ? (Object.fromEntries(entries) as CSSProperties) : undefined;
  };
  boxProps.style = styleOf(true);
  fieldProps.style = styleOf(false);
  return { boxProps, fieldProps: fieldProps as P };
}

const placesIt = (name: string, value: unknown) => PLACING_STYLES.has(name) || (name === 'display' && value === 'none');

/** For an Input or Select in a wrapper. `disabled` goes to both: the wrapper dims, the field has the attribute. */
export function splitFieldBox<P extends object>(props: P): { wrapperProps: Untyped; fieldProps: P } {
  const { boxProps, fieldProps } = splitPlacing(props, placesIt);
  // its chevron and sections are placed against the wrapper, so that never becomes static
  delete boxProps.static;
  const style = boxProps.style as CSSProperties | undefined;
  if (style?.position === 'static') delete style.position;
  delete (fieldProps as Untyped).className;
  const { className, disabled } = props as Untyped;
  return { wrapperProps: { ...boxProps, className, disabled }, fieldProps };
}

type ToggleTheme = { defaults: object; extraClasses: object };

/** For a Checkbox, Radio or Switch. What a provider gives the input's theme node to place it goes to the box too. */
export function splitToggleBox<P extends object>(props: P, inputTheme: ToggleTheme): {
  boxProps: Untyped;
  boxClasses: string[];
  inputProps: P;
} {
  // its drawn box keeps the size of the control, so a height is one of the outer box, as a width is
  const { boxProps, fieldProps } = splitPlacing(props, (name, value) => placesIt(name, value) || HEIGHT_STYLES.has(name));
  const defaults = inputTheme.defaults as Untyped;
  const boxClasses: string[] = [];
  for (const category of PLACING_CATEGORIES) {
    const fromProvider = pickFirstTruthyKeyByCategory({}, defaults, category);
    if (fromProvider && PLACING_KEYS.has(fromProvider)) (fieldProps as Untyped)[fromProvider] = false;
    const key = pickFirstTruthyKeyByCategory(props as Untyped, defaults, category);
    if (!key || !PLACING_KEYS.has(key)) continue;
    boxProps[key] = true;
    const extra = readKey(inputTheme.extraClasses as Record<string, string | undefined>, key);
    if (extra) boxClasses.push(extra);
  }
  return { boxProps, boxClasses, inputProps: fieldProps };
}
