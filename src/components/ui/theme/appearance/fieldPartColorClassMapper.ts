import { SimpleConsumerClassMapper } from "./simpleConsumerClassMapper";
import type { CategoryProps } from "../../props";

const OWN_COLOR = "text-(--color-text-secondary)";

// The chevron and sections of a field: on its fill they read like its text, in a ghost field like the fill under it.
export class FieldPartColorClassMapper extends SimpleConsumerClassMapper {
  filled: string = "text-(--text-color)";
  ghost: string = "text-(--vane-fill-ink,var(--color-text-secondary))";

  constructor() {
    super({ base: OWN_COLOR, alwaysOutput: true }, 'text');
  }

  getClasses({ variant }: CategoryProps): string[] {
    // a `base` from a themeOverride colors the part on every field
    if (this.base !== OWN_COLOR || !variant || variant === 'outline') return [this.base];
    return [this[variant]];
  }
}
