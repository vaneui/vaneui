import { CategoryProps } from "../../props";

const NO_CLASSES: readonly string[] = [];

export abstract class BaseClassMapper {
  abstract getClasses(extractedKeys: CategoryProps): string[];

  /** Classes that repeat a value below a breakpoint, so a `className` that overrides it takes them out too. */
  responsiveClasses(): readonly string[] {
    return NO_CLASSES;
  }
}
