import React from "react";
import { BaseClassMapper } from "./BaseClassMapper";
import type { AsProps, ComponentCategoryKey } from "../../props";
import { CanonicalKeys, ComponentKeys, readKey, withBothNames } from "../../props";
import { TEXT_ROLES } from "../../props/textRoles";
import { HideClassMapper } from "../layout/hideClassMapper";
import { SkeletonClassMapper } from "../layout/skeletonClassMapper";
import { ItemsClassMapper } from "../layout/itemsClassMapper";
import { JustifyClassMapper } from "../layout/justifyClassMapper";
import { PositionClassMapper } from "../layout/positionClassMapper";
import { FontStyleClassMapper } from "../typography/fontStyleClassMapper";
import { FontFamilyClassMapper } from "../typography/fontFamilyClassMapper";
import { FontWeightClassMapper } from "../typography/fontWeightClassMapper";
import { TextDecorationClassMapper } from "../typography/textDecorationClassMapper";
import { TextTransformClassMapper } from "../typography/textTransformClassMapper";
import { TextAlignClassMapper } from "../typography/textAlignClassMapper";
import { TruncateClassMapper } from "../typography/truncateClassMapper";
import { FontVariantNumericClassMapper } from "../typography/fontVariantNumericClassMapper";
import { DeepPartial } from "../../../utils/deepPartial";
import { DisplayClassMapper } from "../layout/displayClassMapper";
import { twMerge } from "tailwind-merge";
import { createBoundedCache, type BoundedCache } from "../../../utils/boundedCache";
import { OverflowClassMapper } from "../layout/overflowClassMapper";
import { WidthClassMapper } from "../layout/widthClassMapper";
import { HeightClassMapper } from "../layout/heightClassMapper";
import { pickFirstTruthyKeyByCategory, collectTruthyKeysByCategory, MULTI_VALUE_CATEGORIES, resetConflictKey } from "../../../utils/componentUtils";
import { dropOverriddenResponsiveClasses } from "./responsiveOverride";
import { givenTag } from "../../../utils/givenTag";

type ComponentProps = AsProps & { className?: string; children?: React.ReactNode; };
type ThemeNode<P> = BaseClassMapper | ThemeMap<P>;

// HTML tags where the native disabled attribute is valid and desired
const NATIVE_DISABLED_TAGS = new Set([
  'button', 'input', 'select', 'textarea', 'fieldset', 'optgroup', 'option',
]);

// consumed here and never forwarded to the DOM, like the props of a category
const INTERNAL_PROPS = new Set(['className', 'as', 'tag', 'children', 'theme']);

// attributes a tag does not take, for components that render more than one (type on an <a>, href on a <button>)
const TAG_INVALID_ATTRS: ReadonlyMap<unknown, ReadonlySet<string>> = new Map([
  ['a', new Set(['type', 'form', 'formAction', 'formEncType', 'formMethod', 'formNoValidate', 'formTarget'])],
  ['button', new Set(['href', 'target', 'download', 'rel', 'hrefLang', 'ping'])],
]);

const READONLY_TAGS = new Set(['input', 'textarea']);
const FORM_CONTROL_TAGS = new Set(['input', 'textarea', 'select']);
// ARIA has no aria-readonly on a radio or a button, so those keep the native attribute and data-readonly
const TYPES_WITHOUT_ARIA_READONLY = new Set(['radio', 'button', 'submit', 'reset', 'image']);

const hasFalseProp = (props: Record<string, unknown>, category: ComponentCategoryKey): boolean =>
  CanonicalKeys[category].some(k => readKey(props, k) === false);

const hasTrueKey = (values: Record<string, unknown>, category: ComponentCategoryKey): boolean =>
  CanonicalKeys[category].some(k => readKey(values, k) === true);

// the padding keys that switch padding on (everything in the category but the noPadding reset)
const PADDING_ON_KEYS = ComponentKeys.padding.filter(k => k !== 'noPadding');

