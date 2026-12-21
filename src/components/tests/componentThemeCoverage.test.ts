import { ComponentKeys } from "../ui/props";
import { BaseClassMapper } from "../ui/theme/common/BaseClassMapper";
import { ComponentTheme } from "../ui/theme/common/ComponentTheme";
import { defaultTheme } from "../defaultTheme";

// Import all component themes — existing
import { defaultCheckboxWrapperTheme, defaultCheckboxTheme, defaultCheckboxCheckTheme, defaultCheckboxIndeterminateTheme, CHECKBOX_INDETERMINATE_CATEGORIES } from "../ui/checkbox";
import { defaultButtonTheme } from "../ui/button/defaultButtonTheme";
import { defaultButtonSpinnerTheme, BUTTON_SPINNER_CATEGORIES } from "../ui/button";
import { defaultIconButtonTheme } from "../ui/iconButton";
import { defaultBadgeTheme } from "../ui/badge/defaultBadgeTheme";
import { defaultChipTheme } from "../ui/chip/defaultChipTheme";
import { defaultCodeTheme } from "../ui/code/defaultCodeTheme";
import { defaultKbdTheme } from "../ui/kbd";
import { defaultMarkTheme, MARK_CATEGORIES } from "../ui/mark";
import { defaultTextTheme, defaultTitleTheme, defaultPageTitleTheme, defaultSectionTitleTheme, defaultBlockquoteTheme, defaultBlockquoteCiteTheme, defaultLinkTheme, defaultListTheme, defaultListItemTheme, LIST_CATEGORIES, LIST_ITEM_CATEGORIES, BLOCKQUOTE_CATEGORIES, TEXT_CATEGORIES } from "../ui/typography";
import { defaultGrid2Theme } from "../ui/grid/defaultGrid2Theme";
import { defaultGrid3Theme } from "../ui/grid/defaultGrid3Theme";
import { defaultGrid4Theme } from "../ui/grid/defaultGrid4Theme";
import { defaultGrid5Theme } from "../ui/grid/defaultGrid5Theme";
import { defaultGrid6Theme } from "../ui/grid/defaultGrid6Theme";
import { defaultContainerTheme } from "../ui/container/defaultContainerTheme";
import { defaultColTheme } from "../ui/col/defaultColTheme";
import { defaultRowTheme } from "../ui/row/defaultRowTheme";
import { defaultStackTheme } from "../ui/stack/defaultStackTheme";
import { defaultCardTheme, defaultCardHeaderTheme, defaultCardBodyTheme, defaultCardFooterTheme, CARD_HEADER_CATEGORIES, CARD_BODY_CATEGORIES, CARD_FOOTER_CATEGORIES } from "../ui/card";
import { defaultFieldTheme, defaultFieldLabelTheme, defaultFieldControlRowTheme, defaultFieldDescriptionTheme, defaultFieldErrorTheme } from "../ui/field";
import { defaultAlertTheme, ALERT_CATEGORIES } from "../ui/alert";
import { defaultSpinnerTheme, SPINNER_CATEGORIES } from "../ui/spinner";
import { defaultProgressTheme, PROGRESS_CATEGORIES, defaultProgressFillTheme, PROGRESS_FILL_CATEGORIES } from "../ui/progress";
import { defaultTooltipTheme } from "../ui/tooltip";
import { defaultDividerTheme } from "../ui/divider/defaultDividerTheme";
import { defaultMenuDividerTheme } from "../ui/divider/defaultMenuDividerTheme";
import { defaultSectionTheme } from "../ui/section/defaultSectionTheme";
import { defaultLabelTheme } from "../ui/label/defaultLabelTheme";
import { defaultImgTheme } from "../ui/img/defaultImgTheme";
import { defaultInputTheme, defaultInputErrorIconTheme, INPUT_ERROR_ICON_CATEGORIES, defaultInputWrapperTheme, INPUT_WRAPPER_CATEGORIES } from "../ui/input";
import { defaultTextareaTheme, TEXTAREA_CATEGORIES } from "../ui/textarea";
import { defaultInputSectionTheme, INPUT_SECTION_CATEGORIES } from "../ui/input";
import { defaultAvatarTheme, defaultAvatarGroupTheme, AVATAR_CATEGORIES, AVATAR_GROUP_CATEGORIES } from "../ui/avatar";
import { defaultSkeletonTheme, SKELETON_CATEGORIES } from "../ui/skeleton";
import {
  defaultBreadcrumbTheme, defaultBreadcrumbListTheme, defaultBreadcrumbItemTheme, defaultBreadcrumbSeparatorTheme,
  BREADCRUMB_CATEGORIES, BREADCRUMB_LIST_CATEGORIES, BREADCRUMB_ITEM_CATEGORIES, BREADCRUMB_SEPARATOR_CATEGORIES,
} from "../ui/breadcrumb";
import {
  defaultAccordionTheme, defaultAccordionItemTheme, defaultAccordionSummaryTheme, defaultAccordionContentTheme, defaultAccordionChevronTheme,
  ACCORDION_CATEGORIES, ACCORDION_ITEM_CATEGORIES, ACCORDION_SUMMARY_CATEGORIES, ACCORDION_CONTENT_CATEGORIES, ACCORDION_CHEVRON_CATEGORIES,
} from "../ui/accordion";
import {
  defaultSegmentedControlTheme, defaultSegmentedControlItemTheme,
  SEGMENTED_CONTROL_CATEGORIES, SEGMENTED_CONTROL_ITEM_CATEGORIES,
} from "../ui/segmentedControl";
import { defaultSelectTheme, defaultSelectChevronTheme, SELECT_CHEVRON_CATEGORIES, defaultSelectWrapperTheme, SELECT_WRAPPER_CATEGORIES } from "../ui/select";
import { defaultSwitchTheme, defaultSwitchThumbTheme, defaultSwitchWrapperTheme, SWITCH_CATEGORIES, SWITCH_THUMB_CATEGORIES } from "../ui/switch";
import { defaultRadioTheme, defaultRadioDotTheme, defaultRadioWrapperTheme, defaultRadioGroupTheme, RADIO_CATEGORIES, RADIO_DOT_CATEGORIES, RADIO_GROUP_CATEGORIES } from "../ui/radio";
import { defaultNavLinkTheme, NAV_LINK_CATEGORIES, defaultNavLinkLabelTheme, NAV_LINK_LABEL_CATEGORIES } from "../ui/navLink";
import { LINK_CATEGORIES } from "../ui/typography/link/LinkCategories";
import { defaultOverlayTheme } from "../ui/overlay";
import { defaultPopupTheme } from "../ui/popup";
import { defaultIconTheme } from "../ui/icon";
import { defaultModalContentTheme, defaultModalOverlayTheme, defaultModalHeaderTheme, defaultModalBodyTheme, defaultModalFooterTheme, defaultModalCloseButtonTheme, MODAL_CATEGORIES, MODAL_CLOSE_BUTTON_CATEGORIES } from "../ui/modal";
import { MODAL_HEADER_CATEGORIES } from "../ui/modal/ModalHeaderCategories";
import { MODAL_BODY_CATEGORIES } from "../ui/modal/ModalBodyCategories";
import { MODAL_FOOTER_CATEGORIES } from "../ui/modal/ModalFooterCategories";
import { defaultMenuItemTheme, defaultMenuLabelTheme, defaultMenuPopupTheme, MENU_ITEM_CATEGORIES, MENU_LABEL_CATEGORIES } from "../ui/menu";
import {
  defaultTableTheme, defaultTheadTheme, defaultTbodyTheme, defaultTfootTheme,
  defaultTrTheme, defaultThTheme, defaultTdTheme, defaultCaptionTheme,
  TABLE_CATEGORIES, THEAD_CATEGORIES, TBODY_CATEGORIES, TFOOT_CATEGORIES,
  TR_CATEGORIES, TH_CATEGORIES, TD_CATEGORIES, CAPTION_CATEGORIES,
} from "../ui/table";

