/**
 * Disabled state for interactive components.
 * Applies reduced opacity, not-allowed cursor, and disables pointer events.
 */

export interface DisabledProps {
  /** Disable the component: it is dimmed, shows a not-allowed cursor and takes no clicks */
  disabled?: boolean;
}
