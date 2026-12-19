/**
 * Read-only state for form components.
 * A field paints the muted gray of a disabled one with its text at full strength, and every control takes a default cursor; nothing is dimmed, and the value stays selectable and submittable.
 */

export interface ReadOnlyProps {
  /** Render the field read-only: a field paints the muted gray of a disabled one, the cursor is the default one, and the value stays at full strength, selectable and submittable */
  readOnly?: boolean;
}
