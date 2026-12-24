import type { BaseProps, AsProps, DisplayProps, ItemsProps, JustifyProps, WrapProps, GapProps, ShrinkProps } from "../props";

/** Props of the trail list sub-theme (`<ol>`) */
export type BreadcrumbListProps = BaseProps & AsProps & DisplayProps & ItemsProps & JustifyProps & WrapProps & GapProps;

/** Props of the separator sub-theme */
export type BreadcrumbSeparatorProps = BaseProps & AsProps & DisplayProps & ItemsProps & ShrinkProps;
