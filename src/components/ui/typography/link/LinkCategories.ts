import { INLINE_TYPOGRAPHY_CATEGORIES } from "../common";

/** Typography plus `focusVisible` and `disabled`, since a link takes the focus. */
export const LINK_CATEGORIES = [...INLINE_TYPOGRAPHY_CATEGORIES, 'focusVisible', 'disabled'] as const;
