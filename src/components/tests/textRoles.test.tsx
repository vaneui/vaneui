import React from 'react';
import { render } from '@testing-library/react';
import { ThemeProvider } from '../ThemeProvider';
import { ComponentKeys } from '../ui/props';
import { Text, Title, PageTitle, SectionTitle, Link, Blockquote, ListItem, List } from '../ui/typography';

// Text roles: `lead`, `label`, `caption` and `metric` on Text, each the props a page would write out
// for that use of body text. A role must render exactly what its props render (the same element,
// classes and data attributes), leave nothing of its own on the element, give way to a prop of the
// same category set next to it, resolve two roles like any other category (canonical order, a dev
// warning), and come from a ThemeProvider default too. Other typography takes no roles.
//
// The roles are passed as spread objects here, so this file runs (and fails) on code that does not
// know them yet; textRoleTypes.test.tsx checks that TypeScript accepts them as JSX props.

const ROLES = {
  lead: { lg: true, secondary: true },
  label: { sm: true, fontMedium: true },
  caption: { xs: true, secondary: true },
  metric: { xl: true, fontSemibold: true, tabularNums: true },
} as const;

type Role = keyof typeof ROLES;
type Flags = Record<string, boolean>;

const role = (...names: Role[]): Flags => Object.fromEntries(names.map(n => [n, true]));

/** The element as a reader's browser gets it: tag, sorted classes and every attribute but the id. */
function rendered(node: React.ReactElement) {
  const { container, unmount } = render(node);
  const el = container.querySelector('[data-probe]') as HTMLElement;
  const result = {
    tag: el.tagName.toLowerCase(),
    classes: Array.from(el.classList).sort(),
    attributes: Array.from(el.attributes)
      .filter(a => a.name !== 'class' && a.name !== 'data-probe')
      .map(a => `${a.name}=${a.value}`)
      .sort(),
  };
  unmount();
  return result;
}

const text = (props: Flags, wrap?: (node: React.ReactElement) => React.ReactElement) => {
  const node = <Text data-probe="" {...props}>Revenue 1,284</Text>;
  return rendered(wrap ? wrap(node) : node);
};

