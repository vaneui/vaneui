import { cloneElement, forwardRef, isValidElement, useMemo } from 'react';
import type React from 'react';
import type { TooltipProps } from "./TooltipProps";
import { PopupTrigger } from "../popup/PopupTrigger";
import { useTheme } from "../../themeContext";
import { ThemeProvider } from "../../ThemeProvider";
import { getElementRef } from "../../utils/composeRefs";
import { useMergedRef } from "../../utils/mergedRef";
import { joinIds } from "../../utils/joinIds";
import { triggerSlotOf } from "../../utils/triggerSlot";
import { wrapTextRuns } from "../../utils/textRuns";
import { defaultTooltipTheme } from "./defaultTooltipTheme";

// Popup lifecycle callbacks stay on the tooltip; every other handler belongs to the trigger.
const POPUP_CALLBACKS = new Set(['onEnterComplete', 'onExitComplete']);
const isHandler = (key: string) => /^on[A-Z]/.test(key);

/* A Menu or PopupTrigger puts its trigger's props on this Tooltip; they go on to the child. */
const isTriggerProp = (key: string) =>
  key.startsWith('aria-') || key === 'closeMenuOnClick' || (isHandler(key) && !POPUP_CALLBACKS.has(key));

/* Content that renders nothing, so no empty bubble shows and nothing describes the trigger. */
const isEmptyContent = (content: React.ReactNode) =>
  content === undefined || content === null || content === '' || typeof content === 'boolean';

export const Tooltip = forwardRef<HTMLElement, TooltipProps>(
  function TooltipRender(props, ref) {
    const {
      children,
      content,
      open,
      defaultOpen,
      onOpenChange,
      openDelay = 300,
      closeDelay = 100,
      popupProps,
      popupId,
      disabled,
      ...directProps
    } = props;
    const theme = useTheme();
    const tooltipTheme = theme?.tooltip ?? defaultTooltipTheme;
    // pushed as defaults rather than props so every visual aspect stays themeable
    const childThemeDefaults = useMemo(() => ({ popup: tooltipTheme.defaults }), [tooltipTheme]);
    const triggerRef = useMergedRef(getElementRef<HTMLElement>(children), ref);

    // Around a Menu or PopupTrigger it moves onto their button, or it would describe the popup.
    const slot = triggerSlotOf(children);
    const slotTrigger = slot ? (children.props as Record<string, unknown>)[slot] : undefined;
    if (slot && isValidElement(slotTrigger)) {
      return cloneElement(children, {
        [slot]: <Tooltip {...props} ref={ref}>{slotTrigger}</Tooltip>,
      } as Record<string, unknown>);
    }

    const directPopupProps: Record<string, unknown> = {};
    const triggerProps: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(directProps)) {
      if (isTriggerProp(key)) triggerProps[key] = value;
      else directPopupProps[key] = value;
    }

    // role=tooltip makes the popup describe its trigger; data-tooltip gives it the label size in rules.css
    const tooltipPopupProps = { role: 'tooltip' as const, 'data-tooltip': '', ...directPopupProps, ...popupProps };

    // forwarded handlers and id lists are added to the child's own, so neither replaces the other
    const childProps = children.props as Record<string, unknown>;
    for (const [key, value] of Object.entries(triggerProps)) {
      const own = childProps[key];
      if (isHandler(key) && typeof value === 'function' && typeof own === 'function') {
        triggerProps[key] = (...args: unknown[]) => {
          (own as (...a: unknown[]) => void)(...args);
          (value as (...a: unknown[]) => void)(...args);
        };
      } else if (key === 'aria-controls' || key === 'aria-describedby') {
        triggerProps[key] = joinIds(own as string | undefined, value as string | undefined);
      }
    }
    // text gets a span of its own, so the stylesheet can center it by the capital height
    const label = wrapTextRuns(content);

    const trigger = ref || Object.keys(triggerProps).length > 0
      ? cloneElement(children, {
          ...triggerProps,
          ...(ref ? { ref: triggerRef } : {}),
        } as Record<string, unknown>)
      : children;

    return (
      <ThemeProvider themeDefaults={childThemeDefaults}>
        <PopupTrigger
          content={label}
          triggerOnHover
          triggerOnFocus
          open={open}
          defaultOpen={defaultOpen}
          onOpenChange={onOpenChange}
          openDelay={openDelay}
          closeDelay={closeDelay}
          popupProps={tooltipPopupProps}
          popupId={popupId}
          disabled={disabled || isEmptyContent(content)}
        >
          {trigger as React.ReactElement}
        </PopupTrigger>
      </ThemeProvider>
    );
  }
);

Tooltip.displayName = 'Tooltip';