// Each key stands for keys of other categories (`caption` = `xs secondary`), after the props, before the defaults.
const ROLE_CATEGORIES: Partial<Record<ComponentCategoryKey, Readonly<Record<string, readonly string[]>>>> = {
  textRole: TEXT_ROLES,
};

export type VaneComponentType = 'ui' | 'layout';

export type ThemeMap<P> = {
  [key: string]: ThemeNode<P>;
};

export interface DefaultLayoutClassMappers {
  hide: HideClassMapper;
  skeleton: SkeletonClassMapper;
  items: ItemsClassMapper;
  justify: JustifyClassMapper;
  position: PositionClassMapper;
  display: DisplayClassMapper;
  overflow: OverflowClassMapper;
}

export interface DefaultTypographyClassMappers {
  fontFamily: FontFamilyClassMapper;
  fontWeight: FontWeightClassMapper;
  fontStyle: FontStyleClassMapper;
  textDecoration: TextDecorationClassMapper;
  textTransform: TextTransformClassMapper;
  textAlign: TextAlignClassMapper;
  truncate: TruncateClassMapper;
  fontVariantNumeric: FontVariantNumericClassMapper;
}

export interface BaseComponentTheme {
  layout: DefaultLayoutClassMappers;
}

export interface BaseTypographyComponentTheme extends BaseComponentTheme {
  typography: DefaultTypographyClassMappers;
}

export const defaultLayoutClassMappers: DefaultLayoutClassMappers = {
  hide: new HideClassMapper(),
  skeleton: new SkeletonClassMapper(),
  items: new ItemsClassMapper(),
  justify: new JustifyClassMapper(),
  position: new PositionClassMapper(),
  display: new DisplayClassMapper(),
  overflow: new OverflowClassMapper(),
};

export interface DefaultSizedLayoutClassMappers extends DefaultLayoutClassMappers {
  width: WidthClassMapper;
  height: HeightClassMapper;
}

export const defaultSizedLayoutClassMappers: DefaultSizedLayoutClassMappers = {
  ...defaultLayoutClassMappers,
  width: new WidthClassMapper(),
  height: new HeightClassMapper(),
};

export const defaultTypographyClassMappers: DefaultTypographyClassMappers = {
  fontFamily: new FontFamilyClassMapper(),
  fontWeight: new FontWeightClassMapper(),
  fontStyle: new FontStyleClassMapper(),
  textDecoration: new TextDecorationClassMapper(),
  textTransform: new TextTransformClassMapper(),
  textAlign: new TextAlignClassMapper(),
  truncate: new TruncateClassMapper(),
  fontVariantNumeric: new FontVariantNumericClassMapper(),
};

/* How many entries of a theme's caches stay. A className can be computed, so there is no end of them. */
const CACHE_LIMIT = 500;

/* What follows from a set of resolved keys. Shared between elements, so never written to. */
interface KeySet {
  /** starts the key of a merged class list, in place of the long signature */
  id: string;
  keys: Readonly<Record<string, string>>;
  /** the base classes and the output of the mappers, not merged */
  classes: readonly string[];
  /** names and values of the `data-*` attributes by turns */
  attributes: readonly string[];
}

/* What a set of theme props resolves to. */
interface Resolution {
  keySet: KeySet;
  /** dev only: what to tell of props that exclude each other */
  conflicts?: readonly string[];
}

