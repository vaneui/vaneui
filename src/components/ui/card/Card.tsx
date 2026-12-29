import React, { forwardRef, useEffect, useRef } from 'react';
import type { CardProps } from "./CardProps";
import { ThemedComponent } from "../../themedComponent";
import { useTheme } from "../../themeContext";
import { useMergedRef } from "../../utils/mergedRef";
import { isCardPart } from './cardParts';
import { defaultCardTheme } from "./defaultCardTheme";

const INTERACTIVE_SELECTOR = 'a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])';

// Looks for parts through Fragments, by their marker. For parts it cannot see, rules.css reads the DOM.
const containsCardPart = (nodes: React.ReactNode): boolean =>
  React.Children.toArray(nodes).some(child => {
    if (!React.isValidElement(child)) return false;
    if (child.type === React.Fragment) {
      return containsCardPart((child.props as { children?: React.ReactNode }).children);
    }
    return isCardPart(child.type);
  });

export const Card = forwardRef<HTMLDivElement, CardProps>(
  function Card({ children, ...props }, ref) {
    const theme = useTheme();
    const cardTheme = theme?.card.main ?? defaultCardTheme;
    const localRef = useRef<HTMLDivElement>(null);
    const mergedRef = useMergedRef(ref, localRef);

    // dev-only: a Card with href is a link, so a nested control is interactive content inside <a>
    useEffect(() => {
      if (process.env.NODE_ENV === 'production' || !props.href) return;
      if (localRef.current?.querySelector(INTERACTIVE_SELECTOR)) {
        console.warn(
          'VaneUI: a Card with `href` contains an interactive element (button, link or field). One click would trigger both, and the link\'s accessible name swallows the card. Render the Card without `href`, put a Link in its title, and keep the controls as siblings.'
        );
      }
    }, [props.href]);

    // compound mode: sub-components own padding when present in children
    const isCompoundMode = containsCardPart(children);

    // An explicit padding stays next to parts; the marker tells the compound rule in rules.css to leave it.
    const ownPadding = props.padding || props.paddingX || props.paddingY
      ? { 'data-own-padding': '' }
      : undefined;

    // A focus ring only with an href, which renders an <a>. noFocusVisible wins, so nothing is added then.
    const focusInjection = props.href && !props.noFocusVisible ? { focusVisible: true as const } : undefined;

    if (isCompoundMode) {
      return <ThemedComponent ref={mergedRef} theme={cardTheme} noPadding {...focusInjection} {...ownPadding} {...props}>{children}</ThemedComponent>;
    }

    return <ThemedComponent ref={mergedRef} theme={cardTheme} {...focusInjection} {...ownPadding} {...props}>{children}</ThemedComponent>;
  }
);

Card.displayName = 'Card';
