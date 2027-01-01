import React from 'react';
import { cleanup, render } from '@testing-library/react';
import { ThemeProvider } from '../../index';
import { themeNode } from '../../../e2e/fixtures/catalogue/model';
import { FLOATING } from '../../../e2e/fixtures/catalogue/drawComponent';
import { mergeClasses } from '../ui/theme/common/mergeClasses';
import { COMPONENTS, drawComponent, themeNodeOf } from './utils/everyComponent';

// the Node build of the server renderer: the browser build that jsdom resolves needs MessageChannel
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { renderToStaticMarkup } = require('react-dom/server.node') as typeof import('react-dom/server');

// A theme class that a class of the app takes out stays on the element as `vane-fallback:<class>`.

const PREFIX = 'vane-fallback:';
const MARK = 'app-mark';

// The e2e Tailwind build scans this file, so a class only for a test is put together at run time.
const utility = (...parts: string[]) => parts.join('-');
const variant = (name: string, cls: string) => `${name}:${cls}`;
const APP = [
  utility('p', '11'), utility('gap', '11'), utility('text', '6xl'), utility('leading', '11'), utility('border', '8'), utility('w', '72'), utility('h', '28'),
  utility('rounded', '4xl'), utility('bg', 'fuchsia', '700'), utility('text', 'lime', '700'), utility('shadow', '2xl'),
  variant('hover', utility('bg', 'fuchsia', '700')), variant('max-tablet', utility('gap', '9')), variant('focus-visible', utility('outline', 'lime', '700')),
];

type Given = { className?: string; extraClasses?: string };

/** The component with `className`, and `extraClasses` of a provider on a prop it has by default. */
function element(name: string, { className, extraClasses }: Given): React.ReactElement {
  const drawn = drawComponent(name, className ? { className } : {});
  if (!extraClasses) return <ThemeProvider>{drawn}</ThemeProvider>;
  const { path, defaults } = themeNode(themeNodeOf(name));
  const key = Object.keys(defaults).find(k => defaults[k] === true) ?? 'md';
  const node = path.split('.').reduceRight<Record<string, unknown>>((inner, part) => ({ [part]: inner }), { [key]: extraClasses });
  return <ThemeProvider extraClasses={node}>{drawn}</ThemeProvider>;
}

/** The classes of the element that takes what the app gives, or null when it reaches none. */
function classesOf(name: string, given: Given): string[] | null {
  const marked = Object.fromEntries(Object.entries(given).map(([via, classes]) => [via, `${MARK} ${classes}`]));
  const { baseElement } = render(element(name, marked));
  const el = baseElement.querySelector(`.${MARK}`);
  cleanup();
  return el && [...el.classList].filter(cls => cls !== MARK);
}

const plainOf = (classes: string[]) => classes.filter(cls => !cls.startsWith(PREFIX));
const fallbacksOf = (classes: string[]) => classes.filter(cls => cls.startsWith(PREFIX)).map(cls => cls.slice(PREFIX.length));

// PopupTrigger renders its child alone and takes no className
const TAKES_CLASSES = COMPONENTS.filter(name => name !== 'PopupTrigger');

