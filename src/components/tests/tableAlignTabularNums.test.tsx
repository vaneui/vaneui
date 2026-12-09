import '@testing-library/jest-dom';
import { type ReactElement } from 'react';
import { render } from '@testing-library/react';

import {
  Table, Thead, Tbody, Tfoot, Tr, Th, Td,
  Text, Title, SectionTitle, PageTitle, Link, List, ListItem, Blockquote, Badge,
  Card, Row, Col, Stack, Grid3, Section, Container,
  ThemeProvider, defaultTheme,
} from '../../index';
import { ComponentKeys } from '../ui/props/keys';
import { TABLE_CATEGORIES } from '../ui/table/TableCategories';
import { THEAD_CATEGORIES } from '../ui/table/TheadCategories';
import { TBODY_CATEGORIES } from '../ui/table/TbodyCategories';
import { TFOOT_CATEGORIES } from '../ui/table/TfootCategories';
import { TR_CATEGORIES } from '../ui/table/TrCategories';
import { TH_CATEGORIES } from '../ui/table/ThCategories';
import { TD_CATEGORIES } from '../ui/table/TdCategories';
import { BUTTON_CATEGORIES } from '../ui/props/categoryBuilders';

const renderUi = (ui: ReactElement) =>
  render(<ThemeProvider theme={defaultTheme}>{ui}</ThemeProvider>).container;

const cellAlignClass = (value: string) => `[--vane-cell-align:${value}]`;

describe('Table vertical alignment', () => {
  it('is one category with four values, on the table and all its parts', () => {
    expect(ComponentKeys.verticalAlign).toEqual(['alignTop', 'alignMiddle', 'alignBottom', 'alignBaseline']);
    for (const categories of [TABLE_CATEGORIES, THEAD_CATEGORIES, TBODY_CATEGORIES, TFOOT_CATEGORIES, TR_CATEGORIES, TH_CATEGORIES, TD_CATEGORIES]) {
      expect(categories).toContain('verticalAlign');
    }
  });

  it('gives cells no alignment class of their own by default (the stylesheet aligns them to the top)', () => {
    const container = renderUi(
      <Table><Thead><Tr><Th>H</Th></Tr></Thead><Tbody><Tr><Td>B</Td></Tr></Tbody></Table>
    );
    for (const el of Array.from(container.querySelectorAll('table, thead, tbody, tr, th, td'))) {
      expect(el.className).not.toMatch(/--vane-cell-align|\balign-/);
    }
  });

  it.each([
    ['alignTop', 'top'],
    ['alignMiddle', 'middle'],
    ['alignBottom', 'bottom'],
    ['alignBaseline', 'baseline'],
  ] as const)('sets --vane-cell-align on a Table with %s and does not leak the prop', (prop, value) => {
    const container = renderUi(<Table {...{ [prop]: true }}><Tbody><Tr><Td>1</Td></Tr></Tbody></Table>);
    const table = container.querySelector('table') as HTMLElement;
    expect(table).toHaveClass(cellAlignClass(value));
    expect(table).not.toHaveAttribute(prop);
    // the cells take it through the inherited variable, not a class of their own
    expect((container.querySelector('td') as HTMLElement).className).not.toContain('--vane-cell-align');
  });

  it('sets it on a section, a row and a cell, without leaking the prop', () => {
    const container = renderUi(
      <Table>
        <Thead alignBottom><Tr><Th alignMiddle>H</Th></Tr></Thead>
        <Tbody alignMiddle><Tr alignBaseline><Td alignTop>B</Td></Tr></Tbody>
        <Tfoot alignBottom><Tr><Td>F</Td></Tr></Tfoot>
      </Table>
    );
    expect(container.querySelector('thead')).toHaveClass(cellAlignClass('bottom'));
    expect(container.querySelector('tbody')).toHaveClass(cellAlignClass('middle'));
    expect(container.querySelector('tfoot')).toHaveClass(cellAlignClass('bottom'));
    expect(container.querySelector('tbody tr')).toHaveClass(cellAlignClass('baseline'));
    expect(container.querySelector('th')).toHaveClass(cellAlignClass('middle'));
    expect(container.querySelector('tbody td')).toHaveClass(cellAlignClass('top'));
    for (const el of Array.from(container.querySelectorAll('*'))) {
      for (const prop of ComponentKeys.verticalAlign) {
        expect(el).not.toHaveAttribute(prop);
      }
    }
  });

  it('takes the alignment from the theme defaults', () => {
    const { container } = render(
      <ThemeProvider themeDefaults={{ table: { main: { alignMiddle: true } } }}>
        <Table><Tbody><Tr><Td>1</Td></Tr></Tbody></Table>
      </ThemeProvider>
    );
    expect(container.querySelector('table')).toHaveClass(cellAlignClass('middle'));
  });

  it('keeps a className alignment on a cell', () => {
    const container = renderUi(<Table><Tbody><Tr><Td className="align-middle">1</Td></Tr></Tbody></Table>);
    expect(container.querySelector('td')).toHaveClass('align-middle');
  });
});