/* Kept per instance, for as long as its theme lives. */
interface ResolutionState {
  /** index into `categories` of every boolean key the theme reads; these never reach the DOM */
  keyCategory: ReadonlyMap<string, number>;
  /** index into `categories` of every role category (ROLE_CATEGORIES) the theme reads */
  roleCategories: readonly number[];
  /** `base` split on whitespace, empty entries removed */
  baseClasses: readonly string[];
  /** every mapper's below-breakpoint repeat classes (BaseClassMapper.responsiveClasses), collected on first use */
  responsiveClasses?: ReadonlySet<string>;
  /** the `defaults` object that `defaultKeys` and `resolutions` come from */
  defaults: object;
  /** per category: the key it resolves to when no prop names a key of it */
  defaultKeys?: readonly (string | undefined)[];
  /** theme props and their values → what they resolve to */
  resolutions: BoundedCache<Resolution>;
  /** signature of the resolved keys → what follows from them */
  keySets: BoundedCache<KeySet>;
  lastKeySetId: number;
  /** resolved keys, extra classes and className → merged class string */
  classes: BoundedCache<string>;
}

/* for...in, not Object.keys: the mappers also read inherited keys, so the signature has to hold them. */
function signatureOf(extractedKeys: Record<string, string>): string {
  let signature = '';
  for (const category in extractedKeys) {
    signature += category;
    signature += ':';
    signature += extractedKeys[category];
    signature += '|';
  }
  return signature;
}

/* The caller of getClasses() may go on and edit the object it passed, which the cache must not see. */
function copyOf(extractedKeys: Record<string, string>): Record<string, string> {
  const copy: Record<string, string> = {};
  for (const category in extractedKeys) copy[category] = extractedKeys[category];
  return copy;
}

const NO_PROPS: Record<string, boolean> = Object.freeze({}) as Record<string, boolean>;

const splitClasses = (classes: string): string[] => classes.split(/\s+/).filter(Boolean);

/* In a WeakMap, not on the instance: clones copy instance fields, and would share or break this state. */
const resolutionStateMap = new WeakMap<object, ResolutionState>();

export class ComponentTheme<P extends ComponentProps, TTheme extends object> {
  readonly tag: React.ElementType;
  // writable, so a `themeOverride` can append to it on the provider's own copy of the theme
  base: string;
  readonly themes: TTheme;
  readonly vaneType?: VaneComponentType;
  // For categories no prop names. Read once per object, so replace the object instead of editing it later.
  defaults: Partial<P>;
  // the defaults the theme was built with, before a ThemeProvider merged its own into `defaults`
  private readonly ownDefaults: Partial<P>;
  extraClasses: Partial<Record<keyof P, string>>;
  private readonly categories: readonly ComponentCategoryKey[];
  // base type decoupled from P so ComponentTheme<SpecificProps, T> stays structurally compatible
  private readonly tagFunction?: (props: ComponentProps, defaults: Partial<ComponentProps>) => React.ElementType;

  constructor(
    tag: React.ElementType,
    base: string,
    themes: DeepPartial<TTheme>,
    defaults: Partial<P> = {},
    categories: readonly ComponentCategoryKey[],
    tagFunction?: (props: P, defaults: Partial<P>) => React.ElementType,
    vaneType?: VaneComponentType
  ) {
    this.tag = tag;
    this.base = base;
    // an app's `withDefaults` may name a renamed prop by either name
    this.defaults = withBothNames(defaults);
    this.ownDefaults = this.defaults;
    this.extraClasses = {};
    this.categories = categories;
    // safe: existing tagFunctions only access optional props (e.g. href)
    this.tagFunction = tagFunction as typeof this.tagFunction;
    this.vaneType = vaneType;
    this.themes = themes as TTheme;
  }

  withDefaults(defaults: Partial<P>): ComponentTheme<P, TTheme> {
    return new ComponentTheme<P, TTheme>(
      this.tag,
      this.base,
      this.themes,
      defaults,
      this.categories,
      this.tagFunction as ((props: P, defaults: Partial<P>) => React.ElementType) | undefined,
      this.vaneType,
    );
  }

