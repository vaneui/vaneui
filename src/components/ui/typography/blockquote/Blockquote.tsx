import { forwardRef } from 'react';
import type { TypographyProps } from "../common";
import type { BorderProps } from "../../props";
import { useTheme } from "../../../themeContext";
import { ThemedComponent } from "../../../themedComponent";
import { warnSemanticTagOverride } from "../../../utils/warnSemanticTag";
import { defaultBlockquoteTheme } from "./defaultBlockquoteTheme";
import { defaultBlockquoteCiteTheme } from "./defaultBlockquoteCiteTheme";

export type BlockquoteProps = TypographyProps & BorderProps & {
  /** Source of the quote: the `cite` attribute, and a visible line below the quote. */
  cite?: string;
};

export const Blockquote = forwardRef<HTMLQuoteElement, BlockquoteProps>(
  function Blockquote({ children, ...rest }, ref) {
    const theme = useTheme();
    warnSemanticTagOverride('Blockquote', rest, ['blockquote']);
    const { cite } = rest;
    // a <cite> with its own theme (defaultBlockquoteCiteTheme)
    const citeTheme = theme?.blockquoteCite ?? defaultBlockquoteCiteTheme;
    return (
      <ThemedComponent ref={ref} theme={theme?.blockquote ?? defaultBlockquoteTheme} {...rest}>
        {children}
        {cite && <ThemedComponent theme={citeTheme}>{cite}</ThemedComponent>}
      </ThemedComponent>
    );
  }
);

Blockquote.displayName = 'Blockquote';
