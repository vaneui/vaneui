/** What a component takes from the typography around it; inheritAppearance turns all but the size on. */

export type { InheritSizeProps } from './inheritSizeProps';
export type { InheritColorProps } from './inheritColorProps';
export type { InheritBgProps } from './inheritBgProps';
export type { InheritBorderProps } from './inheritBorderProps';

import type { InheritSizeProps } from './inheritSizeProps';
import type { InheritColorProps } from './inheritColorProps';
import type { InheritBgProps } from './inheritBgProps';
import type { InheritBorderProps } from './inheritBorderProps';

/** All four inherit props together. */
export interface InheritProps extends InheritSizeProps, InheritColorProps, InheritBgProps, InheritBorderProps {}