  private resolutionState(): ResolutionState {
    let state = resolutionStateMap.get(this);
    if (state === undefined) {
      const keyCategory = new Map<string, number>();
      const roleCategories: number[] = [];
      this.categories.forEach((category, index) => {
        for (const key of ComponentKeys[category]) keyCategory.set(key, index);
        if (ROLE_CATEGORIES[category] !== undefined) roleCategories.push(index);
      });
      state = {
        keyCategory,
        roleCategories,
        baseClasses: this.base ? splitClasses(this.base) : [],
        defaults: this.defaults,
        resolutions: createBoundedCache(CACHE_LIMIT),
        keySets: createBoundedCache(CACHE_LIMIT),
        lastKeySetId: 0,
        classes: createBoundedCache(CACHE_LIMIT),
      };
      resolutionStateMap.set(this, state);
    }
    if (state.defaults !== this.defaults) {
      state.defaults = this.defaults;
      state.defaultKeys = undefined;
      state.resolutions = createBoundedCache(CACHE_LIMIT);
    }
    return state;
  }

  /* The active key of a category, props before defaults. Border and margin give all their active sides. */
  private resolveCategory(
    componentProps: Record<string, boolean>,
    defaults: Record<string, boolean>,
    ownDefaults: Record<string, boolean>,
    category: ComponentCategoryKey
  ): string | undefined {
    if (MULTI_VALUE_CATEGORIES.has(category)) {
      const collected = collectTruthyKeysByCategory(componentProps, defaults, category);
      return collected.length > 0 ? collected.join(' ') : undefined;
    }
    let key: string | undefined = pickFirstTruthyKeyByCategory(componentProps, defaults, category);
    if (key === undefined && hasFalseProp(componentProps, category)) {
      // When a prop turns off a provider's key, the component's own default comes back.
      key = pickFirstTruthyKeyByCategory(componentProps, ownDefaults, category);
      // a variant can be replaced but not removed: without one the appearance maps no colors
      if (key === undefined && category === 'variant' && hasTrueKey(ownDefaults, category)) {
        key = ComponentKeys.variant.find(k => componentProps[k] !== false);
      }
    }
    // An unset padding reads as padded, so `padding={false}` has to become noPadding.
    if (key === undefined && category === 'padding' && PADDING_ON_KEYS.some(k => componentProps[k] === false || defaults[k] === false)) {
      key = 'noPadding';
    }
    return key;
  }

  /* The active key of each category, with roles and `inherit` expanded. */
  private resolveExtractedKeys(props: P): Record<string, string> {
    const componentProps = props as unknown as Record<string, boolean>;
    const defaults = this.defaults as Record<string, boolean>;
    const ownDefaults = this.ownDefaults as Record<string, boolean>;
    const state = this.resolutionState();
    const categories = this.categories;

    // what the defaults alone give; only the categories a prop names a key of are worked out again
    state.defaultKeys ??= categories.map(category => this.resolveCategory(NO_PROPS, defaults, ownDefaults, category));
    const activeKeys = state.defaultKeys.slice();
    for (const name in componentProps) {
      const index = state.keyCategory.get(name);
      if (index !== undefined && componentProps[name] !== undefined) {
        activeKeys[index] = this.resolveCategory(componentProps, defaults, ownDefaults, categories[index]);
      }
    }

    const extractedKeys: Record<string, string> = {};
    for (let index = 0; index < categories.length; index++) {
      const key = activeKeys[index];
      if (key !== undefined) {
        extractedKeys[categories[index]] = key;
      }
    }

    // a role's keys replace the defaults, unless a prop names or turns off a key of the same category
    for (const roleIndex of state.roleCategories) {
      const roles = ROLE_CATEGORIES[categories[roleIndex]];
      const role = extractedKeys[categories[roleIndex]];
      if (roles === undefined || role === undefined || !Object.prototype.hasOwnProperty.call(roles, role)) continue;
      for (const key of roles[role]) {
        const keyIndex = state.keyCategory.get(key);
        if (keyIndex === undefined || componentProps[key] === false) continue;
        const category = categories[keyIndex];
        if (ComponentKeys[category].some(k => componentProps[k] === true)) continue;
        extractedKeys[category] = key;
      }
    }

    // expand `inheritAppearance` shorthand into COLOR/BG/BORDER only (size inheritance is opt-in via inheritSize)
    if (extractedKeys.appearance === 'inheritAppearance') {
      if (!extractedKeys.inheritColor) {
        extractedKeys.inheritColor = 'inheritColor';
      }
      if (!extractedKeys.inheritBg) {
        extractedKeys.inheritBg = 'inheritBg';
      }
      if (!extractedKeys.inheritBorder) {
        extractedKeys.inheritBorder = 'inheritBorder';
      }
    }

    return extractedKeys;
  }

