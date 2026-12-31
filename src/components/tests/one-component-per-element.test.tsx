import '@testing-library/jest-dom';
import React, { useRef } from 'react';
import { act, render } from '@testing-library/react';
import * as library from '../../index';
import {
  Button, Card, Checkbox, Col, Divider, Field, Icon, IconButton, Img, Input, Menu, MenuItem, Modal, NavLink, Popup, Row, Select, Text,
  ThemeProvider, Tooltip,
} from '../../index';
import { RECIPES } from '../../../e2e/fixtures/catalogue/recipes';
import { COMPONENTS, drawComponent, firstOf } from './utils/everyComponent';

/** What React keeps for each part of the tree. Only the fields read here; the tags are the same in React 18 and 19. */
type Fiber = { tag: number; type: unknown; child: Fiber | null; sibling: Fiber | null };
const COMPONENT_TAGS = new Set([0, 1, 11, 14, 15]);
const HOST_TAGS = new Set([5, 26, 27]);

const exportedName = (type: unknown): string | undefined =>
  Object.entries(library).find(([name, value]) => value === type && /^[A-Z]/.test(name))?.[0];

function nameOf(type: unknown): string {
  if (typeof type === 'string') return `<${type}>`;
  const { displayName, name, render: inner } = type as { displayName?: string; name?: string; render?: { name?: string } };
  return exportedName(type) ?? displayName ?? name ?? inner?.name ?? 'a component without a name';
}

function treeOf(container: HTMLElement): Fiber {
  const key = Object.keys(container).find(name => name.startsWith('__reactContainer$'))!;
  const root = (container as unknown as Record<string, { stateNode: { current: Fiber } }>)[key];
  return root.stateNode.current;
}

function childrenOf(fiber: Fiber): Fiber[] {
  const children: Fiber[] = [];
  for (let child = fiber.child; child; child = child.sibling) children.push(child);
  return children;
}

/** The elements and components a component renders itself, seen through fragments, contexts and portals. */
const renderedBy = (fiber: Fiber): Fiber[] => childrenOf(fiber).flatMap(child =>
  COMPONENT_TAGS.has(child.tag) || HOST_TAGS.has(child.tag) ? [child] : renderedBy(child));

/** Whether an element comes next, with no exported component before it: a provider around one is no wrapper. */
const drawsElement = (fiber: Fiber): boolean => renderedBy(fiber).some(child =>
  HOST_TAGS.has(child.tag) || (!exportedName(child.type) && drawsElement(child)));

const everyFiber = (fiber: Fiber): Fiber[] => [fiber, ...childrenOf(fiber).flatMap(everyFiber)];

let errors: jest.SpyInstance;
let warnings: jest.SpyInstance;
beforeEach(() => {
  errors = jest.spyOn(console, 'error').mockImplementation(() => undefined);
  warnings = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
});
afterEach(() => {
  errors.mockRestore();
  warnings.mockRestore();
});

describe('one React component per element', () => {
  /** Exported components of the page that render a component of the library's insides first. */
  function wrappers(page: React.ReactElement): string[] {
    const { container, unmount } = render(page);
    const found = everyFiber(treeOf(container)).filter(fiber => exportedName(fiber.type)).flatMap(fiber =>
      renderedBy(fiber)
        .filter(child => !HOST_TAGS.has(child.tag) && !exportedName(child.type) && drawsElement(child))
        .map(child => `${exportedName(fiber.type)} renders ${nameOf(child.type)}`));
    unmount();
    return found;
  }

  it('the walk sees a component between an exported one and its element', () => {
    const Inner = ({ children }: { children?: React.ReactNode }) => <div>{children}</div>;
    const { container } = render(<ThemeProvider><Inner>text</Inner></ThemeProvider>);
    const provider = everyFiber(treeOf(container)).find(fiber => fiber.type === ThemeProvider)!;
    const [inner] = renderedBy(provider);
    expect(nameOf(inner.type)).toBe('Inner');
    expect(drawsElement(inner)).toBe(true);
    expect(renderedBy(inner).map(fiber => nameOf(fiber.type))).toEqual(['<div>']);
  });

  it('no exported component has another one between it and its element', () => {
    const drawn = new Set<string>();
    const found = COMPONENTS.flatMap(name => {
      const page = drawComponent(name);
      if (everyElement(page).some(element => exportedName(element.type) === name)) drawn.add(name);
      return wrappers(page);
    });
    expect(COMPONENTS.filter(name => !drawn.has(name))).toEqual([]);
    expect(firstOf([...new Set(found)])).toEqual([]);
  });

  it('and so it does in every state of its recipe, and as a link', () => {
    const FLAGS: Record<string, boolean>[] = [{}, { disabled: true }, { invalid: true }];
    const pages = Object.values(RECIPES).flatMap(recipe =>
      [...(recipe.states ?? []), null].flatMap(state => FLAGS.map(flags =>
        <>{recipe.draw({ flags, state, label: 'Save changes', id: 'probe' })}</>)));
    pages.push(
      <><Button href="#a">Link</Button><Card href="#a">Card</Card><NavLink href="#a" active>Nav</NavLink><Text href="#a">Text</Text></>,
      <><Input prefix="$" suffix="kg" /><Input prefix="$" invalid /><Checkbox srOnly /><Select autosize><option>1</option></Select></>,
    );
    expect(firstOf([...new Set(pages.flatMap(wrappers))])).toEqual([]);
  });
});

