import '@testing-library/jest-dom';
import { act, render } from '@testing-library/react';

import { Modal, Button, ThemeProvider, defaultTheme } from '../../index';
import { resetStackCount } from '../utils/stackingContext';
import { resetOverlayStack } from '../utils/overlayStack';
import { resetEscapeStack } from '../utils/escapeStack';

// Tab pressed inside an iframe never reaches the page, so the keydown trap cannot keep focus in a
// dialog that starts or ends with one. A guard on each side of the dialog takes the focus that
// leaves it and sends it back in.
describe('Modal focus guards', () => {
  let offsetParent: PropertyDescriptor | undefined;

  beforeEach(() => {
    jest.useFakeTimers();
    resetStackCount();
    resetOverlayStack();
    resetEscapeStack();
    // jsdom has no layout, so every element reports offsetParent === null and counts as not
    // focusable; report a parent instead
    offsetParent = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetParent');
    Object.defineProperty(HTMLElement.prototype, 'offsetParent', {
      configurable: true,
      get(this: HTMLElement) { return this.parentNode; },
    });
  });

  afterEach(() => {
    if (offsetParent) Object.defineProperty(HTMLElement.prototype, 'offsetParent', offsetParent);
    jest.useRealTimers();
  });

  const settle = () => act(() => { jest.advanceTimersByTime(400); });

  const dialog = (props: Partial<React.ComponentProps<typeof Modal>> = {}) => (
    <ThemeProvider theme={defaultTheme}>
      <Modal open onClose={() => {}} aria-label="Preview" withCloseButton={false} {...props}>
        <Button>First</Button>
        <Button>Last</Button>
        <iframe title="Preview" />
      </Modal>
    </ThemeProvider>
  );

  const guards = () => Array.from(document.querySelectorAll<HTMLElement>('[data-vane-focus-guard]'));

  it('should put one guard before the dialog and one after it, in its overlay', () => {
    render(dialog());
    settle();
    const dialogEl = document.querySelector('[role="dialog"]') as HTMLElement;
    const [before, after] = guards();
    expect(guards()).toHaveLength(2);
    expect(before.nextElementSibling).toBe(dialogEl);
    expect(after.previousElementSibling).toBe(dialogEl);
    for (const guard of guards()) {
      expect(guard).toHaveAttribute('tabindex', '0');
      expect(guard).toHaveClass('vane-focus-guard');
      expect(dialogEl).not.toContainElement(guard);
    }
  });

  it('should send focus that reaches the guard after the dialog to its first stop', () => {
    render(dialog());
    settle();
    act(() => { guards()[1].focus(); });
    expect(document.activeElement).toHaveTextContent('First');
  });

  it('should send focus that reaches the guard before the dialog to its last stop', () => {
    render(dialog());
    settle();
    act(() => { guards()[0].focus(); });
    expect(document.activeElement?.tagName).toBe('IFRAME');
  });

  it('should render no guards without a focus trap or while closed', () => {
    const { rerender } = render(dialog({ focusTrap: false }));
    settle();
    expect(guards()).toHaveLength(0);
    rerender(dialog({ open: false, keepMounted: true }));
    settle();
    expect(guards()).toHaveLength(0);
  });

  it('should render the guards around an in-place dialog too', () => {
    render(dialog({ portal: false }));
    settle();
    expect(guards()).toHaveLength(2);
  });
});
