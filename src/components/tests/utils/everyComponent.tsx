import type { ReactElement } from 'react';
import { cleanup, render } from '@testing-library/react';
import { format } from 'util';

export { COMPONENTS, drawComponent, drawThemeNode, themeNodeOf, type UntypedProps } from '../../../../e2e/fixtures/catalogue/drawComponent';

export type Drawn = {
  /** the page's markup, with the ids React generates replaced (they differ in every render) */
  html: string;
  /** what the library told the developer, in order; other messages (React reports each once) are left out */
  warnings: string[];
};

/** The ids React generates, in base 32: `«r1a»`, `_r_1a_`, `:r1a:`, and `-r1a-` where a name is needed. */
const GENERATED_ID = /([:«_-])r_?(?!ing-|ight-|everse-|adius-)[0-9a-v]+([:»_-])/g;

/** Renders into an empty page, reads it and takes it down (with anything the test rendered before). */
export function draw(element: ReactElement): Drawn {
  const warnings: string[] = [];
  const keep = (...args: unknown[]) => { const line = format(...args); if (line.startsWith('VaneUI')) warnings.push(line); };
  // swapped by hand: a test may already spy on the console, and restoring that spy would end it
  const { warn, error } = console;
  console.warn = keep;
  console.error = keep;
  try {
    cleanup();
    const { baseElement } = render(element);
    return { html: baseElement.innerHTML.replace(GENERATED_ID, '$1ID$2'), warnings };
  } finally {
    cleanup();
    console.warn = warn;
    console.error = error;
  }
}

/** The first of a long list, so a rule every component breaks does not fill the screen. */
export const firstOf = (all: readonly string[]): readonly string[] =>
  all.length > 12 ? [...all.slice(0, 12), `and ${all.length - 12} more`] : all;
