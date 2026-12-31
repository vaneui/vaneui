import { forwardRef } from 'react';
import type { CardBodyProps } from "./CardBodyProps";
import { themedElement } from "../../themedComponent";
import { useTheme } from "../../themeContext";
import { defaultCardBodyTheme } from "./defaultCardBodyTheme";
import { markCardPart } from "./cardParts";

export const CardBody = forwardRef<HTMLDivElement, CardBodyProps>(
  function CardBody(props, ref) {
    const theme = useTheme();
    return themedElement(theme?.card.body ?? defaultCardBodyTheme, props, ref);
  }
);

CardBody.displayName = 'CardBody';
markCardPart(CardBody);