  getClasses(props: P, precomputedKeys?: Record<string, string>): string[] {
    const keySet = this.keySetOf(precomputedKeys ? copyOf(precomputedKeys) : this.resolveExtractedKeys(props));
    return [...keySet.classes, ...splitClasses(this.extraClassesOf(keySet.keys))];
  }

  private keySetOf(keys: Record<string, string>): KeySet {
    const state = this.resolutionState();
    const signature = signatureOf(keys);
    let keySet = state.keySets.get(signature);
    if (keySet === undefined) {
      keySet = {
        id: `${++state.lastKeySetId}|`,
        keys,
        classes: [...state.baseClasses, ...this.mapperClasses(keys)],
        attributes: this.dataAttributes(keys),
      };
      state.keySets.set(signature, keySet);
    }
    return keySet;
  }

  private mapperClasses(extractedKeys: Record<string, string>): string[] {
    const collected: string[] = [];
    const walk = (map: object) => {
      for (const key of Object.keys(map)) {
        const node = (map as ThemeMap<P>)[key];

        if (node instanceof BaseClassMapper) {
          collected.push(...node.getClasses(extractedKeys));
        } else if (node && typeof node === "object" && !Array.isArray(node)) {
          walk(node);
        }
      }
    };
    walk(this.themes);
    return collected.filter(Boolean);
  }

  private dataAttributes(extractedKeys: Record<string, string>): string[] {
    const attributes: string[] = [];
    if (this.vaneType) {
      attributes.push('data-vane-type', this.vaneType);
    }
    if (extractedKeys.size) {
      attributes.push('data-size', extractedKeys.size);
    }
    if (extractedKeys.responsiveSizing === 'responsiveSizing') {
      attributes.push('data-responsive', '');
    }
    // none with inheritColor, so the colors come from around; a variant alone would only change the text
    if (extractedKeys.appearance && extractedKeys.inheritColor !== 'inheritColor') {
      attributes.push('data-appearance', extractedKeys.appearance);
      if (extractedKeys.variant) {
        attributes.push('data-variant', extractedKeys.variant);
      }
    }
    return attributes;
  }

  /* What the given theme props resolve to. `signature` tells every one of them that is not undefined. */
  private resolve(props: P, signature: string): Resolution {
    const { resolutions } = this.resolutionState();
    let resolution = resolutions.get(signature);
    if (resolution === undefined) {
      resolution = { keySet: this.keySetOf(this.resolveExtractedKeys(props)) };
      resolutions.set(signature, resolution);
    }
    return resolution;
  }

  /* Types cannot say that only one prop of a category may be set, and key order decides, not JSX order. */
  private findConflicts(props: P): string[] {
    const conflicts: string[] = [];
    const tagName = typeof this.tag === 'string' ? `<${this.tag}>` : 'component';
    for (const category of this.categories) {
      const truthyKeys = CanonicalKeys[category].filter(k => readKey(props as Record<string, unknown>, k) === true);
      if (truthyKeys.length < 2) continue;
      const found = `VaneUI: conflicting ${category} props on ${tagName}: ${truthyKeys.join(', ')}`;
      if (!MULTI_VALUE_CATEGORIES.has(category)) {
        conflicts.push(`${found} — "${truthyKeys[0]}" wins (canonical key order, not JSX order). Pass only one prop per category.`);
        continue;
      }
      const reset = resetConflictKey(truthyKeys);
      if (reset) {
        conflicts.push(`${found} — "${reset}" resets and wins over the side toggles. Pass either side toggles or a reset, not both.`);
      }
    }
    return conflicts;
  }

