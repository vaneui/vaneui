import { cloneElement, forwardRef, isValidElement, useMemo } from 'react';
import type React from 'react';
import type { TooltipProps } from "./TooltipProps";
import { PopupTrigger } from "../popup/PopupTrigger";
import { useTheme } from "../../themeContext";
import { ThemeProvider } from "../../ThemeProvider";
import { composeRefs, getElementRef } from "../../utils/composeRefs";
import { triggerSlotOf } from "../../utils/triggerSlot";
import { wrapTextRuns } from "../../utils/textRuns";
import { defaultTooltipTheme } from "./defaultTooltipTheme";

// Popup lifecycle callbacks stay on the tooltip; every other handler belongs to the trigger.
const POPUP_CALLBACKS = new Set(['onEnterComplete', 'onExitComplete']);
const isHandler = (key: string) => /^on[A-Z]/.test(key);

/* A Menu or PopupTrigger that uses <Tooltip> as its trigger clones its ref, handlers and aria
   attributes onto the Tooltip element; they describe the trigger, so they pass through to the child. */
const isTriggerProp = (key: string) =>
  key.startsWith('aria-') || key === 'closeMenuOnClick' || (isHandler(key) && !POPUP_CALLBACKS.has(key));

/* Content that renders nothing: a conditional tooltip (`content={isTruncated ? text : undefined}`)
   then shows no empty bubble and does not describe its trigger. */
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

    // A Tooltip around a Menu or a PopupTrigger describes the button that opens it, so it moves
    // onto that button. Cloned onto the Menu, its aria-describedby, handlers and ref went to the
    // menu's popup (and PopupTrigger dropped them), and the button got no tooltip at all.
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

    // role=tooltip switches PopupTrigger to describedby semantics: no haspopup/expanded;
    // data-tooltip opts the popup into the label-sized rules in rules.css
    const tooltipPopupProps = { role: 'tooltip' as const, 'data-tooltip': '', ...directPopupProps, ...popupProps };

    // compose forwarded handlers with the child's own, so neither replaces the other
    const childProps = children.props as Record<string, unknown>;
    for (const [key, handler] of Object.entries(triggerProps)) {
      const own = childProps[key];
      if (isHandler(key) && typeof handler === 'function' && typeof own === 'function') {
        triggerProps[key] = (...args: unknown[]) => {
          (own as (...a: unknown[]) => void)(...args);
          (handler as (...a: unknown[]) => void)(...args);
        };
      }
    }
    // text gets a span of its own, so the stylesheet can center it by the capital height
    const label = wrapTextRuns(content);

    const trigger = ref || Object.keys(triggerProps).length > 0
      ? cloneElement(children, {
          ...triggerProps,
          ...(ref ? { ref: composeRefs(getElementRef(children), ref) } : {}),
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