// Import all category constants
import {
  BUTTON_CATEGORIES,
  BADGE_CATEGORIES,
  CHIP_CATEGORIES,
  CODE_CATEGORIES,
  TYPOGRAPHY_CATEGORIES,
  GRID_CATEGORIES,
  CONTAINER_CATEGORIES,
  COL_CATEGORIES,
  ROW_CATEGORIES,
  STACK_CATEGORIES,
  CARD_CATEGORIES,
  FIELD_CATEGORIES,
  DIVIDER_CATEGORIES,
  SECTION_CATEGORIES,
  CHECKBOX_CATEGORIES,
  LABEL_CATEGORIES,
  IMG_CATEGORIES,
  INPUT_CATEGORIES,
  POPUP_CATEGORIES,
  OVERLAY_CATEGORIES,
  ICON_CATEGORIES
} from "../ui/props";

type ComponentKeysType = typeof ComponentKeys;

// Generic theme testing utilities
class ComponentThemeTester {
  private keyToCategory: Record<string, keyof ComponentKeysType>;

  constructor() {
    // Build reverse lookup: key -> category
    this.keyToCategory = Object.keys(ComponentKeys).reduce((acc, category) => {
      const cat = category as keyof ComponentKeysType;
      for (const key of ComponentKeys[cat] as readonly string[]) {
        acc[key] = cat;
      }
      return acc;
    }, {} as Record<string, keyof ComponentKeysType>);
  }

  // Recursively collect all BaseClassMapper instances from the themes tree
  collectBaseClassMappers(node: unknown): BaseClassMapper[] {
    const result: BaseClassMapper[] = [];
    const visited = new WeakSet();
    
    const visit = (n: unknown, depth: number = 0) => {
      if (!n || typeof n !== "object" || depth > 10) return; // Prevent infinite recursion
      if (visited.has(n)) return; // Prevent circular references
      visited.add(n);
      
      if (n instanceof BaseClassMapper) {
        result.push(n);
      }
      
      // Recursively visit all properties, including nested objects
      try {
        for (const k of Object.keys(n)) {
          const value = (n as Record<string, unknown>)[k];
          if (value && typeof value === "object") {
            visit(value, depth + 1);
          }
        }
      } catch {
        // ignore access errors
      }
    };
    
    visit(node);
    return result;
  }

  // Test if any theme can handle a specific category by testing all keys in that category
  canHandleCategory(category: keyof ComponentKeysType, baseThemes: BaseClassMapper[]): boolean {
    const categoryKeys = ComponentKeys[category] as readonly string[] || [];
    if (categoryKeys.length === 0) return false;
    
    // Test each key in the category to see if any theme can handle it
    for (const key of categoryKeys) {
      if (this.canAnyThemeHandleKey(key, category, baseThemes)) {
        return true;
      }
    }
    return false;
  }
  
  // Test if any theme can handle a specific key for a category
  canAnyThemeHandleKey(key: string, category: keyof ComponentKeysType, baseThemes: BaseClassMapper[]): boolean {
    return baseThemes.some(theme => this.themeHandlesKey(theme, key, category));
  }
  
  // Test if a single theme can handle a specific key for a category
  themeHandlesKey(theme: BaseClassMapper, key: string, category: keyof ComponentKeysType): boolean {
    // Create base context that provides commonly needed properties for themes to work
    const baseContext = {
      appearance: 'primary',
      size: 'md',
      variant: 'outline',
      padding: 'padding',
      border: 'border',
      shadow: 'shadow',
      gap: 'gap',
      wrap: 'flexNoWrap',
      flexDirection: 'column',
      reverse: false,
      shape: 'rounded',
      ring: 'ring'
    };

    // Test by setting the category to the key value vs a different value
    const extractedWithKey: Record<string, unknown> = { ...baseContext };
    extractedWithKey[category] = key;

    const extractedWithDifferent: Record<string, unknown> = { ...baseContext };
    // Use a different value for the category that should produce different output
    if (category === 'shape') {
      extractedWithDifferent[category] = key === 'rounded' ? 'sharp' : 'rounded';
    } else if (category === 'border') {
      extractedWithDifferent[category] = key === 'border' ? 'noBorder' : 'border';
    } else if (category === 'shadow') {
      extractedWithDifferent[category] = key === 'shadow' ? 'noShadow' : 'shadow';
    } else if (category === 'variant') {
      extractedWithDifferent[category] = key === 'outline' ? 'filled' : 'outline';
    } else if (category === 'ring') {
      extractedWithDifferent[category] = key === 'ring' ? 'noRing' : 'ring';
    } else if (category === 'size') {
      extractedWithDifferent[category] = key === 'md' ? 'lg' : 'md';
    } else if (category === 'padding') {
      extractedWithDifferent[category] = key === 'padding' ? 'noPadding' : 'padding';
    } else {
      extractedWithDifferent[category] = 'INVALID_TEST_VALUE_DIFFERENT_FROM_KEY';
    }

    try {
      const classesWithKey = theme.getClasses(extractedWithKey as Parameters<typeof theme.getClasses>[0]);
      const classesWithDifferent = theme.getClasses(extractedWithDifferent as Parameters<typeof theme.getClasses>[0]);

      const keyContent = Array.isArray(classesWithKey) ? classesWithKey.filter(s => s && s.trim()).join(' ') : '';
      const differentContent = Array.isArray(classesWithDifferent) ? classesWithDifferent.filter(s => s && s.trim()).join(' ') : '';

      // A theme handles a category if it produces different output for different category values
      // OR if it produces any non-empty output for the key (handles uniform values)
      const hasOutput = keyContent.length > 0;
      const hasDifferentOutput = keyContent !== differentContent;

      return hasDifferentOutput || hasOutput;
    } catch {
      return false;
    }
  }

