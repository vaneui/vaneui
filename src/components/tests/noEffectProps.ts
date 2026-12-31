/** Props a component takes, so that the code of an app compiles, but does nothing with: types only, deprecated. */
export const NO_EFFECT_ON_FIELD = [
  'divided', 'glide', 'minHDvh', 'minW0', 'pointerEventsAuto', 'pointerEventsNone', 'proportionalNums',
  'scrollFade', 'scrollShadow', 'strongBorder', 'tabularNums',
] as const;

/** On Input, Textarea and Select. */
export const NO_EFFECT_ON_TEXT_CONTROL = ['breakAll', 'breakKeep', 'breakNormal', 'breakWords'] as const;

/** In the `overlayProps` of a Modal, which decides these itself. */
export const NO_EFFECT_ON_SCRIM = [
  'open', 'onClose', 'portal', 'keepMounted', 'noAnimation', 'transitionDuration', 'onEnterComplete', 'onExitComplete',
] as const;
