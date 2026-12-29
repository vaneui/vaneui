/* These classes read the variables that the data-appearance and data-variant rules set. */

/** background-color, not the shorthand, so that a gradient in className still shows. */
export const bgConsumerClasses = {
  base: "bg-(--bg-color)",
  hover: "hover:bg-(--bg-hover-color)",
  active: "active:bg-(--bg-active-color)",
} as const;

/** Text color consumer class - consumes --text-color */
export const textConsumerClass = "text-(--text-color)";

/** Border consumer class - consumes --border-color */
export const borderConsumerClass = "border-(--border-color)";

/** Ring consumer class - consumes --ring-color */
export const ringConsumerClass = "ring-(--ring-color)";

/** Focus visible outline consumer class - consumes --focus-color (decoupled from --ring-color) */
export const focusVisibleConsumerClass = "focus-visible:outline-(--focus-color)";

/** Divider background consumer class - consumes --divider-color */
export const dividerBgConsumerClass = "bg-(--divider-color)";

/** Accent color consumer class - consumes --accent-color */
export const accentConsumerClass = "accent-(--accent-color)";

/** For :indeterminate too, so the box is filled under its white dash. */
export const checkedBgConsumerClass = "checked:[background:var(--checked-bg-color)] indeterminate:[background:var(--checked-bg-color)]";
/** For Radio: a group without a choice matches `:indeterminate`, which must not fill it. */
export const checkedOnlyBgConsumerClass = "checked:[background:var(--checked-bg-color)]";
