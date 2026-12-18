import { createContext, useContext } from 'react';

export interface MenuContextValue {
  /** Close this menu; in a submenu this bubbles to the root so selecting a leaf closes the whole tree. */
  closeMenu: () => void;
  closeOnItemClick: boolean;
  loop: boolean;
  /** True when this menu is nested inside another menu (a submenu). */
  isSubmenu: boolean;
  /** Submenu only: close just this submenu and return focus to its trigger (ArrowLeft / Escape). */
  closeSubmenu?: () => void;
  /** A submenu registers its close while open (null on close), so moving to a sibling item can close it. */
  setOpenSubmenu: (close: (() => void) | null) => void;
  /** Close whichever child submenu is open, if any. */
  closeOpenSubmenu: () => void;
  /**
   * The stop Tab (Shift+Tab with `backwards`) moves to from the root menu's trigger, past the
   * whole menu tree, or null where the browser should move on itself (the page's last stop).
   */
  tabTargetFromTrigger: (backwards: boolean) => HTMLElement | null;
}

export const MenuContext = createContext<MenuContextValue | null>(null);

export function useMenuContext() {
  return useContext(MenuContext);
}
