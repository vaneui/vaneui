import { BaseClassMapper } from "../common/BaseClassMapper";
import type { CategoryProps, MaxWKey } from "../../props";

/** Named maximum widths, the same at every size. Its place after the width lets it win over `wScreen`. */
export class MaxWClassMapper extends BaseClassMapper implements Record<MaxWKey, string> {
  maxWXs: string = "max-w-xs";
  maxWSm: string = "max-w-sm";
  maxWMd: string = "max-w-md";
  maxWLg: string = "max-w-lg";
  maxWXl: string = "max-w-xl";
  maxWProse: string = "max-w-prose";

  /** For a component as wide as its text (`truncate`, `autosize`): the maximum, and never wider than its parent. */
  insideParent: Record<MaxWKey, string> = {
    maxWXs: "max-w-[min(100%,var(--container-xs))]",
    maxWSm: "max-w-[min(100%,var(--container-sm))]",
    maxWMd: "max-w-[min(100%,var(--container-md))]",
    maxWLg: "max-w-[min(100%,var(--container-lg))]",
    maxWXl: "max-w-[min(100%,var(--container-xl))]",
    maxWProse: "max-w-[min(100%,65ch)]",
  };

  getClasses(extractedKeys: CategoryProps): string[] {
    const key = extractedKeys?.maxW;
    if (!key) return [];
    const truncated = extractedKeys.truncate === 'truncate' && extractedKeys.width !== 'wScreen';
    return [truncated || extractedKeys.autosize ? this.insideParent[key] : this[key]];
  }
}
