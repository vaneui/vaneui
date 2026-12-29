import { BaseClassMapper } from "../common/BaseClassMapper";
import type { CategoryProps, TransitionKey } from "../../props";

/**
 * Transition theme for controlling animation/transition effects.
 * Default transition reads duration and easing from --transition-duration
 * and --transition-timing CSS vars (defined in tokens.css), so consumers
 * can retune them globally with a single :root override.
 *
 * The property list is Tailwind's `transition` list without outline-color: the focus ring is an
 * outline, and a ring that fades in from the control's text color over the duration is not there
 * when a reader tabs on. Colors, shadows and transforms still fade.
 */
export class TransitionClassMapper extends BaseClassMapper implements Record<TransitionKey, string> {
  /** Enable transitions - colors, shadows and transforms fade; the focus ring (the outline) shows at once */
  transition: string = "transition-[color,background-color,border-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,translate,scale,rotate,filter,backdrop-filter] duration-(--transition-duration) ease-(--transition-timing)";
  /** Disable transitions - instant state changes (useful for reduced-motion) */
  noTransition: string = "transition-none";

  getClasses(extractedKeys: CategoryProps): string[] {
    const transition = extractedKeys?.transition;
    if (transition === 'noTransition') {
      return [this.noTransition];
    }
    return transition === 'transition' ? [this.transition] : [];
  }
}

/**
 * The transition of a text field (Input, Textarea, Select): its colors fade, its box-shadow does not,
 * since a field draws its focus line and halo as box-shadows (FIELD FOCUS in rules.css), and those
 * have to be there in the first frame of focus.
 */
export class FieldTransitionClassMapper extends TransitionClassMapper {
  transition: string = "transition-[color,background-color,border-color,text-decoration-color,fill,stroke,opacity,transform,translate,scale,rotate,filter,backdrop-filter] duration-(--transition-duration) ease-(--transition-timing)";
}
