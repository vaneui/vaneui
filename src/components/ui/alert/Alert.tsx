import { forwardRef } from 'react';
import type { AlertProps } from "./AlertProps";
import { themedElement } from "../../themedComponent";
import { useTheme } from "../../themeContext";
import { wrapTextRuns } from "../../utils/textRuns";
import { defaultAlertTheme } from "./defaultAlertTheme";

export const Alert = forwardRef<HTMLDivElement, AlertProps>(
  function Alert({ polite, ...props }, ref) {
    const theme = useTheme();
    // alert interrupts the user, status waits for a pause; both are live regions
    const role = polite ? 'status' : 'alert';
    return themedElement(
      theme?.alert ?? defaultAlertTheme,
      { role, ...props },
      ref,
      // text gets a span of its own, so the stylesheet can center it by the capital height
      wrapTextRuns(props.children)
    );
  }
);

Alert.displayName = 'Alert';
