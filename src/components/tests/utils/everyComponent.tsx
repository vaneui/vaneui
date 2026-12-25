import React from 'react';
import { cleanup, render } from '@testing-library/react';
import { format } from 'util';
import * as library from '../../../index';
import { themeNodes } from '../../../../e2e/fixtures/catalogue/model';
import { RECIPES } from '../../../../e2e/fixtures/catalogue/recipes';

/**
 * Every exported component of the library, drawn with props of the test's choice, for tests that
 * hold a rule over all of them. The components come from the exports and their content from the
 * recipes of the e2e catalogue; only the ones that float, which the catalogue leaves out, are drawn
 * here. A new component without either fails `drawComponent`.
 */

const {
  Button, Menu, MenuItem, Modal, ModalBody, ModalCloseButton, ModalFooter, ModalHeader, Overlay, Popup, PopupTrigger,
  Text, Tooltip,
} = library;

/** Props as data: a test passes names a component's type may not declare (yet, or at all). */
export type UntypedProps = Record<string, unknown>;

const isComponent = (name: string, value: unknown) =>
  /^[A-Z]/.test(name) && (typeof value === 'function' || (typeof value === 'object' && value !== null && '$$typeof' in value));

/** The exported components that draw something. */
export const COMPONENTS: readonly string[] = Object.entries(library)
  .filter(([name, value]) => isComponent(name, value) && name !== 'ThemeProvider')
  .map(([name]) => name);

const anchorRef: React.RefObject<HTMLElement | null> = { current: null };

/** Open, so their content is on the page; without a delay or an animation. */
const FLOATING: Record<string, () => React.ReactElement> = {
  Overlay: () => <Overlay open noAnimation><Text>Overlay</Text></Overlay>,
  Modal: () => <Modal open noAnimation title="Title" footer={<Button>Save</Button>}><Text>Modal</Text></Modal>,
  ModalHeader: () => <Modal open noAnimation aria-label="Modal"><ModalHeader><Text>Header</Text></ModalHeader></Modal>,
  ModalBody: () => <Modal open noAnimation aria-label="Modal"><ModalBody><Text>Body</Text></ModalBody></Modal>,
  ModalFooter: () => <Modal open noAnimation aria-label="Modal"><ModalFooter><Button>Save</Button></ModalFooter></Modal>,
  ModalCloseButton: () => <Modal open noAnimation aria-label="Modal"><ModalCloseButton /></Modal>,
  Popup: () => <Popup open noAnimation aria-label="Popup" anchorRef={anchorRef}><Text>Popup</Text></Popup>,
  PopupTrigger: () => <PopupTrigger open popup={<Text>Popup</Text>} popupProps={{ noAnimation: true }}><Button>Open</Button></PopupTrigger>,
  Tooltip: () => <Tooltip open content="Hint" noAnimation><Button>Save</Button></Tooltip>,
  Menu: () => <Menu open noAnimation trigger={<Button>Actions</Button>}><MenuItem>Edit</MenuItem></Menu>,
};

const DRAW = { flags: {}, state: null, label: 'Save changes', id: 'probe' };

/** The element tree with `props` added to the first element of `type` in it; null without one. */
function withProps(tree: React.ReactNode, type: unknown, props: UntypedProps): React.ReactNode | null {
  if (Array.isArray(tree)) {
    for (let i = 0; i < tree.length; i++) {
      const done = withProps(tree[i], type, props);
      if (done !== null) return tree.map((child, at) => (at === i ? done : child));
    }
    return null;
  }
  if (!React.isValidElement<UntypedProps>(tree)) return null;
  if (tree.type === type) return React.cloneElement(tree, props);
  const children = withProps(tree.props.children as React.ReactNode, type, props);
  if (children === null) return null;
  return Array.isArray(children)
    ? React.cloneElement(tree, undefined, ...(children as React.ReactNode[]))
    : React.cloneElement(tree, undefined, children);
}

function add(tree: React.ReactElement, name: string, props: UntypedProps): React.ReactElement | null {
  const type = (library as unknown as Record<string, unknown>)[name];
  return withProps(tree, type, props) as React.ReactElement | null;
}

/** The component in the content it needs, with `props` on it. */
export function drawComponent(name: string, props: UntypedProps = {}): React.ReactElement {
  if (name in FLOATING) return add(FLOATING[name](), name, props)!;
  for (const recipe of Object.values(RECIPES)) {
    if (!recipe.components.includes(name)) continue;
    const drawn = add(recipe.draw(DRAW), name, props);
    if (drawn) return drawn;
  }
  throw new Error(`No way to draw ${name}: give it a recipe in e2e/fixtures/catalogue/recipes.tsx`);
}

/** The theme node a component reads its props through: `Button` is `button.main`, `CardBody` `card.body`. */
export function themeNodeOf(name: string): string {
  const wanted = name.toLowerCase();
  const plain = (path: string) => path.replace(/\./g, '').toLowerCase();
  const paths = themeNodes().map(node => node.path);
  const found = ['', 'main', 'root', 'input', 'content', 'popup'].flatMap(part => paths.filter(p => plain(p) === wanted + part))[0]
    ?? paths.find(p => plain(p) === `table${wanted}`);
  if (!found) throw new Error(`No theme node for ${name}`);
  return found;
}

/** A page piece that draws a theme node (`button.main`, `checkbox.check`). */
export function drawThemeNode(path: string): React.ReactElement {
  const recipe = Object.values(RECIPES).find(r => r.node === path || r.parts?.includes(path));
  if (recipe) return recipe.draw({ ...DRAW, state: path === 'button.spinner' ? 'loading' : null });
  const [name, part] = path.split('.');
  if (path === 'menu.divider') return <Menu open noAnimation trigger={<Button>Actions</Button>}><library.Divider /></Menu>;
  if (name === 'modal') return <Modal open noAnimation title="Title" footer={<Button>Save</Button>}>{part}</Modal>;
  const component = name[0].toUpperCase() + name.slice(1);
  if (component in FLOATING) return FLOATING[component]();
  throw new Error(`No way to draw the theme node ${path}`);
}

export type Drawn = {
  /** the page's markup, with the ids React generates replaced (they differ in every render) */
  html: string;
  /** what the library told the developer, in order; other messages (React reports each once) are left out */
  warnings: string[];
};

/**
 * The ids React generates, a counter in base 32: `«r1a»`, `_r_1a_`, and in React 18 `:r1a:`, which
 * the library turns into `-r1a-` where it needs a name (not `-ring-` and the like in a class).
 */
const GENERATED_ID = /([:«_-])r_?(?!ing-|ight-|everse-|adius-)[0-9a-v]+([:»_-])/g;

/** Renders into an empty page, reads it and takes it down (with anything the test rendered before). */
export function draw(element: React.ReactElement): Drawn {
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
