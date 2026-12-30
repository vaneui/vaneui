import '@testing-library/jest-dom';
import type { ReactElement } from 'react';
import { render } from '@testing-library/react';

import {
  IconButton, NavLink, PageTitle, SectionTitle, ThemeProvider, Title, defaultTheme, type ThemeDefaults,
} from '../../index';
import type { UntypedProps } from './utils/everyComponent';

/** Each of these was in a base class string once, where neither a prop nor a provider could take it off. */
interface Case {
  name: string;
  /** the element that carries the class */
  selector: string;
  className: string;
  prop: string;
  /** the other props of the group, with the class each one gives */
  others: Record<string, string>;
  /** null for a part that takes no props of its own */
  draw: ((props: UntypedProps) => ReactElement) | null;
  plain: ReactElement;
  defaults: (values: UntypedProps) => UntypedProps;
}

const balanced = { className: 'text-balance', prop: 'textBalance', others: { textPretty: 'text-pretty' } };
const cases: Case[] = [
  {
    name: 'IconButton',
    selector: '.vane-icon-button',
    className: 'aspect-square',
    prop: 'aspectSquare',
    others: { aspectVideo: 'aspect-video', aspectAuto: 'aspect-auto' },
    draw: props => <IconButton aria-label="Edit" {...props} />,
    plain: <IconButton aria-label="Edit" />,
    defaults: values => ({ iconButton: values }),
  },
  {
    name: 'the label of a NavLink',
    selector: '.vane-nav-link-label',
    className: 'min-w-0',
    prop: 'minW0',
    others: {},
    draw: null,
    plain: <NavLink href="/docs">Docs</NavLink>,
    defaults: values => ({ navLink: { label: values } }),
  },
  {
    name: 'Title',
    selector: '.vane-title',
    ...balanced,
    draw: props => <Title {...props}>Reports</Title>,
    plain: <Title>Reports</Title>,
    defaults: values => ({ title: values }),
  },
  {
    name: 'SectionTitle',
    selector: '.vane-section-title',
    ...balanced,
    draw: props => <SectionTitle {...props}>Reports</SectionTitle>,
    plain: <SectionTitle>Reports</SectionTitle>,
    defaults: values => ({ sectionTitle: values }),
  },
  {
    name: 'PageTitle',
    selector: '.vane-page-title',
    ...balanced,
    draw: props => <PageTitle {...props}>Reports</PageTitle>,
    plain: <PageTitle>Reports</PageTitle>,
    defaults: values => ({ pageTitle: values }),
  },
];

const classesOf = (selector: string, ui: ReactElement, themeDefaults?: UntypedProps): string[] => {
  const { container, unmount } = render(
    <ThemeProvider theme={defaultTheme} themeDefaults={themeDefaults as ThemeDefaults | undefined}>{ui}</ThemeProvider>
  );
  const classes = [...container.querySelector(selector)!.classList];
  unmount();
  return classes;
};

describe.each(cases)('$name', ({ selector, className, prop, others, draw, plain, defaults }) => {
  let error: jest.SpyInstance;
  beforeEach(() => {
    error = jest.spyOn(console, 'error').mockImplementation(() => {});
  });
  afterEach(() => {
    error.mockRestore();
  });

  it('has the class without any prop', () => {
    expect(classesOf(selector, plain)).toContain(className);
  });

  it('loses it by a default of a provider, and gets it back inside another provider', () => {
    expect(classesOf(selector, plain, defaults({ [prop]: false }))).not.toContain(className);
    const inside = (
      <ThemeProvider themeDefaults={defaults({ [prop]: true }) as ThemeDefaults}>{plain}</ThemeProvider>
    );
    expect(classesOf(selector, inside, defaults({ [prop]: false }))).toContain(className);
  });

  if (draw) {
    it('loses it by the prop, which stays out of the markup', () => {
      expect(classesOf(selector, draw({ [prop]: false }))).not.toContain(className);
      expect(classesOf(selector, draw({ [prop]: true }))).toContain(className);
      expect(error).not.toHaveBeenCalled();
    });

    it.each(Object.entries(others))('trades it for %s', (other, otherClass) => {
      const byProp = classesOf(selector, draw({ [other]: true }));
      expect(byProp).toContain(otherClass);
      expect(byProp).not.toContain(className);
      const byDefault = classesOf(selector, plain, defaults({ [other]: true }));
      expect(byDefault).toContain(otherClass);
      expect(byDefault).not.toContain(className);
      expect(error).not.toHaveBeenCalled();
    });
  }
});

describe.each(cases.filter(({ prop }) => prop === 'textBalance'))('$name cut to one line', ({ selector, draw }) => {
  it('stays on one line, balanced or not', () => {
    const classes = classesOf(selector, draw!({ truncate: true }));
    expect(classes).toContain('text-nowrap');
    expect(classes).not.toContain('text-balance');
  });
});
