import React from 'react';
import * as library from '../../../src';
import { themeNodes } from './model';
import { RECIPES } from './recipes';

/** Every exported component, drawn with the catalogue's recipes; the floating ones are drawn here. */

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
export const FLOATING: Record<string, () => React.ReactElement> = {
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

/** The component in the content it needs, with `props` on it. Drawn twice on a page, it needs an `id` of its own. */
export function drawComponent(name: string, props: UntypedProps = {}, id = DRAW.id): React.ReactElement {
  if (name in FLOATING) return add(FLOATING[name](), name, props)!;
  for (const recipe of Object.values(RECIPES)) {
    if (!recipe.components.includes(name)) continue;
    const drawn = add(recipe.draw({ ...DRAW, id }), name, props);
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
