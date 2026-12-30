import '@testing-library/jest-dom';
import React from 'react';
import * as fs from 'fs';
import * as path from 'path';
import { render } from '@testing-library/react';

import {
  Table,
  Thead,
  Tbody,
  Tfoot,
  Tr,
  Th,
  Td,
  Caption,
  ThemeProvider,
  defaultTheme,
  type CaptionProps,
} from '../../index';

const BORDER_B_CLASS = 'border-b-[length:var(--bw)]';

// Cells must live inside table markup for valid DOM nesting.
function renderInRow(ui: React.ReactNode) {
  return render(
    <ThemeProvider theme={defaultTheme}>
      <table>
        <tbody>
          <tr>{ui}</tr>
        </tbody>
      </table>
    </ThemeProvider>
  );
}

const TableBody = () => <tbody><tr><td>cell</td></tr></tbody>;

function renderTable(props: Record<string, unknown> = {}, ref?: React.Ref<HTMLTableElement>) {
  return render(
    <ThemeProvider theme={defaultTheme}>
      {React.createElement(Table, { ...props, ref }, <TableBody />)}
    </ThemeProvider>
  );
}

describe('Table Component Tests', () => {
  describe('Table', () => {
    it('renders as a <table> with base classes', () => {
      const { container } = renderTable();
      const table = container.querySelector('table.vane-table');
      expect(table).toBeInTheDocument();
      expect(table?.tagName.toLowerCase()).toBe('table');
      expect(table).toHaveClass('border-collapse', 'w-full');
    });

    it('has data-vane-type="layout"', () => {
      const { container } = renderTable();
      expect(container.querySelector('.vane-table')).toHaveAttribute('data-vane-type', 'layout');
    });

    it('emits data-size for every size', () => {
      (['xs', 'sm', 'md', 'lg', 'xl'] as const).forEach(size => {
        const { container } = renderTable({ [size]: true });
        expect(container.querySelector('.vane-table')).toHaveAttribute('data-size', size);
      });
    });

    it('emits secondary/outline data attributes by default', () => {
      const { container } = renderTable();
      const table = container.querySelector('.vane-table');
      expect(table).toHaveAttribute('data-appearance', 'primary');
      expect(table).toHaveAttribute('data-variant', 'outline');
    });

    it('defaults to sm, the 14px step', () => {
      const { container } = renderTable();
      expect(container.querySelector('.vane-table')).toHaveAttribute('data-size', 'sm');
    });

    it('has no outer border by default (noBorder)', () => {
      const { container } = renderTable();
      const table = container.querySelector('.vane-table') as HTMLElement;
      expect(table.className).not.toMatch(/\bborder\b(?!-)/);
    });

    it('renders an appearance-colored outer border when `border` is set', () => {
      // The native <table border> stays omitted from TableProps, or `border` would collapse to `never`.
      const { container } = renderTable({ border: true });
      const table = container.querySelector('.vane-table');
      expect(table).toHaveClass('border-[length:var(--bw)]');
      expect(table).toHaveClass('border-(--border-color)');
    });

    it('forwards ref', () => {
      const ref = React.createRef<HTMLTableElement>();
      renderTable({}, ref);
      expect(ref.current).toBeInstanceOf(HTMLTableElement);
      expect(ref.current).toHaveClass('vane-table');
    });

    it('merges custom className', () => {
      const { container } = renderTable({ className: 'custom-table' });
      const table = container.querySelector('.vane-table');
      expect(table).toHaveClass('border-collapse', 'custom-table');
    });

    it('does not leak boolean props to the DOM', () => {
      const { container } = renderTable({ secondary: true, outline: true, wFull: true, noBorder: true });
      const table = container.querySelector('.vane-table');
      expect(table).not.toHaveAttribute('secondary');
      expect(table).not.toHaveAttribute('outline');
      expect(table).not.toHaveAttribute('wFull');
      expect(table).not.toHaveAttribute('noBorder');
    });

    it('emits no border-radius class (shape dropped — inert under border-collapse)', () => {
      const { container } = renderTable();
      const table = container.querySelector('.vane-table') as HTMLElement;
      expect(table.className).not.toMatch(/rounded/);
    });
  });

  describe('Thead / Tbody / Tfoot', () => {
    const cases = [
      ['Thead', Thead, 'thead', 'vane-table-head'],
      ['Tbody', Tbody, 'tbody', 'vane-table-body'],
      ['Tfoot', Tfoot, 'tfoot', 'vane-table-foot'],
    ] as const;

    cases.forEach(([name, Comp, tag, cls]) => {
      it(`${name} renders <${tag}> with ${cls} and data-vane-type="layout"`, () => {
        const { container } = render(
          <ThemeProvider theme={defaultTheme}>
            <table>{React.createElement(Comp, {}, <tr><td>c</td></tr>)}</table>
          </ThemeProvider>
        );
        const el = container.querySelector(`${tag}.${cls}`);
        expect(el).toBeInTheDocument();
        expect(el?.tagName.toLowerCase()).toBe(tag);
        expect(el).toHaveAttribute('data-vane-type', 'layout');
      });

      it(`${name} forwards ref`, () => {
        const ref = React.createRef<HTMLTableSectionElement>();
        render(
          <ThemeProvider theme={defaultTheme}>
            <table>{React.createElement(Comp, { ref }, <tr><td>c</td></tr>)}</table>
          </ThemeProvider>
        );
        expect(ref.current).toBeInstanceOf(HTMLTableSectionElement);
        expect(ref.current).toHaveClass(cls);
      });
    });
  });

  describe('Tr', () => {
    it('renders <tr> with vane-table-row and data-vane-type="layout"', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <table><tbody><Tr><td>c</td></Tr></tbody></table>
        </ThemeProvider>
      );
      const tr = container.querySelector('tr.vane-table-row');
      expect(tr).toBeInTheDocument();
      expect(tr).toHaveAttribute('data-vane-type', 'layout');
    });

    it('forwards ref', () => {
      const ref = React.createRef<HTMLTableRowElement>();
      render(
        <ThemeProvider theme={defaultTheme}>
          <table><tbody><Tr ref={ref}><td>c</td></Tr></tbody></table>
        </ThemeProvider>
      );
      expect(ref.current).toBeInstanceOf(HTMLTableRowElement);
      expect(ref.current).toHaveClass('vane-table-row');
    });
  });

  describe('Th', () => {
    it('renders as <th> with header/cell base classes', () => {
      const { container } = renderInRow(<Th>Header</Th>);
      const th = container.querySelector('th.vane-table-cell');
      expect(th).toBeInTheDocument();
      expect(th?.tagName.toLowerCase()).toBe('th');
      expect(th).toHaveClass('vane-table-head-cell');
      expect(th?.className).not.toMatch(/\balign-/);
    });

    it('is semibold with a bottom row-rule border and muted text color', () => {
      const { container } = renderInRow(<Th>Header</Th>);
      const th = container.querySelector('th');
      expect(th).toHaveClass('font-medium');
      expect(th).toHaveClass(BORDER_B_CLASS);
      expect(th).toHaveClass('border-(--border-color)');
      expect(th).toHaveClass('text-(--text-color)'); // secondary muted header text
      expect(th).toHaveClass('text-start');
      expect(th).toHaveClass('px-(--px)', 'py-(--py)');
      expect(th).toHaveClass('text-(length:--fs)'); // font-size scales with size
    });

    it('has data-vane-type="layout" and no appearance of its own', () => {
      const { container } = renderInRow(<Th>H</Th>);
      const th = container.querySelector('th');
      expect(th).toHaveAttribute('data-vane-type', 'layout');
      // a pinned appearance here would stop the Table's colors at the cell
      expect(th).not.toHaveAttribute('data-appearance');
      expect(th).not.toHaveAttribute('data-variant');
    });

    it('un-sized cell emits no data-size (so it follows the table/row size cascade)', () => {
      const { container } = renderInRow(<Th>H</Th>);
      expect(container.querySelector('th')).not.toHaveAttribute('data-size');
    });

    it('forwards colSpan / rowSpan / scope to the DOM', () => {
      const { container } = renderInRow(<Th colSpan={2} rowSpan={3} scope="col">H</Th>);
      const th = container.querySelector('th');
      expect(th).toHaveAttribute('colspan', '2');
      expect(th).toHaveAttribute('rowspan', '3');
      expect(th).toHaveAttribute('scope', 'col');
    });

    it('scales cell padding per size (xs vs xl both emit px/py)', () => {
      (['xs', 'xl'] as const).forEach(size => {
        const { container } = renderInRow(React.createElement(Th, { [size]: true }, 'H'));
        const th = container.querySelector('th');
        expect(th).toHaveClass('px-(--px)', 'py-(--py)');
        expect(th).toHaveAttribute('data-size', size);
      });
    });

    it('forwards ref', () => {
      const ref = React.createRef<HTMLTableCellElement>();
      renderInRow(<Th ref={ref}>H</Th>);
      expect(ref.current).toBeInstanceOf(HTMLTableCellElement);
      expect(ref.current).toHaveClass('vane-table-head-cell');
    });

    it('does not leak boolean props to the DOM', () => {
      const { container } = renderInRow(<Th secondary outline borderB padding fontSemibold textLeft>H</Th>);
      const th = container.querySelector('th');
      expect(th).not.toHaveAttribute('secondary');
      expect(th).not.toHaveAttribute('borderB');
      expect(th).not.toHaveAttribute('fontSemibold');
      expect(th).not.toHaveAttribute('textLeft');
      expect(th).not.toHaveAttribute('padding');
    });

    it('merges custom className', () => {
      const { container } = renderInRow(<Th className="custom-th">H</Th>);
      const th = container.querySelector('th');
      expect(th).toHaveClass('vane-table-cell', 'custom-th');
    });
  });

  describe('Td', () => {
    it('renders as <td> with cell base classes (no head-cell class)', () => {
      const { container } = renderInRow(<Td>Body</Td>);
      const td = container.querySelector('td.vane-table-cell');
      expect(td).toBeInTheDocument();
      expect(td?.tagName.toLowerCase()).toBe('td');
      expect(td?.className).not.toMatch(/\balign-/);
      expect(td).not.toHaveClass('vane-table-head-cell');
    });

    it('has a bottom row-rule border but no tinted body text', () => {
      const { container } = renderInRow(<Td>Body</Td>);
      const td = container.querySelector('td');
      expect(td).toHaveClass(BORDER_B_CLASS);
      expect(td).toHaveClass('border-(--border-color)');
      expect(td).toHaveClass('text-start');
      expect(td).toHaveClass('px-(--px)', 'py-(--py)');
      expect(td).toHaveClass('text-(length:--fs)'); // font-size scales with size
      // Td omits the text-color mapper so body text stays uncolored
      expect(td).not.toHaveClass('text-(--text-color)');
      expect(td).not.toHaveClass('font-semibold');
    });

    it('forwards colSpan / rowSpan to the DOM', () => {
      const { container } = renderInRow(<Td colSpan={2} rowSpan={2}>B</Td>);
      const td = container.querySelector('td');
      expect(td).toHaveAttribute('colspan', '2');
      expect(td).toHaveAttribute('rowspan', '2');
    });

    it('has data-vane-type="layout"', () => {
      const { container } = renderInRow(<Td>B</Td>);
      expect(container.querySelector('td')).toHaveAttribute('data-vane-type', 'layout');
    });

    it('un-sized cell emits no data-size (so it follows the table/row size cascade)', () => {
      const { container } = renderInRow(<Td>B</Td>);
      expect(container.querySelector('td')).not.toHaveAttribute('data-size');
    });

    it('forwards ref', () => {
      const ref = React.createRef<HTMLTableCellElement>();
      renderInRow(<Td ref={ref}>B</Td>);
      expect(ref.current).toBeInstanceOf(HTMLTableCellElement);
      expect(ref.current).toHaveClass('vane-table-cell');
    });
  });

  describe('Caption', () => {
    it('renders as <caption> with muted text', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <table><Caption>My table</Caption><tbody><tr><td>c</td></tr></tbody></table>
        </ThemeProvider>
      );
      const caption = container.querySelector('caption.vane-table-caption');
      expect(caption).toBeInTheDocument();
      expect(caption?.tagName.toLowerCase()).toBe('caption');
      expect(caption).toHaveClass('text-(--text-color)', 'text-start');
      expect(caption).toHaveClass('text-(length:--fs)'); // font-size scales with size
      expect(caption).toHaveAttribute('data-vane-type', 'layout');
    });

    // the stylesheet gives an appearance its text color by the variant next to it (e2e/table-caption.spec.ts)
    it.each<[string, CaptionProps, string, string]>([
      ['is secondary by default', {}, 'secondary', 'outline'],
      ['takes an appearance of its own', { danger: true }, 'danger', 'outline'],
      ['keeps a variant of its own', { ghost: true }, 'secondary', 'ghost'],
      ['takes both', { filled: true, accent: true }, 'accent', 'filled'],
    ])('%s', (_, props, appearance, variant) => {
      const { container } = render(<ThemeProvider><Table><Caption {...props}>My table</Caption></Table></ThemeProvider>);
      const caption = container.querySelector('caption');
      expect(caption).toHaveAttribute('data-appearance', appearance);
      expect(caption).toHaveAttribute('data-variant', variant);
    });

    it('paints no surface, line or fill', () => {
      const { container } = render(<ThemeProvider><Table><Caption>My table</Caption></Table></ThemeProvider>);
      expect([...container.querySelector('caption')!.classList].filter(c => /^(bg|border|inset-ring|shadow)-/.test(c))).toEqual([]);
    });
  });

  describe('Composed table', () => {
    it('renders a full Thead/Tbody/Tr/Th/Td structure', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <Table>
            <Thead>
              <Tr>
                <Th>Name</Th>
                <Th>Role</Th>
              </Tr>
            </Thead>
            <Tbody>
              <Tr>
                <Td>Ada</Td>
                <Td>Engineer</Td>
              </Tr>
            </Tbody>
          </Table>
        </ThemeProvider>
      );
      expect(container.querySelector('table.vane-table')).toBeInTheDocument();
      expect(container.querySelectorAll('th.vane-table-cell')).toHaveLength(2);
      expect(container.querySelectorAll('td.vane-table-cell')).toHaveLength(2);
      expect(container.querySelectorAll('tr.vane-table-row')).toHaveLength(2);
    });
  });

  describe('Appearance and variant cascade', () => {
    const SURFACE_CLASSES = ['bg-(--bg-color)', 'text-(--text-color)'];
    // the selector that keeps a cell outside a Table on the neutral outline palette
    const STANDALONE_CELL = '.vane-table-cell:not([data-appearance]):not(.vane-table *)';

    function renderFullTable(tableProps: Record<string, unknown> = {}, cellProps: Record<string, unknown> = {}) {
      return render(
        <ThemeProvider theme={defaultTheme}>
          {React.createElement(Table, tableProps,
            <Thead><Tr>{React.createElement(Th, cellProps, 'Name')}</Tr></Thead>,
            <Tbody><Tr>{React.createElement(Td, cellProps, 'Ada')}</Tr></Tbody>
          )}
        </ThemeProvider>
      );
    }

    it('default cells carry no appearance or variant, so the Table\'s colors reach them', () => {
      const { container } = renderFullTable();
      for (const cell of container.querySelectorAll('.vane-table-cell')) {
        expect(cell).not.toHaveAttribute('data-appearance');
        expect(cell).not.toHaveAttribute('data-variant');
        // the consumer class stays, reading the color the Table set
        expect(cell).toHaveClass('border-(--border-color)');
      }
      expect(container.querySelector('th')).toHaveClass('text-(--text-color)');
      expect(container.querySelector('td')).not.toHaveClass('text-(--text-color)');
    });

    it('the default Table keeps its attributes and paints no surface', () => {
      const { container } = renderFullTable();
      const table = container.querySelector('.vane-table');
      expect(table).toHaveAttribute('data-appearance', 'primary');
      expect(table).toHaveAttribute('data-variant', 'outline');
      for (const cls of SURFACE_CLASSES) expect(table).not.toHaveClass(cls);
    });

    it.each(['primary', 'accent', 'tertiary', 'success', 'danger', 'warning', 'info'] as const)(
      'an outline %s Table is the only element that names the appearance',
      (appearance) => {
        const { container } = renderFullTable({ [appearance]: true });
        const table = container.querySelector('.vane-table');
        expect(table).toHaveAttribute('data-appearance', appearance);
        expect(table).toHaveAttribute('data-variant', 'outline');
        for (const cls of SURFACE_CLASSES) expect(table).not.toHaveClass(cls);
        expect(container.querySelectorAll('.vane-table [data-appearance]')).toHaveLength(0);
        expect(container.querySelectorAll('.vane-table [data-variant]')).toHaveLength(0);
      }
    );

    it('a filled Table paints its surface: background and text consumers', () => {
      const { container } = renderFullTable({ filled: true });
      const table = container.querySelector('.vane-table');
      expect(table).toHaveAttribute('data-appearance', 'primary');
      expect(table).toHaveAttribute('data-variant', 'filled');
      expect(table).toHaveClass(...SURFACE_CLASSES);
      expect(container.querySelectorAll('.vane-table [data-variant]')).toHaveLength(0);
    });

    it('a filled Table with an appearance fills in that appearance', () => {
      const { container } = renderFullTable({ filled: true, success: true });
      const table = container.querySelector('.vane-table');
      expect(table).toHaveAttribute('data-appearance', 'success');
      expect(table).toHaveAttribute('data-variant', 'filled');
      expect(table).toHaveClass(...SURFACE_CLASSES);
    });

    it('a ghost Table paints no surface', () => {
      const { container } = renderFullTable({ ghost: true });
      const table = container.querySelector('.vane-table');
      expect(table).toHaveAttribute('data-variant', 'ghost');
      for (const cls of SURFACE_CLASSES) expect(table).not.toHaveClass(cls);
    });

    it('a cell\'s own appearance wins over the Table\'s', () => {
      const { container } = renderFullTable({ success: true }, { danger: true });
      for (const cell of container.querySelectorAll('.vane-table-cell')) {
        expect(cell).toHaveAttribute('data-appearance', 'danger');
        expect(cell).toHaveAttribute('data-variant', 'outline');
      }
    });

    it('a cell\'s own variant applies together with its own appearance', () => {
      const { container } = renderFullTable({}, { info: true, filled: true });
      for (const cell of container.querySelectorAll('.vane-table-cell')) {
        expect(cell).toHaveAttribute('data-appearance', 'info');
        expect(cell).toHaveAttribute('data-variant', 'filled');
      }
    });

    it('a filled cell with an appearance of its own paints its surface', () => {
      // the cells had only a border consumer, so a filled cell painted nothing
      const { container } = renderFullTable({}, { success: true, filled: true });
      for (const cell of container.querySelectorAll('.vane-table-cell')) {
        expect(cell).toHaveAttribute('data-variant', 'filled');
        expect(cell).toHaveClass(...SURFACE_CLASSES);
      }
    });

    it('a cell paints no surface without a fill and an appearance of its own', () => {
      for (const cellProps of [{}, { danger: true }, { danger: true, outline: true }, { filled: true }]) {
        const { container, unmount } = renderFullTable({ filled: true }, cellProps);
        for (const cell of container.querySelectorAll('.vane-table-cell')) {
          expect(cell).not.toHaveClass('bg-(--bg-color)');
        }
        unmount();
      }
    });

    it('an explicit `secondary` on a cell still pins it', () => {
      const { container } = renderFullTable({ success: true }, { secondary: true });
      for (const cell of container.querySelectorAll('.vane-table-cell')) {
        expect(cell).toHaveAttribute('data-appearance', 'secondary');
        expect(cell).toHaveAttribute('data-variant', 'outline');
      }
    });

    it('themeDefaults can still give every cell an appearance', () => {
      const { container } = render(
        <ThemeProvider themeDefaults={{ table: { td: { warning: true } } }}>
          <Table><Tbody><Tr><Td>Ada</Td></Tr></Tbody></Table>
        </ThemeProvider>
      );
      const td = container.querySelector('td');
      expect(td).toHaveAttribute('data-appearance', 'warning');
      expect(td).toHaveAttribute('data-variant', 'outline');
    });

    it('a row or section with its own appearance and variant sits between the Table and its cells', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <Table>
            <Thead filled secondary><Tr><Th>Name</Th></Tr></Thead>
            <Tbody><Tr danger outline><Td>Ada</Td></Tr></Tbody>
          </Table>
        </ThemeProvider>
      );
      // nothing on the cell overrides what the row or section resolved
      expect(container.querySelector('th')?.closest('[data-variant]')).toBe(container.querySelector('thead'));
      expect(container.querySelector('td')?.closest('[data-variant]')).toBe(container.querySelector('tbody tr'));
    });

    it('a cell outside a Table matches the neutral-palette fallback, a cell inside one does not', () => {
      const standalone = renderInRow(<><Th>H</Th><Td>B</Td></>);
      for (const cell of standalone.container.querySelectorAll('.vane-table-cell')) {
        expect(cell.matches(STANDALONE_CELL)).toBe(true);
      }
      const inTable = renderFullTable();
      for (const cell of inTable.container.querySelectorAll('.vane-table-cell')) {
        expect(cell.matches(STANDALONE_CELL)).toBe(false);
      }
      // a cell with its own appearance never needs the fallback
      const own = renderInRow(<Td danger>B</Td>);
      expect(own.container.querySelector('td')?.matches(STANDALONE_CELL)).toBe(false);
    });

    it('the stylesheet gives that fallback the secondary palette and the outline mapping', () => {
      const rulesCss = fs.readFileSync(path.join(__dirname, '../css/rules.css'), 'utf8').replace(/\r\n/g, '\n');
      const ruleFor = (firstSelector: string) => {
        const start = rulesCss.indexOf(`${STANDALONE_CELL},\n    ${firstSelector} {`);
        return start === -1 ? '' : rulesCss.slice(start, rulesCss.indexOf('}', start));
      };
      expect(ruleFor('[data-appearance="secondary"]')).toContain('--app-border: var(--color-border-secondary);');
      expect(ruleFor('[data-appearance="secondary"]')).toContain('--app-text: var(--color-text-secondary);');
      expect(ruleFor('[data-variant="outline"]')).toContain('--border-color: var(--app-border);');
      expect(ruleFor('[data-variant="outline"]')).toContain('--text-color: var(--app-text);');
    });

    describe('row rules on a fill', () => {
      // the selector list of the stylesheet rule that gives a cell on a fill its row rule
      const rulesCss = fs.readFileSync(path.join(__dirname, '../css/rules.css'), 'utf8').replace(/\r\n/g, '\n');
      const marker = '/* Row rules on a fill.';
      const start = rulesCss.indexOf('*/', rulesCss.indexOf(marker)) + 2;
      const open = rulesCss.indexOf('{', start);
      const ON_FILL = rulesCss.slice(start, open).trim();
      const cell = (ui: React.ReactElement, selector = 'td') => {
        const { container } = render(<ThemeProvider theme={defaultTheme}>{ui}</ThemeProvider>);
        return container.querySelector(selector) as HTMLElement;
      };
      const body = (row: React.ReactNode = <Tr><Td>Ada</Td></Tr>) => <Tbody>{row}</Tbody>;

      it('the stylesheet draws them in the divider color', () => {
        expect(rulesCss.indexOf(marker)).toBeGreaterThan(-1);
        expect(rulesCss.slice(open, rulesCss.indexOf('}', open))).toContain('--border-color: var(--divider-color);');
      });

      it('reaches the cells of a filled Table, section or row', () => {
        expect(cell(<Table filled>{body()}</Table>).matches(ON_FILL)).toBe(true);
        expect(cell(<Table filled success><Thead><Tr><Th>Name</Th></Tr></Thead></Table>, 'th').matches(ON_FILL)).toBe(true);
        expect(cell(<Table><Thead filled secondary><Tr><Th>Name</Th></Tr></Thead></Table>, 'th').matches(ON_FILL)).toBe(true);
        expect(cell(<Table>{body(<Tr filled info><Td>Ada</Td></Tr>)}</Table>).matches(ON_FILL)).toBe(true);
        // plain table markup between the filled Table and its cells
        expect(cell(<Table filled><tbody><tr><Td>Ada</Td></tr></tbody></Table>).matches(ON_FILL)).toBe(true);
      });

      it('leaves an outline or ghost Table as it was', () => {
        expect(cell(<Table>{body()}</Table>).matches(ON_FILL)).toBe(false);
        expect(cell(<Table danger>{body()}</Table>).matches(ON_FILL)).toBe(false);
        expect(cell(<Table ghost>{body()}</Table>).matches(ON_FILL)).toBe(false);
      });

      it('lets the nearest row or section with a variant decide', () => {
        expect(cell(<Table filled>{body(<Tr secondary outline><Td>Ada</Td></Tr>)}</Table>).matches(ON_FILL)).toBe(false);
        expect(cell(<Table filled><Tbody secondary ghost><Tr><Td>Ada</Td></Tr></Tbody></Table>).matches(ON_FILL)).toBe(false);
        expect(cell(<Table filled><Tbody secondary outline><Tr filled info><Td>Ada</Td></Tr></Tbody></Table>).matches(ON_FILL)).toBe(true);
      });

      it('reaches a filled cell with its own appearance, which has no border color either', () => {
        expect(cell(<Table filled>{body(<Tr><Td danger filled>Ada</Td></Tr>)}</Table>).matches(ON_FILL)).toBe(true);
        expect(cell(<Table>{body(<Tr><Td danger filled>Ada</Td></Tr>)}</Table>).matches(ON_FILL)).toBe(false);
      });

      it('skips a cell with its own appearance and a cell outside a Table', () => {
        expect(cell(<Table filled>{body(<Tr><Td danger>Ada</Td></Tr>)}</Table>).matches(ON_FILL)).toBe(false);
        expect(renderInRow(<Td>B</Td>).container.querySelector('td')?.matches(ON_FILL)).toBe(false);
      });
    });
  });
});
