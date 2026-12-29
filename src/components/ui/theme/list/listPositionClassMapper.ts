import { BaseClassMapper } from "../common/BaseClassMapper";
import type { CategoryProps } from "../../props";
import { ListPositionKey } from "../../props";

/** The list's marker position. Nothing without a prop, so that the defaults decide. */
export class ListPositionClassMapper extends BaseClassMapper implements Record<ListPositionKey, string> {
  /** Markers rendered inside the content area (wraps with text) */
  listInside: string = 'list-inside';
  /** Markers hanging outside the content area (traditional) */
  listOutside: string = 'list-outside';

  getClasses(extractedKeys: CategoryProps): string[] {
    const p = extractedKeys?.listPosition;
    if (p !== undefined) {
      return [this[p]];
    }
    return [];
  }
}
