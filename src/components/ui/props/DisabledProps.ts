/**
 * Disabled state for interactive components.
 * Dims the component and shows a not-allowed cursor. It still takes the pointer, so a Tooltip around it opens on hover, but a click does nothing.
 */

export interface DisabledProps {
  /** Disable the component: it is dimmed, shows a not-allowed cursor and takes no clicks */
  disabled?: boolean;
}
