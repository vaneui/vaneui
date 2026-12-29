import type React from 'react';
import type { ComponentTheme } from "./ui/theme/common/ComponentTheme";
import type { ButtonTheme } from './ui/button/ButtonTheme';
import type { ButtonSpinnerTheme } from './ui/button/ButtonSpinnerTheme';
import type { BadgeTheme } from './ui/badge/BadgeTheme';
import type { ChipTheme } from './ui/chip/ChipTheme';
import type { CodeTheme } from './ui/code/CodeTheme';
import type { TypographyTheme } from './ui/typography/common/TypographyTheme';
import type { LinkTheme } from './ui/typography/link/LinkTheme';
import type { ListTheme } from './ui/typography/list/ListTheme';
import type { ListItemTheme } from './ui/typography/listItem/ListItemTheme';
import type { CardTheme } from "./ui/card/CardTheme";
import type { FieldTheme } from "./ui/field/FieldTheme";
import type { AlertTheme } from "./ui/alert/AlertTheme";
import type { SpinnerTheme } from "./ui/spinner/SpinnerTheme";
import type { ProgressTheme } from "./ui/progress/ProgressTheme";
import type { ProgressFillTheme } from "./ui/progress/ProgressFillTheme";
import type { CardHeaderTheme } from './ui/card/CardHeaderTheme';
import type { CardBodyTheme } from './ui/card/CardBodyTheme';
import type { CardFooterTheme } from './ui/card/CardFooterTheme';
import type { RowTheme } from "./ui/row/RowTheme";
import type { DividerTheme } from './ui/divider/DividerTheme';
import type { ContainerTheme } from './ui/container/ContainerTheme';
import type { ColTheme } from './ui/col/ColTheme';
import type { StackTheme } from './ui/stack/StackTheme';
import type { SectionTheme } from "./ui/section/SectionTheme";
import type { GridTheme } from "./ui/grid/GridTheme";
import type { CheckboxTheme } from './ui/checkbox/CheckboxTheme';
import type { CheckboxCheckTheme } from './ui/checkbox/CheckboxCheckTheme';
import type { CheckboxIndeterminateTheme } from './ui/checkbox/CheckboxIndeterminateTheme';
import type { CheckboxWrapperTheme } from './ui/checkbox/CheckboxWrapperTheme';
import type { LabelTheme } from './ui/label/LabelTheme';
import type { ImgTheme } from './ui/img/ImgTheme';
import type { InputTheme } from './ui/input/InputTheme';
import type { InputErrorIconTheme } from './ui/input/InputErrorIconTheme';
import type { InputWrapperTheme } from './ui/input/InputWrapperTheme';
import type { InputSectionTheme } from './ui/input/InputSectionTheme';
import type { SelectChevronTheme } from './ui/select/SelectChevronTheme';
import type { SelectWrapperTheme } from './ui/select/SelectWrapperTheme';
import type { SwitchTheme } from './ui/switch/SwitchTheme';
import type { SwitchThumbTheme } from './ui/switch/SwitchThumbTheme';
import type { SwitchWrapperTheme } from './ui/switch/SwitchWrapperTheme';
import type { RadioTheme } from './ui/radio/RadioTheme';
import type { RadioDotTheme } from './ui/radio/RadioDotTheme';
import type { RadioWrapperTheme } from './ui/radio/RadioWrapperTheme';
import type { OverlayTheme } from './ui/overlay/OverlayTheme';
import type { ModalContentTheme } from './ui/modal/ModalContentTheme';
import type { ModalHeaderTheme } from './ui/modal/ModalHeaderTheme';
import type { ModalBodyTheme } from './ui/modal/ModalBodyTheme';
import type { ModalFooterTheme } from './ui/modal/ModalFooterTheme';
import type { ModalCloseButtonTheme } from './ui/modal/ModalCloseButtonTheme';
import type { PopupTheme } from './ui/popup/PopupTheme';
import type { IconButtonTheme } from './ui/iconButton/IconButtonTheme';
import type { IconTheme } from './ui/icon/IconTheme';
import type { KbdTheme } from './ui/kbd/KbdTheme';
import type { MarkTheme } from './ui/mark/MarkTheme';
import type { MenuItemTheme } from './ui/menu/MenuItemTheme';
import type { MenuLabelTheme } from './ui/menu/MenuLabelTheme';
import type { NavLinkTheme } from './ui/navLink/NavLinkTheme';
import type { NavLinkLabelTheme } from './ui/navLink/NavLinkLabelTheme';
import type { TableTheme } from './ui/table/TableTheme';
import type { AvatarTheme } from './ui/avatar/AvatarTheme';
import type { AvatarGroupTheme } from './ui/avatar/AvatarGroupTheme';
import type { AvatarProps } from './ui/avatar/AvatarProps';
import type { AvatarGroupProps } from './ui/avatar/AvatarGroupProps';
import type { SkeletonTheme } from './ui/skeleton/SkeletonTheme';
import type { SkeletonProps } from './ui/skeleton/SkeletonProps';
import type { BreadcrumbTheme, BreadcrumbListTheme, BreadcrumbItemTheme, BreadcrumbSeparatorTheme } from './ui/breadcrumb/BreadcrumbTheme';
import type { BreadcrumbProps } from './ui/breadcrumb/BreadcrumbProps';
import type { BreadcrumbItemProps } from './ui/breadcrumb/BreadcrumbItemProps';
import type { BreadcrumbListProps, BreadcrumbSeparatorProps } from './ui/breadcrumb/BreadcrumbPartProps';
import type { SegmentedControlTheme, SegmentedControlItemTheme } from './ui/segmentedControl/SegmentedControlTheme';
import type { SegmentedControlProps } from './ui/segmentedControl/SegmentedControlProps';
import type { SegmentedControlItemProps } from './ui/segmentedControl/SegmentedControlItemProps';
import type { AccordionTheme, AccordionItemTheme, AccordionSummaryTheme, AccordionContentTheme, AccordionChevronTheme } from './ui/accordion/AccordionTheme';
import type { AccordionProps } from './ui/accordion/AccordionProps';
import type { AccordionItemProps } from './ui/accordion/AccordionItemProps';
import type { AccordionSummaryProps, AccordionContentProps, AccordionChevronProps } from './ui/accordion/AccordionPartProps';
import type { TheadTheme } from './ui/table/TheadTheme';
import type { TbodyTheme } from './ui/table/TbodyTheme';
import type { TfootTheme } from './ui/table/TfootTheme';
import type { TrTheme } from './ui/table/TrTheme';
import type { ThTheme } from './ui/table/ThTheme';
import type { TdTheme } from './ui/table/TdTheme';
import type { CaptionTheme } from './ui/table/CaptionTheme';
import type { BadgeProps } from "./ui/badge/BadgeProps";
import type { ButtonProps } from "./ui/button/ButtonProps";
import type { ButtonSpinnerProps } from "./ui/button/ButtonSpinnerProps";
import type { CardProps } from "./ui/card/CardProps";
import type { FieldProps } from "./ui/field/FieldProps";
import type { AlertProps } from "./ui/alert/AlertProps";
import type { SpinnerProps } from "./ui/spinner/SpinnerProps";
import type { ProgressProps } from "./ui/progress/ProgressProps";
import type { ProgressFillProps } from "./ui/progress/ProgressFillProps";
import type { CardHeaderProps } from "./ui/card/CardHeaderProps";
import type { CardBodyProps } from "./ui/card/CardBodyProps";
import type { CardFooterProps } from "./ui/card/CardFooterProps";
import type { ChipProps } from "./ui/chip/ChipProps";
import type { CodeProps } from "./ui/code/CodeProps";
import type { ColProps } from "./ui/col";
import type { ContainerProps } from "./ui/container";
import type { DividerProps } from "./ui/divider";
import type { GridProps } from "./ui/grid";
import type { ListProps, TypographyProps, TextProps } from "./ui/typography";
import type { RowProps } from "./ui/row/RowProps";
import type { SectionProps } from "./ui/section";
import type { StackProps } from "./ui/stack";
import type { CheckboxProps } from "./ui/checkbox";
import type { CheckboxCheckProps } from "./ui/checkbox/CheckboxCheckProps";
import type { CheckboxIndeterminateProps } from "./ui/checkbox/CheckboxIndeterminateProps";
import type { LabelProps } from "./ui/label";
import type { ImgProps } from "./ui/img";
import type { InputProps, InputErrorIconProps, InputWrapperProps, InputSectionProps } from "./ui/input";
import type { TextareaProps } from "./ui/textarea/TextareaProps";
import type { TextareaTheme } from "./ui/textarea/TextareaTheme";
import type { SelectProps, SelectChevronProps, SelectWrapperProps } from "./ui/select";
import type { SwitchProps, SwitchThumbProps } from "./ui/switch";
import type { RadioProps, RadioDotProps, RadioGroupProps } from "./ui/radio";
import type { OverlayProps } from "./ui/overlay";
import type { ModalProps, ModalHeaderProps, ModalBodyProps, ModalFooterProps } from "./ui/modal";
import type { ModalCloseButtonProps } from "./ui/modal/ModalCloseButtonProps";
import type { PopupProps } from "./ui/popup";
import type { IconButtonProps } from "./ui/iconButton/IconButtonProps";
import type { IconProps } from "./ui/icon/IconProps";
import type { KbdProps } from "./ui/kbd/KbdProps";
import type { MarkProps } from "./ui/mark/MarkProps";
import type { MenuItemProps } from "./ui/menu/MenuItemProps";
import type { MenuLabelProps } from './ui/menu/MenuLabelProps';
import type { NavLinkProps } from './ui/navLink/NavLinkProps';
import type { NavLinkLabelProps } from './ui/navLink/NavLinkLabelProps';
import type { TableProps } from './ui/table/TableProps';
import type { TheadProps } from './ui/table/TheadProps';
import type { TbodyProps } from './ui/table/TbodyProps';
import type { TfootProps } from './ui/table/TfootProps';
import type { TrProps } from './ui/table/TrProps';
import type { ThProps } from './ui/table/ThProps';
import type { TdProps } from './ui/table/TdProps';
import type { CaptionProps } from './ui/table/CaptionProps';
import type { DeepPartial } from "./utils/deepPartial";
// used in `typeof` types only, so nothing is loaded at runtime
import type { ComponentKeys, ComponentCategoryKey } from "./ui/props/keys";

