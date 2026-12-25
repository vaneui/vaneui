import type { ElementType } from 'react';
import type { AsProps } from '../ui/props';

/** The element or component an app asks a component to render as: `as`, or its old name `tag`. */
export const givenTag = (props: AsProps): ElementType | undefined =>
  props.as !== undefined ? props.as : props.tag;
