import type { ComponentKeys, TextRoleKey } from './keys';

/** Any boolean key of a category */
type CategoryKey = (typeof ComponentKeys)[keyof typeof ComponentKeys][number];

/**
 * The props each text role stands for. `<Text caption>` renders exactly what `<Text xs secondary>`
 * renders; ComponentTheme resolves the role into these keys before the class mappers run, after
 * the props and before the defaults, so a prop of the same category wins over the role and the
 * role wins over a default (a ThemeProvider's too).
 */
export const TEXT_ROLES: Readonly<Record<TextRoleKey, readonly CategoryKey[]>> = {
  lead: ['lg', 'secondary'],
  label: ['sm', 'fontMedium'],
  caption: ['xs', 'secondary'],
  metric: ['xl', 'fontSemibold', 'tabularNums'],
};
