/** A category missing from a Props type cannot be used in TypeScript; the compile error names the key. */
import { ComponentKeys, type ComponentCategoryKey } from '../ui/props';
import {
  BUTTON_CATEGORIES, ICON_BUTTON_CATEGORIES, BADGE_CATEGORIES, CHIP_CATEGORIES, CODE_CATEGORIES, KBD_CATEGORIES,
  ICON_CATEGORIES, GRID_CATEGORIES, CONTAINER_CATEGORIES, MARK_CATEGORIES,
  STACK_CATEGORIES, ROW_CATEGORIES,
} from '../ui/props/categoryBuilders';
import type { ButtonProps, ButtonSpinnerProps } from '../ui/button';
import type { IconButtonProps } from '../ui/iconButton';
import type { BadgeProps } from '../ui/badge';
import type { ChipProps } from '../ui/chip';
import type { CodeProps } from '../ui/code';
import type { KbdProps } from '../ui/kbd';
import type { MarkProps } from '../ui/mark';
import type { IconProps } from '../ui/icon';
import type { InputProps, InputSectionProps } from '../ui/input';
import type { TextareaProps } from '../ui/textarea';
import type { SelectProps } from '../ui/select';
import type { AvatarProps, AvatarGroupProps } from '../ui/avatar';
import type { BreadcrumbProps, BreadcrumbItemProps, BreadcrumbListProps, BreadcrumbSeparatorProps } from '../ui/breadcrumb';
import type { DeprecatedBreadcrumbVariantProps } from '../ui/breadcrumb/BreadcrumbProps';
import { INPUT_SECTION_CATEGORIES } from '../ui/input/InputSectionCategories';
import { TEXTAREA_CATEGORIES } from '../ui/textarea/TextareaCategories';
import { AVATAR_CATEGORIES } from '../ui/avatar/AvatarCategories';
import { AVATAR_GROUP_CATEGORIES } from '../ui/avatar/AvatarGroupCategories';
import type { SkeletonProps } from '../ui/skeleton';
import { SKELETON_CATEGORIES } from '../ui/skeleton/SkeletonCategories';
import {
  BREADCRUMB_CATEGORIES, BREADCRUMB_LIST_CATEGORIES, BREADCRUMB_ITEM_CATEGORIES, BREADCRUMB_SEPARATOR_CATEGORIES,
} from '../ui/breadcrumb/BreadcrumbCategories';
import type { AccordionProps, AccordionItemProps, AccordionSummaryProps, AccordionContentProps, AccordionChevronProps } from '../ui/accordion';
import {
  ACCORDION_CATEGORIES, ACCORDION_ITEM_CATEGORIES, ACCORDION_SUMMARY_CATEGORIES, ACCORDION_CONTENT_CATEGORIES, ACCORDION_CHEVRON_CATEGORIES,
} from '../ui/accordion/AccordionCategories';
import type { SegmentedControlProps, SegmentedControlItemProps } from '../ui/segmentedControl';
import { SEGMENTED_CONTROL_CATEGORIES, SEGMENTED_CONTROL_ITEM_CATEGORIES } from '../ui/segmentedControl/SegmentedControlCategories';
import type { CheckboxProps, CheckboxCheckProps, CheckboxIndeterminateProps } from '../ui/checkbox';
import type { LabelProps } from '../ui/label';
import type { CardProps, CardHeaderProps, CardBodyProps, CardFooterProps } from '../ui/card';
import type { ColProps } from '../ui/col';
import type { RowProps } from '../ui/row';
import type { StackProps } from '../ui/stack';
import type { SectionProps } from '../ui/section';
import type { ContainerProps } from '../ui/container';
import type { GridProps } from '../ui/grid';
import type { DividerProps } from '../ui/divider';
import type { ImgProps } from '../ui/img';
import type { ModalProps, ModalHeaderProps, ModalBodyProps, ModalFooterProps, ModalCloseButtonProps } from '../ui/modal';
import type { OverlayProps } from '../ui/overlay';
import type { PopupProps } from '../ui/popup';
import type { MenuItemProps, MenuLabelProps } from '../ui/menu';
import type { NavLinkProps, NavLinkLabelProps } from '../ui/navLink';
import type { TypographyProps, LinkProps, ListProps, ListItemProps } from '../ui/typography';
import type { FieldProps } from '../ui/field';
import type { AlertProps } from '../ui/alert';
import type { RadioProps } from '../ui/radio';
import type { SwitchProps } from '../ui/switch';
import type { TooltipProps } from '../ui/tooltip';
import type { NO_EFFECT_ON_FIELD, NO_EFFECT_ON_TEXT_CONTROL } from './utils/noEffectProps';
import type { ProgressProps, ProgressFillProps } from '../ui/progress';
import { PROGRESS_CATEGORIES } from '../ui/progress/ProgressCategories';
import { PROGRESS_FILL_CATEGORIES } from '../ui/progress/ProgressFillCategories';
import { FIELD_CATEGORIES } from '../ui/field/FieldCategories';
import { BUTTON_SPINNER_CATEGORIES } from '../ui/button/ButtonSpinnerCategories';
import { INPUT_CATEGORIES } from '../ui/input/InputCategories';
import { CHECKBOX_CATEGORIES } from '../ui/checkbox/CheckboxCategories';
import { CHECKBOX_CHECK_CATEGORIES } from '../ui/checkbox/CheckboxCheckCategories';
import { CHECKBOX_INDETERMINATE_CATEGORIES } from '../ui/checkbox/CheckboxIndeterminateCategories';
import { LABEL_CATEGORIES } from '../ui/label/LabelCategories';
import { CARD_CATEGORIES } from '../ui/card/CardCategories';
import { CARD_HEADER_CATEGORIES } from '../ui/card/CardHeaderCategories';
import { CARD_BODY_CATEGORIES } from '../ui/card/CardBodyCategories';
import { CARD_FOOTER_CATEGORIES } from '../ui/card/CardFooterCategories';
import { COL_CATEGORIES } from '../ui/col/ColCategories';
import { SECTION_CATEGORIES } from '../ui/section/SectionCategories';
import { DIVIDER_CATEGORIES } from '../ui/divider/DividerCategories';
import { IMG_CATEGORIES } from '../ui/img/ImgCategories';
import { MODAL_CATEGORIES } from '../ui/modal/ModalCategories';
import { MODAL_HEADER_CATEGORIES } from '../ui/modal/ModalHeaderCategories';
import { MODAL_BODY_CATEGORIES } from '../ui/modal/ModalBodyCategories';
import { MODAL_FOOTER_CATEGORIES } from '../ui/modal/ModalFooterCategories';
import { MODAL_CLOSE_BUTTON_CATEGORIES } from '../ui/modal/ModalCloseButtonCategories';
import { OVERLAY_CATEGORIES } from '../ui/overlay/OverlayCategories';
import { POPUP_CATEGORIES } from '../ui/popup/PopupCategories';
import { MENU_ITEM_CATEGORIES } from '../ui/menu/MenuItemCategories';
import { MENU_LABEL_CATEGORIES } from '../ui/menu/MenuLabelCategories';
import { NAV_LINK_CATEGORIES } from '../ui/navLink/NavLinkCategories';
import { NAV_LINK_LABEL_CATEGORIES } from '../ui/navLink/NavLinkLabelCategories';
import { TYPOGRAPHY_CATEGORIES, LIST_CATEGORIES } from '../ui/typography/common/TypographyCategories';
import { LINK_CATEGORIES } from '../ui/typography/link/LinkCategories';
import { LIST_ITEM_CATEGORIES } from '../ui/typography/listItem/ListItemCategories';
import type { TableProps, TheadProps, TbodyProps, TfootProps, TrProps, ThProps, TdProps, CaptionProps } from '../ui/table';
import {
  TABLE_CATEGORIES, THEAD_CATEGORIES, TBODY_CATEGORIES, TFOOT_CATEGORIES,
  TR_CATEGORIES, TH_CATEGORIES, TD_CATEGORIES, CAPTION_CATEGORIES,
} from '../ui/table';

