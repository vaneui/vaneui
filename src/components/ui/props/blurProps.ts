/**
 * Blur props for controlling backdrop blur effect
 */

export interface BlurProps {
  /** Blur what is behind the component by --overlay-blur, 4px by default (= `backdrop-blur-(--overlay-blur)`) */
  backdropBlur?: boolean;
  /** Disable backdrop blur effect */
  noBackdropBlur?: boolean;
}
