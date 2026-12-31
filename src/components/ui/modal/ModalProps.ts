import type React from 'react';
import type {
  BaseProps,
  AsProps,
  CleanHTMLProps,
  SizeProps,
  HideProps,
  ItemsProps,
  JustifyProps,
  PositionProps,
  DisplayProps,
  OverflowProps,
  WrapProps,
  FlexProps,
  ShrinkProps,
  GapProps,
  FlexDirectionProps,
  AppearanceProps,
  BorderProps,
  ShadowProps,
  RingProps,
  ShapeProps,
  FontWeightProps,
  FontStyleProps,
  TextDecorationProps,
  TextTransformProps,
  FontFamilyProps,
  TextAlignProps,
  TruncateProps,
  PaddingProps,
  VariantProps,
  TransparentProps,
  ResponsiveProps,
  WidthProps,
  HeightProps,
} from "../props";
import type { OverlayProps } from "../overlay";

/** Props of an Overlay that the Modal decides for its scrim. */
export interface DeprecatedModalOverlayProps {
  /** @deprecated Does nothing in `overlayProps`: the Modal opens and closes its scrim. */
  open?: boolean;
  /** @deprecated Does nothing in `overlayProps`: pass `onClose` to the Modal. */
  onClose?: () => void;
  /** @deprecated Does nothing in `overlayProps`: pass `portal` to the Modal. */
  portal?: boolean;
  /** @deprecated Does nothing in `overlayProps`: pass `keepMounted` to the Modal. */
  keepMounted?: boolean;
  /** @deprecated Does nothing in `overlayProps`: pass `noAnimation` to the Modal. */
  noAnimation?: boolean;
  /** @deprecated Does nothing in `overlayProps`: pass `transitionDuration` to the Modal. */
  transitionDuration?: number;
  /** @deprecated Does nothing in `overlayProps`: pass `onEnterComplete` to the Modal. */
  onEnterComplete?: () => void;
  /** @deprecated Does nothing in `overlayProps`: pass `onExitComplete` to the Modal. */
  onExitComplete?: () => void;
}

export type ModalProps = BaseProps &
  AsProps &
  SizeProps &
  HideProps &
  ItemsProps &
  JustifyProps &
  PositionProps &
  DisplayProps &
  OverflowProps &
  WrapProps &
  FlexProps &
  ShrinkProps &
  GapProps &
  FlexDirectionProps &
  AppearanceProps &
  BorderProps &
  ShadowProps &
  RingProps &
  ShapeProps &
  FontWeightProps &
  FontStyleProps &
  TextDecorationProps &
  TextTransformProps &
  FontFamilyProps &
  TextAlignProps &
  TruncateProps &
  PaddingProps &
  VariantProps &
  TransparentProps &
  ResponsiveProps &
  WidthProps &
  HeightProps &
  // the native title is a string and would narrow this prop to one
  CleanHTMLProps<React.HTMLAttributes<HTMLDivElement>, 'title'> & {
    /** Whether modal is open (controlled mode). If omitted, uses internal state. */
    open?: boolean;
    /** Called when modal should close (Escape key, overlay click) */
    onClose?: () => void;
    /** Initial open state for uncontrolled mode (default: false) */
    defaultOpen?: boolean;
    /** Called when open state changes (both controlled and uncontrolled modes) */
    onOpenChange?: (open: boolean) => void;
    /** Close when clicking overlay (default: true) */
    closeOnOverlayClick?: boolean;
    /** Close when pressing Escape (default: true) */
    closeOnEscape?: boolean;
    /** Lock body scroll when open (default: true) */
    scrollLock?: boolean;
    /** Trap focus inside modal (default: true) */
    focusTrap?: boolean;
    /** Makes the page inert (default: true). `data-vane-overlay` on a direct child of `<body>` keeps that usable. */
    inertBackground?: boolean;
    /** Return focus to trigger element on close (default: true) */
    returnFocus?: boolean;
    /** Ref to element that should receive focus when modal opens */
    initialFocus?: React.RefObject<HTMLElement | null>;
    /** Props for the scrim behind the dialog. When it opens and closes, and where it renders, is up to the Modal. */
    overlayProps?: Omit<Partial<OverlayProps>, keyof DeprecatedModalOverlayProps> & DeprecatedModalOverlayProps;
    /** Keep DOM mounted when closed (default: false) */
    keepMounted?: boolean;
    /** Disable enter/exit animations (default: false) */
    noAnimation?: boolean;
    /** Animation duration in ms (default: 200) */
    transitionDuration?: number;
    /** Full-screen modal with no border-radius and no overlay (default: false) */
    fullScreen?: boolean;
    /** Render inside portal to document.body (default: true) */
    portal?: boolean;
    /** Called when enter transition completes */
    onEnterComplete?: () => void;
    /** Called when exit transition completes */
    onExitComplete?: () => void;
    /** Modal title — renders a ModalHeader with content and optional close button */
    title?: React.ReactNode;
    /** Modal footer content — renders a ModalFooter */
    footer?: React.ReactNode;
    /** Show a close button in the header, or in the corner when there is no title (default: true) */
    withCloseButton?: boolean;
  };
