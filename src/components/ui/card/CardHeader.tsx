import { forwardRef } from 'react';
import type { CardHeaderProps } from "./CardHeaderProps";
import { themedElement } from "../../themedComponent";
import { useTheme } from "../../themeContext";
import { defaultCardHeaderTheme } from "./defaultCardHeaderTheme";
import { markCardPart } from "./cardParts";

export const CardHeader = forwardRef<HTMLDivElement, CardHeaderProps>(
  function CardHeader(props, ref) {
    const theme = useTheme();
    return themedElement(theme?.card.header ?? defaultCardHeaderTheme, props, ref);
  }
);

CardHeader.displayName = 'CardHeader';
markCardPart(CardHeader);