type CategoryFlagKeys<C extends readonly ComponentCategoryKey[]> =
  (typeof ComponentKeys)[C[number]][number];

type AssertCategoriesCovered<P, C extends readonly ComponentCategoryKey[]> =
  [Exclude<CategoryFlagKeys<C>, keyof P>] extends [never]
    ? true
    : Exclude<CategoryFlagKeys<C>, keyof P>;

// A flag in the Props type without a category gives no class and leaks to the DOM. Native attributes are left out.
type AllCategoryFlags = (typeof ComponentKeys)[ComponentCategoryKey][number];
type ExposedFlags<P> = {
  [K in Extract<keyof P, AllCategoryFlags>]-?: true extends P[K] ? K : never;
}[Extract<keyof P, AllCategoryFlags>];
type AssertNoExtraCategoryFlags<P, C extends readonly ComponentCategoryKey[]> =
  [Exclude<ExposedFlags<P>, CategoryFlagKeys<C>>] extends [never]
    ? true
    : Exclude<ExposedFlags<P>, CategoryFlagKeys<C>>;

// a line that does not compile names the flags its Props type lacks
const assertions: true[] = [
  true as AssertCategoriesCovered<ButtonProps, typeof BUTTON_CATEGORIES>,
  true as AssertCategoriesCovered<IconButtonProps, typeof ICON_BUTTON_CATEGORIES>,
  true as AssertCategoriesCovered<BadgeProps, typeof BADGE_CATEGORIES>,
  true as AssertCategoriesCovered<ChipProps, typeof CHIP_CATEGORIES>,
  true as AssertCategoriesCovered<CodeProps, typeof CODE_CATEGORIES>,
  true as AssertCategoriesCovered<KbdProps, typeof KBD_CATEGORIES>,
  true as AssertCategoriesCovered<MarkProps, typeof MARK_CATEGORIES>,
  true as AssertCategoriesCovered<IconProps, typeof ICON_CATEGORIES>,
  true as AssertCategoriesCovered<InputProps, typeof INPUT_CATEGORIES>,
  true as AssertCategoriesCovered<TextareaProps, typeof TEXTAREA_CATEGORIES>,
  true as AssertCategoriesCovered<AvatarProps, typeof AVATAR_CATEGORIES>,
  true as AssertCategoriesCovered<AvatarGroupProps, typeof AVATAR_GROUP_CATEGORIES>,
  true as AssertCategoriesCovered<SkeletonProps, typeof SKELETON_CATEGORIES>,
  true as AssertCategoriesCovered<BreadcrumbProps, typeof BREADCRUMB_CATEGORIES>,
  true as AssertCategoriesCovered<BreadcrumbItemProps, typeof BREADCRUMB_ITEM_CATEGORIES>,
  true as AssertCategoriesCovered<SegmentedControlProps, typeof SEGMENTED_CONTROL_CATEGORIES>,
  true as AssertCategoriesCovered<SegmentedControlItemProps, typeof SEGMENTED_CONTROL_ITEM_CATEGORIES>,
  true as AssertCategoriesCovered<AccordionProps, typeof ACCORDION_CATEGORIES>,
  true as AssertCategoriesCovered<AccordionItemProps, typeof ACCORDION_ITEM_CATEGORIES>,
  true as AssertCategoriesCovered<AccordionSummaryProps, typeof ACCORDION_SUMMARY_CATEGORIES>,
  true as AssertCategoriesCovered<AccordionContentProps, typeof ACCORDION_CONTENT_CATEGORIES>,
  true as AssertCategoriesCovered<AccordionChevronProps, typeof ACCORDION_CHEVRON_CATEGORIES>,
  true as AssertCategoriesCovered<CheckboxProps, typeof CHECKBOX_CATEGORIES>,
  true as AssertCategoriesCovered<LabelProps, typeof LABEL_CATEGORIES>,
  true as AssertCategoriesCovered<CardProps, typeof CARD_CATEGORIES>,
  true as AssertCategoriesCovered<ColProps, typeof COL_CATEGORIES>,
  true as AssertCategoriesCovered<RowProps, typeof ROW_CATEGORIES>,
  true as AssertCategoriesCovered<StackProps, typeof STACK_CATEGORIES>,
  true as AssertCategoriesCovered<FieldProps, typeof FIELD_CATEGORIES>,
  true as AssertCategoriesCovered<SectionProps, typeof SECTION_CATEGORIES>,
  true as AssertCategoriesCovered<ContainerProps, typeof CONTAINER_CATEGORIES>,
  true as AssertCategoriesCovered<GridProps, typeof GRID_CATEGORIES>,
  true as AssertCategoriesCovered<DividerProps, typeof DIVIDER_CATEGORIES>,
  true as AssertCategoriesCovered<ImgProps, typeof IMG_CATEGORIES>,
  true as AssertCategoriesCovered<ModalProps, typeof MODAL_CATEGORIES>,
  true as AssertCategoriesCovered<OverlayProps, typeof OVERLAY_CATEGORIES>,
  true as AssertCategoriesCovered<PopupProps, typeof POPUP_CATEGORIES>,
  true as AssertCategoriesCovered<MenuItemProps, typeof MENU_ITEM_CATEGORIES>,
  true as AssertCategoriesCovered<MenuLabelProps, typeof MENU_LABEL_CATEGORIES>,
  true as AssertCategoriesCovered<NavLinkProps, typeof NAV_LINK_CATEGORIES>,
  true as AssertCategoriesCovered<TypographyProps, typeof TYPOGRAPHY_CATEGORIES>,
  true as AssertCategoriesCovered<LinkProps, typeof LINK_CATEGORIES>,
  true as AssertCategoriesCovered<ListProps, typeof LIST_CATEGORIES>,
  true as AssertCategoriesCovered<ListItemProps, typeof LIST_ITEM_CATEGORIES>,
  true as AssertCategoriesCovered<ProgressProps, typeof PROGRESS_CATEGORIES>,
  true as AssertCategoriesCovered<ProgressFillProps, typeof PROGRESS_FILL_CATEGORIES>,
  // sub-components — every *Categories.ts must have its pair here
  true as AssertCategoriesCovered<ButtonSpinnerProps, typeof BUTTON_SPINNER_CATEGORIES>,
  true as AssertCategoriesCovered<CardHeaderProps, typeof CARD_HEADER_CATEGORIES>,
  true as AssertCategoriesCovered<CardBodyProps, typeof CARD_BODY_CATEGORIES>,
  true as AssertCategoriesCovered<CardFooterProps, typeof CARD_FOOTER_CATEGORIES>,
  true as AssertCategoriesCovered<ModalHeaderProps, typeof MODAL_HEADER_CATEGORIES>,
  true as AssertCategoriesCovered<ModalBodyProps, typeof MODAL_BODY_CATEGORIES>,
  true as AssertCategoriesCovered<ModalFooterProps, typeof MODAL_FOOTER_CATEGORIES>,
  true as AssertCategoriesCovered<ModalCloseButtonProps, typeof MODAL_CLOSE_BUTTON_CATEGORIES>,
  true as AssertCategoriesCovered<NavLinkLabelProps, typeof NAV_LINK_LABEL_CATEGORIES>,
  true as AssertCategoriesCovered<CheckboxCheckProps, typeof CHECKBOX_CHECK_CATEGORIES>,
  true as AssertCategoriesCovered<CheckboxIndeterminateProps, typeof CHECKBOX_INDETERMINATE_CATEGORIES>,
  true as AssertCategoriesCovered<InputSectionProps, typeof INPUT_SECTION_CATEGORIES>,
  true as AssertCategoriesCovered<BreadcrumbListProps, typeof BREADCRUMB_LIST_CATEGORIES>,
  true as AssertCategoriesCovered<BreadcrumbSeparatorProps, typeof BREADCRUMB_SEPARATOR_CATEGORIES>,
  // Table family
  true as AssertCategoriesCovered<TableProps, typeof TABLE_CATEGORIES>,
  true as AssertCategoriesCovered<TheadProps, typeof THEAD_CATEGORIES>,
  true as AssertCategoriesCovered<TbodyProps, typeof TBODY_CATEGORIES>,
  true as AssertCategoriesCovered<TfootProps, typeof TFOOT_CATEGORIES>,
  true as AssertCategoriesCovered<TrProps, typeof TR_CATEGORIES>,
  true as AssertCategoriesCovered<ThProps, typeof TH_CATEGORIES>,
  true as AssertCategoriesCovered<TdProps, typeof TD_CATEGORIES>,
  true as AssertCategoriesCovered<CaptionProps, typeof CAPTION_CATEGORIES>,
];

