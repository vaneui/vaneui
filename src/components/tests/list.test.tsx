import '@testing-library/jest-dom';
import type React from 'react';
import { render } from '@testing-library/react';
import type { ListProps } from '../ui/typography/list/ListProps';

import {
  List,
  ListItem,
  ThemeProvider,
  defaultTheme,
  type ThemeProviderProps
} from '../../index';
import { FONT_SIZE_CLASS } from './utils/classAssertions';

describe('List and ListItem Components Tests', () => {

  describe('List Component', () => {
    it('should render with default theme classes', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <List>
            <ListItem>Item 1</ListItem>
            <ListItem>Item 2</ListItem>
          </List>
        </ThemeProvider>
      );

      const list = container.querySelector('ul');
      expect(list).toBeInTheDocument();
      expect(list).toHaveClass('list-disc', 'list-outside');
      expect(list).not.toHaveClass('list-inside');
      expect(list).toHaveClass(FONT_SIZE_CLASS); // inherit appearance cascades font-size
      expect(list).toHaveClass('leading-(--lh)'); // inherited line height (inherit appearance expands to inheritSize)
      expect(list).toHaveClass('text-(--text-color)'); // primary is default
      expect(list).toHaveClass('font-sans');
      expect(list).toHaveClass('font-normal');
      expect(list!.className).toContain('[&>li:not(:first-child)]:mt-(--gap)');
    });

    it('should render with different size and padding', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <List lg>
            <ListItem>Item</ListItem>
          </List>
        </ThemeProvider>
      );

      const list = container.querySelector('ul');
      expect(list).toHaveClass(FONT_SIZE_CLASS, 'ps-(--pl)'); // inherit appearance cascades font-size; lg logical start padding
      expect(list).toHaveAttribute('data-size', 'lg');
      expect(list).toHaveClass('leading-(--lh)'); // inherited line height (inherit appearance)
    });

    it('should apply layout props correctly', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <List flex itemsStart>
            <ListItem>Item with layout</ListItem>
          </List>
        </ThemeProvider>
      );

      const list = container.querySelector('ul');
      expect(list).toHaveClass('flex', 'items-start');
    });

    it('should apply different appearance variants', () => {
      const appearances = ['primary', 'secondary', 'success', 'danger', 'warning', 'info', 'accent'] as const;
      
      appearances.forEach(appearance => {
        const {container} = render(
          <ThemeProvider theme={defaultTheme}>
            <List {...{[appearance]: true}}>
              <ListItem>Test item</ListItem>
            </List>
          </ThemeProvider>
        );

        const list = container.querySelector('ul');
        expect(list).toHaveClass('text-(--text-color)');
      });
    });

    it('should support filled and outline variants', () => {
      const {container: outlineContainer} = render(
        <ThemeProvider theme={defaultTheme}>
          <List primary outline>
            <ListItem>Outline list item</ListItem>
          </List>
        </ThemeProvider>
      );

      const {container: filledContainer} = render(
        <ThemeProvider theme={defaultTheme}>
          <List primary filled>
            <ListItem>Filled list item</ListItem>
          </List>
        </ThemeProvider>
      );

      const outlineList = outlineContainer.querySelector('ul');
      const filledList = filledContainer.querySelector('ul');

      expect(outlineList).toHaveClass('text-(--text-color)');
      expect(filledList).toHaveClass('text-(--text-color)');
    });

    it('should render with decimal list style using ol tag', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <List listDecimal>
            <ListItem>Item 1</ListItem>
            <ListItem>Item 2</ListItem>
          </List>
        </ThemeProvider>
      );

      const list = container.querySelector('ol');
      expect(list).toBeInTheDocument();
      expect(list).toHaveClass('list-decimal', 'list-outside');
      expect(list).not.toHaveClass('list-disc');
      
      // Verify no ul tag exists
      const ulList = container.querySelector('ul');
      expect(ulList).not.toBeInTheDocument();
    });

    it('should render with disc list style by default using ul tag', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <List>
            <ListItem>Item 1</ListItem>
            <ListItem>Item 2</ListItem>
          </List>
        </ThemeProvider>
      );

      const list = container.querySelector('ul');
      expect(list).toBeInTheDocument();
      expect(list).toHaveClass('list-disc', 'list-outside');
      expect(list).not.toHaveClass('list-decimal');

      // Verify no ol tag exists
      const olList = container.querySelector('ol');
      expect(olList).not.toBeInTheDocument();
    });

    it('should render with explicit disc list style using ul tag', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <List listDisc>
            <ListItem>Item 1</ListItem>
            <ListItem>Item 2</ListItem>
          </List>
        </ThemeProvider>
      );

      const list = container.querySelector('ul');
      expect(list).toBeInTheDocument();
      expect(list).toHaveClass('list-disc', 'list-outside');
      expect(list).not.toHaveClass('list-decimal');

      // Verify no ol tag exists
      const olList = container.querySelector('ol');
      expect(olList).not.toBeInTheDocument();
    });

    it('should handle mixed list types in nested structures', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <List primary>
            <ListItem>Disc parent item</ListItem>
            <List listDecimal secondary>
              <ListItem>Decimal nested item</ListItem>
            </List>
          </List>
        </ThemeProvider>
      );

      const ulList = container.querySelector('ul');
      const olList = container.querySelector('ol');
      
      // Parent should be ul with disc styling
      expect(ulList).toBeInTheDocument();
      expect(ulList).toHaveClass('text-(--text-color)', 'list-disc');
      
      // Nested should be ol with decimal styling
      expect(olList).toBeInTheDocument();
      expect(olList).toHaveClass('text-(--text-color)', 'list-decimal');
    });

    it('should support custom className', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <List className="custom-list-class">
            <ListItem>Custom list item</ListItem>
          </List>
        </ThemeProvider>
      );

      const list = container.querySelector('ul');
      expect(list).toHaveClass('list-disc', 'list-outside'); // theme classes
      expect(list).toHaveClass('custom-list-class'); // custom class
    });

    it('emits list-inside when inside prop is set', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <List listInside>
            <ListItem>a</ListItem>
          </List>
        </ThemeProvider>
      );
      const list = container.querySelector('ul')!;
      expect(list).toHaveClass('list-inside');
      expect(list).not.toHaveClass('list-outside');
    });

    it('inside wins over outside when both are set (first-key-wins-per-category)', () => {
      const warn = jest.spyOn(console, 'warn').mockImplementation(() => {}); // deliberately conflicting props
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <List listInside listOutside>
            <ListItem>a</ListItem>
          </List>
        </ThemeProvider>
      );
      warn.mockRestore();
      const list = container.querySelector('ul')!;
      // `inside` is declared first in ComponentKeys.listPosition => first-truthy wins
      expect(list).toHaveClass('list-inside');
      expect(list).not.toHaveClass('list-outside');
    });
  });

  describe('ListItem Component', () => {
    it('should render correctly within a List', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <List>
            <ListItem>List item content</ListItem>
          </List>
        </ThemeProvider>
      );

      const listItem = container.querySelector('li');
      expect(listItem).toBeInTheDocument();
      expect(listItem).toHaveTextContent('List item content');
      // ListItem should have its own line height classes
      expect(listItem).toHaveClass('leading-(--lh)');
    });

    it('should inherit text color from parent List with primary appearance', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <List primary>
            <ListItem>Primary list item</ListItem>
            <ListItem>Another primary item</ListItem>
          </List>
        </ThemeProvider>
      );

      const list = container.querySelector('ul');
      const listItems = container.querySelectorAll('li');
      
      // Verify the List has primary text color
      expect(list).toHaveClass('text-(--text-color)');
      
      // Verify ListItems inherit the color through CSS (no explicit text color class)
      listItems.forEach(listItem => {
        expect(listItem).toHaveClass('text-(--text-color)'); // primary is default
        expect(listItem).toHaveClass('text-(--text-color)'); // primary is default
        expect(listItem).toHaveClass('text-(--text-color)'); // primary is default
      });
    });

    it('should inherit text color from parent List with secondary appearance', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <List secondary>
            <ListItem>Secondary list item</ListItem>
            <ListItem>Another secondary item</ListItem>
          </List>
        </ThemeProvider>
      );

      const list = container.querySelector('ul');
      const listItems = container.querySelectorAll('li');
      
      // Verify the List has secondary text color
      expect(list).toHaveClass('text-(--text-color)');
      
      // Verify ListItems inherit the color through CSS (no explicit text color class)
      listItems.forEach(listItem => {
        expect(listItem).toHaveClass('text-(--text-color)'); // primary is default
        expect(listItem).toHaveClass('text-(--text-color)'); // primary is default
        expect(listItem).toHaveClass('text-(--text-color)'); // primary is default
      });
    });

    it('should inherit from different List appearance variants', () => {
      const appearances = ['success', 'danger', 'warning', 'info', 'accent'] as const;
      
      appearances.forEach(appearance => {
        const {container} = render(
          <ThemeProvider theme={defaultTheme}>
            <List {...{[appearance]: true}}>
              <ListItem>{appearance} list item</ListItem>
            </List>
          </ThemeProvider>
        );

        const list = container.querySelector('ul');
        const listItem = container.querySelector('li');
        
        // Verify the List has the correct appearance text color
        expect(list).toHaveClass('text-(--text-color)');
        
        // Verify ListItem doesn't have any explicit text color classes (inherits from parent)
        expect(listItem).toHaveClass('text-(--text-color)'); // primary is default
        expect(listItem).toHaveClass('text-(--text-color)'); // primary is default
      });
    });

    it('should work with nested List structures', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <List primary>
            <ListItem>Primary parent item</ListItem>
            <List secondary>
              <ListItem>Secondary nested item</ListItem>
            </List>
          </List>
        </ThemeProvider>
      );

      const lists = container.querySelectorAll('ul');
      const [parentList, nestedList] = lists;
      const listItems = container.querySelectorAll('li');
      
      // Parent List should have primary color
      expect(parentList).toHaveClass('text-(--text-color)');
      
      // Nested List should have secondary color
      expect(nestedList).toHaveClass('text-(--text-color)');
      
      // All ListItems should inherit from their immediate parent List
      listItems.forEach(listItem => {
        expect(listItem).toHaveClass('text-(--text-color)'); // primary is default
        expect(listItem).toHaveClass('text-(--text-color)'); // primary is default
        expect(listItem).toHaveClass('text-(--text-color)'); // primary is default
      });
    });

    it('should support custom className', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <List>
            <ListItem className="custom-item-class">Custom item content</ListItem>
          </List>
        </ThemeProvider>
      );

      const listItem = container.querySelector('li');
      expect(listItem).toHaveClass('custom-item-class');
      expect(listItem).toHaveTextContent('Custom item content');
    });

    it('should support different HTML tags', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <List>
            <ListItem tag="div">Div list item</ListItem>
          </List>
        </ThemeProvider>
      );

      const listItem = container.querySelector('div');
      expect(listItem).toBeInTheDocument();
      expect(listItem).toHaveTextContent('Div list item');
    });
  });

  describe('Width Props', () => {
    it('should apply wFull class for full width', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <List wFull>
            <ListItem>Content</ListItem>
          </List>
        </ThemeProvider>
      );
      const el = container.querySelector('ul');
      expect(el).toHaveClass('w-full');
    });

    it('should apply wFit class for fit-content width', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <List wFit>
            <ListItem>Content</ListItem>
          </List>
        </ThemeProvider>
      );
      const el = container.querySelector('ul');
      expect(el).toHaveClass('w-fit');
    });

    it('should apply wAuto class for auto width', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <List wAuto>
            <ListItem>Content</ListItem>
          </List>
        </ThemeProvider>
      );
      const el = container.querySelector('ul');
      expect(el).toHaveClass('w-auto');
    });
  });

  describe('Height Props', () => {
    it('should apply hFull class for full height', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <List hFull>
            <ListItem>Content</ListItem>
          </List>
        </ThemeProvider>
      );
      const el = container.querySelector('ul');
      expect(el).toHaveClass('h-full');
    });

    it('should apply hFit class for fit-content height', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <List hFit>
            <ListItem>Content</ListItem>
          </List>
        </ThemeProvider>
      );
      const el = container.querySelector('ul');
      expect(el).toHaveClass('h-fit');
    });

    it('should apply hAuto class for auto height', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <List hAuto>
            <ListItem>Content</ListItem>
          </List>
        </ThemeProvider>
      );
      const el = container.querySelector('ul');
      expect(el).toHaveClass('h-auto');
    });
  });

  // ListItem lists width and height in its categories, so its theme needs the mappers for them.
  describe('ListItem Width/Height Props (former silent no-op)', () => {
    it('should apply wFull class on the list item', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <List>
            <ListItem wFull>Content</ListItem>
          </List>
        </ThemeProvider>
      );
      const li = container.querySelector('li');
      expect(li).toHaveClass('w-full');
    });

    it('should apply wFit class on the list item', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <List>
            <ListItem wFit>Content</ListItem>
          </List>
        </ThemeProvider>
      );
      const li = container.querySelector('li');
      expect(li).toHaveClass('w-fit');
    });

    it('should apply hFull class on the list item', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <List>
            <ListItem hFull>Content</ListItem>
          </List>
        </ThemeProvider>
      );
      const li = container.querySelector('li');
      expect(li).toHaveClass('h-full');
    });

    it('should apply hFit class on the list item', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <List>
            <ListItem hFit>Content</ListItem>
          </List>
        </ThemeProvider>
      );
      const li = container.querySelector('li');
      expect(li).toHaveClass('h-fit');
    });

    it('emits no width/height classes when the props are not set', () => {
      const {container} = render(
        <ThemeProvider theme={defaultTheme}>
          <List>
            <ListItem>Content</ListItem>
          </List>
        </ThemeProvider>
      );
      const li = container.querySelector('li')!;
      expect(li).not.toHaveClass('w-full');
      expect(li).not.toHaveClass('w-fit');
      expect(li).not.toHaveClass('h-full');
      expect(li).not.toHaveClass('h-fit');
    });
  });

  describe('ListPositionClassMapper', () => {
    it('emits list-outside when outside is resolved', async () => {
      const { ListPositionClassMapper } = await import('../ui/theme/list/listPositionClassMapper');
      const mapper = new ListPositionClassMapper();
      expect(mapper.getClasses({ listPosition: 'listOutside' } as never)).toEqual(['list-outside']);
    });

    it('emits list-inside when inside is resolved', async () => {
      const { ListPositionClassMapper } = await import('../ui/theme/list/listPositionClassMapper');
      const mapper = new ListPositionClassMapper();
      expect(mapper.getClasses({ listPosition: 'listInside' } as never)).toEqual(['list-inside']);
    });

    it('returns empty array when listPosition is undefined', async () => {
      const { ListPositionClassMapper } = await import('../ui/theme/list/listPositionClassMapper');
      const mapper = new ListPositionClassMapper();
      expect(mapper.getClasses({} as never)).toEqual([]);
    });
  });

  describe('Extended list markers', () => {
    const markerCases: Array<[keyof ListProps, string, 'ul' | 'ol']> = [
      ['listCircle', 'list-[circle]', 'ul'],
      ['listSquare', 'list-[square]', 'ul'],
      ['listLowerAlpha', 'list-[lower-alpha]', 'ol'],
      ['listLowerRoman', 'list-[lower-roman]', 'ol'],
    ];

    it.each(markerCases)('emits the right class and tag for %s', (prop, expected, tag) => {
      const props = { [prop]: true };
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <List {...props}>
            <ListItem>a</ListItem>
          </List>
        </ThemeProvider>
      );
      const list = container.querySelector(tag)!;
      expect(list).toBeInTheDocument();
      expect(list).toHaveClass(expected);
      expect(list).not.toHaveClass('list-disc');
    });
  });

  describe('the element follows the marker, whoever sets it', () => {
    const listIn = (provider: Omit<ThemeProviderProps, 'children'>, props: ListProps = {}) => {
      const { container } = render(<ThemeProvider {...provider}><List {...props}><ListItem>a</ListItem></List></ThemeProvider>);
      const list = container.querySelector('.vane-list')!;
      return { tag: list.tagName.toLowerCase(), marker: [...list.classList].filter(c => c.startsWith('list-') && !/^list-(inside|outside)$/.test(c)) };
    };

    it.each([
      ['listDecimal', 'ol', 'list-decimal'],
      ['listLowerAlpha', 'ol', 'list-[lower-alpha]'],
      ['listLowerRoman', 'ol', 'list-[lower-roman]'],
      ['listDisc', 'ul', 'list-disc'],
      ['listSquare', 'ul', 'list-[square]'],
    ])('a provider default of %s renders <%s>', (key, tag, marker) => {
      expect(listIn({ themeDefaults: { list: { [key]: true } } })).toEqual({ tag, marker: [marker] });
    });

    it('a themeOverride of the defaults renders <ol> too', () => {
      const themeOverride: ThemeProviderProps['themeOverride'] = (t) => { t.list.defaults = { ...t.list.defaults, listDecimal: true }; return t; };
      expect(listIn({ themeOverride })).toEqual({ tag: 'ol', marker: ['list-decimal'] });
    });

    it.each<[string, ListProps, string, string]>([
      ['listDisc wins over a numbered provider default', { listDisc: true }, 'ul', 'list-disc'],
      ['listDecimal={false} brings the bullets back', { listDecimal: false }, 'ul', 'list-disc'],
      ['listLowerRoman keeps the <ol>', { listLowerRoman: true }, 'ol', 'list-[lower-roman]'],
      ['another prop leaves it alone', { lg: true }, 'ol', 'list-decimal'],
      ['an element of its own wins', { as: 'ul' }, 'ul', 'list-decimal'],
    ])('%s', (_, props, tag, marker) => {
      expect(listIn({ themeDefaults: { list: { listDecimal: true } } }, props)).toEqual({ tag, marker: [marker] });
    });
  });

  describe('Indent for wide numbers', () => {
    const items = (n: number) => Array.from({ length: n }, (_, i) => <ListItem key={i}>item</ListItem>);
    const markerOf = (props: Record<string, unknown>, count: number, style?: React.CSSProperties) => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <List {...props} style={style}>{items(count)}</List>
        </ThemeProvider>
      );
      const list = container.querySelector('ul, ol') as HTMLElement;
      return list.style.getPropertyValue('--vane-list-marker');
    };

    it.each([
      // the widest number decides, wherever it is: the end of a list counting up, the start of one counting down
      ['998 to 1001', { listDecimal: true, start: 998 }, 4, '4'],
      ['99998 to 100001', { listDecimal: true, start: 99998 }, 4, '6'],
      ['1000 down to 997', { listDecimal: true, start: 1000, reversed: true }, 4, '4'],
      ['-1000 up', { listDecimal: true, start: -1000 }, 2, '4.5'],
      ['one hundred items', { listDecimal: true }, 100, '3'],
      // xxxviii is wider than xxxix and xl after it
      ['xxxviii to xl', { listLowerRoman: true, start: 38 }, 3, '5.9'],
      ['mmm', { listLowerRoman: true, start: 3000 }, 1, '4.8'],
    ])('indents a list numbered %s by its widest number', (_, props, count, expected) => {
      expect(markerOf(props, count)).toBe(expected);
    });

    it.each([
      ['a short ordered list', { listDecimal: true }, 9],
      ['numbers up to 99', { listDecimal: true, start: 90 }, 10],
      ['letters a to z', { listLowerAlpha: true }, 26],
      ['an unordered list with a start', { start: 998 }, 4],
      ['an empty list', { listDecimal: true, start: 998 }, 0],
    ])('keeps the default indent for %s', (_, props, count) => {
      expect(markerOf(props, count)).toBe('');
    });

    it('keeps the style passed in next to the indent', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <List listDecimal {...{ start: 998 }} style={{ color: 'red' }}>{items(3)}</List>
        </ThemeProvider>
      );
      const list = container.querySelector('ol') as HTMLElement;
      expect(list.style.color).toBe('red');
      expect(list.style.getPropertyValue('--vane-list-marker')).toBe('4');
      expect(list).toHaveAttribute('start', '998');
    });

    it('counts numbers set by the ThemeProvider', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme} themeDefaults={{ list: { listDecimal: true } }}>
          <List {...{ start: 998 }}>{items(3)}</List>
        </ThemeProvider>
      );
      const list = container.querySelector('ul, ol') as HTMLElement;
      expect(list.style.getPropertyValue('--vane-list-marker')).toBe('4');
    });
  });

  // which marker each level draws is computed in e2e/list-markers.spec.ts
  describe('Nested markers', () => {
    const nested = (outer: ListProps, inner: ListProps) => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <List {...outer}><ListItem>L0<List {...inner}><ListItem>L1</ListItem></List></ListItem></List>
        </ThemeProvider>
      );
      return [container.querySelector('.vane-list')!, container.querySelector('.vane-list .vane-list')!];
    };

    it.each<[string, ListProps, ListProps, string, string]>([
      ['bullets in bullets', {}, {}, 'UL', 'UL'],
      ['numbers in numbers', { listDecimal: true }, { listDecimal: true }, 'OL', 'OL'],
      ['numbers in bullets', {}, { listDecimal: true }, 'UL', 'OL'],
      ['bullets in numbers', { listDecimal: true }, {}, 'OL', 'UL'],
    ])('%s keep the element of each', (_, outer, inner, outerTag, innerTag) => {
      expect(nested(outer, inner).map(list => list.tagName)).toEqual([outerTag, innerTag]);
    });

    it('the first level shows its own marker', () => {
      expect(nested({}, {})[0]).toHaveClass('list-disc');
      expect(nested({ listDecimal: true }, { listDecimal: true })[0]).toHaveClass('list-decimal');
    });

    it('a List sets no marker of a List inside it by a class, which would beat the marker prop there', () => {
      const setsInner = [...nested({}, { listSquare: true })[0].classList].filter(c => /^\[&.*\]:list-/.test(c));
      expect(setsInner).toEqual([]);
    });
  });

  describe('Size inheritance (ListItem inherits from List)', () => {
    it('ListItem with no explicit size emits no data-size attribute', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <List>
            <ListItem>a</ListItem>
          </List>
        </ThemeProvider>
      );
      const li = container.querySelector('li')!;
      expect(li).not.toHaveAttribute('data-size');
    });

    it('ListItem inside <List lg> still emits no data-size (inherits via CSS cascade)', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <List lg>
            <ListItem>a</ListItem>
          </List>
        </ThemeProvider>
      );
      const list = container.querySelector('ul')!;
      const li = container.querySelector('li')!;
      expect(list).toHaveAttribute('data-size', 'lg');
      expect(li).not.toHaveAttribute('data-size');
    });

    it('ListItem with explicit size override emits data-size', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <List lg>
            <ListItem xl>a</ListItem>
          </List>
        </ThemeProvider>
      );
      const list = container.querySelector('ul')!;
      const li = container.querySelector('li')!;
      expect(list).toHaveAttribute('data-size', 'lg');
      expect(li).toHaveAttribute('data-size', 'xl');
    });

    it('ListItem still emits font-size consumer class so --fs cascade can resolve', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <List lg>
            <ListItem>a</ListItem>
          </List>
        </ThemeProvider>
      );
      const li = container.querySelector('li')!;
      expect(li).toHaveClass(FONT_SIZE_CLASS);
      expect(li).toHaveClass('leading-(--lh)');
    });
  });

  describe('List gap spacing', () => {
    it('default list applies sibling margin utility', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <List>
            <ListItem>a</ListItem>
            <ListItem>b</ListItem>
          </List>
        </ThemeProvider>
      );
      const list = container.querySelector('ul')!;
      expect(list.className).toContain('[&>li:not(:first-child)]:mt-(--gap)');
    });

    it('noGap removes sibling margin utility', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <List noGap>
            <ListItem>a</ListItem>
            <ListItem>b</ListItem>
          </List>
        </ThemeProvider>
      );
      const list = container.querySelector('ul')!;
      expect(list.className).not.toContain('[&>li:not(:first-child)]:mt-(--gap)');
    });
  });

  describe('ListGapClassMapper', () => {
    it('emits sibling + nested-list margin utilities when gap is set', async () => {
      const { ListGapClassMapper } = await import('../ui/theme/list/listGapClassMapper');
      const mapper = new ListGapClassMapper();
      const classes = mapper.getClasses({ gap: 'gap' } as never);
      expect(classes).toHaveLength(1);
      expect(classes[0]).toContain('[&>li:not(:first-child)]:mt-(--gap)');
      expect(classes[0]).toContain('[&>li>ul]:mt-(--gap)');
      expect(classes[0]).toContain('[&>li>ol]:mt-(--gap)');
    });

    it('returns [] when gap is explicitly noGap', async () => {
      const { ListGapClassMapper } = await import('../ui/theme/list/listGapClassMapper');
      const mapper = new ListGapClassMapper();
      expect(mapper.getClasses({ gap: 'noGap' } as never)).toEqual([]);
    });

    it('returns [] when gap is undefined', async () => {
      const { ListGapClassMapper } = await import('../ui/theme/list/listGapClassMapper');
      const mapper = new ListGapClassMapper();
      expect(mapper.getClasses({} as never)).toEqual([]);
    });
  });

  describe('Nested list spacing', () => {
    it('outer list emits nested-ul margin selector so Parent text + nested list do not collapse', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <List>
            <ListItem>L0</ListItem>
            <ListItem>
              Parent
              <List>
                <ListItem>L1</ListItem>
              </List>
            </ListItem>
          </List>
        </ThemeProvider>
      );
      const outer = container.querySelector('ul')!;
      expect(outer.className).toContain('[&>li>ul]:mt-(--gap)');
      expect(outer.className).toContain('[&>li>ol]:mt-(--gap)');
    });

    it('noGap on outer list also suppresses nested-list margin', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <List noGap>
            <ListItem>
              Parent
              <List>
                <ListItem>L1</ListItem>
              </List>
            </ListItem>
          </List>
        </ThemeProvider>
      );
      const outer = container.querySelector('ul')!;
      expect(outer.className).not.toContain('[&>li>ul]:mt-(--gap)');
    });
  });

  describe('ListItem icon prop', () => {
    it('renders the icon node before children', () => {
      const { container, getByTestId } = render(
        <ThemeProvider theme={defaultTheme}>
          <List>
            <ListItem icon={<span data-testid="check">✓</span>}>Task done</ListItem>
          </List>
        </ThemeProvider>
      );
      const li = container.querySelector('li')!;
      expect(getByTestId('check')).toBeInTheDocument();
      // Icon must appear BEFORE the text content in the DOM
      const iconEl = getByTestId('check');
      expect(li.firstElementChild).toBe(iconEl.parentElement); // icon wrapper is first
      expect(li.textContent).toBe('✓Task done');
    });

    it('sets data-has-icon="true" on the li when icon is provided', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <List>
            <ListItem icon={<span>✓</span>}>a</ListItem>
          </List>
        </ThemeProvider>
      );
      const li = container.querySelector('li')!;
      expect(li).toHaveAttribute('data-has-icon', 'true');
    });

    it('does not set data-has-icon when no icon is provided', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <List>
            <ListItem>a</ListItem>
          </List>
        </ThemeProvider>
      );
      const li = container.querySelector('li')!;
      expect(li).not.toHaveAttribute('data-has-icon');
    });

    it('base class includes marker-suppression selector', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <List>
            <ListItem>a</ListItem>
          </List>
        </ThemeProvider>
      );
      const li = container.querySelector('li')!;
      expect(li.className).toContain("[&[data-has-icon='true']]:list-none");
    });

    it('icon wrapper sizes itself to text line-height (--icon-size) and centers content', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <List>
            <ListItem icon={<span>✓</span>}>Done</ListItem>
          </List>
        </ThemeProvider>
      );
      const iconWrapper = container.querySelector('.vane-list-item-icon')!;
      expect(iconWrapper).toHaveClass('inline-flex');
      expect(iconWrapper).toHaveClass('items-center');
      expect(iconWrapper).toHaveClass('justify-center');
      expect(iconWrapper).toHaveClass('align-middle');
      expect(iconWrapper).toHaveClass('h-(--icon-size)');
      expect(iconWrapper).toHaveClass('min-w-(--icon-size)');
      expect(iconWrapper).toHaveClass('me-(--gap)'); // logical margin: flips to the correct side under RTL
    });

    it('hides the decorative icon wrapper from assistive tech (R5)', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <List><ListItem icon={<span>✓</span>}>Done</ListItem></List>
        </ThemeProvider>
      );
      // the icon repeats what the item text already conveys → must be aria-hidden
      expect(container.querySelector('.vane-list-item-icon')).toHaveAttribute('aria-hidden', 'true');
    });
  });

  describe('ListItem truncation keeps the marker', () => {
    const longText = 'A list item far longer than the narrow list it sits in';

    it('cuts a truncated item in an inner span, not on the <li>', () => {
      const { container } = render(<List><ListItem truncate>{longText}</ListItem></List>);
      const li = container.querySelector('li') as HTMLElement;
      expect(li).not.toHaveClass('truncate');
      expect(li).not.toHaveAttribute('truncate');
      const text = li.querySelector('.vane-list-item-text') as HTMLElement;
      expect(text).toHaveClass('truncate');
      expect(text).toHaveTextContent(longText);
    });

    it('clamps an item in an inner span, not on the <li>', () => {
      const { container } = render(<List><ListItem lineClamp3>{longText}</ListItem></List>);
      const li = container.querySelector('li') as HTMLElement;
      expect(li.className).not.toMatch(/line-clamp/);
      const text = li.querySelector('.vane-list-item-clamp') as HTMLElement;
      expect(text).toHaveClass('vane-list-item-text');
      expect(text.style.webkitLineClamp).toBe('3');
    });

    it('keeps the icon outside the cut text', () => {
      const { container } = render(<List><ListItem truncate icon={<svg />}>{longText}</ListItem></List>);
      const li = container.querySelector('li') as HTMLElement;
      expect(li.firstElementChild).toHaveClass('vane-list-item-icon');
      expect(li.lastElementChild).toHaveClass('vane-list-item-text');
    });

    it('follows a truncate default from the ThemeProvider, and an explicit false turns it off', () => {
      const { container } = render(
        <ThemeProvider themeDefaults={{ listItem: { truncate: true } }}>
          <List>
            <ListItem>{longText}</ListItem>
            <ListItem truncate={false}>Whole</ListItem>
          </List>
        </ThemeProvider>
      );
      const [first, second] = Array.from(container.querySelectorAll('li'));
      expect(first).not.toHaveClass('truncate');
      expect(first.querySelector('.vane-list-item-text')).toHaveClass('truncate');
      expect(second.querySelector('.vane-list-item-text')).toBeNull();
    });

    it('renders the text straight in the <li> without truncation, and noTruncate adds no class', () => {
      const { container } = render(<List><ListItem>Plain</ListItem><ListItem noTruncate>Plain</ListItem></List>);
      for (const li of Array.from(container.querySelectorAll('li'))) {
        expect(li.querySelector('.vane-list-item-text')).toBeNull();
        expect(li.className).not.toMatch(/line-clamp/);
      }
    });
  });
});