describe('theme classes that the classes of the app take out', () => {
  describe.each([
    ['className', TAKES_CLASSES],
    ['extraClasses', ['Button', 'Card', 'Section', 'Text', 'PageTitle', 'Blockquote', 'Input', 'Badge', 'NavLink', 'Table', 'Popup']],
  ] as const)('by %s', (via, names) => {
    it.each(names)('%s keeps each one as a fallback', (name) => {
      const theme = classesOf(name, { [via]: '' })!;
      expect(fallbacksOf(theme)).toEqual([]);

      const classes = classesOf(name, { [via]: APP.join(' ') })!;
      const [plain, fallbacks] = [plainOf(classes), fallbacksOf(classes)];
      expect(plain).toEqual(expect.arrayContaining(APP));
      // the plain classes are the theme's and the app's, or a mark of the library's, and no theme class is gone
      expect(plain.filter(cls => !theme.includes(cls) && !APP.includes(cls) && !cls.startsWith('vane-'))).toEqual([]);
      expect(theme.filter(cls => !plain.includes(cls) && !fallbacks.includes(cls))).toEqual([]);
      expect(fallbacks.filter(cls => !theme.includes(cls))).toEqual([]);
      expect(new Set(classes).size).toBe(classes.length);
    });
  });

  it('are the only ones renamed: a class the app wrote itself keeps its name', () => {
    // the theme's own class, written by the app over the theme's three
    const own = 'py-(--py-desktop)';
    for (const given of [{ className: own }, { extraClasses: own }, { className: own, extraClasses: own }]) {
      const classes = classesOf('Section', given)!;
      expect(plainOf(classes)).toContain(own);
      expect(fallbacksOf(classes)).not.toContain(own);
    }
    const narrow = variant('max-tablet', utility('py', '9'));
    const both = classesOf('Section', { className: `${own} ${narrow}` })!;
    expect(plainOf(both)).toEqual(expect.arrayContaining([own, narrow]));
    expect(fallbacksOf(both)).not.toContain(own);
  });

  it('include the class the lost one sat over, which keeps its own name too', () => {
    const [desktop, tablet] = ['py-(--py-desktop)', 'max-tablet:py-(--py-tablet)'];
    const section = classesOf('Section', { className: variant('max-tablet', utility('py', '9')) })!;
    expect(fallbacksOf(section)).toEqual(expect.arrayContaining([desktop, tablet]));
    // in an app's own Tailwind build nothing reads the fallback, so the padding from 1024px on is the plain class
    expect(plainOf(section)).toContain(desktop);
    expect(plainOf(section)).not.toContain(tablet);

    const blockquote = classesOf('Blockquote', { className: utility('ps', '7') })!;
    expect(fallbacksOf(blockquote)).toEqual(expect.arrayContaining(['p-0', 'ps-(--pl)']));
    expect(plainOf(blockquote)).toContain('p-0');
  });

  it('are the same in the markup of the server and of the first render in the browser', () => {
    for (const name of TAKES_CLASSES.filter(name => !(name in FLOATING))) {
      const drawn = element(name, { className: APP.join(' '), extraClasses: variant('max-tablet', utility('py', '9')) });
      const server = document.createElement('div');
      server.innerHTML = renderToStaticMarkup(drawn);
      const { container } = render(drawn);
      const classLists = (root: HTMLElement) => [...root.querySelectorAll('[class]')].map(el => el.getAttribute('class'));
      expect({ name, classes: classLists(server) }).toEqual({ name, classes: classLists(container) });
      cleanup();
    }
  });
});

describe('a background class of the app on a component that paints its own', () => {
  const background = (...values: string[]) => values.map(value => utility('bg', value));
  const isMarked = (cls: string) => mergeClasses(['bg-(--bg-color)'], [], cls, new Set()).split(' ').includes('vane-own-background');

  it.each(background(
    'white/10', '[#fff8]', '[#ffffff80]', '[color:#fff8]', '[color:#ffffff80]',
    '[rgb(0,0,0,0.2)]', '[rgb(0_0_0/0.2)]', '[rgba(0,0,0,0.2)]', '[color:rgb(0,0,0,0.2)]', '[color:rgba(0,0,0,0.2)]', '[hsl(0,0%,0%,0.2)]',
    '[color-mix(in_oklab,white,#0000)]', '[color:color-mix(in_oklab,white,#0000)]', '[color:transparent]',
  ))('%s lets what is under it show', (cls) => {
    expect(isMarked(cls)).toBe(false);
  });

  it.each(background(
    'white', 'glass', '(--glass)', '(color:--glass)', '[var(--glass)]', '[color:var(--glass)]',
    '[#fff]', '[#ffffff]', '[color:#fff]', '[color:#ffffff]', '[rgb(12,13,14)]', '[rgb(12_13_14)]', '[color:rgb(12,13,14)]', '[hsl(0,0%,10%)]', '[oklch(50%_0.1_200)]',
  ))('%s covers it', (cls) => {
    expect(isMarked(cls)).toBe(true);
  });
});