// a Field hands these to the control it renders (`type`), so its own categories do not list them
type FieldTakes = [
  ...typeof FIELD_CATEGORIES,
  'cursor', 'whitespace', 'focusVisible', 'autosize', 'resize', 'validity', 'disabled', 'readOnly', 'multiple',
];

type NoWordBreak = typeof NO_EFFECT_ON_TEXT_CONTROL[number];

// a Props type must not offer a flag its categories leave out
const reverseAssertions: true[] = [
  true as AssertNoExtraCategoryFlags<ListItemProps, typeof LIST_ITEM_CATEGORIES>,
  true as AssertNoExtraCategoryFlags<TypographyProps, typeof TYPOGRAPHY_CATEGORIES>,
  true as AssertNoExtraCategoryFlags<AccordionProps, typeof ACCORDION_CATEGORIES>,
  true as AssertNoExtraCategoryFlags<AccordionItemProps, typeof ACCORDION_ITEM_CATEGORIES>,
  // `label` is the text of a Field, not the role of a Text; what does nothing there stays in the types, deprecated
  true as AssertNoExtraCategoryFlags<Omit<FieldProps, 'label' | typeof NO_EFFECT_ON_FIELD[number]>, FieldTakes>,
  // `multiple` is the attribute of an <input type="email" | "file"> and of a <select>
  true as AssertNoExtraCategoryFlags<Omit<InputProps, 'multiple' | NoWordBreak>, typeof INPUT_CATEGORIES>,
  true as AssertNoExtraCategoryFlags<Omit<TextareaProps, NoWordBreak>, typeof TEXTAREA_CATEGORIES>,
  true as AssertNoExtraCategoryFlags<Omit<SelectProps, 'multiple' | NoWordBreak>, typeof INPUT_CATEGORIES>,
  true as AssertNoExtraCategoryFlags<AvatarProps, typeof AVATAR_CATEGORIES>,
  true as AssertNoExtraCategoryFlags<AvatarGroupProps, typeof AVATAR_GROUP_CATEGORIES>,
  true as AssertNoExtraCategoryFlags<SkeletonProps, typeof SKELETON_CATEGORIES>,
  // filled, outline and ghost stay on BreadcrumbProps as deprecated, ignored props until the next major
  true as AssertNoExtraCategoryFlags<Omit<BreadcrumbProps, keyof DeprecatedBreadcrumbVariantProps>, typeof BREADCRUMB_CATEGORIES>,
];

