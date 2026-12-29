import sans from '@fontsource-variable/inter/index.css?inline';
import mono from '@fontsource-variable/jetbrains-mono/index.css?inline';

// Under the first names of the library's font stacks, so its text is as wide and as bold on every machine.
const style = document.createElement('style');
style.textContent = sans.replaceAll("'Inter Variable'", "'ui-sans-serif'")
  + mono.replaceAll("'JetBrains Mono Variable'", "'ui-monospace'");
document.head.append(style);

/** Settles when every font can draw: wait for it before the first render, or a test measures a fallback. */
export const fontsLoaded = Promise.all(Array.from(document.fonts, (face) => face.load()));
