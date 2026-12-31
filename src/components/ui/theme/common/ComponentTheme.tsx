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

// consumed here and never forwarded to the DOM; category props are stripped through omitKeys
const INTERNAL_PROPS = new Set(['className', 'as', 'tag', 'children', 'theme']);

// attributes a tag does not take, for components that render more than one (type on an <a>, href on a <button>)
const TAG_INVALID_ATTRS: Record<string, readonly string[]> = {
  a: ['type', 'form', 'formAction', 'formEncType', 'formMethod', 'formNoValidate', 'formTarget'],
  button: ['href', 'target', 'download', 'rel', 'hrefLang', 'ping'],
};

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

/* Kept per instance: the fixed keys and classes, and the classes found for each set of resolved keys. */
interface ResolutionState {
  /** boolean prop names consumed by the theme system (union of all category keys) — stripped from DOM props */
  omitKeys: ReadonlySet<string>;
  /** `base` pre-split on whitespace, empty entries removed */
  baseClasses: readonly string[];
  /** extracted-keys signature → theme-tree walk output (pre-filtered, treated as immutable) */
  walkCache: Map<string, readonly string[]>;
  /** every mapper's below-breakpoint repeat classes (BaseClassMapper.responsiveClasses), collected on first use */
  responsiveClasses?: ReadonlySet<string>;
  /** index into `categories` of every boolean key the theme reads */
  keyCategory: ReadonlyMap<string, number>;
  /** index into `categories` of every role category (ROLE_CATEGORIES) the theme reads */
  roleCategories: readonly number[];
  /** the `defaults` object `fallbackKeys` was resolved from */
  fallbackDefaults?: object;
  /** per category: the key it resolves to when no prop names a key of it */
  fallbackKeys?: readonly (string | undefined)[];
  /** extracted-keys signature → merged class string, for renders without className or extraClasses */
  classCache: Map<string, string>;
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

const NO_PROPS: Record<string, boolean> = Object.freeze({}) as Record<string, boolean>;
const NO_CLASSES: readonly string[] = Object.freeze([]) as readonly string[];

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
      this.categories.forEach((category, index) => {
        for (const key of ComponentKeys[category]) keyCategory.set(key, index);
      });
      const roleCategories: number[] = [];
      this.categories.forEach((category, index) => {
        if (ROLE_CATEGORIES[category] !== undefined) roleCategories.push(index);
      });
      state = {
        omitKeys: new Set<string>(keyCategory.keys()),
        roleCategories,
        baseClasses: this.base ? this.base.split(/\s+/).filter(Boolean) : [],
        walkCache: new Map(),
        keyCategory,
        classCache: new Map(),
      };
      resolutionStateMap.set(this, state);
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

  /* The active key of each category, with `inheritAppearance` expanded. What no prop names is worked out once per defaults. */
  private resolveExtractedKeys(props: P): Record<string, string> {
    const componentProps = props as unknown as Record<string, boolean>;
    const defaults = this.defaults as Record<string, boolean>;
    const ownDefaults = this.ownDefaults as Record<string, boolean>;
    const state = this.resolutionState();

    if (state.fallbackKeys === undefined || state.fallbackDefaults !== defaults) {
      state.fallbackKeys = this.categories.map(category => this.resolveCategory(NO_PROPS, defaults, ownDefaults, category));
      state.fallbackDefaults = defaults;
    }
    const fallbackKeys = state.fallbackKeys;

    // the categories a prop names a key of, as `true` or `false` (undefined counts as not set)
    let touched: boolean[] | undefined;
    for (const name in componentProps) {
      const index = state.keyCategory.get(name);
      if (index !== undefined) {
        const value = componentProps[name];
        if (value === true || value === false) {
          (touched ??= [])[index] = true;
        }
      }
    }

    const extractedKeys: Record<string, string> = {};
    const categories = this.categories;
    for (let index = 0; index < categories.length; index++) {
      const category = categories[index];
      const key = touched !== undefined && touched[index]
        ? this.resolveCategory(componentProps, defaults, ownDefaults, category)
        : fallbackKeys[index];
      if (key !== undefined) {
        extractedKeys[category] = key;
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
        if (touched !== undefined && touched[keyIndex] && ComponentKeys[category].some(k => componentProps[k] === true)) continue;
        extractedKeys[category] = key;
      }
    }

    // `inheritAppearance` turns inheritColor on; the size is inherited only through inheritSize
    if (extractedKeys.appearance === 'inheritAppearance' && !extractedKeys.inheritColor) {
      extractedKeys.inheritColor = 'inheritColor';
    }

    // an inheritSize someone set wins over the default responsive size of a title
    const inheritsSize = extractedKeys.inheritSize === 'inheritSize'
      && (componentProps.inheritSize === true || ownDefaults.inheritSize !== true);
    if (inheritsSize && componentProps.responsiveSizing !== true) {
      delete extractedKeys.responsiveSizing;
    }

    return extractedKeys;
  }

