import { BaseClassMapper } from "../common/BaseClassMapper";
import type { CategoryProps, MaxWKey } from "../../props";

const NAMED: Record<MaxWKey, string> = {
  maxWXs: "max-w-xs",
  maxWSm: "max-w-sm",
  maxWMd: "max-w-md",
  maxWLg: "max-w-lg",
  maxWXl: "max-w-xl",
  maxWProse: "max-w-prose",
};

/** For a component as wide as its content: the same maximum, and never wider than its parent. */
const INSIDE_PARENT: Record<MaxWKey, string> = {
  maxWXs: "max-w-[min(100%,var(--container-xs))]",
  maxWSm: "max-w-[min(100%,var(--container-sm))]",
  maxWMd: "max-w-[min(100%,var(--container-md))]",
  maxWLg: "max-w-[min(100%,var(--container-lg))]",
  maxWXl: "max-w-[min(100%,var(--container-xl))]",
  maxWProse: "max-w-[min(100%,65ch)]",
};

/** Named maximum widths, the same at every size. Its place after the width lets it win over `wScreen`. */
export class MaxWClassMapper extends BaseClassMapper implements Record<MaxWKey, string> {
  maxWXs: string = NAMED.maxWXs;
  maxWSm: string = NAMED.maxWSm;
  maxWMd: string = NAMED.maxWMd;
  maxWLg: string = NAMED.maxWLg;
  maxWXl: string = NAMED.maxWXl;
  maxWProse: string = NAMED.maxWProse;

  getClasses(extractedKeys: CategoryProps): string[] {
    const key = extractedKeys?.maxW;
    if (!key) return [];
    const truncated = extractedKeys.truncate === 'truncate' && extractedKeys.width !== 'wScreen';
    // a class from a `themeOverride` stays as it is
    const fitsParent = (truncated || extractedKeys.autosize) && this[key] === NAMED[key];
    return [fitsParent ? INSIDE_PARENT[key] : this[key]];
  }
}

/** For an Img, which is as wide as its picture. */
export class PictureMaxWClassMapper extends MaxWClassMapper {
  maxWXs: string = INSIDE_PARENT.maxWXs;
  maxWSm: string = INSIDE_PARENT.maxWSm;
  maxWMd: string = INSIDE_PARENT.maxWMd;
  maxWLg: string = INSIDE_PARENT.maxWLg;
  maxWXl: string = INSIDE_PARENT.maxWXl;
  maxWProse: string = INSIDE_PARENT.maxWProse;
}