  /* The provider's extra classes for the resolved keys, read on every call, as an app may edit them. */
  private extraClassesOf(extractedKeys: Readonly<Record<string, string>>): string {
    let hasExtraClasses = false;
    for (const _ in this.extraClasses) {
      hasExtraClasses = true;
      break;
    }
    if (!hasExtraClasses) {
      return '';
    }
    let classes = '';
    for (const category in extractedKeys) {
      const extra = readKey(this.extraClasses as Record<string, string | undefined>, extractedKeys[category]);
      if (extra) {
        classes += classes ? ` ${extra}` : extra;
      }
    }
    return classes;
  }

  /* The theme's classes with the provider's and the app's on top, merged once for each set of the three. */
  private classesOf(keySet: KeySet, extraClasses: string, className: string): string {
    const { classes } = this.resolutionState();
    // the length first, since a class may hold any separator
    const key = extraClasses === ''
      ? keySet.id + className
      : `${extraClasses.length}+${keySet.id}${extraClasses}${className}`;
    let merged = classes.get(key);
    if (merged === undefined) {
      merged = this.mergeClasses(keySet.classes, splitClasses(extraClasses), className);
      classes.set(key, merged);
    }
    return merged;
  }

  /* A later class takes the place of an earlier one that sets the same. */
  private mergeClasses(themeClasses: readonly string[], extraClasses: readonly string[], className: string): string {
    if (extraClasses.length === 0 && !className) {
      return twMerge(...themeClasses);
    }
    const overrides = extraClasses.length > 0
      ? (className ? `${extraClasses.join(' ')} ${className}` : extraClasses.join(' '))
      : className;
    // an override takes out the classes below the breakpoints too, which twMerge leaves in
    const kept = dropOverriddenResponsiveClasses([...themeClasses, ...extraClasses], this.responsiveClasses(), overrides);
    return twMerge(...kept, className);
  }

  /* The classes this theme can emit that only repeat a value below a breakpoint. */
  private responsiveClasses(): ReadonlySet<string> {
    const state = this.resolutionState();
    if (state.responsiveClasses === undefined) {
      const found = new Set<string>();
      const walk = (map: object) => {
        for (const key of Object.keys(map)) {
          const node = (map as ThemeMap<P>)[key];

          if (node instanceof BaseClassMapper) {
            for (const cls of node.responsiveClasses().join(' ').split(/\s+/)) {
              if (cls) found.add(cls);
            }
          } else if (node && typeof node === "object" && !Array.isArray(node)) {
            walk(node);
          }
        }
      };
      walk(this.themes);
      state.responsiveClasses = found;
    }
    return state.responsiveClasses;
  }

  /** Whether a provider changed the key this theme picks for a category. */
  hasCustomDefault(category: ComponentCategoryKey): boolean {
    return pickFirstTruthyKeyByCategory(NO_PROPS, this.defaults as Record<string, boolean>, category)
      !== pickFirstTruthyKeyByCategory(NO_PROPS, this.ownDefaults as Record<string, boolean>, category);
  }

  /** Whether a provider wrote a key of a category, even the one the theme was built with. */
  setsDefault(category: ComponentCategoryKey): boolean {
    const own = this.ownDefaults as Record<string, boolean | undefined>;
    const now = this.defaults as Record<string, boolean | undefined>;
    return this.hasCustomDefault(category)
      || CanonicalKeys[category].some(key => readKey(now, key) !== readKey(own, key));
  }