type AssertNone<P, C extends ComponentCategoryKey> =
  [Extract<keyof P, CategoryFlagKeys<[C]>>] extends [never] ? true : Extract<keyof P, CategoryFlagKeys<[C]>>;

// the parts and boxes with a width of their own reject a maximum, and only a Grid has columns to set
const placeAssertions: true[] = [
  true as AssertCategoriesCovered<AlertProps, ['maxW']>,
  true as AssertCategoriesCovered<ButtonProps, ['maxW']>,
  true as AssertCategoriesCovered<CardProps, ['maxW']>,
  true as AssertCategoriesCovered<RowProps, ['maxW']>,
  true as AssertCategoriesCovered<ColProps, ['maxW']>,
  true as AssertCategoriesCovered<StackProps, ['maxW']>,
  true as AssertCategoriesCovered<SectionProps, ['maxW']>,
  true as AssertCategoriesCovered<TypographyProps, ['maxW']>,
  true as AssertCategoriesCovered<ListProps, ['maxW']>,
  true as AssertCategoriesCovered<InputProps, ['maxW']>,
  true as AssertCategoriesCovered<TextareaProps, ['maxW']>,
  true as AssertCategoriesCovered<SelectProps, ['maxW']>,
  true as AssertCategoriesCovered<FieldProps, ['maxW']>,
  true as AssertCategoriesCovered<AccordionProps, ['maxW']>,
  true as AssertCategoriesCovered<ImgProps, ['maxW']>,
  true as AssertCategoriesCovered<SkeletonProps, ['maxW']>,
  true as AssertCategoriesCovered<ProgressProps, ['maxW']>,
  true as AssertCategoriesCovered<GridProps, ['maxW', 'mobileCols', 'tabletCols']>,
  true as AssertNone<ContainerProps, 'maxW'>,
  true as AssertNone<OverlayProps, 'maxW'>,
  true as AssertNone<PopupProps, 'maxW'>,
  true as AssertNone<TooltipProps, 'maxW'>,
  true as AssertNone<ModalProps, 'maxW'>,
  true as AssertNone<ModalHeaderProps, 'maxW'>,
  true as AssertNone<ModalBodyProps, 'maxW'>,
  true as AssertNone<ModalFooterProps, 'maxW'>,
  true as AssertNone<ModalCloseButtonProps, 'maxW'>,
  true as AssertNone<CardHeaderProps, 'maxW'>,
  true as AssertNone<CardBodyProps, 'maxW'>,
  true as AssertNone<CardFooterProps, 'maxW'>,
  true as AssertNone<TableProps, 'maxW'>,
  true as AssertNone<ThProps, 'maxW'>,
  true as AssertNone<TdProps, 'maxW'>,
  true as AssertNone<CheckboxProps, 'maxW'>,
  true as AssertNone<RadioProps, 'maxW'>,
  true as AssertNone<SwitchProps, 'maxW'>,
  true as AssertNone<RowProps, 'mobileCols' | 'tabletCols'>,
  true as AssertNone<CardProps, 'mobileCols' | 'tabletCols'>,
];

describe('Props/Categories alignment', () => {
  it('should expose every category-driven flag on the corresponding Props type (compile-time)', () => {
    expect(assertions.every(Boolean)).toBe(true);
  });

  it('should not expose category-driven flags a component omits from its categories (compile-time)', () => {
    expect(reverseAssertions.every(Boolean)).toBe(true);
  });

  it('should offer a maximum width and grid columns where they do something, and nowhere else (compile-time)', () => {
    expect(placeAssertions.every(Boolean)).toBe(true);
  });
});
