import { forwardRef } from 'react';
import type { CardFooterProps } from "./CardFooterProps";
import { themedElement } from "../../themedComponent";
import { useTheme } from "../../themeContext";
import { defaultCardFooterTheme } from "./defaultCardFooterTheme";
import { markCardPart } from "./cardParts";

export const CardFooter = forwardRef<HTMLDivElement, CardFooterProps>(
  function CardFooter(props, ref) {
    const theme = useTheme();
    return themedElement(theme?.card.footer ?? defaultCardFooterTheme, props, ref);
  }
);

CardFooter.displayName = 'CardFooter';
markCardPart(CardFooter);
