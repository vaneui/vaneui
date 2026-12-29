import { BaseClassMapper } from "../common/BaseClassMapper";
import type { CategoryProps, TransitionKey } from "../../props";

/** Without outline-color: a focus ring that fades in is not there for a reader who tabs on. */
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

/** A text field draws its focus as box-shadows, which have to show in the first frame, so only its colors fade. */
export class FieldTransitionClassMapper extends TransitionClassMapper {
  transition: string = "transition-[color,background-color,border-color,text-decoration-color,fill,stroke,opacity,transform,translate,scale,rotate,filter,backdrop-filter] duration-(--transition-duration) ease-(--transition-timing)";
}
