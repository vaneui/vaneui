import { INPUT_CATEGORIES } from "../input/InputCategories";
import { RESIZE } from "../props/categoryBuilders";

/** Categories for the Textarea: the input's (autosize among them), plus the resize handle */
export const TEXTAREA_CATEGORIES = [
  ...INPUT_CATEGORIES,
  ...RESIZE,
] as const;
