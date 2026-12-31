import '@testing-library/jest-dom';
import React from 'react';
import { render } from '@testing-library/react';
import {
  Badge, Button, Card, Checkbox, ComponentKeys, Input, NavLink, Row, Section, Text, ThemeProvider, Title, defaultTheme,
  type ComponentCategoryKey, type ThemeExtraClasses,
} from '../../index';
import { ComponentTheme } from '../ui/theme/common';
import { COMPONENTS, drawComponent, firstOf } from './utils/everyComponent';

// How much work a second element costs, not which class wins: every merge of a class list is counted.

const mockMerge = { calls: 0 };

jest.mock('tailwind-merge', () => {
  const actual = jest.requireActual<typeof import('tailwind-merge')>('tailwind-merge');
  type Merge = typeof actual.twMerge;
  const counted = (merge: Merge): Merge => (...lists) => {
    mockMerge.calls++;
    return merge(...lists);
  };
  return {
    ...actual,
    __esModule: true,
    twMerge: counted(actual.twMerge),
    extendTailwindMerge: (...config: Parameters<typeof actual.extendTailwindMerge>) => counted(actual.extendTailwindMerge(...config)),
    createTailwindMerge: (...config: Parameters<typeof actual.createTailwindMerge>) => counted(actual.createTailwindMerge(...config)),
  };
});

function mergesDuring(work: () => void): number {
  const before = mockMerge.calls;
  work();
  return mockMerge.calls - before;
}

const flatten = (value: object): object[] => Object.values(value).flatMap(child =>
  child instanceof ComponentTheme ? [child] : typeof child === 'object' && child !== null ? flatten(child) : []);

/** An extra class for every key of every component, so each element has some. */
function extraClassesForAll(): ThemeExtraClasses {
  const keys = Object.fromEntries(['xs', 'sm', 'md', 'lg', 'xl', 'primary', 'secondary', 'outline', 'filled', 'flex'].map(key => [key, `extra-${key}`]));
  const nodes = (value: object): object => Object.fromEntries(Object.entries(value).map(([key, child]) =>
    [key, child instanceof ComponentTheme ? keys : nodes(child as object)]));
  return nodes(defaultTheme) as ThemeExtraClasses;
}

let errors: jest.SpyInstance;
beforeEach(() => { errors = jest.spyOn(console, 'error').mockImplementation(() => undefined); });
afterEach(() => errors.mockRestore());

describe('drawing the same element again merges no class list again', () => {
  const extraClasses = extraClassesForAll();
  const PAGES: readonly [name: string, page: (name: string) => React.ReactElement][] = [
    ['plain', name => drawComponent(name)],
    ['with a className', name => drawComponent(name, { className: 'mine px-8' })],
    ['under a provider with extra classes', name => <ThemeProvider extraClasses={extraClasses}>{drawComponent(name)}</ThemeProvider>],
    ['with both', name => <ThemeProvider extraClasses={extraClasses}>{drawComponent(name, { className: 'mine px-8' })}</ThemeProvider>],
  ];

  it('the count sees the merges of a first render', () => {
    expect(mergesDuring(() => render(<Badge className="first-seen-here">New</Badge>))).toBeGreaterThan(0);
  });

  it.each(PAGES)('every component, %s, when its parent renders again', (_name, page) => {
    const merging: string[] = [];
    for (const name of COMPONENTS) {
      const { rerender, unmount } = render(page(name));
      const merges = mergesDuring(() => rerender(page(name)));
      if (merges > 0) merging.push(`${name}: ${merges}`);
      unmount();
    }
    expect(firstOf(merging)).toEqual([]);
  });

  // each one makes a theme of its own from the size a parent hands it
  const OWN_THEME = ['AvatarGroup', 'Checkbox', 'Label', 'Field', 'Switch', 'Radio', 'RadioGroup', 'Modal', 'ModalCloseButton'];

  it.each(PAGES.slice(0, 2))('every component, %s, in a second place of the page', (_name, page) => {
    const merging: string[] = [];
    for (const name of COMPONENTS.filter(component => !OWN_THEME.includes(component))) {
      const first = render(page(name));
      let second: ReturnType<typeof render> | undefined;
      const merges = mergesDuring(() => { second = render(page(name)); });
      if (merges > 0) merging.push(`${name}: ${merges}`);
      second?.unmount();
      first.unmount();
    }
    expect(firstOf(merging)).toEqual([]);
  });

  it('200 rows with one className cost the merges of one row', () => {
    const rows = (count: number, className: string) => (
      <>{Array.from({ length: count }, (_, i) => <Row key={i} className={className}><Text className={className} id={`t${i}`}>{i}</Text></Row>)}</>
    );
    const one = mergesDuring(() => render(rows(1, 'one-of-these')));
    const many = mergesDuring(() => render(rows(200, 'two-hundred-of-these')));
    expect(one).toBeGreaterThan(0);
    expect(many).toBeLessThanOrEqual(one);
  });

  it('a className used all the time stays known between thousands of computed ones', () => {
    render(<Badge className="used-all-the-time">x</Badge>).unmount();
    let merges = 0;
    for (let i = 0; i < 1500; i++) {
      defaultTheme.badge.getComponentConfig({ className: `computed-${i}` } as never);
      merges += mergesDuring(() => defaultTheme.badge.getComponentConfig({ className: 'used-all-the-time' } as never));
    }
    expect(merges).toBe(0);
  });
});