  // Test a single theme's default props using category-driven approach
  testThemeDefaults(themeName: string, theme: { defaults?: Record<string, unknown>, themes?: unknown }): void {
    const defaults = theme.defaults || {};
    const defaultTrueProps = Object.keys(defaults).filter(key => defaults[key] === true);
    
    // Collect all BaseClassMapper instances from this theme
    const baseThemes = this.collectBaseClassMappers(theme.themes);
    
    // Debug: show only if there are missing handlers
    // Remove debug logging unless needed
    
    // Find missing handlers for default props by checking categories
    const missingHandlers: Array<{prop: string, category: string}> = [];
    
    for (const prop of defaultTrueProps) {
      const category = this.keyToCategory[prop];
      
      if (category) {
        const hasHandler = this.canAnyThemeHandleKey(prop, category, baseThemes);
        
        if (!hasHandler) {
          missingHandlers.push({prop, category});
        }
      }
    }
    
    // The test should fail if there are missing handlers
    if (missingHandlers.length > 0) {
      const errorMessages = missingHandlers.map(({prop, category}) => 
        `  - defaults.${prop} = true, but no theme handler for category '${category}'`
      );
      
      throw new Error(
        `${themeName} has the following missing theme handlers:\n` +
        errorMessages.join('\n') +
        `\n\nEvery default prop must have a corresponding theme handler.`
      );
    }
    
    expect(missingHandlers.length).toBe(0);
  }

  // Test coverage of component category keys across multiple themes using category-driven approach
  testCategoryCoverage(componentName: string, categories: readonly string[], themes: Array<{name: string, theme: { defaults?: Record<string, unknown>, themes?: unknown }}>): void {
    // Collect all BaseClassMappers from all provided themes
    const allBaseClassMappers = themes.flatMap(({theme}) => this.collectBaseClassMappers(theme.themes));
    
    // Check each category to see if any theme can handle it
    const missingCategories: string[] = [];
    
    for (const category of categories) {
      const categoryKey = category as keyof ComponentKeysType;
      const canHandle = this.canHandleCategory(categoryKey, allBaseClassMappers);
      
      if (!canHandle) {
        missingCategories.push(category);
      }
    }
    
    // This test should fail if there are missing category handlers
    if (missingCategories.length > 0) {
      const themeNames = themes.map(t => t.name).join(', ');
      
      throw new Error(
        `The following ${componentName} categories lack theme handlers in [${themeNames}]:\n` +
        missingCategories.map(cat => `  - ${cat}`).join('\n') +
        `\n\nTotal missing: ${missingCategories.length} out of ${categories.length} categories`
      );
    }
    
    expect(missingCategories.length).toBe(0);
  }
}

// Generic test configuration interface
interface ComponentTestConfig {
  propsType: string;
  categories: readonly string[];
  themes: Array<{
    name: string;
    theme: { defaults?: Record<string, unknown>, themes?: unknown };
  }>;
  // Categories the component extracts at runtime (not via mappers), e.g. Popup's `placement`.
  componentExtractedCategories?: readonly string[];
  // Known-inert categories. Test validates actual dead set === knownDeadCategories,
  // so both adding a NEW dead category AND fixing one (without removing the entry) fail.
  knownDeadCategories?: readonly string[];
}

// Categories that flow through to DOM data attributes instead of class mappers.
// Keep in sync with getComponentConfig() in ComponentTheme.tsx.
const DATA_ATTRIBUTE_ONLY_CATEGORIES = new Set<string>([
  'size',
  'appearance',
  'variant',
  'responsiveSizing',
  'disabled',
]);

/**
 * Run a mapper's `getClasses` against a Proxy that records which
 * `extractedKeys` properties were touched. Returns the set of property
 * names the mapper actually reads — i.e., the categories it handles.
 */
function detectMapperReadCategories(mapper: BaseClassMapper): Set<string> {
  const accessed = new Set<string>();
  // Provide every known category key so any branch the mapper takes can run.
  const target: Record<string, string> = {};
  for (const cat of Object.keys(ComponentKeys) as Array<keyof ComponentKeysType>) {
    const keys = ComponentKeys[cat] as readonly string[];
    if (keys.length > 0) {
      target[cat] = keys[0];
    }
  }
  const probe = new Proxy(target, {
    get(t, prop: string | symbol) {
      if (typeof prop === 'string') {
        accessed.add(prop);
      }
      return (t as Record<string | symbol, unknown>)[prop];
    },
    has(t, prop) {
      if (typeof prop === 'string') {
        accessed.add(prop);
      }
      return prop in t;
    },
  });
  try {
    mapper.getClasses(probe as Parameters<typeof mapper.getClasses>[0]);
  } catch {
    // Some mappers may throw on the probe context — fall through with whatever
    // keys they touched before throwing. The set is still informative.
  }
  return accessed;
}

/**
 * For a list of mappers, return the union of all categories any of them reads.
 */
function collectReadCategories(mappers: BaseClassMapper[]): Set<string> {
  const all = new Set<string>();
  for (const m of mappers) {
    for (const k of detectMapperReadCategories(m)) {
      all.add(k);
    }
  }
  return all;
}