/** The elements of a page as written, not as rendered. */
function everyElement(node: React.ReactNode): React.ReactElement<Record<string, unknown>>[] {
  if (Array.isArray(node)) return node.flatMap(everyElement);
  if (!React.isValidElement<Record<string, unknown>>(node)) return [];
  return [node, ...Object.values(node.props).flatMap(value => everyElement(value as React.ReactNode))];
}

describe('what stays as it was', () => {
  // these take their ref through the trigger, or none at all
  const TRIGGERS = ['Tooltip', 'Menu', 'PopupTrigger'];
  const WITH_REF = COMPONENTS.filter(name => !TRIGGERS.includes(name));

  it('the ref of every component gets the element its attributes are on, and it is told once', () => {
    const wrong: string[] = [];
    for (const name of WITH_REF) {
      const calls: (Element | null)[] = [];
      const ref = (element: Element | null) => { calls.push(element); };
      const page = (step: number) => drawComponent(name, { ref, 'data-probe': step, className: `step-${step}`, title: 'Probe' });
      const { baseElement, rerender, unmount } = render(page(1));
      const probe = baseElement.querySelector('[data-probe="1"]');
      if (calls.length !== 1 || calls[0] !== probe || !probe) wrong.push(`${name}: got ${calls.map(e => e?.nodeName).join()}`);
      rerender(page(2));
      if (calls.length !== 1) wrong.push(`${name}: told again when its parent rendered again`);
      if (baseElement.querySelector('[data-probe="2"]') !== probe) wrong.push(`${name}: another element after a render`);
      unmount();
      if (calls.length !== 2 || calls[1] !== null) wrong.push(`${name}: not told that its element left`);
    }
    expect(firstOf(wrong)).toEqual([]);
  });

  it('a new ref is told the element and the old one that it lost it', () => {
    const wrong: string[] = [];
    for (const name of WITH_REF) {
      const first = React.createRef<Element>();
      const second = React.createRef<Element>();
      const { baseElement, rerender, unmount } = render(drawComponent(name, { ref: first, 'data-probe': 1 }));
      const probe = baseElement.querySelector('[data-probe]');
      rerender(drawComponent(name, { ref: second, 'data-probe': 1 }));
      if (first.current !== null || second.current !== probe) wrong.push(name);
      unmount();
    }
    expect(wrong).toEqual([]);
  });

  it('an element keeps its place when its props change', () => {
    const wrong: string[] = [];
    for (const name of WITH_REF) {
      const { baseElement, rerender, unmount } = render(drawComponent(name, { 'data-probe': 1 }));
      const probe = baseElement.querySelector('[data-probe]');
      for (const props of [{ lg: true }, { danger: true, className: 'mine' }, { skeleton: true }, { mobileHide: true }, {}]) {
        rerender(drawComponent(name, { ...props, 'data-probe': 1 }));
        if (baseElement.querySelector('[data-probe]') !== probe) wrong.push(`${name}: ${Object.keys(props).join()}`);
      }
      unmount();
    }
    expect(firstOf(wrong)).toEqual([]);
  });

  it('a hook of the app sees the element of its ref in its first layout effect', () => {
    const seen: (string | undefined)[] = [];
    function App() {
      const ref = useRef<HTMLButtonElement>(null);
      React.useLayoutEffect(() => { seen.push(ref.current?.tagName); }, []);
      return <Card><Row><Button ref={ref}>Save</Button></Row></Card>;
    }
    render(<App />);
    expect(seen).toEqual(['BUTTON']);
  });

  it('an element without content renders none, whatever it is given', () => {
    const { container } = render(
      <>
        <Img src="/a.png" alt="">{'text' as never}</Img>
        <Input aria-label="Name">{'text' as never}</Input>
        <Text as="br">text</Text>
        <Card as="hr">text</Card>
        <Col as="wbr"><Text>text</Text></Col>
        <Divider as="hr" />
      </>
    );
    const drawn = Array.from(container.querySelectorAll('img, input, br, hr, wbr'), element => element.tagName);
    expect(drawn).toEqual(['IMG', 'INPUT', 'BR', 'HR', 'WBR', 'HR']);
    expect(container).toHaveTextContent(/^$/);
    expect(errors).not.toHaveBeenCalled();
  });

  it('a component given as the element gets the ref, the classes and the children', () => {
    const AppLink = React.forwardRef<HTMLAnchorElement, React.ComponentProps<'a'>>(function AppLink(props, ref) {
      return <a ref={ref} data-app="" {...props} />;
    });
    const ref = React.createRef<HTMLElement>();
    const { container } = render(<Button as={AppLink} href="/a" ref={ref as never}><Icon><svg /></Icon> Save</Button>);
    const link = container.querySelector('a')!;
    expect(ref.current).toBe(link);
    expect(link).toHaveAttribute('data-app');
    expect(link).toHaveClass('vane-button');
    expect(link).toHaveTextContent('Save');
    expect(link.querySelector('svg')).toBeInTheDocument();
  });

  it('a skeleton is inert on the element itself, whichever component draws it', () => {
    const marked = WITH_REF.flatMap(name => {
      const { baseElement, unmount } = render(drawComponent(name, { skeleton: true }));
      const found = Array.from(baseElement.querySelectorAll('[data-skeleton]'), element => `${name}: ${element.hasAttribute('inert')}`);
      unmount();
      return found;
    });
    expect(new Set(marked).size).toBeGreaterThan(60);
    expect(marked.filter(line => !line.endsWith('true'))).toEqual([]);
  });

  it('children written side by side need no keys, and a list without them is still told', () => {
    const [shown, items] = [COMPONENTS.length > 0, ['a', 'b']];
    for (const name of COMPONENTS) render(drawComponent(name)).unmount();
    render(
      <>
        <Card><Text>a</Text><Text>b</Text>{'c'}{1}{null}</Card>
        <Row>{shown && <Text>a</Text>}{!shown && <Text>c</Text>}<Text>b</Text></Row>
        <Button loading><Icon><svg /></Icon>Save<Icon><svg /></Icon></Button>
        <NavLink href="#a"><Icon><svg /></Icon>Home</NavLink>
        <Input prefix="$" suffix="kg" invalid aria-label="Weight" />
        <Field type="email" label="Email" description="Help" error="Wrong" />
        <Modal open title="Title" footer={<><Button>No</Button><Button>Yes</Button></>}><Text>a</Text><Text>b</Text></Modal>
        <Menu open trigger={<Button>Actions</Button>}><MenuItem>Edit</MenuItem><MenuItem>Copy</MenuItem></Menu>
        <Tooltip open content={<><Text>a</Text><Text>b</Text></>}><Button>Save</Button></Tooltip>
      </>
    );
    expect(errors.mock.calls).toEqual([]);
    render(<Card>{items.map(text => <Text>{text}</Text>)}</Card>);
    expect(errors.mock.calls.join()).toContain('key');
  });
});