  getTag(props: P): React.ElementType {
    if (this.tagFunction) {
      return this.tagFunction(props, this.defaults);
    }
    return this.tag;
  }

  getComponentConfig(props: P) {
    const rawProps = props as Record<PropertyKey, unknown>;
    const Tag: React.ElementType = givenTag(props) ?? this.getTag(props) ?? "div";
    const isElement = typeof Tag === 'string';
    const invalidAttrs = TAG_INVALID_ATTRS.get(Tag);
    // native `disabled` only where the tag has it: a disabled link has to stay in the tab order
    const takesDisabled = !isElement || NATIVE_DISABLED_TAGS.has(Tag);

    // One pass over the props: the theme's own make up the signature, the others go on to the element.
    const { keyCategory } = this.resolutionState();
    const finalProps: Record<PropertyKey, unknown> = {};
    let signature = '';
    for (const name of Object.keys(rawProps)) {
      const value = rawProps[name];
      if (keyCategory.has(name)) {
        if (value !== undefined) {
          signature += name;
          signature += value === true ? '+' : value === false ? '-' : '?';
        }
      } else if (!INTERNAL_PROPS.has(name) && !invalidAttrs?.has(name) && (takesDisabled || name !== 'disabled')) {
        finalProps[name] = value;
      }
    }
    // symbol keys are forwarded too, and Object.keys leaves them out
    for (const sym of Object.getOwnPropertySymbols(rawProps)) {
      if (Object.prototype.propertyIsEnumerable.call(rawProps, sym)) {
        finalProps[sym] = rawProps[sym];
      }
    }

    // `disabled` and `readOnly` are props of the theme that a tag with the native attribute takes as well
    const { disabled, readOnly } = rawProps;
    if (disabled !== undefined && takesDisabled) {
      finalProps.disabled = disabled;
    }
    if (readOnly !== undefined && (!isElement || READONLY_TAGS.has(Tag))) {
      finalProps.readOnly = readOnly;
    }

    const resolution = this.resolve(props, signature);
    if (process.env.NODE_ENV !== 'production') {
      resolution.conflicts ??= this.findConflicts(props);
      for (const conflict of resolution.conflicts) {
        console.warn(conflict);
      }
    }

    const { keySet } = resolution;
    const { keys, attributes } = keySet;
    for (let i = 0; i < attributes.length; i += 2) {
      finalProps[attributes[i]] = attributes[i + 1];
    }
    if (disabled) {
      finalProps['data-disabled'] = 'true';
    }
    if (readOnly) {
      finalProps['data-readonly'] = 'true';
      const inputType = typeof rawProps.type === 'string' ? rawProps.type.toLowerCase() : '';
      // aria-readonly belongs on the control itself; a toggle's wrapper span only takes the visual cue
      if (rawProps['aria-readonly'] === undefined && (!isElement || FORM_CONTROL_TAGS.has(Tag)) && !TYPES_WITHOUT_ARIA_READONLY.has(inputType)) {
        finalProps['aria-readonly'] = 'true';
      }
    }
    // rules.css draws the placeholder from data-skeleton; themedElement adds `inert`, by the React version
    if (keys.skeleton) {
      finalProps['data-skeleton'] = '';
      const hidden = rawProps['aria-hidden'] === true || rawProps['aria-hidden'] === 'true';
      if (rawProps['aria-busy'] === undefined && !hidden) {
        finalProps['aria-busy'] = 'true';
      }
    }
    // an error must not be told by color alone, so aria-invalid is set unless the app sets it
    if (keys.validity === 'invalid') {
      finalProps['data-status'] = 'error';
      if (rawProps['aria-invalid'] === undefined) {
        finalProps['aria-invalid'] = 'true';
      }
    }

    return {
      Tag,
      finalClasses: this.classesOf(keySet, this.extraClassesOf(keys), props.className || ''),
      finalProps,
    };
  }
}
