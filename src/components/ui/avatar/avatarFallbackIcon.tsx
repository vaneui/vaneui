import type { ReactElement } from "react";

/** The person icon. No runtime React import, so a Server Component can read `defaultTheme.avatar`. */
export const avatarFallbackIcon = (): ReactElement =>
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M12 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9zm0 2c-4.4 0-8 2.5-8 5.5V21h16v-1.5c0-3-3.6-5.5-8-5.5z" />
  </svg>;