describe('tabularNums and proportionalNums', () => {
  it('is a category of two values, not on Button', () => {
    expect(ComponentKeys.fontVariantNumeric).toEqual(['tabularNums', 'proportionalNums']);
    expect(BUTTON_CATEGORIES).not.toContain('fontVariantNumeric');
  });

  const components: Array<[string, (props: Record<string, boolean>) => ReactElement]> = [
    ['Text', p => <Text {...p}>1</Text>],
    ['Title', p => <Title {...p}>1</Title>],
    ['SectionTitle', p => <SectionTitle {...p}>1</SectionTitle>],
    ['PageTitle', p => <PageTitle {...p}>1</PageTitle>],
    ['Link', p => <Link href="#" {...p}>1</Link>],
    ['List', p => <List {...p}><li>1</li></List>],
    ['Blockquote', p => <Blockquote {...p}>1</Blockquote>],
    ['Badge', p => <Badge {...p}>1</Badge>],
    ['Table', p => <Table {...p}><tbody><tr><td>1</td></tr></tbody></Table>],
    ['Card', p => <Card {...p}>1</Card>],
    ['Row', p => <Row {...p}>1</Row>],
    ['Col', p => <Col {...p}>1</Col>],
    ['Stack', p => <Stack {...p}>1</Stack>],
    ['Grid3', p => <Grid3 {...p}>1</Grid3>],
    ['Section', p => <Section {...p}>1</Section>],
    ['Container', p => <Container {...p}>1</Container>],
  ];

  it.each(components)('%s emits tabular-nums and proportional-nums without leaking the props', (_name, make) => {
    const tabular = renderUi(make({ tabularNums: true })).firstElementChild as HTMLElement;
    expect(tabular).toHaveClass('tabular-nums');
    expect(tabular).not.toHaveAttribute('tabularNums');
    const proportional = renderUi(make({ proportionalNums: true })).firstElementChild as HTMLElement;
    expect(proportional).toHaveClass('proportional-nums');
    expect(proportional).not.toHaveClass('tabular-nums');
    expect(proportional).not.toHaveAttribute('proportionalNums');
    const plain = renderUi(make({})).firstElementChild as HTMLElement;
    expect(plain.className).not.toMatch(/tabular-nums|proportional-nums/);
  });

  it('works on a ListItem and on table cells', () => {
    const list = renderUi(<List><ListItem tabularNums>1</ListItem></List>);
    expect(list.querySelector('li')).toHaveClass('tabular-nums');
    const table = renderUi(
      <Table><Thead><Tr><Th tabularNums>1</Th></Tr></Thead><Tbody><Tr><Td tabularNums>2</Td></Tr></Tbody></Table>
    );
    expect(table.querySelector('th')).toHaveClass('tabular-nums');
    expect(table.querySelector('td')).toHaveClass('tabular-nums');
  });

  it('takes tabularNums from the theme defaults', () => {
    const { container } = render(
      <ThemeProvider themeDefaults={{ table: { td: { tabularNums: true } } }}>
        <Table><Tbody><Tr><Td>1</Td></Tr></Tbody></Table>
      </ThemeProvider>
    );
    expect(container.querySelector('td')).toHaveClass('tabular-nums');
  });
});

describe('truncate keeps a fit-width component inside its parent', () => {
  it('adds max-w-full with truncate, and leaves wScreen its max-w-none', () => {
    const text = renderUi(<Text truncate>long</Text>).firstElementChild as HTMLElement;
    expect(text).toHaveClass('truncate', 'text-nowrap', 'max-w-full');
    const screen = renderUi(<Text truncate wScreen>long</Text>).firstElementChild as HTMLElement;
    expect(screen).toHaveClass('truncate', 'max-w-none');
    expect(screen).not.toHaveClass('max-w-full');
    const clamp = renderUi(<Text lineClamp2>long</Text>).firstElementChild as HTMLElement;
    expect(clamp).not.toHaveClass('max-w-full');
  });
});
