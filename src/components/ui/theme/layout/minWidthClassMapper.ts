import { BaseClassMapper } from "../common/BaseClassMapper";
import type { CategoryProps } from "../../props";

/** A minimum width from --popup-min-w, with constrainWidth. */
export class MinWidthClassMapper extends BaseClassMapper {
  /** Apply size-dependent minimum width */
  constrainWidth: string = "min-w-(--popup-min-w)";

  getClasses(extractedKeys: CategoryProps): string[] {
    return extractedKeys?.constrainWidth ? [this.constrainWidth] : [];
  }
}
