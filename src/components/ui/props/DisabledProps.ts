/** Disabled state: dimmed, with a not-allowed cursor. A Tooltip around it still opens, but a click does nothing. */

export interface DisabledProps {
  /** Disable the component: it is dimmed, shows a not-allowed cursor and takes no clicks */
  disabled?: boolean;
}