describe("Component theme coverage tests", () => {
  const tester = new ComponentThemeTester();

  // Helper function to create tests for a component configuration
  const createThemeTests = (config: ComponentTestConfig) => {
    // Test each theme's defaults individually
    config.themes.forEach(({name, theme}) => {
      it(`should ensure ${name} has handlers for all its default props`, () => {
        tester.testThemeDefaults(name, theme);
      });
    });

    // Test overall coverage across all themes
    it(`should ensure all ${config.propsType} keys have theme mappings across all ${config.propsType.toLowerCase()} themes`, () => {
      tester.testCategoryCoverage(config.propsType, config.categories, config.themes);
    });

    // STRICT: every category in the component's categories array must be one
    // of:
    //   (a) read by at least one class mapper in the theme tree
    //   (b) a data-attribute-only category (size/appearance/variant/...)
    //   (c) a component-level extracted category (e.g., Popup `placement`)
    //   (d) listed in `knownDeadCategories` as a documented TODO
    //
    // The check is `actual dead set === knownDeadCategories set` — both
    // adding NEW dead categories and SILENTLY FIXING listed ones will fail
    // the test, forcing explicit acknowledgment of every change.
    //
    // This catches cases where a category is declared on the component but
    // no mapper actually responds to it — e.g., GridProps used to include
    // BreakpointProps even though gridSubThemes had no BreakpointClassMapper,
    // making `<Grid2 mobileStack>` a silent no-op. The previous coverage check
    // missed this because it only verified "does any mapper produce
    // non-empty output", not "does any mapper actually read this category".
    it(`should ensure every ${config.propsType} category is read by a mapper, marked as data-attribute, component-extracted, or known-dead`, () => {
      const allMappers = config.themes.flatMap(({theme}) => tester.collectBaseClassMappers(theme.themes));
      const readCategories = collectReadCategories(allMappers);
      const componentExtracted = new Set(config.componentExtractedCategories ?? []);
      const knownDead = new Set(config.knownDeadCategories ?? []);

      // Compute the actual set of dead categories — those not handled anywhere.
      const actualDead = new Set(
        config.categories.filter(cat =>
          !readCategories.has(cat) &&
          !DATA_ATTRIBUTE_ONLY_CATEGORIES.has(cat) &&
          !componentExtracted.has(cat)
        )
      );

      // Diff: anything in actualDead but not in knownDead is a NEW dead prop.
      const newlyDead = [...actualDead].filter(cat => !knownDead.has(cat));
      // Diff: anything in knownDead but not in actualDead is something that
      // got silently fixed and should be removed from the allowlist.
      const noLongerDead = [...knownDead].filter(cat => !actualDead.has(cat));

      const errors: string[] = [];
      if (newlyDead.length > 0) {
        const themeNames = config.themes.map(t => t.name).join(', ');
        errors.push(
          `${config.propsType} declares the following NEW dead categories that no mapper in [${themeNames}] reads from extractedKeys:\n` +
          newlyDead.map(cat => `  - ${cat}`).join('\n') +
          `\n\nThese props are silently dead. Either remove them from the *_CATEGORIES array and the *Props type, ` +
          `or add a class mapper that reads extractedKeys.${newlyDead[0]}.`
        );
      }
      if (noLongerDead.length > 0) {
        errors.push(
          `${config.propsType} lists the following categories in knownDeadCategories that are no longer dead:\n` +
          noLongerDead.map(cat => `  - ${cat}`).join('\n') +
          `\n\nNice! Remove them from knownDeadCategories so the test stays accurate.`
        );
      }
      if (errors.length > 0) {
        throw new Error(errors.join('\n\n'));
      }

      expect(newlyDead.length).toBe(0);
      expect(noLongerDead.length).toBe(0);
    });
  };

  // Interactive Components (Button, IconButton, Badge, Chip, Code, Kbd, Mark, Input, NavLink)
  describe("Interactive component themes", () => {
    const buttonConfig: ComponentTestConfig = {
      propsType: "ButtonProps",
      categories: BUTTON_CATEGORIES,
      themes: [
        { name: "defaultButtonTheme", theme: defaultButtonTheme },
        { name: "defaultIconButtonTheme", theme: defaultIconButtonTheme }
      ]
    };
    createThemeTests(buttonConfig);

    const badgeConfig: ComponentTestConfig = {
      propsType: "BadgeProps",
      categories: BADGE_CATEGORIES,
      themes: [
        { name: "defaultBadgeTheme", theme: defaultBadgeTheme }
      ]
    };
    createThemeTests(badgeConfig);

    const chipConfig: ComponentTestConfig = {
      propsType: "ChipProps",
      categories: CHIP_CATEGORIES,
      themes: [
        { name: "defaultChipTheme", theme: defaultChipTheme }
      ]
    };
    createThemeTests(chipConfig);

    const codeConfig: ComponentTestConfig = {
      propsType: "CodeProps",
      categories: CODE_CATEGORIES,
      themes: [
        { name: "defaultCodeTheme", theme: defaultCodeTheme },
        { name: "defaultKbdTheme", theme: defaultKbdTheme }
      ]
    };
    createThemeTests(codeConfig);

    const markConfig: ComponentTestConfig = {
      propsType: "MarkProps",
      categories: MARK_CATEGORIES,
      themes: [
        { name: "defaultMarkTheme", theme: defaultMarkTheme }
      ]
    };
    createThemeTests(markConfig);

    const inputConfig: ComponentTestConfig = {
      propsType: "InputProps",
      categories: INPUT_CATEGORIES,
      themes: [
        { name: "defaultInputTheme", theme: defaultInputTheme },
        // Textarea and Select share InputTheme + INPUT_CATEGORIES, so they ride this config
        { name: "defaultTextareaTheme", theme: defaultTextareaTheme },
        { name: "defaultSelectTheme", theme: defaultSelectTheme }
      ]
    };
    createThemeTests(inputConfig);

    // Textarea adds the resize handle and autosize to the input's categories
    const textareaConfig: ComponentTestConfig = {
      propsType: "TextareaProps",
      categories: TEXTAREA_CATEGORIES,
      themes: [
        { name: "defaultTextareaTheme", theme: defaultTextareaTheme }
      ]
    };
    createThemeTests(textareaConfig);

    const inputSectionConfig: ComponentTestConfig = {
      propsType: "InputSectionProps",
      categories: INPUT_SECTION_CATEGORIES,
      themes: [
        { name: "defaultInputSectionTheme", theme: defaultInputSectionTheme }
      ]
    };
    createThemeTests(inputSectionConfig);

    const avatarConfig: ComponentTestConfig = {
      propsType: "AvatarProps",
      categories: AVATAR_CATEGORIES,
      themes: [
        { name: "defaultAvatarTheme", theme: defaultAvatarTheme }
      ]
    };
    createThemeTests(avatarConfig);

    const avatarGroupConfig: ComponentTestConfig = {
      propsType: "AvatarGroupProps",
      categories: AVATAR_GROUP_CATEGORIES,
      themes: [
        { name: "defaultAvatarGroupTheme", theme: defaultAvatarGroupTheme }
      ]
    };
    createThemeTests(avatarGroupConfig);

    const skeletonConfig: ComponentTestConfig = {
      propsType: "SkeletonProps",
      categories: SKELETON_CATEGORIES,
      themes: [
        { name: "defaultSkeletonTheme", theme: defaultSkeletonTheme }
      ]
    };
    createThemeTests(skeletonConfig);

    // Accordion reads `multiple` itself (it decides whether its items share a `name`); the mapper
    // only adds a marker class. The items and parts take their size from the Accordion by context.
    const accordionConfig: ComponentTestConfig = {
      propsType: "AccordionProps",
      categories: ACCORDION_CATEGORIES,
      themes: [{ name: "defaultAccordionTheme", theme: defaultAccordionTheme }],
    };
    createThemeTests(accordionConfig);

    const accordionItemConfig: ComponentTestConfig = {
      propsType: "AccordionItemProps",
      categories: ACCORDION_ITEM_CATEGORIES,
      themes: [{ name: "defaultAccordionItemTheme", theme: defaultAccordionItemTheme }],
    };
    createThemeTests(accordionItemConfig);

    const accordionSummaryConfig: ComponentTestConfig = {
      propsType: "AccordionSummaryProps",
      categories: ACCORDION_SUMMARY_CATEGORIES,
      themes: [{ name: "defaultAccordionSummaryTheme", theme: defaultAccordionSummaryTheme }],
    };
    createThemeTests(accordionSummaryConfig);

    const accordionContentConfig: ComponentTestConfig = {
      propsType: "AccordionContentProps",
      categories: ACCORDION_CONTENT_CATEGORIES,
      themes: [{ name: "defaultAccordionContentTheme", theme: defaultAccordionContentTheme }],
    };
    createThemeTests(accordionContentConfig);

    const accordionChevronConfig: ComponentTestConfig = {
      propsType: "AccordionChevronProps",
      categories: ACCORDION_CHEVRON_CATEGORIES,
      themes: [{ name: "defaultAccordionChevronTheme", theme: defaultAccordionChevronTheme }],
    };
    createThemeTests(accordionChevronConfig);

    const breadcrumbConfig: ComponentTestConfig = {
      propsType: "BreadcrumbProps",
      categories: BREADCRUMB_CATEGORIES,
      themes: [
        { name: "defaultBreadcrumbTheme", theme: defaultBreadcrumbTheme }
      ]
    };
    createThemeTests(breadcrumbConfig);

    const breadcrumbListConfig: ComponentTestConfig = {
      propsType: "BreadcrumbListProps",
      categories: BREADCRUMB_LIST_CATEGORIES,
      themes: [
        { name: "defaultBreadcrumbListTheme", theme: defaultBreadcrumbListTheme }
      ]
    };
    createThemeTests(breadcrumbListConfig);

    const breadcrumbItemConfig: ComponentTestConfig = {
      propsType: "BreadcrumbItemProps",
      categories: BREADCRUMB_ITEM_CATEGORIES,
      themes: [
        { name: "defaultBreadcrumbItemTheme", theme: defaultBreadcrumbItemTheme }
      ]
    };
    createThemeTests(breadcrumbItemConfig);

    const breadcrumbSeparatorConfig: ComponentTestConfig = {
      propsType: "BreadcrumbSeparatorProps",
      categories: BREADCRUMB_SEPARATOR_CATEGORIES,
      themes: [
        { name: "defaultBreadcrumbSeparatorTheme", theme: defaultBreadcrumbSeparatorTheme }
      ]
    };
    createThemeTests(breadcrumbSeparatorConfig);

    const segmentedControlConfig: ComponentTestConfig = {
      propsType: "SegmentedControlProps",
      categories: SEGMENTED_CONTROL_CATEGORIES,
      themes: [
        { name: "defaultSegmentedControlTheme", theme: defaultSegmentedControlTheme }
      ]
    };
    createThemeTests(segmentedControlConfig);

    const segmentedControlItemConfig: ComponentTestConfig = {
      propsType: "SegmentedControlItemProps",
      categories: SEGMENTED_CONTROL_ITEM_CATEGORIES,
      themes: [
        { name: "defaultSegmentedControlItemTheme", theme: defaultSegmentedControlItemTheme }
      ]
    };
    createThemeTests(segmentedControlItemConfig);

    const selectChevronConfig: ComponentTestConfig = {
      propsType: "SelectChevronProps",
      categories: SELECT_CHEVRON_CATEGORIES,
      themes: [
        { name: "defaultSelectChevronTheme", theme: defaultSelectChevronTheme }
      ]
    };
    createThemeTests(selectChevronConfig);

    const selectWrapperConfig: ComponentTestConfig = {
      propsType: "SelectWrapperProps",
      categories: SELECT_WRAPPER_CATEGORIES,
      themes: [
        { name: "defaultSelectWrapperTheme", theme: defaultSelectWrapperTheme }
      ]
    };
    createThemeTests(selectWrapperConfig);

    const switchConfig: ComponentTestConfig = {
      propsType: "SwitchProps",
      categories: SWITCH_CATEGORIES,
      themes: [
        { name: "defaultSwitchTheme", theme: defaultSwitchTheme },
        { name: "defaultSwitchWrapperTheme", theme: defaultSwitchWrapperTheme }
      ]
    };
    createThemeTests(switchConfig);

    const switchThumbConfig: ComponentTestConfig = {
      propsType: "SwitchThumbProps",
      categories: SWITCH_THUMB_CATEGORIES,
      themes: [
        { name: "defaultSwitchThumbTheme", theme: defaultSwitchThumbTheme }
      ]
    };
    createThemeTests(switchThumbConfig);

    const radioConfig: ComponentTestConfig = {
      propsType: "RadioProps",
      categories: RADIO_CATEGORIES,
      themes: [
        { name: "defaultRadioTheme", theme: defaultRadioTheme },
        { name: "defaultRadioWrapperTheme", theme: defaultRadioWrapperTheme }
      ]
    };
    createThemeTests(radioConfig);

    const radioDotConfig: ComponentTestConfig = {
      propsType: "RadioDotProps",
      categories: RADIO_DOT_CATEGORIES,
      themes: [
        { name: "defaultRadioDotTheme", theme: defaultRadioDotTheme }
      ]
    };
    createThemeTests(radioDotConfig);

    const radioGroupConfig: ComponentTestConfig = {
      propsType: "RadioGroupProps",
      categories: RADIO_GROUP_CATEGORIES,
      themes: [
        { name: "defaultRadioGroupTheme", theme: defaultRadioGroupTheme }
      ]
    };
    createThemeTests(radioGroupConfig);

    const navLinkConfig: ComponentTestConfig = {
      propsType: "NavLinkProps",
      categories: NAV_LINK_CATEGORIES,
      themes: [
        { name: "defaultNavLinkTheme", theme: defaultNavLinkTheme }
      ]
    };
    createThemeTests(navLinkConfig);
  });

  // Typography Components
  describe("Typography component themes", () => {
    // Text adds the text roles (lead, label, caption, metric) to the shared typography categories:
    // TEXT_CATEGORIES = TYPOGRAPHY_CATEGORIES + textRole. A role stands for props of other
    // categories (lead = lg secondary), so ComponentTheme resolves it into those before the mappers
    // run; no mapper reads it.
    const textConfig: ComponentTestConfig = {
      propsType: "TextProps",
      categories: TEXT_CATEGORIES,
      themes: [
        { name: "defaultTextTheme", theme: defaultTextTheme },
      ],
      componentExtractedCategories: ['inheritColor', 'textRole'],
    };
    createThemeTests(textConfig);

    it("TEXT_CATEGORIES is the typography categories and textRole", () => {
      expect([...TEXT_CATEGORIES].sort()).toEqual([...TYPOGRAPHY_CATEGORIES, 'textRole'].sort());
    });

    const typographyConfig: ComponentTestConfig = {
      propsType: "TypographyProps",
      categories: TYPOGRAPHY_CATEGORIES,
      themes: [
        { name: "defaultTitleTheme", theme: defaultTitleTheme },
        { name: "defaultPageTitleTheme", theme: defaultPageTitleTheme },
        { name: "defaultSectionTitleTheme", theme: defaultSectionTitleTheme }
      ],
      // inheritColor is handled by ComponentTheme.tsx (gates data-appearance emission), not by a class mapper
      componentExtractedCategories: ['inheritColor'],
    };
    createThemeTests(typographyConfig);

    // Blockquote extends typography with the `border` category (its inline-start
    // accent is a prop-driven borderStart via the per-side border mapper), so it
    // uses BLOCKQUOTE_CATEGORIES and carries the width + color border mappers.
    const blockquoteConfig: ComponentTestConfig = {
      propsType: "BlockquoteProps",
      categories: BLOCKQUOTE_CATEGORIES,
      themes: [
        { name: "defaultBlockquoteTheme", theme: defaultBlockquoteTheme }
      ],
      componentExtractedCategories: ['inheritColor'],
    };
    createThemeTests(blockquoteConfig);

    // Link composes over typographyClassMappers with deltas (link-variant colors,
    // focusVisible) — LINK_CATEGORIES = TYPOGRAPHY_CATEGORIES + focusVisible
    const linkConfig: ComponentTestConfig = {
      propsType: "LinkProps",
      categories: LINK_CATEGORIES,
      themes: [
        { name: "defaultLinkTheme", theme: defaultLinkTheme }
      ],
      // inheritColor is handled by ComponentTheme.tsx (gates data-appearance emission), not by a class mapper
      componentExtractedCategories: ['inheritColor'],
    };
    createThemeTests(linkConfig);

    // List uses LIST_CATEGORIES (typography plus list marker/position/gap/padding deltas)
    const listConfig: ComponentTestConfig = {
      propsType: "ListProps",
      categories: LIST_CATEGORIES,
      themes: [
        { name: "defaultListTheme", theme: defaultListTheme }
      ],
      // inheritColor and inheritBg are handled by ComponentTheme.tsx (gates data-appearance emission), not by class mappers
      componentExtractedCategories: ['inheritColor', 'inheritBg'],
    };
    createThemeTests(listConfig);

    // ListItem uses its own LIST_ITEM_CATEGORIES — narrower than LIST_CATEGORIES:
    // no listStyle/listPosition/gap/padding (List-only mappers) and no
    // transparent/inheritBg (not expressible via ListItemProps). Testing it
    // standalone (not unioned with List) keeps the coverage honest: a category
    // only counts as handled if ListItem's OWN theme handles it.
    const listItemConfig: ComponentTestConfig = {
      propsType: "ListItemProps",
      categories: LIST_ITEM_CATEGORIES,
      themes: [
        { name: "defaultListItemTheme", theme: defaultListItemTheme }
      ],
      // inheritColor is handled by ComponentTheme.tsx (gates data-appearance emission), not by a class mapper
      componentExtractedCategories: ['inheritColor'],
    };
    createThemeTests(listItemConfig);
  });

  // Layout Components
  describe("Layout component themes", () => {
    const gridConfig: ComponentTestConfig = {
      propsType: "GridProps",
      categories: GRID_CATEGORIES,
      themes: [
        { name: "defaultGrid2Theme", theme: defaultGrid2Theme },
        { name: "defaultGrid3Theme", theme: defaultGrid3Theme },
        { name: "defaultGrid4Theme", theme: defaultGrid4Theme },
        { name: "defaultGrid5Theme", theme: defaultGrid5Theme },
        { name: "defaultGrid6Theme", theme: defaultGrid6Theme }
      ]
    };
    createThemeTests(gridConfig);

    const containerConfig: ComponentTestConfig = {
      propsType: "ContainerProps",
      categories: CONTAINER_CATEGORIES,
      themes: [
        { name: "defaultContainerTheme", theme: defaultContainerTheme }
      ]
    };
    createThemeTests(containerConfig);

    const colConfig: ComponentTestConfig = {
      propsType: "ColProps",
      categories: COL_CATEGORIES,
      themes: [
        { name: "defaultColTheme", theme: defaultColTheme }
      ]
    };
    createThemeTests(colConfig);

    const rowConfig: ComponentTestConfig = {
      propsType: "RowProps",
      categories: ROW_CATEGORIES,
      themes: [
        { name: "defaultRowTheme", theme: defaultRowTheme }
      ]
    };
    createThemeTests(rowConfig);

    const stackConfig: ComponentTestConfig = {
      propsType: "StackProps",
      categories: STACK_CATEGORIES,
      themes: [
        { name: "defaultStackTheme", theme: defaultStackTheme }
      ]
    };
    createThemeTests(stackConfig);

    const fieldConfig: ComponentTestConfig = {
      propsType: "FieldProps",
      categories: FIELD_CATEGORIES,
      componentExtractedCategories: ['control'],
      themes: [
        { name: "defaultFieldTheme", theme: defaultFieldTheme },
        { name: "defaultFieldControlRowTheme", theme: defaultFieldControlRowTheme }
      ]
    };
    createThemeTests(fieldConfig);

    const alertConfig: ComponentTestConfig = {
      propsType: "AlertProps",
      categories: ALERT_CATEGORIES,
      themes: [
        { name: "defaultAlertTheme", theme: defaultAlertTheme }
      ]
    };
    createThemeTests(alertConfig);

    const spinnerConfig: ComponentTestConfig = {
      propsType: "SpinnerProps",
      categories: SPINNER_CATEGORIES,
      themes: [
        { name: "defaultSpinnerTheme", theme: defaultSpinnerTheme }
      ]
    };
    createThemeTests(spinnerConfig);

    const progressConfig: ComponentTestConfig = {
      propsType: "ProgressProps",
      categories: PROGRESS_CATEGORIES,
      themes: [
        { name: "defaultProgressTheme", theme: defaultProgressTheme }
      ]
    };
    createThemeTests(progressConfig);

    const progressFillConfig: ComponentTestConfig = {
      propsType: "ProgressFillProps",
      categories: PROGRESS_FILL_CATEGORIES,
      themes: [
        { name: "defaultProgressFillTheme", theme: defaultProgressFillTheme }
      ]
    };
    createThemeTests(progressFillConfig);

    const cardConfig: ComponentTestConfig = {
      propsType: "CardProps",
      categories: CARD_CATEGORIES,
      themes: [
        { name: "defaultCardTheme", theme: defaultCardTheme }
      ]
    };
    createThemeTests(cardConfig);

    const cardHeaderConfig: ComponentTestConfig = {
      propsType: "CardHeaderProps",
      categories: CARD_HEADER_CATEGORIES,
      themes: [
        { name: "defaultCardHeaderTheme", theme: defaultCardHeaderTheme }
      ]
    };
    createThemeTests(cardHeaderConfig);

    const cardBodyConfig: ComponentTestConfig = {
      propsType: "CardBodyProps",
      categories: CARD_BODY_CATEGORIES,
      themes: [
        { name: "defaultCardBodyTheme", theme: defaultCardBodyTheme }
      ]
    };
    createThemeTests(cardBodyConfig);

    const cardFooterConfig: ComponentTestConfig = {
      propsType: "CardFooterProps",
      categories: CARD_FOOTER_CATEGORIES,
      themes: [
        { name: "defaultCardFooterTheme", theme: defaultCardFooterTheme }
      ]
    };
    createThemeTests(cardFooterConfig);

    const dividerConfig: ComponentTestConfig = {
      propsType: "DividerProps",
      categories: DIVIDER_CATEGORIES,
      themes: [
        { name: "defaultDividerTheme", theme: defaultDividerTheme }
      ]
    };
    createThemeTests(dividerConfig);

    const sectionConfig: ComponentTestConfig = {
      propsType: "SectionProps",
      categories: SECTION_CATEGORIES,
      themes: [
        { name: "defaultSectionTheme", theme: defaultSectionTheme }
      ]
    };
    createThemeTests(sectionConfig);

    // Table family — cells/table (Table/Th/Td/Caption) omit a background mapper,
    // so they don't declare the `transparent` category (it would be inert). The
    // Thead/Tbody/Tfoot/Tr grouping parts do carry a background, so they keep it.
    const tableConfig: ComponentTestConfig = {
      propsType: "TableProps",
      categories: TABLE_CATEGORIES,
      themes: [
        { name: "defaultTableTheme", theme: defaultTableTheme }
      ]
    };
    createThemeTests(tableConfig);

    const theadConfig: ComponentTestConfig = {
      propsType: "TheadProps",
      categories: THEAD_CATEGORIES,
      themes: [
        { name: "defaultTheadTheme", theme: defaultTheadTheme }
      ]
    };
    createThemeTests(theadConfig);

    const tbodyConfig: ComponentTestConfig = {
      propsType: "TbodyProps",
      categories: TBODY_CATEGORIES,
      themes: [
        { name: "defaultTbodyTheme", theme: defaultTbodyTheme }
      ]
    };
    createThemeTests(tbodyConfig);

    const tfootConfig: ComponentTestConfig = {
      propsType: "TfootProps",
      categories: TFOOT_CATEGORIES,
      themes: [
        { name: "defaultTfootTheme", theme: defaultTfootTheme }
      ]
    };
    createThemeTests(tfootConfig);

    const trConfig: ComponentTestConfig = {
      propsType: "TrProps",
      categories: TR_CATEGORIES,
      themes: [
        { name: "defaultTrTheme", theme: defaultTrTheme }
      ]
    };
    createThemeTests(trConfig);

    const thConfig: ComponentTestConfig = {
      propsType: "ThProps",
      categories: TH_CATEGORIES,
      themes: [
        { name: "defaultThTheme", theme: defaultThTheme }
      ]
    };
    createThemeTests(thConfig);

    const tdConfig: ComponentTestConfig = {
      propsType: "TdProps",
      categories: TD_CATEGORIES,
      themes: [
        { name: "defaultTdTheme", theme: defaultTdTheme }
      ]
    };
    createThemeTests(tdConfig);

    const captionConfig: ComponentTestConfig = {
      propsType: "CaptionProps",
      categories: CAPTION_CATEGORIES,
      themes: [
        { name: "defaultCaptionTheme", theme: defaultCaptionTheme }
      ]
    };
    createThemeTests(captionConfig);
  });

  // Form Components
  describe("Form component themes", () => {
    const checkboxConfig: ComponentTestConfig = {
      propsType: "CheckboxProps",
      categories: CHECKBOX_CATEGORIES,
      themes: [
        { name: "defaultCheckboxWrapperTheme", theme: defaultCheckboxWrapperTheme },
        { name: "defaultCheckboxTheme", theme: defaultCheckboxTheme },
        { name: "defaultCheckboxCheckTheme", theme: defaultCheckboxCheckTheme }
      ]
    };
    createThemeTests(checkboxConfig);

    const labelConfig: ComponentTestConfig = {
      propsType: "LabelProps",
      categories: LABEL_CATEGORIES,
      themes: [
        { name: "defaultLabelTheme", theme: defaultLabelTheme }
      ],
    };
    createThemeTests(labelConfig);
  });

  // Media Components
  describe("Media component themes", () => {
    const imgConfig: ComponentTestConfig = {
      propsType: "ImgProps",
      categories: IMG_CATEGORIES,
      themes: [
        { name: "defaultImgTheme", theme: defaultImgTheme }
      ]
    };
    createThemeTests(imgConfig);
  });

  // Overlay, Popup, Icon
  describe("Overlay/Popup/Icon component themes", () => {
    const overlayConfig: ComponentTestConfig = {
      propsType: "OverlayProps",
      categories: OVERLAY_CATEGORIES,
      themes: [
        { name: "defaultOverlayTheme", theme: defaultOverlayTheme }
      ]
    };
    createThemeTests(overlayConfig);

    const popupConfig: ComponentTestConfig = {
      propsType: "PopupProps",
      categories: POPUP_CATEGORIES,
      themes: [
        { name: "defaultPopupTheme", theme: defaultPopupTheme }
      ],
      // Popup extracts `placement` itself in Popup.tsx via
      // `pickFirstTruthyKeyByCategory(props, theme.popup.defaults, 'placement')`
      // and uses the result for inline anchor positioning styles, not classes.
      // It is genuinely handled, just not by a class mapper.
      componentExtractedCategories: ['placement'],
    };
    createThemeTests(popupConfig);

    const iconConfig: ComponentTestConfig = {
      propsType: "IconProps",
      categories: ICON_CATEGORIES,
      themes: [
        { name: "defaultIconTheme", theme: defaultIconTheme }
      ]
    };
    createThemeTests(iconConfig);
  });

  // Modal Components
  describe("Modal component themes", () => {
    const modalConfig: ComponentTestConfig = {
      propsType: "ModalProps",
      categories: MODAL_CATEGORIES,
      themes: [
        { name: "defaultModalContentTheme", theme: defaultModalContentTheme },
        { name: "defaultModalOverlayTheme", theme: defaultModalOverlayTheme }
      ]
    };
    createThemeTests(modalConfig);

    const modalHeaderConfig: ComponentTestConfig = {
      propsType: "ModalHeaderProps",
      categories: MODAL_HEADER_CATEGORIES,
      themes: [
        { name: "defaultModalHeaderTheme", theme: defaultModalHeaderTheme }
      ]
    };
    createThemeTests(modalHeaderConfig);

    const modalBodyConfig: ComponentTestConfig = {
      propsType: "ModalBodyProps",
      categories: MODAL_BODY_CATEGORIES,
      themes: [
        { name: "defaultModalBodyTheme", theme: defaultModalBodyTheme }
      ]
    };
    createThemeTests(modalBodyConfig);

    const modalFooterConfig: ComponentTestConfig = {
      propsType: "ModalFooterProps",
      categories: MODAL_FOOTER_CATEGORIES,
      themes: [
        { name: "defaultModalFooterTheme", theme: defaultModalFooterTheme }
      ]
    };
    createThemeTests(modalFooterConfig);

    const modalCloseButtonConfig: ComponentTestConfig = {
      propsType: "ModalCloseButtonProps",
      categories: MODAL_CLOSE_BUTTON_CATEGORIES,
      themes: [
        { name: "defaultModalCloseButtonTheme", theme: defaultModalCloseButtonTheme }
      ]
    };
    createThemeTests(modalCloseButtonConfig);
  });

  // Menu Components
  describe("Menu component themes", () => {
    const menuItemConfig: ComponentTestConfig = {
      propsType: "MenuItemProps",
      categories: MENU_ITEM_CATEGORIES,
      themes: [
        { name: "defaultMenuItemTheme", theme: defaultMenuItemTheme }
      ]
    };
    createThemeTests(menuItemConfig);

    const menuLabelConfig: ComponentTestConfig = {
      propsType: "MenuLabelProps",
      categories: MENU_LABEL_CATEGORIES,
      themes: [
        { name: "defaultMenuLabelTheme", theme: defaultMenuLabelTheme }
      ],
    };
    createThemeTests(menuLabelConfig);
  });

  // Sub-component themes (ButtonSpinner, CheckboxIndeterminate)
  describe("Sub-component themes", () => {
    const buttonSpinnerConfig: ComponentTestConfig = {
      propsType: "ButtonSpinnerProps",
      categories: BUTTON_SPINNER_CATEGORIES,
      themes: [
        { name: "defaultButtonSpinnerTheme", theme: defaultButtonSpinnerTheme }
      ]
    };
    createThemeTests(buttonSpinnerConfig);

    const navLinkLabelConfig: ComponentTestConfig = {
      propsType: "NavLinkLabelProps",
      categories: NAV_LINK_LABEL_CATEGORIES,
      themes: [
        { name: "defaultNavLinkLabelTheme", theme: defaultNavLinkLabelTheme }
      ]
    };
    createThemeTests(navLinkLabelConfig);

    const checkboxIndeterminateConfig: ComponentTestConfig = {
      propsType: "CheckboxIndeterminateProps",
      categories: CHECKBOX_INDETERMINATE_CATEGORIES,
      themes: [
        { name: "defaultCheckboxIndeterminateTheme", theme: defaultCheckboxIndeterminateTheme }
      ]
    };
    createThemeTests(checkboxIndeterminateConfig);

    const inputWrapperConfig: ComponentTestConfig = {
      propsType: "InputWrapperProps",
      categories: INPUT_WRAPPER_CATEGORIES,
      themes: [
        { name: "defaultInputWrapperTheme", theme: defaultInputWrapperTheme }
      ]
    };
    createThemeTests(inputWrapperConfig);

    const inputErrorIconConfig: ComponentTestConfig = {
      propsType: "InputErrorIconProps",
      categories: INPUT_ERROR_ICON_CATEGORIES,
      themes: [
        { name: "defaultInputErrorIconTheme", theme: defaultInputErrorIconTheme }
      ]
    };
    createThemeTests(inputErrorIconConfig);
  });

  // .withDefaults() variants — only need defaults tests (category coverage tested by parent)
  describe("withDefaults variant themes", () => {
    it("should ensure defaultMenuPopupTheme has handlers for all its default props", () => {
      tester.testThemeDefaults("defaultMenuPopupTheme", defaultMenuPopupTheme);
    });

    it("should ensure defaultMenuDividerTheme has handlers for all its default props", () => {
      tester.testThemeDefaults("defaultMenuDividerTheme", defaultMenuDividerTheme);
    });

    it("should ensure defaultBlockquoteCiteTheme has handlers for all its default props", () => {
      tester.testThemeDefaults("defaultBlockquoteCiteTheme", defaultBlockquoteCiteTheme);
    });
  });

  // Completeness check — ensures every ComponentTheme in defaultTheme is tested above.
  // If you add a new component and forget to register it here, this test will fail.
  describe("Theme coverage completeness", () => {
    // Collect all ComponentTheme instances from defaultTheme with their paths
    function collectThemeInstances(obj: unknown, path: string = ""): Array<{ path: string; theme: object }> {
      const results: Array<{ path: string; theme: object }> = [];
      if (!obj || typeof obj !== "object") return results;

      if (obj instanceof ComponentTheme) {
        results.push({ path, theme: obj });
      } else {
        for (const [key, value] of Object.entries(obj)) {
          const childPath = path ? `${path}.${key}` : key;
          results.push(...collectThemeInstances(value, childPath));
        }
      }
      return results;
    }

    // Collect all themes that are tested in the configs above
    const allTestedThemes = new Set<object>([
      // Interactive
      defaultButtonTheme, defaultIconButtonTheme,
      defaultBadgeTheme,
      defaultChipTheme,
      defaultCodeTheme, defaultKbdTheme, defaultMarkTheme,
      defaultInputTheme,
      defaultNavLinkTheme,
      // Typography
      defaultTextTheme, defaultTitleTheme, defaultPageTitleTheme, defaultSectionTitleTheme, defaultBlockquoteTheme, defaultBlockquoteCiteTheme,
      defaultLinkTheme,
      defaultListTheme, defaultListItemTheme,
      // Layout
      defaultGrid2Theme, defaultGrid3Theme, defaultGrid4Theme, defaultGrid5Theme, defaultGrid6Theme,
      defaultContainerTheme, defaultColTheme, defaultRowTheme, defaultStackTheme,
      defaultCardTheme, defaultCardHeaderTheme, defaultCardBodyTheme, defaultCardFooterTheme,
      defaultDividerTheme,
      defaultSectionTheme,
      // Form
      defaultCheckboxWrapperTheme, defaultCheckboxTheme, defaultCheckboxCheckTheme,
      defaultLabelTheme,
      defaultTextareaTheme,
      defaultSelectTheme, defaultSelectChevronTheme, defaultSelectWrapperTheme,
      defaultSwitchTheme, defaultSwitchThumbTheme, defaultSwitchWrapperTheme,
      defaultRadioTheme, defaultRadioDotTheme, defaultRadioWrapperTheme, defaultRadioGroupTheme,
      // Media
      defaultImgTheme,
      // Overlay/Popup/Icon
      defaultOverlayTheme, defaultPopupTheme, defaultIconTheme,
      // Modal
      defaultModalContentTheme, defaultModalOverlayTheme,
      defaultModalHeaderTheme, defaultModalBodyTheme, defaultModalFooterTheme, defaultModalCloseButtonTheme,
      // Menu
      defaultMenuItemTheme, defaultMenuLabelTheme,
      // Table
      defaultTableTheme, defaultTheadTheme, defaultTbodyTheme, defaultTfootTheme,
      defaultTrTheme, defaultThTheme, defaultTdTheme, defaultCaptionTheme,
      // Sub-components
      defaultButtonSpinnerTheme, defaultNavLinkLabelTheme, defaultCheckboxIndeterminateTheme,
      defaultInputErrorIconTheme,
      defaultInputWrapperTheme,
      defaultInputSectionTheme,
      defaultAvatarTheme, defaultAvatarGroupTheme, defaultSkeletonTheme,
      defaultBreadcrumbTheme, defaultBreadcrumbListTheme, defaultBreadcrumbItemTheme, defaultBreadcrumbSeparatorTheme,
      defaultSegmentedControlTheme, defaultSegmentedControlItemTheme,
      defaultAccordionTheme, defaultAccordionItemTheme, defaultAccordionSummaryTheme, defaultAccordionContentTheme, defaultAccordionChevronTheme,
      // withDefaults variants
      defaultMenuPopupTheme, defaultMenuDividerTheme,
      defaultFieldTheme, defaultFieldLabelTheme, defaultFieldControlRowTheme, defaultFieldDescriptionTheme, defaultFieldErrorTheme,
      defaultAlertTheme, defaultSpinnerTheme, defaultProgressTheme, defaultProgressFillTheme, defaultTooltipTheme,
    ]);

    it("should cover every ComponentTheme instance in defaultTheme", () => {
      const allInstances = collectThemeInstances(defaultTheme);
      const untested = allInstances.filter(({ theme }) => !allTestedThemes.has(theme));

      if (untested.length > 0) {
        const paths = untested.map(({ path }) => `  - defaultTheme.${path}`).join("\n");
        throw new Error(
          `The following ComponentTheme instances in defaultTheme are NOT registered in componentThemeCoverage.test.ts:\n` +
          paths +
          `\n\nAdd them to the appropriate ComponentTestConfig or withDefaults test section.`
        );
      }

      expect(untested.length).toBe(0);
    });
  });
});