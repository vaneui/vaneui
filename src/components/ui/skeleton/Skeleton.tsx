import { forwardRef } from 'react';
import type { SkeletonProps } from "./SkeletonProps";
import { useTheme } from "../../themeContext";
import { ThemedComponent } from "../../themedComponent";
import { defaultSkeletonTheme } from "./defaultSkeletonTheme";

/** A placeholder box for an area without a component, such as a chart. A component takes `skeleton` itself. */
export const Skeleton = forwardRef<HTMLDivElement, SkeletonProps>(
  function Skeleton(props, ref) {
    const theme = useTheme();

    return (
      <ThemedComponent theme={theme?.skeleton ?? defaultSkeletonTheme} ref={ref} aria-hidden="true" {...props} />
    );
  }
);

Skeleton.displayName = 'Skeleton';