export interface ThemeProps {
  button: {
    main: ComponentTheme<ButtonProps, ButtonTheme>;
    spinner: ComponentTheme<ButtonSpinnerProps, ButtonSpinnerTheme>;
  };
  iconButton: ComponentTheme<IconButtonProps, IconButtonTheme>;
  badge: ComponentTheme<BadgeProps, BadgeTheme>;
  icon: ComponentTheme<IconProps, IconTheme>;
  chip: ComponentTheme<ChipProps, ChipTheme>;
  code: ComponentTheme<CodeProps, CodeTheme>;
  kbd: ComponentTheme<KbdProps, KbdTheme>;
  mark: ComponentTheme<MarkProps, MarkTheme>;
  card: {
    main: ComponentTheme<CardProps, CardTheme>;
    header: ComponentTheme<CardHeaderProps, CardHeaderTheme>;
    body: ComponentTheme<CardBodyProps, CardBodyTheme>;
    footer: ComponentTheme<CardFooterProps, CardFooterTheme>;
  };
  divider: ComponentTheme<DividerProps, DividerTheme>;
  container: ComponentTheme<ContainerProps, ContainerTheme>;
  row: ComponentTheme<RowProps, RowTheme>;
  col: ComponentTheme<ColProps, ColTheme>;
  stack: ComponentTheme<StackProps, StackTheme>;
  section: ComponentTheme<SectionProps, SectionTheme>;
  grid2: ComponentTheme<GridProps, GridTheme>;
  grid3: ComponentTheme<GridProps, GridTheme>;
  grid4: ComponentTheme<GridProps, GridTheme>;
  grid5: ComponentTheme<GridProps, GridTheme>;
  grid6: ComponentTheme<GridProps, GridTheme>;
  pageTitle: ComponentTheme<TypographyProps, TypographyTheme>;
  sectionTitle: ComponentTheme<TypographyProps, TypographyTheme>;
  title: ComponentTheme<TypographyProps, TypographyTheme>;
  text: ComponentTheme<TextProps, TypographyTheme>;
  blockquote: ComponentTheme<TypographyProps, TypographyTheme>;
  blockquoteCite: ComponentTheme<TypographyProps, TypographyTheme>;
  link: ComponentTheme<TypographyProps, LinkTheme>;
  listItem: ComponentTheme<TypographyProps, ListItemTheme>;
  list: ComponentTheme<ListProps, ListTheme>;
  checkbox: {
    input: ComponentTheme<CheckboxProps, CheckboxTheme>;
    check: ComponentTheme<CheckboxCheckProps, CheckboxCheckTheme>;
    indeterminate: ComponentTheme<CheckboxIndeterminateProps, CheckboxIndeterminateTheme>;
    wrapper: ComponentTheme<CheckboxProps, CheckboxWrapperTheme>;
  };
  label: ComponentTheme<LabelProps, LabelTheme>;
  field: {
    main: ComponentTheme<FieldProps, FieldTheme>;
    label: ComponentTheme<LabelProps, LabelTheme>;
    controlRow: ComponentTheme<ColProps, ColTheme>;
    description: ComponentTheme<TypographyProps, TypographyTheme>;
    error: ComponentTheme<TypographyProps, TypographyTheme>;
  };
  img: ComponentTheme<ImgProps, ImgTheme>;
  input: ComponentTheme<InputProps, InputTheme>;
  inputErrorIcon: ComponentTheme<InputErrorIconProps, InputErrorIconTheme>;
  inputWrapper: ComponentTheme<InputWrapperProps, InputWrapperTheme>;
  inputSection: ComponentTheme<InputSectionProps, InputSectionTheme>;
  textarea: ComponentTheme<TextareaProps, TextareaTheme>;
  select: ComponentTheme<SelectProps, InputTheme>;
  selectChevron: ComponentTheme<SelectChevronProps, SelectChevronTheme>;
  selectWrapper: ComponentTheme<SelectWrapperProps, SelectWrapperTheme>;
  switch: {
    input: ComponentTheme<SwitchProps, SwitchTheme>;
    thumb: ComponentTheme<SwitchThumbProps, SwitchThumbTheme>;
    wrapper: ComponentTheme<SwitchProps, SwitchWrapperTheme>;
  };
  radio: {
    input: ComponentTheme<RadioProps, RadioTheme>;
    dot: ComponentTheme<RadioDotProps, RadioDotTheme>;
    wrapper: ComponentTheme<RadioProps, RadioWrapperTheme>;
  };
  radioGroup: ComponentTheme<RadioGroupProps, ColTheme>;
  overlay: ComponentTheme<OverlayProps, OverlayTheme>;
  modal: {
    content: ComponentTheme<ModalProps, ModalContentTheme>;
    overlay: ComponentTheme<OverlayProps, OverlayTheme>;
    header: ComponentTheme<ModalHeaderProps, ModalHeaderTheme>;
    body: ComponentTheme<ModalBodyProps, ModalBodyTheme>;
    footer: ComponentTheme<ModalFooterProps, ModalFooterTheme>;
    closeButton: ComponentTheme<ModalCloseButtonProps, ModalCloseButtonTheme>;
  };
  popup: ComponentTheme<PopupProps, PopupTheme>;
  tooltip: ComponentTheme<PopupProps, PopupTheme>;
  alert: ComponentTheme<AlertProps, AlertTheme>;
  spinner: ComponentTheme<SpinnerProps, SpinnerTheme>;
  progress: {
    main: ComponentTheme<ProgressProps, ProgressTheme>;
    fill: ComponentTheme<ProgressFillProps, ProgressFillTheme>;
  };
  menu: {
    item: ComponentTheme<MenuItemProps, MenuItemTheme>;
    popup: ComponentTheme<PopupProps, PopupTheme>;
    divider: ComponentTheme<DividerProps, DividerTheme>;
    label: ComponentTheme<MenuLabelProps, MenuLabelTheme>;
  };
  navLink: {
    root: ComponentTheme<NavLinkProps, NavLinkTheme>;
    label: ComponentTheme<NavLinkLabelProps, NavLinkLabelTheme>;
  };
  table: {
    main: ComponentTheme<TableProps, TableTheme>;
    thead: ComponentTheme<TheadProps, TheadTheme>;
    tbody: ComponentTheme<TbodyProps, TbodyTheme>;
    tfoot: ComponentTheme<TfootProps, TfootTheme>;
    tr: ComponentTheme<TrProps, TrTheme>;
    th: ComponentTheme<ThProps, ThTheme>;
    td: ComponentTheme<TdProps, TdTheme>;
    caption: ComponentTheme<CaptionProps, CaptionTheme>;
  };
  avatar: ComponentTheme<AvatarProps, AvatarTheme>;
  avatarGroup: ComponentTheme<AvatarGroupProps, AvatarGroupTheme>;
  skeleton: ComponentTheme<SkeletonProps, SkeletonTheme>;
  breadcrumb: {
    main: ComponentTheme<BreadcrumbProps, BreadcrumbTheme>;
    list: ComponentTheme<BreadcrumbListProps, BreadcrumbListTheme>;
    item: ComponentTheme<BreadcrumbItemProps, BreadcrumbItemTheme>;
    separator: ComponentTheme<BreadcrumbSeparatorProps, BreadcrumbSeparatorTheme>;
  };
  segmentedControl: {
    main: ComponentTheme<SegmentedControlProps, SegmentedControlTheme>;
    item: ComponentTheme<SegmentedControlItemProps, SegmentedControlItemTheme>;
  };
  accordion: {
    main: ComponentTheme<AccordionProps, AccordionTheme>;
    item: ComponentTheme<AccordionItemProps, AccordionItemTheme>;
    summary: ComponentTheme<AccordionSummaryProps, AccordionSummaryTheme>;
    content: ComponentTheme<AccordionContentProps, AccordionContentTheme>;
    chevron: ComponentTheme<AccordionChevronProps, AccordionChevronTheme>;
  };
}

