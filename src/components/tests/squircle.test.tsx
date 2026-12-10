import '@testing-library/jest-dom';
import * as fs from 'fs';
import * as path from 'path';
import { type ReactElement } from 'react';
import { render } from '@testing-library/react';

import {
  Alert, Avatar, Badge, Button, Card, CardBody, Checkbox, Chip, Code, IconButton, Img, Input, NavLink,
  Progress, Radio, SegmentedControl, SegmentedControlItem, Select, Skeleton, Switch, Textarea,
  ThemeProvider, defaultTheme,
} from '../../index';
import { ComponentKeys } from '../ui/props/keys';
import { RadiusClassMapper } from '../ui/theme/layout/radiusClassMapper';
import { pickFirstTruthyKeyByCategory } from '../utils/componentUtils';

const SQUIRCLE = ['vane-squircle', 'rounded-(--br-squircle)'];

const renderUi = (ui: ReactElement) =>
  render(<ThemeProvider theme={defaultTheme}>{ui}</ThemeProvider>);

describe('squircle shape', () => {
  it('is the last value of the shape category', () => {
    expect(ComponentKeys.shape).toEqual(['pill', 'sharp', 'rounded', 'squircle']);
  });

  it('maps to its marker and a radius read from --br-squircle', () => {
    const mapper = new RadiusClassMapper();
    expect(mapper.getClasses({ shape: 'squircle' } as never)).toEqual([SQUIRCLE.join(' ')]);
    expect(mapper.getClasses({ shape: 'rounded' } as never)).toEqual(['rounded-(--br)']);
  });

  // [name, element, selector of the element that carries the shape]
  const cases: [string, ReactElement, string][] = [
    ['Button', <Button squircle key="b">Save</Button>, 'button'],
    ['IconButton', <IconButton squircle aria-label="Add" key="ib">+</IconButton>, 'button'],
    ['Badge', <Badge squircle key="ba">New</Badge>, '.vane-badge'],
    ['Chip', <Chip squircle key="ch">Tag</Chip>, '.vane-chip'],
    ['Code', <Code squircle key="co">x</Code>, '.vane-code'],
    ['Card', <Card squircle key="ca">Body</Card>, '.vane-card'],
    ['Alert', <Alert squircle key="al">Note</Alert>, '.vane-alert'],
    ['Input', <Input squircle aria-label="Name" key="in" />, 'input'],
    ['Textarea', <Textarea squircle aria-label="Bio" key="ta" />, 'textarea'],
    ['Select', <Select squircle aria-label="Pick" key="se"><option>A</option></Select>, 'select'],
    ['Checkbox', <Checkbox squircle aria-label="Agree" key="cb" />, 'input'],
    ['Radio', <Radio squircle aria-label="One" key="ra" />, 'input'],
    ['Switch', <Switch squircle aria-label="On" key="sw" />, 'input'],
    ['NavLink', <NavLink squircle href="#a" key="nl">Home</NavLink>, 'a'],
    ['Img', <Img squircle src="a.png" alt="" key="im" />, 'img'],
    ['Avatar', <Avatar squircle name="Ada Lovelace" key="av" />, '.vane-avatar'],
    ['Progress', <Progress squircle value={40} aria-label="Upload" key="pr" />, '[role="progressbar"]'],
    ['Skeleton', <Skeleton squircle key="sk" />, '.vane-skeleton'],
  ];

  it.each(cases)('%s takes the squircle classes and does not leak the prop', (_name, ui, selector) => {
    const { container } = renderUi(ui);
    const el = container.querySelector(selector) as HTMLElement;
    expect(el).not.toBeNull();
    expect(el).toHaveClass(...SQUIRCLE);
    expect(el).not.toHaveClass('rounded-(--br)', 'rounded-full', 'rounded-none');
    expect(container.querySelector('[squircle]')).toBeNull();
  });

  it('gives the Switch thumb the squircle shape too', () => {
    const { container } = renderUi(<Switch squircle aria-label="On" />);
    expect(container.querySelector('.vane-switch-thumb')).toHaveClass(...SQUIRCLE);
  });

  it('reaches the segments of a SegmentedControl', () => {
    const { container } = renderUi(
      <SegmentedControl squircle aria-label="View" defaultValue="a">
        <SegmentedControlItem value="a">A</SegmentedControlItem>
        <SegmentedControlItem value="b">B</SegmentedControlItem>
      </SegmentedControl>
    );
    expect(container.querySelector('.vane-segmented-control')).toHaveClass(...SQUIRCLE);
    for (const item of container.querySelectorAll('.vane-segmented-control-item')) {
      expect(item).toHaveClass(...SQUIRCLE);
    }
  });

  it('tells the Select list its shape', () => {
    const { container } = renderUi(<Select squircle aria-label="Pick"><option>A</option></Select>);
    expect(container.querySelector('select')).toHaveAttribute('data-shape', 'squircle');
  });

  it('replaces a rounded default through themeDefaults', () => {
    const { container } = renderUi(
      <ThemeProvider themeDefaults={{ button: { main: { squircle: true } }, card: { main: { squircle: true } } }}>
        <Button>Save</Button>
        <Card>Body</Card>
      </ThemeProvider>
    );
    expect(container.querySelector('button')).toHaveClass(...SQUIRCLE);
    expect(container.querySelector('button')).not.toHaveClass('rounded-(--br)');
    expect(container.querySelector('.vane-card')).toHaveClass(...SQUIRCLE);
  });

  it('loses to an earlier shape in canonical order, with a dev warning', () => {
    expect(pickFirstTruthyKeyByCategory({ rounded: true, squircle: true }, {}, 'shape')).toBe('rounded');
    expect(pickFirstTruthyKeyByCategory({ squircle: true }, { rounded: true }, 'shape')).toBe('squircle');
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      const { container } = renderUi(<Button rounded squircle>Save</Button>);
      expect(container.querySelector('button')).toHaveClass('rounded-(--br)');
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('conflicting shape props on <button>: rounded, squircle'));
    } finally {
      warn.mockRestore();
    }
  });

  it('keeps a Card with an Img on its edge in the media rule', () => {
    const { container } = renderUi(
      <Card squircle>
        <Img src="a.png" alt="" />
        <CardBody>Body</CardBody>
      </Card>
    );
    expect(container.querySelector('.vane-card')).toHaveClass('rounded-(--br-squircle)');
    expect(container.querySelector('.vane-img')).toHaveClass('rounded-(--br-squircle)');
  });
});

