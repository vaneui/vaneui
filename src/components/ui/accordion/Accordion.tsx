import { forwardRef, useId, useMemo } from 'react';
import type { AccordionProps } from "./AccordionProps";
import { ThemedComponent } from "../../themedComponent";
import { useTheme } from "../../themeContext";
import { pickFirstTruthyKeyByCategory } from "../../utils/componentUtils";
import { AccordionContext } from "./AccordionContext";
import { defaultAccordionTheme } from "./defaultAccordionTheme";
import { accordionDefaults } from "./accordionDefaults";

export const Accordion = forwardRef<HTMLDivElement, AccordionProps>(
  function Accordion({ name, ...props }, ref) {
    const theme = useTheme();
    const mainTheme = theme?.accordion?.main ?? defaultAccordionTheme;
    // items that share a `name` are mutually exclusive in the browser itself
    const generatedName = useId();

    // `multiple` is a theme category, so a ThemeProvider default turns it on for every Accordion
    const raw = props as unknown as Record<string, unknown>;
    const themeDefaults = mainTheme.defaults as unknown as Record<string, unknown>;
    const multiple = pickFirstTruthyKeyByCategory(raw, themeDefaults, 'multiple') !== undefined;

    // an accordion.item default still applies unless a size is set on the Accordion or changed in its theme
    const sizeKey = pickFirstTruthyKeyByCategory(raw, themeDefaults, 'size');
    const explicit = pickFirstTruthyKeyByCategory(raw, {}, 'size');
    const libraryKey = pickFirstTruthyKeyByCategory({}, accordionDefaults as unknown as Record<string, unknown>, 'size');
    const itemSize = sizeKey && (explicit || sizeKey !== libraryKey) ? sizeKey : undefined;

    const groupName = multiple ? undefined : name ?? generatedName;
    const context = useMemo(() => ({ name: groupName, sizeKey: itemSize }), [groupName, itemSize]);

    return (
      <AccordionContext.Provider value={context}>
        <ThemedComponent ref={ref} theme={mainTheme} {...props} />
      </AccordionContext.Provider>
    );
  }
);

Accordion.displayName = 'Accordion';
