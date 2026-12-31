import { cloneElement, forwardRef, isValidElement } from 'react';
import type React from 'react';
import type { TooltipProps } from "./TooltipProps";
import { PopupTrigger } from "../popup/PopupTrigger";
import { ThemeContext, useTheme } from "../../themeContext";
import { defaultTheme } from "../../defaultTheme";
import { composeRefs, getElementRef } from "../../utils/composeRefs";
import { createPartThemes } from "../../utils/customizeTheme";
import { triggerSlotOf } from "../../utils/triggerSlot";
import { wrapTextRuns } from "../../utils/textRuns";
import { defaultTooltipTheme } from "./defaultTooltipTheme";

const popupThemeOf = createPartThemes();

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
    const theme = useTheme() ?? defaultTheme;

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

    // pushed as defaults rather than props so every visual aspect stays themeable
    const { defaults } = theme.tooltip ?? defaultTooltipTheme;
    const popupTheme = popupThemeOf(theme, [defaults], '', () => ({ popup: defaults }));

    return (
      <ThemeContext.Provider value={popupTheme}>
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
      </ThemeContext.Provider>
    );
  }
);

Tooltip.displayName = 'Tooltip';
