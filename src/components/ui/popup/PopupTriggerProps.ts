import type React from 'react';
import type { PopupProps } from './PopupProps';

/** PopupTrigger component props */
export interface PopupTriggerProps {
  /** The trigger element (must accept ref) */
  children: React.ReactElement;
  /** Content to render inside the popup */
  content?: React.ReactNode;
  /** @deprecated Use `content`. It does the same, and `content` wins when both are given. */
  popup?: React.ReactNode;
  /** Controlled open state */
  open?: boolean;
  /** Initial open state for uncontrolled mode (default: false) */
  defaultOpen?: boolean;
  /** Called when open state changes */
  onOpenChange?: (open: boolean) => void;
  /** Open popup on click (default: true when no other trigger is set) */
  triggerOnClick?: boolean;
  /** Open popup on mouse hover with optional delay */
  triggerOnHover?: boolean;
  /** Open popup on focus (for inputs with autocomplete/suggestions) */
  triggerOnFocus?: boolean;
  /** Delay in ms before showing on hover (default: 0). Keyboard focus shows the popup at once. */
  openDelay?: number;
  /** Delay before hiding on hover in ms (default: 150) */
  closeDelay?: number;
  /** Props passed to the internal Popup component */
  popupProps?: Partial<Omit<PopupProps, 'open' | 'onClose' | 'anchorRef' | 'children'>>;
  /** Id of the popup, for aria-controls (default: generated). An id in `popupProps` takes its place. */
  popupId?: string;
  /** Prevent popup from opening (default: false) */
  disabled?: boolean;
}