  getClasses(props: P, precomputedKeys?: Record<string, string>): string[] {
    const extractedKeys = precomputedKeys ?? this.resolveExtractedKeys(props);
    return [...this.themeClasses(extractedKeys), ...this.extraClassList(extractedKeys)];
  }

  /* The base classes and the mapper output for the resolved keys (cached per key set). */
  private themeClasses(extractedKeys: Record<string, string>, signature: string = signatureOf(extractedKeys)): string[] {
    const state = this.resolutionState();

    const classes: string[] = state.baseClasses.slice();

    let walkClasses = state.walkCache.get(signature);
    if (walkClasses === undefined) {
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
      walkClasses = collected.filter(Boolean);
      state.walkCache.set(signature, walkClasses);
    }
    classes.push(...walkClasses);

    return classes;
  }

  /* The provider's extra classes, read on every call, so that the cached classes stay valid when they change. */
  private extraClassList(extractedKeys: Record<string, string>): readonly string[] {
    let hasExtraClasses = false;
    for (const _ in this.extraClasses) {
      hasExtraClasses = true;
      break;
    }
    if (!hasExtraClasses) {
      return NO_CLASSES;
    }
    const classes: string[] = [];
    const extraClasses = this.extraClasses as Record<string, string | undefined>;
    // border and margin hold all their active sides in one value
    for (const key of Object.values(extractedKeys).flatMap(value => value.split(' '))) {
      const existingClasses = readKey(extraClasses, key);
      if (existingClasses) {
        classes.push(...existingClasses.split(/\s+/).filter(Boolean));
      }
    }
    return classes;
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

  /** Whether a provider's extra classes reach an element with these props. */
  hasExtraClasses(props: P): boolean {
    return this.extraClassList(this.resolveExtractedKeys(props)).length > 0;
  }

  getTag(props: P): React.ElementType {
    if (this.tagFunction) {
      return this.tagFunction(props, this.defaults);
    }
    return this.tag;
  }

  getComponentConfig(props: P) {
    const componentProps = props as unknown as Record<string, boolean>;
    const extractedKeys = this.resolveExtractedKeys(props);

    // dev only: types cannot say that only one prop of a category may be set, and key order decides, not JSX order
    if (process.env.NODE_ENV !== 'production') {
      for (const category of this.categories) {
        const truthyKeys = CanonicalKeys[category].filter(k => readKey(componentProps, k) === true);
        if (MULTI_VALUE_CATEGORIES.has(category)) {
          const reset = resetConflictKey(truthyKeys);
          if (reset) {
            const tagName = typeof this.tag === 'string' ? `<${this.tag}>` : 'component';
            console.warn(
              `VaneUI: conflicting ${category} props on ${tagName}: ${truthyKeys.join(', ')} — "${reset}" resets and wins over the side toggles. Pass either side toggles or a reset, not both.`
            );
          }
          continue;
        }
        if (truthyKeys.length > 1) {
          const tagName = typeof this.tag === 'string' ? `<${this.tag}>` : 'component';
          console.warn(
            `VaneUI: conflicting ${category} props on ${tagName}: ${truthyKeys.join(', ')} — "${truthyKeys[0]}" wins (canonical key order, not JSX order). Pass only one prop per category.`
          );
        }
      }
    }

    const { omitKeys } = this.resolutionState();

    // One pass over the props that are there, leaving out the theme's own.
    const rawProps = props as Record<PropertyKey, unknown>;
    const other: Record<PropertyKey, unknown> = {};
    for (const key of Object.keys(rawProps)) {
      if (omitKeys.has(key) || INTERNAL_PROPS.has(key)) {
        continue;
      }
      other[key] = rawProps[key];
    }
    // symbol keys are forwarded too, and Object.keys leaves them out
    for (const sym of Object.getOwnPropertySymbols(rawProps)) {
      if (Object.prototype.propertyIsEnumerable.call(rawProps, sym)) {
        other[sym] = rawProps[sym];
      }
    }

    const { className } = props;
    const componentTag: React.ElementType = givenTag(props) ?? this.getTag(props) ?? "div";

    // native `disabled` only where the tag has it: a disabled link has to stay in the tab order
    const supportsNativeDisabled =
      typeof componentTag !== 'string' || NATIVE_DISABLED_TAGS.has(componentTag);
    if (rawProps.disabled !== undefined && supportsNativeDisabled) {
      other.disabled = rawProps.disabled;
    } else if (!supportsNativeDisabled && 'disabled' in other) {
      // a tag without native `disabled` shows the state by data-disabled and aria-disabled
      delete other.disabled;
    }

    // `readOnly` is a category, so it was stripped; the tags that have the native attribute get it back
    if (rawProps.readOnly !== undefined &&
        (typeof componentTag !== 'string' || componentTag === 'input' || componentTag === 'textarea')) {
      other.readOnly = rawProps.readOnly;
    }

    // drop attributes that don't belong on the resolved tag
    if (typeof componentTag === 'string') {
      const invalidAttrs = TAG_INVALID_ATTRS[componentTag];
      if (invalidAttrs) {
        for (const attr of invalidAttrs) {
          if (attr in other) delete other[attr];
        }
      }
    }

    const extraClasses = this.extraClassList(extractedKeys);
    const signature = signatureOf(extractedKeys);
    let finalClasses: string;
    if (extraClasses.length === 0 && !className) {
      // nothing to merge in: the merged theme classes depend on the resolved keys alone
      const classCache = this.resolutionState().classCache;
      let cached = classCache.get(signature);
      if (cached === undefined) {
        cached = twMerge(...this.themeClasses(extractedKeys, signature));
        classCache.set(signature, cached);
      }
      finalClasses = cached;
    } else {
      let themeGeneratedClasses: readonly string[] = [...this.themeClasses(extractedKeys, signature), ...extraClasses];
      // an override takes out the classes below the breakpoints too, which twMerge leaves in
      const overrides = extraClasses.length > 0
        ? (className ? `${extraClasses.join(' ')} ${className}` : extraClasses.join(' '))
        : className;
      if (overrides) {
        themeGeneratedClasses = dropOverriddenResponsiveClasses(themeGeneratedClasses, this.responsiveClasses(), overrides);
      }
      finalClasses = twMerge(...themeGeneratedClasses, className);
    }

    const dataAttributes = other as Record<string, unknown>;
    if (this.vaneType) {
      dataAttributes['data-vane-type'] = this.vaneType;
    }
    if (extractedKeys.size) {
      dataAttributes['data-size'] = extractedKeys.size;
    }
    if (extractedKeys.responsiveSizing === 'responsiveSizing') {
      dataAttributes['data-responsive'] = '';
    }
    // none with inheritColor, so the colors come from around; a variant alone would only change the text
    const hasAppearance = extractedKeys.appearance && extractedKeys.inheritColor !== 'inheritColor';
    if (hasAppearance) {
      dataAttributes['data-appearance'] = extractedKeys.appearance;
    }
    if (extractedKeys.variant && hasAppearance) {
      dataAttributes['data-variant'] = extractedKeys.variant;
    }
    if (rawProps.disabled) {
      dataAttributes['data-disabled'] = 'true';
    }
    if (rawProps.readOnly) {
      dataAttributes['data-readonly'] = 'true';
      // aria-readonly belongs on the control itself; a toggle's wrapper span only takes the visual cue
      const isFormControlTag = typeof componentTag !== 'string' || ['input', 'textarea', 'select'].includes(componentTag);
      // ARIA has no aria-readonly on a radio or a button, so those keep the native attribute and data-readonly
      const inputType = typeof rawProps.type === 'string' ? rawProps.type.toLowerCase() : '';
      const takesNoReadonly = ['radio', 'button', 'submit', 'reset', 'image'].includes(inputType);
      if (rawProps['aria-readonly'] === undefined && isFormControlTag && !takesNoReadonly) {
        dataAttributes['aria-readonly'] = 'true';
      }
    }
    // rules.css draws the placeholder from data-skeleton; ThemedComponent adds `inert`, by the React version
    if (extractedKeys.skeleton) {
      dataAttributes['data-skeleton'] = '';
      const hidden = rawProps['aria-hidden'] === true || rawProps['aria-hidden'] === 'true';
      if (rawProps['aria-busy'] === undefined && !hidden) {
        dataAttributes['aria-busy'] = 'true';
      }
    }
    // an error must not be told by color alone, so aria-invalid is set unless the app sets it
    if (extractedKeys.validity === 'invalid') {
      dataAttributes['data-status'] = 'error';
      if (rawProps['aria-invalid'] === undefined) {
        dataAttributes['aria-invalid'] = 'true';
      }
    }

    return {
      Tag: componentTag,
      finalClasses,
      finalProps: other,
    };
  }
}
