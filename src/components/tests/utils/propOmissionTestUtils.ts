import { ComponentKeys, ComponentCategoryKey } from '../../ui/props';

/** Keys that are native attributes as well, so they may be on the element. */
const NATIVE_HTML_ATTRIBUTE_KEYS = new Set(['disabled']);

export function getAllBooleanPropsForCategories(categories: readonly ComponentCategoryKey[]): string[] {
  return categories.flatMap(category => ComponentKeys[category]);
}

export function createTestPropsWithAllBooleans(
  categories: readonly ComponentCategoryKey[]
): Record<string, boolean> {
  const props: Record<string, boolean> = {};
  const allKeys = getAllBooleanPropsForCategories(categories);

  for (const key of allKeys) {
    props[key] = true;
  }

  return props;
}

/** Looks for the attributes on the element and for React's warnings about unknown props. */
export function checkForOmittedProps(
  element: Element | null,
  categories: readonly ComponentCategoryKey[]
): {
  hasInvalidProps: boolean;
  invalidProps: string[];
} {
  if (!element) {
    return { hasInvalidProps: false, invalidProps: [] };
  }

  const allBooleanProps = getAllBooleanPropsForCategories(categories);
  const invalidProps: string[] = [];

  // not the native ones, such as 'disabled', which stay on purpose
  for (const prop of allBooleanProps) {
    if (NATIVE_HTML_ATTRIBUTE_KEYS.has(prop)) continue;
    if (element.hasAttribute(prop)) {
      invalidProps.push(prop);
    }
  }

  return {
    hasInvalidProps: invalidProps.length > 0,
    invalidProps
  };
}

export interface ConsoleSpy {
  mockFn: jest.SpyInstance;
  getLeakedProps: () => string[];
  restore: () => void;
}

/** After a render, getLeakedProps() lists the props React warned about. */
export function createConsoleErrorSpy(): ConsoleSpy {
  const mockFn = jest.spyOn(console, 'error').mockImplementation(() => {});
  // all-true test props deliberately trigger the conflicting-props dev warning; mute it here
  const warnMockFn = jest.spyOn(console, 'warn').mockImplementation(() => {});

  return {
    mockFn,
    getLeakedProps: () => {
      const leakedProps: string[] = [];
      for (const call of mockFn.mock.calls) {
        const message = call[0];
        if (typeof message === 'string' && message.includes('React does not recognize')) {
          // Extract prop name from message like "React does not recognize the `cursorPointer` prop"
          const match = message.match(/`(\w+)`/);
          if (match) {
            leakedProps.push(match[1]);
          }
        }
      }
      return leakedProps;
    },
    restore: () => {
      mockFn.mockRestore();
      warnMockFn.mockRestore();
    }
  };
}

export function createPropOmissionTest(
  componentName: string,
  categories: readonly ComponentCategoryKey[],
  renderComponent: (props: Record<string, unknown>) => { container: HTMLElement },
  querySelector: string = componentName.toLowerCase()
) {
  return () => {
    describe(`${componentName} Prop Omission Tests`, () => {
      it('should omit all boolean component props from DOM attributes', () => {
        const consoleSpy = createConsoleErrorSpy();

        try {
          const testProps = createTestPropsWithAllBooleans(categories);
          const { container } = renderComponent(testProps);

          const element = container.querySelector(querySelector);
          const { hasInvalidProps, invalidProps } = checkForOmittedProps(element, categories);

          // Check for props in DOM attributes
          if (hasInvalidProps) {
            console.error(`${componentName} failed prop omission test. Found invalid props in DOM:`, invalidProps);
            console.error('Element attributes:', Array.from(element?.attributes || []).map((attr) => (attr as Attr).name));
          }

          // Check for React warnings about unrecognized props (props passed but stripped by React)
          const leakedProps = consoleSpy.getLeakedProps();
          if (leakedProps.length > 0) {
            console.error(`${componentName} passed props that React didn't recognize:`, leakedProps);
          }

          expect(hasInvalidProps).toBe(false);
          expect(invalidProps).toHaveLength(0);
          expect(leakedProps).toHaveLength(0);
        } finally {
          consoleSpy.restore();
        }
      });

      it('should still render valid HTML attributes', () => {
        const consoleSpy = createConsoleErrorSpy();

        try {
          const testProps = {
            ...createTestPropsWithAllBooleans(categories),
            id: 'test-id',
            'data-testid': 'test-component',
            'aria-label': 'Test component'
          };

          const { container } = renderComponent(testProps);
          const element = container.querySelector(querySelector);

          expect(element).toHaveAttribute('id', 'test-id');
          expect(element).toHaveAttribute('data-testid', 'test-component');
          expect(element).toHaveAttribute('aria-label', 'Test component');

          // Should not have React warnings when rendering with valid props
          const leakedProps = consoleSpy.getLeakedProps();
          expect(leakedProps).toHaveLength(0);
        } finally {
          consoleSpy.restore();
        }
      });

      it('should preserve className attribute', () => {
        const consoleSpy = createConsoleErrorSpy();

        try {
          const testProps = {
            ...createTestPropsWithAllBooleans(categories),
            className: 'custom-test-class'
          };

          const { container } = renderComponent(testProps);
          const element = container.querySelector(querySelector);

          expect(element).toHaveAttribute('class');
          expect(element).toHaveClass('custom-test-class');

          // Should not have React warnings
          const leakedProps = consoleSpy.getLeakedProps();
          expect(leakedProps).toHaveLength(0);
        } finally {
          consoleSpy.restore();
        }
      });

      it('should not render theme prop in DOM attributes', () => {
        const consoleSpy = createConsoleErrorSpy();

        try {
          // the theme comes from ThemeProvider, not from a prop
          const testProps = {
            ...createTestPropsWithAllBooleans(categories)
          };

          const { container } = renderComponent(testProps);
          const element = container.querySelector(querySelector);

          expect(element).not.toHaveAttribute('theme');
          expect(element).toBeInTheDocument();

          // Should not have React warnings
          const leakedProps = consoleSpy.getLeakedProps();
          expect(leakedProps).toHaveLength(0);
        } finally {
          consoleSpy.restore();
        }
      });

      it('should list all props being tested for omission', () => {
        const allBooleanProps = getAllBooleanPropsForCategories(categories);

        expect(allBooleanProps.length).toBeGreaterThan(0);
      });
    });
  };
}