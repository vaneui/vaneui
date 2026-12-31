import '@testing-library/jest-dom';
import { createRef, useState, type ReactElement } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';

import { Accordion, AccordionItem, ThemeProvider, defaultTheme } from '../../index';

const renderUi = (ui: ReactElement) =>
  render(<ThemeProvider theme={defaultTheme}>{ui}</ThemeProvider>);

const group = (props: Record<string, unknown> = {}) => (
  <Accordion data-testid="accordion" {...props}>
    <AccordionItem title="One" data-testid="one">First</AccordionItem>
    <AccordionItem title="Two" data-testid="two">Second</AccordionItem>
    <AccordionItem title="Three" data-testid="three">Third</AccordionItem>
  </Accordion>
);

const details = (testId: string) => screen.getByTestId(testId) as HTMLDetailsElement;

// jsdom does not run the native `toggle` event after `open` changes, so a test sends it
const toggle = (element: HTMLDetailsElement, open: boolean) => {
  element.open = open;
  fireEvent(element, new Event('toggle'));
};

describe('Accordion', () => {
  it('should render a div with the surface classes of a layout component', () => {
    renderUi(group());
    const root = screen.getByTestId('accordion');
    expect(root.tagName).toBe('DIV');
    expect(root).toHaveClass('vane-accordion', 'flex', 'flex-col', 'rounded-(--br-squircle)', 'overflow-hidden');
    expect(root).toHaveAttribute('data-vane-type', 'layout');
    expect(root).toHaveAttribute('data-size', 'md');
    expect(root).toHaveAttribute('data-appearance', 'primary');
    expect(root).toHaveAttribute('data-variant', 'outline');
  });

  it('should render each item as details with a summary, a chevron and a content wrapper', () => {
    renderUi(group());
    const item = details('one');
    expect(item.tagName).toBe('DETAILS');
    expect(item).toHaveClass('vane-accordion-item');
    const summary = item.querySelector('summary') as HTMLElement;
    expect(summary).toHaveClass('vane-accordion-summary', 'cursor-pointer');
    expect(summary).toHaveTextContent('One');
    expect(summary.querySelector('.vane-accordion-chevron')).toHaveAttribute('aria-hidden', 'true');
    expect(summary.querySelector('svg')).toBeInTheDocument();
    expect(item.querySelector('.vane-accordion-content')).toHaveTextContent('First');
    expect(item.open).toBe(false);
  });

  describe('single and multiple', () => {
    it('should give every item the same generated name so one stays open', () => {
      renderUi(group());
      const names = ['one', 'two', 'three'].map(id => details(id).getAttribute('name'));
      expect(names[0]).toBeTruthy();
      expect(new Set(names).size).toBe(1);
    });

    it('should use a name prop instead of the generated one', () => {
      renderUi(group({ name: 'faq' }));
      expect(details('one')).toHaveAttribute('name', 'faq');
      expect(details('three')).toHaveAttribute('name', 'faq');
    });

    it('should give two Accordions different names', () => {
      renderUi(<>{group()}{group()}</>);
      const names = screen.getAllByTestId('one').map(element => element.getAttribute('name'));
      expect(names[0]).not.toBe(names[1]);
    });

    it('should leave the items without a name with multiple', () => {
      renderUi(group({ multiple: true, name: 'ignored' }));
      expect(details('one')).not.toHaveAttribute('name');
      expect(details('two')).not.toHaveAttribute('name');
      expect(screen.getByTestId('accordion')).toHaveClass('vane-accordion-multiple');
      expect(screen.getByTestId('accordion')).not.toHaveAttribute('multiple');
    });

    it('should turn multiple on from a ThemeProvider default', () => {
      render(
        <ThemeProvider themeDefaults={{ accordion: { main: { multiple: true } } }}>{group()}</ThemeProvider>
      );
      expect(details('one')).not.toHaveAttribute('name');
    });

    it('should let multiple={false} win over a theme default', () => {
      render(
        <ThemeProvider themeDefaults={{ accordion: { main: { multiple: true } } }}>{group({ multiple: false })}</ThemeProvider>
      );
      expect(details('one')).toHaveAttribute('name');
    });
  });

  describe('open state', () => {
    it('should open an item with defaultOpen', () => {
      renderUi(
        <Accordion>
          <AccordionItem title="One" data-testid="one" defaultOpen>First</AccordionItem>
          <AccordionItem title="Two" data-testid="two">Second</AccordionItem>
        </Accordion>
      );
      expect(details('one').open).toBe(true);
      expect(details('two').open).toBe(false);
    });

    it('should call onOpenChange with the new state when the item toggles', () => {
      const onOpenChange = jest.fn();
      renderUi(
        <Accordion>
          <AccordionItem title="One" data-testid="one" onOpenChange={onOpenChange}>First</AccordionItem>
        </Accordion>
      );
      toggle(details('one'), true);
      expect(onOpenChange).toHaveBeenLastCalledWith(true);
      toggle(details('one'), false);
      expect(onOpenChange).toHaveBeenLastCalledWith(false);
      expect(onOpenChange).toHaveBeenCalledTimes(2);
    });

    it('should not report the toggle of an item that starts open', () => {
      const onOpenChange = jest.fn();
      renderUi(
        <Accordion>
          <AccordionItem title="One" data-testid="one" defaultOpen onOpenChange={onOpenChange}>First</AccordionItem>
        </Accordion>
      );
      fireEvent(details('one'), new Event('toggle'));
      expect(onOpenChange).not.toHaveBeenCalled();
    });

    it('should follow a controlled open prop', () => {
      const Controlled = () => {
        const [open, setOpen] = useState(false);
        return (
          <>
            <button onClick={() => setOpen(true)}>open it</button>
            <Accordion>
              <AccordionItem title="One" data-testid="one" open={open} onOpenChange={setOpen}>First</AccordionItem>
            </Accordion>
          </>
        );
      };
      renderUi(<Controlled />);
      expect(details('one').open).toBe(false);
      fireEvent.click(screen.getByText('open it'));
      expect(details('one').open).toBe(true);
      toggle(details('one'), false);
      expect(details('one').open).toBe(false);
    });

    it('should put a controlled item back when the parent keeps its state', () => {
      const onOpenChange = jest.fn();
      renderUi(
        <Accordion>
          <AccordionItem title="One" data-testid="one" open={false} onOpenChange={onOpenChange}>First</AccordionItem>
        </Accordion>
      );
      act(() => { toggle(details('one'), true); });
      expect(onOpenChange).toHaveBeenCalledWith(true);
      expect(details('one').open).toBe(false);
      // the toggle that puts it back is no news
      act(() => { fireEvent(details('one'), new Event('toggle')); });
      expect(onOpenChange).toHaveBeenCalledTimes(1);
    });

    it('should not leak the open callback props to the DOM', () => {
      renderUi(
        <Accordion>
          <AccordionItem title="One" data-testid="one" defaultOpen onOpenChange={() => {}}>First</AccordionItem>
        </Accordion>
      );
      expect(details('one')).not.toHaveAttribute('defaultopen');
      expect(details('one')).not.toHaveAttribute('onopenchange');
    });
  });

  describe('disabled', () => {
    it('should keep a disabled item closed and mark its summary', () => {
      renderUi(
        <Accordion>
          <AccordionItem title="One" data-testid="one" disabled defaultOpen>First</AccordionItem>
        </Accordion>
      );
      const item = details('one');
      const summary = item.querySelector('summary') as HTMLElement;
      expect(item.open).toBe(false);
      expect(item).toHaveAttribute('data-disabled', 'true');
      expect(item).not.toHaveAttribute('disabled');
      expect(summary).toHaveAttribute('aria-disabled', 'true');
      expect(summary).toHaveAttribute('tabindex', '-1');
    });

    it('should cancel the click on a disabled summary', () => {
      renderUi(
        <Accordion>
          <AccordionItem title="One" data-testid="one" disabled>First</AccordionItem>
        </Accordion>
      );
      const summary = details('one').querySelector('summary') as HTMLElement;
      expect(fireEvent.click(summary)).toBe(false);
    });

    it('should close a disabled item that the browser opened (find in page) and report nothing', () => {
      const onOpenChange = jest.fn();
      renderUi(
        <Accordion>
          <AccordionItem title="One" data-testid="one" disabled onOpenChange={onOpenChange}>First</AccordionItem>
        </Accordion>
      );
      toggle(details('one'), true);
      expect(details('one').open).toBe(false);
      expect(onOpenChange).not.toHaveBeenCalled();
    });

    describe('an item that is disabled while it is open', () => {
      /** The browser fires `toggle` after React changes `open`; jsdom does not. */
      const settle = (seen: { open: boolean }) => {
        const element = details('one');
        for (let i = 0; i < 4 && element.open !== seen.open; i += 1) {
          seen.open = element.open;
          fireEvent(element, new Event('toggle'));
        }
      };
      const item = (disabled: boolean, onOpenChange: (open: boolean) => void, props: Record<string, unknown> = {}) => (
        <Accordion>
          <AccordionItem title="One" data-testid="one" disabled={disabled} onOpenChange={onOpenChange} {...props}>
            First
          </AccordionItem>
        </Accordion>
      );

      it('should say once that it closed, and report the next opening', () => {
        const onOpenChange = jest.fn();
        const seen = { open: false };
        const { rerender } = renderUi(item(false, onOpenChange));
        const update = (disabled: boolean) => {
          rerender(<ThemeProvider theme={defaultTheme}>{item(disabled, onOpenChange)}</ThemeProvider>);
          settle(seen);
        };
        details('one').open = true;
        settle(seen);
        expect(onOpenChange.mock.calls).toEqual([[true]]);

        update(true);
        expect(details('one').open).toBe(false);
        expect(onOpenChange.mock.calls).toEqual([[true], [false]]);
        // rendering again while it is disabled is no news
        update(true);
        expect(onOpenChange).toHaveBeenCalledTimes(2);

        update(false);
        expect(details('one').open).toBe(false);
        expect(onOpenChange).toHaveBeenCalledTimes(2);
        details('one').open = true;
        settle(seen);
        expect(onOpenChange.mock.calls).toEqual([[true], [false], [true]]);
      });

      it('should say so for an item that started open', () => {
        const onOpenChange = jest.fn();
        const seen = { open: true };
        const { rerender } = renderUi(item(false, onOpenChange, { defaultOpen: true }));
        expect(details('one').open).toBe(true);
        rerender(<ThemeProvider theme={defaultTheme}>{item(true, onOpenChange, { defaultOpen: true })}</ThemeProvider>);
        settle(seen);
        expect(details('one').open).toBe(false);
        expect(onOpenChange.mock.calls).toEqual([[false]]);
      });

      it('should keep the state an app holds from onOpenChange in step with the item', () => {
        const log: boolean[] = [];
        const seen = { open: false };
        const Controlled = () => {
          const [open, setOpen] = useState(false);
          const [disabled, setDisabled] = useState(false);
          return (
            <>
              <button onClick={() => setOpen(true)}>open it</button>
              <button onClick={() => setDisabled(value => !value)}>switch it</button>
              <output>{open ? 'open' : 'closed'}</output>
              {item(disabled, next => { log.push(next); setOpen(next); }, { open })}
            </>
          );
        };
        const press = (name: string) => {
          fireEvent.click(screen.getByText(name));
          settle(seen);
        };
        renderUi(<Controlled />);
        press('open it');
        expect(details('one').open).toBe(true);
        expect(log).toEqual([]);

        press('switch it');
        expect(details('one').open).toBe(false);
        expect(log).toEqual([false]);
        expect(screen.getByRole('status')).toHaveTextContent('closed');

        press('switch it');
        expect(details('one').open).toBe(false);
        details('one').open = true;
        settle(seen);
        expect(log).toEqual([false, true]);
        expect(details('one').open).toBe(true);
      });

      it('should report nothing for an item that was closed', () => {
        const onOpenChange = jest.fn();
        const seen = { open: false };
        const { rerender } = renderUi(item(false, onOpenChange));
        rerender(<ThemeProvider theme={defaultTheme}>{item(true, onOpenChange)}</ThemeProvider>);
        settle(seen);
        // find in page opens it, and it closes again
        details('one').open = true;
        settle(seen);
        expect(details('one').open).toBe(false);
        rerender(<ThemeProvider theme={defaultTheme}>{item(false, onOpenChange)}</ThemeProvider>);
        settle(seen);
        expect(onOpenChange).not.toHaveBeenCalled();
      });
    });

    it('should leave an enabled summary focusable and unmarked', () => {
      renderUi(group());
      const summary = details('one').querySelector('summary') as HTMLElement;
      expect(summary).not.toHaveAttribute('aria-disabled');
      expect(summary).not.toHaveAttribute('tabindex');
    });
  });

  describe('sizes', () => {
    (['xs', 'sm', 'md', 'lg', 'xl'] as const).forEach(size => {
      it(`should hand the ${size} size to the items and their parts`, () => {
        renderUi(group({ [size]: true }));
        expect(screen.getByTestId('accordion')).toHaveAttribute('data-size', size);
        const item = details('one');
        expect(item).toHaveAttribute('data-size', size);
        expect(item.querySelector('summary')).toHaveAttribute('data-size', size);
        expect(item.querySelector('.vane-accordion-content')).toHaveAttribute('data-size', size);
      });
    });

    it('should let an item set its own size', () => {
      renderUi(
        <Accordion lg>
          <AccordionItem title="One" data-testid="one" sm>First</AccordionItem>
        </Accordion>
      );
      expect(details('one').querySelector('summary')).toHaveAttribute('data-size', 'sm');
    });

    it('should follow a size default of the Accordion theme', () => {
      render(
        <ThemeProvider themeDefaults={{ accordion: { main: { xl: true } } }}>{group()}</ThemeProvider>
      );
      expect(details('one').querySelector('summary')).toHaveAttribute('data-size', 'xl');
    });

    it('should keep a size default of the item theme when the Accordion sets none', () => {
      render(
        <ThemeProvider themeDefaults={{ accordion: { summary: { lg: true } } }}>{group()}</ThemeProvider>
      );
      expect(details('one').querySelector('summary')).toHaveAttribute('data-size', 'lg');
    });
  });

  describe('appearances and variants', () => {
    (['primary', 'secondary', 'success', 'danger', 'warning', 'info'] as const).forEach(appearance => {
      it(`should apply the ${appearance} appearance`, () => {
        renderUi(group({ [appearance]: true }));
        expect(screen.getByTestId('accordion')).toHaveAttribute('data-appearance', appearance);
      });
    });

    (['filled', 'outline', 'ghost'] as const).forEach(variant => {
      it(`should apply the ${variant} variant`, () => {
        renderUi(group({ [variant]: true }));
        expect(screen.getByTestId('accordion')).toHaveAttribute('data-variant', variant);
      });
    });

    it('should put the hover tint on the summary', () => {
      renderUi(group());
      expect(details('one').querySelector('summary')).toHaveClass('hover:bg-(--bg-hover-color)');
    });
  });

  describe('shapes', () => {
    it('should take the corners from the size by default', () => {
      renderUi(group());
      expect(screen.getByTestId('accordion')).toHaveClass('rounded-(--br-squircle)');
    });

    it('should apply the pill and sharp shapes', () => {
      renderUi(<>{group({ sharp: true, 'data-testid': 'sharp' })}{group({ pill: true, 'data-testid': 'pill' })}</>);
      expect(screen.getByTestId('sharp')).toHaveClass('rounded-none');
      expect(screen.getByTestId('pill')).toHaveClass('rounded-full');
    });
  });

  describe('skeleton', () => {
    it('should mark the Accordion and make it inert', () => {
      renderUi(group({ skeleton: true }));
      const root = screen.getByTestId('accordion');
      expect(root).toHaveAttribute('data-skeleton');
      expect(root).toHaveAttribute('aria-busy', 'true');
      expect(root).toHaveAttribute('inert');
    });
  });

  describe('props and DOM', () => {
    it('should forward refs to the root and to the items', () => {
      const rootRef = createRef<HTMLDivElement>();
      const itemRef = createRef<HTMLDetailsElement>();
      renderUi(
        <Accordion ref={rootRef}>
          <AccordionItem ref={itemRef} title="One">First</AccordionItem>
        </Accordion>
      );
      expect(rootRef.current).toBeInstanceOf(HTMLDivElement);
      expect(itemRef.current).toBeInstanceOf(HTMLDetailsElement);
    });

    it('should not leak boolean props to the DOM', () => {
      renderUi(
        <Accordion data-testid="accordion" lg danger filled pill multiple>
          <AccordionItem title="One" data-testid="one" sm disabled>First</AccordionItem>
        </Accordion>
      );
      const root = screen.getByTestId('accordion');
      for (const name of ['lg', 'danger', 'filled', 'pill', 'multiple']) {
        expect(root).not.toHaveAttribute(name);
      }
      for (const name of ['sm', 'disabled']) {
        expect(details('one')).not.toHaveAttribute(name);
      }
    });

    it('should pass HTML attributes through', () => {
      renderUi(
        <Accordion aria-label="Questions" id="faq" data-testid="accordion">
          <AccordionItem title="One" id="q1" data-testid="one" aria-label="first">First</AccordionItem>
        </Accordion>
      );
      expect(screen.getByTestId('accordion')).toHaveAttribute('aria-label', 'Questions');
      expect(screen.getByTestId('accordion')).toHaveAttribute('id', 'faq');
      expect(details('one')).toHaveAttribute('id', 'q1');
    });

    it('should merge custom classNames', () => {
      renderUi(
        <Accordion className="custom-root" data-testid="accordion">
          <AccordionItem className="custom-item" title="One" data-testid="one">First</AccordionItem>
        </Accordion>
      );
      expect(screen.getByTestId('accordion')).toHaveClass('custom-root', 'vane-accordion');
      expect(details('one')).toHaveClass('custom-item', 'vane-accordion-item');
    });

    it('should render another tag with the tag prop', () => {
      renderUi(
        <Accordion tag="section" data-testid="accordion">
          <AccordionItem title="One">First</AccordionItem>
        </Accordion>
      );
      expect(screen.getByTestId('accordion').tagName).toBe('SECTION');
    });

    it('should call a consumer onToggle too', () => {
      const onToggle = jest.fn();
      renderUi(
        <Accordion>
          <AccordionItem title="One" data-testid="one" onToggle={onToggle}>First</AccordionItem>
        </Accordion>
      );
      toggle(details('one'), true);
      expect(onToggle).toHaveBeenCalledTimes(1);
    });

    it('should render an item outside an Accordion', () => {
      renderUi(<AccordionItem title="Alone" data-testid="one">Content</AccordionItem>);
      expect(details('one')).not.toHaveAttribute('name');
      expect(details('one').querySelector('summary')).toHaveAttribute('data-size', 'md');
    });

    it('should accept a node as the title', () => {
      renderUi(
        <Accordion>
          <AccordionItem title={<strong>Bold title</strong>} data-testid="one">First</AccordionItem>
        </Accordion>
      );
      expect(details('one').querySelector('summary strong')).toHaveTextContent('Bold title');
    });
  });
});
