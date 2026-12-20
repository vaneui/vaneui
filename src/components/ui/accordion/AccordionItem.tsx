import { forwardRef, useCallback, useEffect, useReducer, useRef, useState } from 'react';
import type React from 'react';
import type { AccordionItemProps } from "./AccordionItemProps";
import { ThemedComponent } from "../../themedComponent";
import { useTheme } from "../../themeContext";
import { useMergedRef } from "../../utils/mergedRef";
import { resolveDisabledControl } from "../../utils/disabledLink";
import { pickFirstTruthyKeyByCategory } from "../../utils/componentUtils";
import { useAccordionContext } from "./AccordionContext";
import { defaultAccordionItemTheme } from "./defaultAccordionItemTheme";
import { defaultAccordionSummaryTheme } from "./defaultAccordionSummaryTheme";
import { defaultAccordionContentTheme } from "./defaultAccordionContentTheme";
import { defaultAccordionChevronTheme } from "./defaultAccordionChevronTheme";

export const AccordionItem = forwardRef<HTMLDetailsElement, AccordionItemProps>(
  function AccordionItem(
    { title, defaultOpen, open, onOpenChange, disabled, onToggle, children, ...props },
    ref
  ) {
    const theme = useTheme();
    const itemTheme = theme?.accordion?.item ?? defaultAccordionItemTheme;
    const summaryTheme = theme?.accordion?.summary ?? defaultAccordionSummaryTheme;
    const contentTheme = theme?.accordion?.content ?? defaultAccordionContentTheme;
    const chevronTheme = theme?.accordion?.chevron ?? defaultAccordionChevronTheme;
    const group = useAccordionContext();

    const localRef = useRef<HTMLDetailsElement>(null);
    const mergedRef = useMergedRef(ref, localRef);

    // a disabled item stays closed, whatever its open state
    const controlled = open !== undefined;
    const openNow = disabled ? false : controlled ? open : undefined;
    const [initialOpen] = useState(defaultOpen);

    // the Accordion's size, unless the item sets its own
    const raw = props as unknown as Record<string, unknown>;
    const ownSize = pickFirstTruthyKeyByCategory(raw, {}, 'size');
    const sizeProps = !ownSize && group?.sizeKey ? { [group.sizeKey]: true } : undefined;
    // the summary and the content follow the item's size
    const partSizeKey = ownSize ?? group?.sizeKey;
    const partSize = partSizeKey ? { [partSizeKey]: true } : undefined;

    // the state the last toggle event reported (a details element with `open` in its first
    // markup fires one too, which is no change)
    const reported = useRef<boolean>(openNow ?? !!initialOpen);
    const [, rerender] = useReducer((count: number) => count + 1, 0);

    // a controlled item shows what its parent says: after a toggle the parent did not accept, the
    // element is put back; a disabled item closes, however it was opened (find in page opens one)
    useEffect(() => {
      const element = localRef.current;
      if (!element) return;
      if (disabled) {
        if (element.open) element.open = false;
      } else if (controlled && element.open !== open) {
        element.open = open;
      }
    });

    const handleToggle = useCallback((event: React.ToggleEvent<HTMLDetailsElement>) => {
      onToggle?.(event);
      const element = event.currentTarget;
      if (disabled) {
        if (element.open) element.open = false;
        return;
      }
      const next = element.open;
      if (next === reported.current) return;
      reported.current = next;
      // the toggle that puts a controlled item back is no news
      if (controlled && next === open) return;
      onOpenChange?.(next);
      // rerender with whatever props the parent has by then, so the effect above can put the
      // element back when the parent kept its state
      if (controlled) rerender();
    }, [onToggle, onOpenChange, disabled, controlled, open]);

    // the summary of a disabled item takes no click or key: Enter and Space click it
    const handleSummaryClick = useCallback((event: React.MouseEvent<HTMLElement>) => {
      if (disabled) event.preventDefault();
    }, [disabled]);

    // a <details> cannot be disabled natively: a disabled item drops its onClick, which a click on
    // its row would run
    const itemProps = resolveDisabledControl({ ...props }, !!disabled);

    // the props ThemedComponent's loose type does not know, passed as spreads like the other components
    const nativeProps = {
      name: group?.name,
      disabled,
      open: controlled || disabled ? openNow : initialOpen,
      onToggle: handleToggle,
    };
    const summaryProps = {
      'aria-disabled': disabled || undefined,
      tabIndex: disabled ? -1 : undefined,
      onClick: handleSummaryClick,
    };

    return (
      <ThemedComponent
        ref={mergedRef}
        theme={itemTheme}
        {...nativeProps}
        {...sizeProps}
        {...itemProps}
      >
        <ThemedComponent
          theme={summaryTheme}
          {...summaryProps}
          {...partSize}
        >
          <span className="vane-accordion-title">{title}</span>
          <ThemedComponent theme={chevronTheme} aria-hidden="true">
            {chevronTheme.themes.chevronElement()}
          </ThemedComponent>
        </ThemedComponent>
        <ThemedComponent theme={contentTheme} {...partSize}>
          {children}
        </ThemedComponent>
      </ThemedComponent>
    );
  }
);

AccordionItem.displayName = 'AccordionItem';