export type PartialTheme = DeepPartial<ThemeProps>;

// Both customization types are derived from ThemeProps, so a new component is in them by itself.

/** Boolean prop flags of a component's props type, as an all-boolean bag. */
type BooleanKeys<T> = {
  [K in keyof T as T[K] extends boolean | undefined ? K : never]: boolean;
};

/** Every flag of every category: 'primary', 'md', 'filled', 'disabled' and the others. */
type CategoryFlagKey = (typeof ComponentKeys)[ComponentCategoryKey][number];

/** themeDefaults of one component: any of its boolean props, so Button's `loading` too, as tagFunction reads them. */
type ThemeDefaultsLeaf<P> = Partial<BooleanKeys<P>>;

/** extraClasses of one component: only props of a category, since classes apply to category values alone. */
type ThemeExtraClassesLeaf<P> = Partial<Record<Extract<keyof BooleanKeys<P>, CategoryFlagKey>, string>>;

/** Recursive walk of a ThemeProps subtree mapping every theme leaf to its themeDefaults payload. */
type DeriveThemeDefaults<T> = {
  [K in keyof T]?: T[K] extends ComponentTheme<infer P, object>
    ? ThemeDefaultsLeaf<P>
    : DeriveThemeDefaults<T[K]>;
};

/** Recursive walk of a ThemeProps subtree mapping every theme leaf to its extraClasses payload. */
type DeriveThemeExtraClasses<T> = {
  [K in keyof T]?: T[K] extends ComponentTheme<infer P, object>
    ? ThemeExtraClassesLeaf<P>
    : DeriveThemeExtraClasses<T[K]>;
};

/** Default boolean props per component, for ThemeProvider's `themeDefaults`. */
export type ThemeDefaults = DeriveThemeDefaults<ThemeProps>;

/** Extra CSS classes per component and prop, for ThemeProvider's `extraClasses`. */
export type ThemeExtraClasses = DeriveThemeExtraClasses<ThemeProps>;

export type MergeStrategy = 'merge' | 'replace';

export interface ThemeProviderProps {
  children: React.ReactNode;
  theme?: PartialTheme;
  themeDefaults?: ThemeDefaults;
  extraClasses?: ThemeExtraClasses;
  themeOverride?: (theme: ThemeProps) => ThemeProps;
  mergeStrategy?: MergeStrategy;
}
