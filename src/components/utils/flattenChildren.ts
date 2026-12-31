import { Children, Fragment, cloneElement, isValidElement } from 'react';
import type React from 'react';

/** The elements among the children, also those inside Fragments, whose key prefixes theirs so that none repeats. */
export const flattenChildren = (nodes: React.ReactNode, prefix = ''): React.ReactElement[] =>
  Children.toArray(nodes).flatMap((child, index) => {
    if (!isValidElement(child)) return [];
    const key = `${prefix}${child.key ?? index}`;
    if (child.type === Fragment) {
      return flattenChildren((child.props as { children?: React.ReactNode }).children, `${key}/`);
    }
    return [prefix ? cloneElement(child, { key }) : child];
  });