describe('Text roles', () => {
  let warnSpy: jest.SpyInstance;
  let errorSpy: jest.SpyInstance;

  beforeEach(() => {
    warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    errorSpy = jest.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => {
    warnSpy.mockRestore();
    errorSpy.mockRestore();
  });

  it('is one category of four values, lead, label, caption and metric, in that order', () => {
    expect((ComponentKeys as unknown as Record<string, readonly string[]>).textRole).toEqual(['lead', 'label', 'caption', 'metric']);
  });

  for (const [name, props] of Object.entries(ROLES) as [Role, Flags][]) {
    it(`<Text ${name}> renders what <Text ${Object.keys(props).join(' ')}> renders`, () => {
      expect(text(role(name))).toEqual(text(props));
      expect(warnSpy).not.toHaveBeenCalled();
      // React reports an unknown attribute on the DOM (`lead="true"`) as an error
      expect(errorSpy).not.toHaveBeenCalled();
    });

    it(`<Text ${name}> leaves no attribute of its own on the element`, () => {
      const { container } = render(<Text data-probe="" {...role(name)}>Revenue</Text>);
      const el = container.querySelector('[data-probe]')!;
      expect(el.hasAttribute(name)).toBe(false);
      expect(Array.from(el.attributes).map(a => a.name).filter(a => a.toLowerCase().includes(name.toLowerCase()))).toEqual([]);
    });

    it(`<Text ${name}> renders what its props render with a tag of its own`, () => {
      expect(text({ ...role(name), tag: 'span' } as unknown as Flags)).toEqual(text({ ...props, tag: 'span' } as unknown as Flags));
    });
  }

  describe('a prop of the same category set next to a role wins over the role', () => {
    const cases: [string, Flags, Flags][] = [
      ['caption danger', { ...role('caption'), danger: true }, { xs: true, danger: true }],
      ['caption sm', { ...role('caption'), sm: true }, { sm: true, secondary: true }],
      ['metric fontBold', { ...role('metric'), fontBold: true }, { xl: true, fontBold: true, tabularNums: true }],
      ['lead primary', { ...role('lead'), primary: true }, { lg: true, primary: true }],
      ['label fontNormal', { ...role('label'), fontNormal: true }, { sm: true, fontNormal: true }],
      ['metric proportionalNums', { ...role('metric'), proportionalNums: true }, { xl: true, fontSemibold: true, proportionalNums: true }],
    ];
    for (const [label, props, expected] of cases) {
      it(`<Text ${label}>`, () => {
        expect(text(props)).toEqual(text(expected));
        // an override of the role is not a conflict between two props
        expect(warnSpy).not.toHaveBeenCalled();
      });
    }
  });

  it('two roles resolve in the canonical order and warn in development', () => {
    // caption before lead in the JSX; lead comes first in the category, so lead wins
    expect(text({ caption: true, lead: true })).toEqual(text(role('lead')));
    expect(warnSpy).toHaveBeenCalledWith(
      expect.stringContaining('conflicting textRole props on <p>: lead, caption — "lead" wins'),
    );
  });

  describe('from a ThemeProvider', () => {
    const provider = (node: React.ReactElement) => (
      <ThemeProvider themeDefaults={{ text: role('caption') } as never}>{node}</ThemeProvider>
    );

    it('a default role applies to every Text below it', () => {
      expect(text({}, provider)).toEqual(text(ROLES.caption));
    });

    it('a prop on the Text wins over the role of the provider', () => {
      expect(text({ sm: true }, provider)).toEqual(text({ sm: true, secondary: true }));
      expect(text({ primary: true }, provider)).toEqual(text({ xs: true, primary: true }));
    });

    it('a role on the Text replaces the role of the provider', () => {
      expect(text(role('lead'), provider)).toEqual(text(ROLES.lead));
      expect(warnSpy).not.toHaveBeenCalled();
    });

    it('extraClasses can target a role', () => {
      const result = text(role('caption'), node => (
        <ThemeProvider extraClasses={{ text: { caption: 'my-caption' } } as never}>{node}</ThemeProvider>
      ));
      expect(result.classes).toContain('my-caption');
      expect(text({}, node => (
        <ThemeProvider extraClasses={{ text: { caption: 'my-caption' } } as never}>{node}</ThemeProvider>
      )).classes).not.toContain('my-caption');
    });
  });

  describe('other typography takes no roles', () => {
    const others: [string, React.ComponentType<Record<string, unknown>>][] = [
      ['Title', Title as never],
      ['PageTitle', PageTitle as never],
      ['SectionTitle', SectionTitle as never],
      ['Link', Link as never],
      ['Blockquote', Blockquote as never],
    ];
    for (const [name, Component] of others) {
      it(`${name} with a role renders like ${name} without it`, () => {
        const withRole = rendered(<Component data-probe="" {...role('caption')}>Copy</Component>);
        const without = rendered(<Component data-probe="">Copy</Component>);
        // the role changes no class and no data attribute of the component
        expect(withRole.classes).toEqual(without.classes);
        expect(withRole.attributes.filter(a => a.startsWith('data-'))).toEqual(without.attributes.filter(a => a.startsWith('data-')));
      });
    }

    it('ListItem with a role renders like ListItem without it', () => {
      const item = (props: Flags) => rendered(<List><ListItem data-probe="" {...props}>Copy</ListItem></List>);
      const withRole = item(role('caption'));
      const without = item({});
      expect(withRole.classes).toEqual(without.classes);
      expect(withRole.attributes.filter(a => a.startsWith('data-'))).toEqual(without.attributes.filter(a => a.startsWith('data-')));
    });
  });
});
