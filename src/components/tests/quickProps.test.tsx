import '@testing-library/jest-dom';
import * as fs from 'fs';
import * as path from 'path';
import { type ReactElement } from 'react';
import { render, fireEvent } from '@testing-library/react';

import {
  Badge, Card, Col, Img, Input, Label, Progress, Row, Select, Stack, Table, Tbody, Td, Text, Textarea, Title, Tr,
  ThemeProvider, defaultTheme,
} from '../../index';

const renderUi = (ui: ReactElement) =>
  render(<ThemeProvider theme={defaultTheme}>{ui}</ThemeProvider>);

const rulesCss = fs.readFileSync(path.resolve(__dirname, '../css/rules.css'), 'utf-8');

describe('fixed gap steps', () => {
  it.each([
    ['gapXs', 'xs'], ['gapSm', 'sm'], ['gapMd', 'md'], ['gapLg', 'lg'], ['gapXl', 'xl'],
  ] as const)('should give %s the %s step, whatever the size', (prop, step) => {
    const { container } = renderUi(<Row lg {...{ [prop]: true }}>a</Row>);
    const row = container.firstElementChild as HTMLElement;
    expect(row).toHaveClass(`gap-[calc(var(--gap-unit-${step})*var(--spacing))]`);
    expect(row).not.toHaveClass('gap-(--gap)');
    expect(row).not.toHaveAttribute(prop.toLowerCase());
  });

  it('should replace the responsive gap of a Stack and a Card with the fixed step', () => {
    const { container } = renderUi(<><Stack gapSm>a</Stack><Card gapXl>b</Card></>);
    const [stack, card] = Array.from(container.children) as HTMLElement[];
    expect(stack).toHaveClass('gap-[calc(var(--gap-unit-sm)*var(--spacing))]');
    expect(stack).not.toHaveClass('max-tablet:gap-(--gap-tablet)');
    expect(card).toHaveClass('gap-[calc(var(--gap-unit-xl)*var(--spacing))]');
  });

  it('should define the fixed ramp in the stylesheet', () => {
    expect(rulesCss).toContain('--gap-unit-xs');
    expect(rulesCss).toContain('--gap-unit-xl');
  });
});