describe('what is in a component stays mounted when something appears next to it', () => {
  let mounts = 0;
  function Counter() {
    const id = useRef<number | null>(null);
    if (id.current === null) id.current = ++mounts;
    return <span data-kept="">{id.current}</span>;
  }
  const anchorRef: React.RefObject<HTMLElement | null> = { current: null };
  const kept = <Counter />;

  const CASES: readonly [name: string, page: (on: boolean) => React.ReactElement, node: string][] = [
    ['the label of a Button that starts loading', on => <Button loading={on}>{kept} Save</Button>, '.vane-text-run'],
    ['the icon of an IconButton that starts loading', on => <IconButton aria-label="Save" loading={on}><svg />{kept}</IconButton>, 'svg:not([class*="spin"])'],
    ['the input whose Field gets an error', on => <Field label="Email" error={on ? 'Wrong' : ''}><Input /></Field>, 'input'],
    ['the input whose Field gets a description', on => <Field label="Email" description={on ? 'Help' : undefined}><Input /></Field>, 'input'],
    ['the content of a Popup that gets an arrow', on => <Popup open arrow={on} aria-label="Popup" anchorRef={anchorRef}>{kept}</Popup>, '[data-kept]'],
    ['the content of a Popup that starts loading', on => <Popup open skeleton={on} aria-label="Popup" anchorRef={anchorRef}>{kept}</Popup>, '[data-kept]'],
    ['the text of a Card after a part that appears', on => <Card>{on && <Text>New</Text>}{kept}</Card>, '[data-kept]'],
    ['the trigger of a Tooltip that opens', on => <Tooltip content="Hint" open={on}><Button>{kept} Save</Button></Tooltip>, 'button'],
    ['the trigger of a Menu that opens', on => <Menu open={on} trigger={<Button>{kept} Actions</Button>}><MenuItem>Edit</MenuItem></Menu>, 'button'],
  ];

  it.each(CASES)('%s', (_name, page, selector) => {
    const { baseElement, rerender } = render(page(false));
    const node = baseElement.querySelector(selector)!;
    const id = baseElement.querySelector('[data-kept]')?.textContent;
    expect(node).toBeInTheDocument();
    for (const on of [true, false, true]) {
      act(() => rerender(page(on)));
      expect(baseElement.querySelector(selector)).toBe(node);
      expect(baseElement.querySelector('[data-kept]')?.textContent).toBe(id);
    }
  });
});
