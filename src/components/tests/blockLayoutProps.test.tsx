import '@testing-library/jest-dom';
import { type ReactElement } from 'react';
import { render } from '@testing-library/react';

import {
  Row, Col, Stack, Card, Grid2, Section, Container,
  Text, Title, SectionTitle, PageTitle, Link, Blockquote, List, ListItem,
  Divider, Code, Input, Select, Textarea, Checkbox, Radio, Switch,
  ThemeProvider, defaultTheme,
} from '../../index';
import { ComponentKeys } from '../ui/props/keys';
import { CODE_CATEGORIES, KBD_CATEGORIES } from '../ui/props/categoryBuilders';

const renderEl = (ui: ReactElement) =>
  render(<ThemeProvider theme={defaultTheme}>{ui}</ThemeProvider>).container.firstElementChild as HTMLElement;

const items = (
  <>
    <div>A</div>
    <div>B</div>
  </>
);

describe('minHDvh and hDvh', () => {
  it('minH is a category of its own, hDvh a height value', () => {
    expect(ComponentKeys.minH).toEqual(['minHDvh']);
    expect(ComponentKeys.height).toContain('hDvh');
  });

  it.each([
    ['Row', <Row key="r" minHDvh>{items}</Row>],
    ['Col', <Col key="c" minHDvh>{items}</Col>],
    ['Stack', <Stack key="s" minHDvh>{items}</Stack>],
    ['Card', <Card key="k" minHDvh>{items}</Card>],
    ['Grid2', <Grid2 key="g" minHDvh>{items}</Grid2>],
    ['Section', <Section key="x" minHDvh>{items}</Section>],
    ['Container', <Container key="o" minHDvh>{items}</Container>],
  ])('%s takes minHDvh as min-h-dvh and does not leak the prop', (_name, ui) => {
    const el = renderEl(ui);
    expect(el).toHaveClass('min-h-dvh');
    expect(el).not.toHaveAttribute('minHDvh');
  });

  it.each([
    ['Col', <Col key="c" hDvh>{items}</Col>],
    ['Row', <Row key="r" hDvh>{items}</Row>],
    ['Section', <Section key="x" hDvh>{items}</Section>],
  ])('%s takes hDvh as h-dvh without a max height', (_name, ui) => {
    const el = renderEl(ui);
    expect(el).toHaveClass('h-dvh', 'max-h-none');
    expect(el).not.toHaveAttribute('hDvh');
  });

  it('adds no min-height class without the prop', () => {
    expect(renderEl(<Section>{items}</Section>).className).not.toContain('min-h-');
    expect(renderEl(<Col>{items}</Col>).className).not.toContain('min-h-');
  });
});

describe('textBalance and textPretty', () => {
  it('is a category with two values', () => {
    expect(ComponentKeys.textWrap).toEqual(['textBalance', 'textPretty']);
  });

  it.each([
    ['Text', <Text key="t" textBalance>Copy</Text>],
    ['Title', <Title key="h" textBalance>Copy</Title>],
    ['SectionTitle', <SectionTitle key="s" textBalance>Copy</SectionTitle>],
    ['PageTitle', <PageTitle key="p" textBalance>Copy</PageTitle>],
    ['Link', <Link key="l" href="/" textBalance>Copy</Link>],
    ['Blockquote', <Blockquote key="b" textBalance>Copy</Blockquote>],
  ])('%s takes textBalance as text-balance and does not leak the prop', (_name, ui) => {
    const el = renderEl(ui);
    expect(el).toHaveClass('text-balance');
    expect(el).not.toHaveAttribute('textBalance');
  });

  it('takes textPretty as text-pretty, on a ListItem too', () => {
    expect(renderEl(<Text textPretty>Copy</Text>)).toHaveClass('text-pretty');
    const li = renderEl(<List><ListItem textPretty>Copy</ListItem></List>).firstElementChild as HTMLElement;
    expect(li).toHaveClass('text-pretty');
    expect(li).not.toHaveAttribute('textPretty');
  });

  it('keeps one value: textBalance wins over textPretty by key order', () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const el = renderEl(<Text textBalance textPretty>Copy</Text>);
    expect(el).toHaveClass('text-balance');
    expect(el).not.toHaveClass('text-pretty');
    warn.mockRestore();
  });

  it('adds no text-wrap class without the prop', () => {
    expect(renderEl(<Text>Copy</Text>).className).not.toMatch(/text-(balance|pretty)/);
  });
});

