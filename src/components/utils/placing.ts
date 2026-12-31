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

/** A field in a wrapper hands it a maximum width too. A toggle takes none. */
const FIELD_PLACING_KEYS: ReadonlySet<string> = new Set([...PLACING_KEYS, ...ComponentKeys.maxW]);

const PLACING_STYLES: ReadonlySet<string> = new Set([
  'flex', 'flexBasis', 'flexGrow', 'flexShrink', 'alignSelf', 'justifySelf', 'placeSelf', 'order',
  'gridArea', 'gridColumn', 'gridColumnStart', 'gridColumnEnd', 'gridRow', 'gridRowStart', 'gridRowEnd',
  'margin', 'marginTop', 'marginRight', 'marginBottom', 'marginLeft',
  'marginInline', 'marginInlineStart', 'marginInlineEnd', 'marginBlock', 'marginBlockStart', 'marginBlockEnd',
  'position', 'zIndex', 'top', 'right', 'bottom', 'left',
  'inset', 'insetInline', 'insetInlineStart', 'insetInlineEnd', 'insetBlock', 'insetBlockStart', 'insetBlockEnd',
]);

const WIDTH_STYLES: ReadonlySet<string> = new Set([
  'width', 'minWidth', 'maxWidth', 'inlineSize', 'minInlineSize', 'maxInlineSize',
]);

type Untyped = Record<string, unknown>;
type ProviderTheme = { defaults: object; extraClasses: object };

/** The props of a control apart: those that place it, for its outer box, and the rest, for the field inside. */
function splitPlacing<P extends object>(
  props: P,
  placingKeys: ReadonlySet<string>,
  isBoxStyle: (name: string, value: unknown) => boolean
) {
  const boxProps: Untyped = {};
  const fieldProps: Untyped = {};
  for (const [name, value] of Object.entries(props)) {
    (placingKeys.has(name) ? boxProps : fieldProps)[name] = value;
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

/** Moves what a provider sets on the field in these categories to the box. Returns its extra classes for them. */
function placeFromProvider(
  categories: readonly ComponentCategoryKey[], props: object, theme: ProviderTheme, boxProps: Untyped, fieldProps: object
): string[] {
  const defaults = theme.defaults as Untyped;
  const boxClasses: string[] = [];
  for (const category of categories) {
    const fromProvider = pickFirstTruthyKeyByCategory({}, defaults, category);
    if (fromProvider && FIELD_PLACING_KEYS.has(fromProvider)) (fieldProps as Untyped)[fromProvider] = false;
    const key = pickFirstTruthyKeyByCategory(props as Untyped, defaults, category);
    if (!key || !FIELD_PLACING_KEYS.has(key)) continue;
    boxProps[key] = true;
    const extra = readKey(theme.extraClasses as Record<string, string | undefined>, key);
    if (extra) boxClasses.push(extra);
  }
  return boxClasses;
}

/** For an Input or Select in a wrapper. `disabled` goes to both: the wrapper dims, the field has the attribute. */
export function splitFieldBox<P extends object>(props: P, fieldTheme: ProviderTheme): { wrapperProps: Untyped; fieldProps: P } {
  const { boxProps, fieldProps } = splitPlacing(
    props, FIELD_PLACING_KEYS, (name, value) => placesIt(name, value) || WIDTH_STYLES.has(name)
  );
  const boxClasses = placeFromProvider(['maxW'], props, fieldTheme, boxProps, fieldProps);
  // its chevron and sections are placed against the wrapper, so that never becomes static
  delete boxProps.static;
  const style = boxProps.style as CSSProperties | undefined;
  if (style?.position === 'static') delete style.position;
  delete (fieldProps as Untyped).className;
  const { className, disabled } = props as Untyped;
  // the app's own class comes last, so that it wins
  const wrapperClass = [...boxClasses, className].filter(Boolean).join(' ') || undefined;
  return { wrapperProps: { ...boxProps, className: wrapperClass, disabled }, fieldProps };
}

/** For a Checkbox, Radio or Switch. What a provider gives the input's theme node to place it goes to the box too. */
export function splitToggleBox<P extends object>(props: P, inputTheme: ProviderTheme): {
  boxProps: Untyped;
  boxClasses: string[];
  inputProps: P;
} {
  // a width or height in `style` stays on the input, which is the drawn box
  const { boxProps, fieldProps } = splitPlacing(props, PLACING_KEYS, placesIt);
  const boxClasses = placeFromProvider(PLACING_CATEGORIES, props, inputTheme, boxProps, fieldProps);
  return { boxProps, boxClasses, inputProps: fieldProps };
}
