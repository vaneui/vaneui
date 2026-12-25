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

// props consumed by the theme engine itself — never forwarded to the DOM
// (boolean category props are stripped separately via ResolutionState.omitKeys)
const INTERNAL_PROPS = new Set(['className', 'as', 'tag', 'children', 'theme']);

// attributes that are invalid on a given resolved tag — stripped so a wrong-tag
// HTML attribute can't leak through a tag-switching component (e.g. type/form
// reaching a rendered <a>, or href/target/download/rel reaching a rendered
// <button>). Components like Button/NavLink/Badge union button + anchor attrs.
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

// Role categories: each key stands for keys of other categories (`caption` = `xs secondary`).
// resolveExtractedKeys puts them in after the props and before the defaults.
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

/* Per-instance derived state: constant omitKeys/baseClasses + walkCache (memoizes the tree walk per extracted-keys signature; defaults only affect the cache key, extraClasses applied per call). */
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

/* Signature of the resolved keys. for...in (not Object.keys) so any enumerable inherited key on a
   caller-supplied precomputedKeys object is captured too — mappers read keys via plain property
   access, which also sees the prototype chain, and the signature must cover everything the walk
   can observe. Both internal paths build plain objects in stable `categories` order, so
   signatures are stable per instance. */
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

/* Resolution state keyed by instance identity in a module-level WeakMap, not on the instance: deepClone/deepMerge copy instances generically, so instance state would leak into clones or break (Set/Map slots don't survive). Every clone/withDefaults() starts cold. */
const resolutionStateMap = new WeakMap<object, ResolutionState>();

export class ComponentTheme<P extends ComponentProps, TTheme extends object> {
  readonly tag: React.ElementType;
  // writable so `themeOverride` can append always-on classes on the cloned tree
  // (e.g. `theme.button.main.base += ' uppercase'`), matching the writable
  // `defaults`/`extraClasses` and the mapper-node `base` fields. Mutation is
  // safe only on ThemeProvider's pre-render clone (see the class doc-comment).
  base: string;
  readonly themes: TTheme;
  readonly vaneType?: VaneComponentType;
  // fallback for pickFirstTruthyKeyByCategory when props omit a category; merged via ThemeProvider.
  // The categories no prop names resolve from it once per object, so replace the object
  // (`theme.defaults = { ...theme.defaults, lg: true }`) rather than editing it after a render.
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

