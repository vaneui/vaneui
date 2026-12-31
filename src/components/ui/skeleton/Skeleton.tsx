import { forwardRef } from 'react';
import type { SkeletonProps } from "./SkeletonProps";
import { useTheme } from "../../themeContext";
import { themedElement } from "../../themedComponent";
import { defaultSkeletonTheme } from "./defaultSkeletonTheme";

/** A placeholder box for an area without a component, such as a chart. A component takes `skeleton` itself. */
export const Skeleton = forwardRef<HTMLDivElement, SkeletonProps>(
  function Skeleton(props, ref) {
    const theme = useTheme();

    return themedElement(theme?.skeleton ?? defaultSkeletonTheme, { 'aria-hidden': 'true', ...props }, ref);
  }
);

Skeleton.displayName = 'Skeleton';
