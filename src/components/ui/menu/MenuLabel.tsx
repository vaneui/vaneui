import { forwardRef } from 'react';
import type { MenuLabelProps } from "./MenuLabelProps";
import { themedElement } from "../../themedComponent";
import { useTheme } from "../../themeContext";
import { wrapTextRuns } from "../../utils/textRuns";
import { defaultMenuLabelTheme } from "./defaultMenuLabelTheme";

export const MenuLabel = forwardRef<HTMLElement, MenuLabelProps>(
  function MenuLabel(props, ref) {
    const theme = useTheme();
    return themedElement(
      theme?.menu.label ?? defaultMenuLabelTheme,
      { role: 'presentation', ...props },
      ref,
      // text gets a span of its own, so the stylesheet can center it by the capital height
      wrapTextRuns(props.children)
    );
  }
);

MenuLabel.displayName = 'MenuLabel';