describe('flex1 and noShrink on typography and Divider', () => {
  it.each([
    ['Text', <Text key="t" flex1>Copy</Text>],
    ['Title', <Title key="h" flex1>Copy</Title>],
    ['Divider', <Divider key="d" flex1 />],
  ])('%s takes flex1 as flex-1', (_name, ui) => {
    const el = renderEl(ui);
    expect(el).toHaveClass('flex-1');
    expect(el).not.toHaveAttribute('flex1');
  });

  it.each([
    ['Text', <Text key="t" noShrink>Copy</Text>],
    ['Divider', <Divider key="d" noShrink />],
  ])('%s takes noShrink as shrink-0', (_name, ui) => {
    const el = renderEl(ui);
    expect(el).toHaveClass('shrink-0');
    expect(el).not.toHaveAttribute('noShrink');
  });

  it('keeps a Divider without the props free of flex classes', () => {
    const el = renderEl(<Divider />);
    expect(el.className).not.toMatch(/(^|\s)(flex-1|shrink-0)(\s|$)/);
  });
});

describe('truncate and minW0 on Code', () => {
  it('Code has the categories, Kbd does not', () => {
    expect(CODE_CATEGORIES).toEqual(expect.arrayContaining(['truncate', 'minW']));
    expect(KBD_CATEGORIES).not.toContain('truncate');
    expect(KBD_CATEGORIES).not.toContain('minW');
  });

  it('emits truncate and min-w-0', () => {
    const el = renderEl(<Code truncate minW0>fn_key_2f9c7e1a-4b6d-8e3f</Code>);
    expect(el).toHaveClass('truncate', 'min-w-0');
    expect(el).not.toHaveAttribute('truncate');
    expect(el).not.toHaveAttribute('minW0');
  });
});

describe('alignSelf on Input, Select and Textarea', () => {
  it('puts it on a plain Input', () => {
    const el = renderEl(<Input aria-label="Search" alignSelfCenter />);
    const input = el.tagName === 'INPUT' ? el : el.querySelector('input') as HTMLElement;
    expect(input).toHaveClass('self-center');
    expect(input).not.toHaveAttribute('alignSelfCenter');
  });

  it('puts it on the wrapper of an Input with a section, not on the field', () => {
    const el = renderEl(<Input aria-label="Search" startSection="https://" alignSelfCenter />);
    const input = el.querySelector('input') as HTMLElement;
    expect(el).toHaveClass('vane-input-wrapper', 'self-center');
    expect(input).not.toHaveClass('self-center');
  });

  it('puts it on the wrapper of a Select', () => {
    const el = renderEl(<Select aria-label="Rows" alignSelfEnd><option>10</option></Select>);
    expect(el).toHaveClass('vane-select-wrapper', 'self-end');
    expect(el.querySelector('select')).not.toHaveClass('self-end');
  });

  it('puts it on a Textarea', () => {
    const el = renderEl(<Textarea aria-label="Notes" alignSelfStart />);
    const textarea = el.tagName === 'TEXTAREA' ? el : el.querySelector('textarea') as HTMLElement;
    expect(textarea).toHaveClass('self-start');
  });
});

describe('cursor on Row, Col and Stack', () => {
  it.each([
    ['Row', <Row key="r" cursorPointer>{items}</Row>],
    ['Col', <Col key="c" cursorPointer>{items}</Col>],
    ['Stack', <Stack key="s" cursorPointer>{items}</Stack>],
  ])('%s takes cursorPointer as cursor-pointer', (_name, ui) => {
    const el = renderEl(ui);
    expect(el).toHaveClass('cursor-pointer');
    expect(el).not.toHaveAttribute('cursorPointer');
  });
});

describe('srOnly on Checkbox, Radio and Switch', () => {
  it.each([
    ['Checkbox', <Checkbox key="c" aria-label="Remember me" srOnly />],
    ['Radio', <Radio key="r" name="accent" value="blue" aria-label="Blue" srOnly />],
    ['Switch', <Switch key="s" aria-label="Alerts" srOnly />],
  ])('%s hides the whole control and keeps its input in the tab order', (_name, ui) => {
    const wrapper = renderEl(ui);
    const input = wrapper.querySelector('input') as HTMLInputElement;
    expect(wrapper).toHaveClass('vane-sr-only');
    expect(input).not.toHaveClass('vane-sr-only');
    expect(input).not.toBeDisabled();
    expect(input).not.toHaveAttribute('tabindex', '-1');
    expect(wrapper).not.toHaveAttribute('srOnly');
    expect(input).not.toHaveAttribute('srOnly');
  });

  it('leaves the control visible without the prop', () => {
    expect(renderEl(<Radio name="a" value="1" aria-label="One" />)).not.toHaveClass('vane-sr-only');
  });
});
