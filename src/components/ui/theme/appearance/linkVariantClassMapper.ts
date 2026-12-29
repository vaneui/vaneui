import { BaseClassMapper } from "../common/BaseClassMapper";
import type { CategoryProps } from "../../props";

// Without an appearance a Link reads --link-text, which fits its surface; with one it reads --app-text.
export class LinkVariantClassMapper extends BaseClassMapper {
  linkClass: string = "text-(--link-text)";
  standardClass: string = "text-(--app-text)";

  getClasses(extractedKeys: CategoryProps): string[] {
    return [extractedKeys?.appearance ? this.standardClass : this.linkClass];
  }
}