describe('a change that needs a new merge gets one', () => {
  it('another className, another key and another provider each show', () => {
    const page = (extra: string, className: string, danger: boolean) => (
      <ThemeProvider extraClasses={{ badge: { sm: extra } }}><Badge danger={danger} className={className}>New</Badge></ThemeProvider>
    );
    const { container, rerender } = render(page('extra-a', 'mine-a', false));
    const badge = container.firstChild as HTMLElement;
    for (const [extra, className, danger] of [
      ['extra-a', 'mine-b', false], ['extra-b', 'mine-b', false], ['extra-b', 'mine-b', true], ['extra-a', 'mine-a', false],
    ] as const) {
      rerender(page(extra, className, danger));
      expect(badge).toHaveClass(extra, className);
      expect(badge).toHaveAttribute('data-appearance', danger ? 'danger' : 'secondary');
      expect(Array.from(badge.classList).filter(name => /^(extra|mine)-/.test(name))).toHaveLength(2);
    }
  });
});

describe('resolving the same props again asks for next to nothing', () => {
  const NATIVE = new Set(['disabled', 'readOnly']);
  const APPEARANCES = new Set<string>(ComponentKeys.appearance);
  const ALL_KEYS = new Set<string>((Object.keys(ComponentKeys) as ComponentCategoryKey[]).flatMap(category => [...ComponentKeys[category]]));

  /** The theme keys an element did not name that its theme still asked for. */
  function askedFor(theme: { getComponentConfig: (props: never) => unknown }, props: Record<string, unknown>): Set<string> {
    const asked = new Set<string>();
    const watched = new Proxy(props, {
      get(target, key, receiver) {
        if (typeof key === 'string' && ALL_KEYS.has(key) && !NATIVE.has(key) && !(key in target)) asked.add(key);
        return Reflect.get(target, key, receiver) as unknown;
      },
    });
    theme.getComponentConfig(watched as never);
    return asked;
  }

  // The element's own `skeleton`, `invalid` and the like may be read one by one; a scan reads hundreds.
  const FEW = 10;

  it('the categories an element says nothing about are not gone through again', () => {
    const scanned: string[] = [];
    for (const theme of flatten(defaultTheme) as (typeof defaultTheme.badge)[]) {
      for (const props of [{}, { lg: true, className: 'mine' }, { danger: true, sm: false }]) {
        theme.getComponentConfig({ ...props });
        const asked = askedFor(theme, { ...props });
        if (asked.size > FEW) scanned.push(`${theme.base.split(' ')[0] || String(theme.tag)} ${JSON.stringify(props)}: ${asked.size} keys`);
      }
    }
    expect(firstOf(scanned)).toEqual([]);
  });

  it('a key turned off is not looked up in the defaults again', () => {
    const theme = defaultTheme.badge.withDefaults(defaultTheme.badge.defaults);
    let reads = 0;
    theme.defaults = new Proxy({ ...defaultTheme.badge.defaults, danger: true }, {
      get(target, key, receiver) {
        if (typeof key === 'string' && APPEARANCES.has(key)) reads++;
        return Reflect.get(target, key, receiver) as unknown;
      },
    });
    const props = { danger: false, className: 'mine' };
    const first = theme.getComponentConfig({ ...props });
    expect(reads).toBeGreaterThan(0);
    reads = 0;
    const again = theme.getComponentConfig({ ...props });
    expect(reads).toBe(0);
    expect(again.finalClasses).toBe(first.finalClasses);
    expect(again.finalProps).toEqual(first.finalProps);
  });
});

it('a page of many different elements costs no merge when it renders again', () => {
  const Page = ({ step }: { step: number }) => (
    <Section className="mine-page" data-step={step}>
      <Title className="mine-title">Settings</Title>
      <Card className="mine-card" lg><Text sm className="mine-text">Text {step}</Text></Card>
      <Row className="mine-row"><Button className="mine-button" filled>Save</Button><Badge className="mine-badge" success>On</Badge></Row>
      <Input className="mine-input" aria-label="Name" /><Checkbox className="mine-check" aria-label="Agree" />
      <NavLink className="mine-link" href="#a" active>Home</NavLink>
    </Section>
  );
  const { container, rerender } = render(<Page step={0} />);
  expect(mergesDuring(() => rerender(<Page step={1} />))).toBe(0);
  expect(container.firstChild).toHaveAttribute('data-step', '1');
  expect(container.querySelectorAll('[class*="mine-"]')).toHaveLength(10);
});