describe('squircle rules in rules.css', () => {
  const css = fs.readFileSync(path.resolve(__dirname, '../css/rules.css'), 'utf-8');
  const code = css.replace(/\/\*[\s\S]*?\*\//g, '');

  it('is the rounded radius without corner-shape, and --squircle-scale times it with a squircle corner where supported', () => {
    expect(code).toMatch(/\n\s*\.vane-squircle \{ --br-squircle: var\(--br\); \}/);
    expect(code).toMatch(/@supports \(corner-shape: squircle\) \{\s*\.vane-squircle \{ --br-squircle: calc\(var\(--br\) \* var\(--squircle-scale\)\); corner-shape: squircle; \}/);
  });

  it('declares corner-shape only behind @supports, or as inherit', () => {
    const declarations = code.match(/corner(-[a-z]+)*-shape: [^;]+;/g) ?? [];
    expect(declarations.length).toBeGreaterThan(0);
    // inherit follows a parent's corners, which only a supporting browser has set
    const own = declarations.filter(d => !d.endsWith(': inherit;'));
    let outside = code;
    const marker = '@supports (corner-shape: squircle) {';
    for (let at = outside.indexOf(marker); at >= 0; at = outside.indexOf(marker)) {
      let depth = 0;
      let i = outside.indexOf('{', at);
      for (; i < outside.length; i++) {
        if (outside[i] === '{') depth++;
        else if (outside[i] === '}' && --depth === 0) break;
      }
      outside = outside.slice(0, at) + outside.slice(i + 1);
    }
    for (const d of own) expect(outside).not.toContain(d);
  });

  it('gives a squircle Card its squircle radius for the media corners, and the Img the Card\'s corner shape', () => {
    expect(code).toContain('.vane-card.vane-squircle { --card-corner: max(0px, var(--br-squircle) - var(--bw)); }');
    expect(code).toContain('.vane-card.vane-squircle:not([class*="[length:var(--bw)]"]) { --card-corner: var(--br-squircle); }');
    const media = '.vane-card:is(.rounded-\\(--br\\), .rounded-\\(--br-squircle\\)):not([data-own-padding]):has(> :is(.vane-card-header, .vane-card-body, .vane-card-footer)) > .vane-img:is(.rounded-\\(--br\\), .rounded-\\(--br-squircle\\))';
    expect(code).toMatch(new RegExp(`${media.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}:first-child \\{[^}]*corner-top-left-shape: inherit;\\s*corner-top-right-shape: inherit;`));
    expect(code).toMatch(new RegExp(`${media.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}:last-child \\{[^}]*corner-bottom-left-shape: inherit;\\s*corner-bottom-right-shape: inherit;`));
  });

  it('opens a squircle list from a squircle Select', () => {
    expect(code).toMatch(/\.vane-select\[data-shape="squircle"\]::picker\(select\) \{[^}]*\* var\(--squircle-scale\)\);\s*corner-shape: squircle;/);
    // the options are concentric with the squircle list: its squircle radius less its inset
    expect(code).toMatch(/\.vane-select\[data-shape="squircle"\] option \{[^}]*var\(--vane-picker-br\) \* var\(--squircle-scale\) - var\(--vane-picker-pad\) - 1px\);\s*corner-shape: squircle;/);
  });

  it('draws the SegmentedControl indicator and the glide pill with the corners of the segment or link', () => {
    expect(code).toContain('.vane-segmented-control.rounded-\\(--br-squircle\\)::before { border-radius: var(--vane-segment-br-squircle); corner-shape: squircle; }');
    expect(code).toMatch(/border-radius: inherit;\s*corner-shape: inherit;/);
  });
});