describe('Textarea resize and autosize', () => {
  const textareaOf = (container: HTMLElement) => container.querySelector('textarea') as HTMLTextAreaElement;

  it('should resize vertically by default', () => {
    const { container } = renderUi(<Textarea aria-label="Bio" />);
    expect(textareaOf(container)).toHaveClass('resize-y');
  });

  it.each([
    ['resizeNone', 'resize-none'], ['resizeX', 'resize-x'], ['resize', 'resize'],
  ] as const)('should take %s', (prop, cls) => {
    const { container } = renderUi(<Textarea aria-label="Bio" {...{ [prop]: true }} />);
    const textarea = textareaOf(container);
    expect(textarea).toHaveClass(cls);
    expect(textarea).not.toHaveClass('resize-y');
    expect(textarea).not.toHaveAttribute(prop.toLowerCase());
  });

  it('should size an autosize textarea to its content and drop the handle', () => {
    const { container } = renderUi(<Textarea aria-label="Bio" autosize />);
    const textarea = textareaOf(container);
    expect(textarea).toHaveClass('field-sizing-content', 'resize-none');
    expect(textarea).not.toHaveClass('resize-y');
    expect(textarea).not.toHaveAttribute('autosize');
  });

  it('should leave the height to the stylesheet, with no script measuring the box', () => {
    const spy = jest.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockReturnValue(120);
    try {
      const { container } = renderUi(<Textarea aria-label="Bio" autosize />);
      const textarea = textareaOf(container);
      fireEvent.input(textarea, { target: { value: 'a\nb\nc' } });
      expect(textarea.style.height).toBe('');
      expect(spy).not.toHaveBeenCalled();
    } finally {
      spy.mockRestore();
    }
  });

  it('should publish rows as the minimum of an autosize box', () => {
    const { container } = renderUi(<Textarea aria-label="Bio" autosize rows={3} style={{ color: 'red' }} />);
    const textarea = textareaOf(container);
    expect(textarea.style.getPropertyValue('--textarea-rows')).toBe('3');
    expect(textarea).toHaveStyle({ color: 'rgb(255, 0, 0)' });
    expect(textarea).toHaveAttribute('rows', '3');
    // field-sizing ignores rows, so the stylesheet turns the count into a minimum height
    expect(rulesCss).toMatch(/\.vane-textarea\.field-sizing-content\[rows\]\s*\{\s*min-height:\s*calc\(var\(--textarea-rows/);
  });

  it('should publish no rows without rows', () => {
    const { container } = renderUi(<Textarea aria-label="Bio" autosize />);
    expect(textareaOf(container).style.getPropertyValue('--textarea-rows')).toBe('');
  });
});

describe('Input and Select autosize', () => {
  const wrapperOf = (container: HTMLElement) => container.firstElementChild as HTMLElement;

  it('should size an autosize Input to its text, in place of the full width', () => {
    const { container } = renderUi(<Input aria-label="Name" autosize />);
    const input = container.querySelector('input') as HTMLInputElement;
    expect(input).toHaveClass('field-sizing-content');
    expect(input).not.toHaveClass('w-full');
    expect(input).not.toHaveAttribute('autosize');
    // valid with no section, the wrapper generates no box
    expect(wrapperOf(container)).toHaveClass('contents');
  });

  it('should leave a plain Input full width', () => {
    const { container } = renderUi(<Input aria-label="Name" />);
    const input = container.querySelector('input') as HTMLInputElement;
    expect(input).toHaveClass('w-full');
    expect(input).not.toHaveClass('field-sizing-content');
    expect(wrapperOf(container)).not.toHaveClass('field-sizing-content');
  });

  it('should fit the wrapper of an autosize Input with a section or the error icon to the field', () => {
    for (const ui of [
      <Input key="section" aria-label="Weight" autosize endSection="kg" />,
      <Input key="invalid" aria-label="Weight" autosize invalid />,
    ]) {
      const { container, unmount } = renderUi(ui);
      const wrapper = wrapperOf(container);
      const input = container.querySelector('input') as HTMLInputElement;
      expect(wrapper).toHaveClass('vane-input-wrapper', 'field-sizing-content');
      expect(wrapper).not.toHaveClass('w-full', 'contents');
      expect(wrapper).not.toHaveAttribute('autosize');
      expect(input).toHaveClass('field-sizing-content');
      expect(input).not.toHaveClass('w-full');
      unmount();
    }
  });

  it('should keep a responsive width with autosize', () => {
    const { container } = renderUi(<Input aria-label="Name" autosize endSection="kg" mobileWFull />);
    expect(wrapperOf(container)).toHaveClass('max-mobile:w-full', 'field-sizing-content');
    expect(wrapperOf(container)).not.toHaveClass('w-full');
  });

  it('should size an autosize Select and its wrapper to the selected option', () => {
    const { container } = renderUi(
      <Select aria-label="Size" autosize><option>S</option><option>A long option</option></Select>
    );
    const select = container.querySelector('select') as HTMLSelectElement;
    const wrapper = wrapperOf(container);
    expect(select).toHaveClass('field-sizing-content');
    expect(select).not.toHaveClass('w-full');
    expect(select).not.toHaveAttribute('autosize');
    expect(wrapper).toHaveClass('vane-select-wrapper', 'field-sizing-content');
    expect(wrapper).not.toHaveClass('w-full');
    expect(wrapper).not.toHaveAttribute('autosize');
  });

  it('should take autosize from the theme defaults, wrapper included', () => {
    const { container } = render(
      <ThemeProvider themeDefaults={{ input: { autosize: true }, select: { autosize: true } }}>
        <Input aria-label="Name" endSection="kg" />
        <Select aria-label="Size"><option>S</option></Select>
      </ThemeProvider>
    );
    for (const field of Array.from(container.querySelectorAll('input, select'))) {
      expect(field).toHaveClass('field-sizing-content');
      expect(field.parentElement).toHaveClass('field-sizing-content');
      expect(field.parentElement).not.toHaveClass('w-full');
    }
  });

  it('should keep the width of the field in the stylesheet, with a minimum and a fallback', () => {
    expect(rulesCss).toMatch(/@supports \(field-sizing: content\) \{\s*:is\(\.vane-input, \.vane-select, \.vane-input-wrapper, \.vane-select-wrapper\)\.field-sizing-content \{\s*inline-size: fit-content;\s*max-inline-size: 100%;/);
    expect(rulesCss).toMatch(/\.vane-input\.field-sizing-content \{\s*min-inline-size: min\(100%, calc\(4ch \+ var\(--vane-field-pad-start, var\(--px\)\) \+ var\(--vane-field-pad-end, var\(--px\)\)\)\);/);
    expect(rulesCss).toMatch(/@supports not \(field-sizing: content\) \{\s*:is\(\.vane-input, \.vane-select, \.vane-input-wrapper, \.vane-select-wrapper\)\.field-sizing-content \{\s*inline-size: 100%;/);
  });
});

describe('Table striped and hoverable', () => {
  const table = (props: Record<string, boolean>) => (
    <Table {...props}>
      <Tbody>
        <Tr><Td>1</Td></Tr>
        <Tr><Td>2</Td></Tr>
      </Tbody>
    </Table>
  );

  it('should mark a striped and a hoverable table, and leak neither prop', () => {
    const { container } = renderUi(table({ striped: true, hoverable: true }));
    const el = container.querySelector('table') as HTMLElement;
    expect(el).toHaveClass('vane-table-striped', 'vane-table-hoverable');
    expect(el).not.toHaveAttribute('striped');
    expect(el).not.toHaveAttribute('hoverable');
  });

  it('should add neither class by default', () => {
    const { container } = renderUi(table({}));
    const el = container.querySelector('table') as HTMLElement;
    expect(el).not.toHaveClass('vane-table-striped');
    expect(el).not.toHaveClass('vane-table-hoverable');
  });

  it('should tint the body rows in the stylesheet', () => {
    expect(rulesCss).toMatch(/\.vane-table-striped > tbody > tr:nth-child\(even\)/);
    expect(rulesCss).toMatch(/\.vane-table-hoverable > tbody > tr:hover/);
  });
});

describe('Badge dot', () => {
  it('should draw a dot before the text', () => {
    const { container } = renderUi(<Badge success dot>Online</Badge>);
    const badge = container.querySelector('.vane-badge') as HTMLElement;
    expect(badge).toHaveClass('vane-badge-dot', "before:content-['']", 'before:rounded-full', 'before:bg-current');
    expect(badge).toHaveTextContent('Online');
    expect(badge).not.toHaveAttribute('dot');
    expect(badge).not.toHaveAttribute('role');
  });

  it('should make a labelled dot with no text one image', () => {
    const { container } = renderUi(<Badge success dot aria-label="Online" />);
    const badge = container.querySelector('.vane-badge') as HTMLElement;
    expect(badge).toHaveAttribute('role', 'img');
    expect(badge).toHaveAttribute('aria-label', 'Online');
  });

  it('should not give an unlabelled dot a role', () => {
    const { container } = renderUi(<Badge dot />);
    expect(container.querySelector('.vane-badge')).not.toHaveAttribute('role');
  });

  it('should add no dot classes without the prop', () => {
    const { container } = renderUi(<Badge>New</Badge>);
    expect(container.querySelector('.vane-badge')).not.toHaveClass('before:bg-current');
    expect(container.querySelector('.vane-badge')).not.toHaveClass('vane-badge-dot');
  });
});

describe('Progress indeterminate', () => {
  it('should leave out the value while the amount is unknown', () => {
    const { container } = renderUi(<Progress indeterminate aria-label="Uploading" />);
    const bar = container.querySelector('.vane-progress') as HTMLElement;
    expect(bar).toHaveAttribute('role', 'progressbar');
    expect(bar).not.toHaveAttribute('aria-valuenow');
    expect(bar).toHaveAttribute('data-indeterminate', 'true');
    expect(bar).not.toHaveAttribute('indeterminate');
    expect(bar.style.getPropertyValue('--progress')).toBe('');
  });

  it('should keep the value of a determinate bar', () => {
    const { container } = renderUi(<Progress value={40} aria-label="Uploading" />);
    const bar = container.querySelector('.vane-progress') as HTMLElement;
    expect(bar).toHaveAttribute('aria-valuenow', '40');
    expect(bar).not.toHaveAttribute('data-indeterminate');
  });

  it('should animate the fill and stop it for reduced motion', () => {
    expect(rulesCss).toContain('@keyframes vane-progress-slide');
    const reduced = rulesCss.match(/@media \(prefers-reduced-motion: reduce\) \{\s*\.vane-progress\[data-indeterminate="true"\][\s\S]*?\n\}/);
    expect(reduced?.[0]).toContain('animation: none');
  });
});

describe('srOnly', () => {
  it('should hide text visually on typography and Label', () => {
    const { container } = renderUi(
      <>
        <Text srOnly>Hidden text</Text>
        <Title srOnly>Hidden title</Title>
        <Label srOnly>Hidden label</Label>
      </>
    );
    for (const el of Array.from(container.children)) {
      expect(el).toHaveClass('vane-sr-only');
      expect(el).not.toHaveAttribute('sronly');
    }
  });

  it('should keep text visible without it', () => {
    const { container } = renderUi(<Text>Shown</Text>);
    expect(container.firstElementChild).not.toHaveClass('vane-sr-only');
  });

  it('should hide with an unlayered rule, so the width utilities cannot undo it', () => {
    const rule = rulesCss.match(/\.vane-sr-only \{[^}]*\}/)?.[0] ?? '';
    expect(rule).toContain('width: 1px');
    expect(rule).toContain('clip-path: inset(50%)');
  });
});

describe('aspect ratio', () => {
  it.each([
    ['aspectSquare', 'aspect-square'], ['aspectVideo', 'aspect-video'], ['aspectAuto', 'aspect-auto'],
  ] as const)('should give an Img %s', (prop, cls) => {
    const { container } = renderUi(<Img src="/a.png" alt="" {...{ [prop]: true }} />);
    const img = container.querySelector('img') as HTMLElement;
    expect(img).toHaveClass(cls);
    expect(img).not.toHaveAttribute(prop.toLowerCase());
  });

  it('should take an aspect on the layout components', () => {
    const { container } = renderUi(
      <>
        <Card aspectVideo>a</Card>
        <Row aspectSquare>b</Row>
        <Col aspectSquare>c</Col>
        <Stack aspectVideo>d</Stack>
      </>
    );
    const [card, row, col, stack] = Array.from(container.children) as HTMLElement[];
    expect(card).toHaveClass('aspect-video');
    expect(row).toHaveClass('aspect-square');
    expect(col).toHaveClass('aspect-square');
    expect(stack).toHaveClass('aspect-video');
  });
});
