import type React from 'react';
import { forwardRef, useMemo, useRef } from 'react';
import type { TextareaProps } from "./TextareaProps";
import { ThemedComponent } from "../../themedComponent";
import { useTheme } from "../../themeContext";
import { useThemedFieldControlProps } from "../field/FieldContext";
import { useLabelSizeContext, withLabelSizeDefault } from "../label/LabelSizeContext";
import { useMergedRef } from "../../utils/mergedRef";
import { useIsomorphicLayoutEffect } from "../../utils/isomorphicLayoutEffect";
import { defaultTextareaTheme } from "./defaultTextareaTheme";

/** The class `autosize` emits; read from the DOM, so a theme default turns the fallback on too */
const AUTOSIZE_CLASS = 'field-sizing-content';

let fieldSizingSupport: boolean | undefined;
function supportsFieldSizing(): boolean {
  if (fieldSizingSupport === undefined) {
    fieldSizingSupport = typeof CSS !== 'undefined' && typeof CSS.supports === 'function'
      && CSS.supports('field-sizing', 'content');
  }
  return fieldSizingSupport;
}

/**
 * `autosize` sizes the box with `field-sizing: content`. A browser without it
 * gets the box fitted to its scroll height instead: on every input and render,
 * after a form reset, when its width changes and when it is shown after being
 * hidden. Collapsing the box to measure it would shorten the page, so the
 * scroll positions around it are put back afterwards.
 */
function useAutosizeFallback(ref: React.RefObject<HTMLTextAreaElement | null>) {
  useIsomorphicLayoutEffect(() => {
    const el = ref.current;
    if (!el || !el.classList.contains(AUTOSIZE_CLASS) || supportsFieldSizing()) return;
    // the width the box was last fitted at, so a change of height alone does not refit it
    let fittedWidth = -1;
    const fit = () => {
      const scrolled: Array<[Element, number]> = [];
      for (let node = el.parentElement; node; node = node.parentElement) {
        if (node.scrollTop) scrolled.push([node, node.scrollTop]);
      }
      const borderY = el.offsetHeight - el.clientHeight;
      const height = el.style.height;
      el.style.height = 'auto';
      const content = el.scrollHeight;
      if (!content) {
        // not rendered (display: none here or on an ancestor): nothing to measure until it shows
        el.style.height = height;
        return;
      }
      el.style.height = `${content + borderY}px`;
      fittedWidth = el.offsetWidth;
      for (const [node, top] of scrolled) node.scrollTop = top;
    };
    fit();
    el.addEventListener('input', fit);
    // a reset puts the default value back without an input event, after the reset event
    const form = el.form;
    let frame = 0;
    const onReset = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(fit);
    };
    form?.addEventListener('reset', onReset);
    // a new width wraps the text again; a box shown after display: none gets its first size
    const observer = typeof ResizeObserver === 'undefined'
      ? null
      : new ResizeObserver(() => {
        if (el.offsetWidth !== fittedWidth) fit();
      });
    observer?.observe(el);
    return () => {
      el.removeEventListener('input', fit);
      form?.removeEventListener('reset', onReset);
      cancelAnimationFrame(frame);
      observer?.disconnect();
      el.style.height = '';
    };
  });
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  function Textarea(rawProps, ref) {
    const props = useThemedFieldControlProps(rawProps);
    const theme = useTheme();
    const textareaThemeBase = theme?.textarea ?? defaultTextareaTheme;
    // inside a Label, the Label's resolved size becomes this control's size
    // default; an explicit size prop still wins at extraction
    const labelSize = useLabelSizeContext();
    const textareaTheme = useMemo(
      () => withLabelSizeDefault(textareaThemeBase, labelSize),
      [textareaThemeBase, labelSize]
    );
    const innerRef = useRef<HTMLTextAreaElement | null>(null);
    const mergedRef = useMergedRef(ref, innerRef);
    useAutosizeFallback(innerRef);

    // `field-sizing: content` ignores `rows`, so the stylesheet keeps the box at least that many
    // lines tall from this variable when `autosize` is on (rules.css)
    const textareaProps = props.rows !== undefined && Number(props.rows) > 0
      ? { ...props, style: { '--textarea-rows': String(props.rows), ...props.style } as React.CSSProperties }
      : props;

    return <ThemedComponent ref={mergedRef} theme={textareaTheme} {...textareaProps} />
  }
);

Textarea.displayName = 'Textarea';