  /* The active key of one category (props win over defaults). Border and margin compose: all their active side keys, space-joined, for the mapper to union. */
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
      // A provider that picks a key turns the component's own one off (mergeDefaults), so a
      // prop that then turns the provider's key off left nothing. The component's own default
      // comes back, unless it is the key the prop turned off.
      key = pickFirstTruthyKeyByCategory(componentProps, ownDefaults, category);
      // a variant can be replaced but not removed: without one the appearance maps no colors
      if (key === undefined && category === 'variant' && hasTrueKey(ownDefaults, category)) {
        key = ComponentKeys.variant.find(k => componentProps[k] !== false);
      }
    }
    // The padding mappers read an unset category as padded (a theme without a padding default
    // stays padded), so `padding={false}` or a provider's `padding: false` must resolve to the
    // reset. `noPadding={false}` turns the reset off and keeps the padding.
    if (key === undefined && category === 'padding' && PADDING_ON_KEYS.some(k => componentProps[k] === false || defaults[k] === false)) {
      key = 'noPadding';
    }
    return key;
  }

  /* Resolve the active key per category (props win over defaults) and expand `inherit` into inheritColor/Bg/Border. Shared by getClasses + getComponentConfig so both see the same key set.
     Only the categories the props name a key of are resolved per call: a category no prop touches
     resolves from the defaults alone, and that answer is computed once per `defaults` object. */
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

    // a role (`caption`) stands for keys of other categories (`xs secondary`): each one replaces
    // what the defaults resolved, unless a prop names a key of its category (`<Text caption sm>`)
    // or turns that key off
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

  /* The ThemeProvider extraClasses of the resolved keys. Applied per call (never cached), so the
     cached walk output stays valid even if extraClasses are replaced on this instance. */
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
    for (const value of Object.values(extractedKeys)) {
      const existingClasses = value ? readKey(this.extraClasses as Record<string, string | undefined>, value) : undefined;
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

  /** Whether a ThemeProvider (themeDefaults, themeOverride or a `theme` object) changed the key this
   *  theme picks for a category from the one it was built with. */
  hasCustomDefault(category: ComponentCategoryKey): boolean {
    return pickFirstTruthyKeyByCategory(NO_PROPS, this.defaults as Record<string, boolean>, category)
      !== pickFirstTruthyKeyByCategory(NO_PROPS, this.ownDefaults as Record<string, boolean>, category);
  }

  /** Whether a ThemeProvider wrote a key of a category into this theme's defaults, also when it
   *  wrote the key the theme was built with (`{ md: true }` on an md theme): the keys of the group it
   *  turned off show it. hasCustomDefault sees only a change of the picked key. */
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
    const componentProps = props as unknown as Record<string, boolean>;
    const extractedKeys = this.resolveExtractedKeys(props);

    // dev-only: categories are mutually exclusive, but the boolean-props API
    // can't express that in types — when 2+ props of one category are
    // explicitly true, the winner is ComponentKeys array order (NOT JSX
    // order), which is undiscoverable without a warning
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

    // Build the DOM-props object in a single pass over the props actually
    // present, skipping theme-consumed keys via the precomputed omit set.
    // (Previously: spread the props, then issue one `delete` per possible
    // category key — 150+ deletes per render regardless of how few props the
    // element actually has.)
    const rawProps = props as Record<PropertyKey, unknown>;
    const other: Record<PropertyKey, unknown> = {};
    for (const key of Object.keys(rawProps)) {
      if (omitKeys.has(key) || INTERNAL_PROPS.has(key)) {
        continue;
      }
      other[key] = rawProps[key];
    }
    // parity with the previous spread-based copy: enumerable symbol-keyed
    // props were forwarded too, and Object.keys only yields string keys
    for (const sym of Object.getOwnPropertySymbols(rawProps)) {
      if (Object.prototype.propertyIsEnumerable.call(rawProps, sym)) {
        other[sym] = rawProps[sym];
      }
    }

    const { className } = props;
    const componentTag: React.ElementType = givenTag(props) ?? this.getTag(props) ?? "div";

    // preserve the HTML-native disabled attr (it overlaps with a category
    // key), but only on tags that support it — a placeholder link rendered
    // for disabled href-switching must stay focusable per the aria-disabled
    // pattern, and native disabled would pull it out of the tab order
    const supportsNativeDisabled =
      typeof componentTag !== 'string' || NATIVE_DISABLED_TAGS.has(componentTag);
    if (rawProps.disabled !== undefined && supportsNativeDisabled) {
      other.disabled = rawProps.disabled;
    } else if (!supportsNativeDisabled && 'disabled' in other) {
      // a tag that doesn't support native disabled (e.g. <a>, <span>) must not
      // carry a leaked `disabled` attribute — the state is exposed via
      // data-disabled / aria-disabled instead
      delete other.disabled;
    }

    // `readOnly` is now a category (so the ReadOnlyClassMapper can style it),
    // which means omitKeys strips it. Re-add the native attribute on the tags
    // that support it so the field stays read-only; data-readonly (below)
    // carries the non-class CSS bits (caret-color / hover neutralization).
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
      // a className or a ThemeProvider extraClasses entry that overrides a responsive value also
      // takes out the theme's below-breakpoint classes for it, which twMerge leaves in (different
      // variants never conflict)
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
    // data-appearance suppressed when inheritColor is active (lets colors cascade from ancestor).
    // data-variant only with an appearance: without one no surface is painted, so a variant would only flip the text.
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
      // ARIA does not allow aria-readonly on the radio role (it is valid on the radiogroup,
      // which RadioGroup sets) or on the button role of a button, submit, reset or image input,
      // so those keep only the native attribute and data-readonly
      const inputType = typeof rawProps.type === 'string' ? rawProps.type.toLowerCase() : '';
      const takesNoReadonly = ['radio', 'button', 'submit', 'reset', 'image'].includes(inputType);
      if (rawProps['aria-readonly'] === undefined && isFormControlTag && !takesNoReadonly) {
        dataAttributes['aria-readonly'] = 'true';
      }
    }
    // Loading placeholder: rules.css draws it from data-skeleton, on this element and on the
    // components inside it; aria-busy marks the content as not ready (an element hidden from
    // assistive tech, such as the Skeleton box, has nothing to mark).
    // ThemedComponent adds `inert`, which needs to know the React version.
    if (extractedKeys.skeleton) {
      dataAttributes['data-skeleton'] = '';
      const hidden = rawProps['aria-hidden'] === true || rawProps['aria-hidden'] === 'true';
      if (rawProps['aria-busy'] === undefined && !hidden) {
        dataAttributes['aria-busy'] = 'true';
      }
    }
    // error state must be AT-perceivable, not color-only: emit aria-invalid
    // (unless the consumer set it explicitly) alongside a data-status hook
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
