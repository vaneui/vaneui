import type { ComponentKeys, TextRoleKey } from './keys';

/** Any boolean key of a category */
type CategoryKey = (typeof ComponentKeys)[keyof typeof ComponentKeys][number];

/** The props each text role stands for. They come after the element's own props and before the defaults. */
export const TEXT_ROLES: Readonly<Record<TextRoleKey, readonly CategoryKey[]>> = {
  lead: ['lg', 'secondary'],
  label: ['sm', 'fontMedium'],
  caption: ['xs', 'secondary'],
  metric: ['xl', 'fontSemibold', 'tabularNums'],
};
