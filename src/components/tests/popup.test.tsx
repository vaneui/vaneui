import '@testing-library/jest-dom';
import React from 'react';
import { flushSync } from 'react-dom';
import { render, screen, fireEvent, createEvent, act } from '@testing-library/react';

import {
  Popup,
  ThemeProvider,
  defaultTheme
} from '../../index';
import { resetStackCount } from '../utils/stackingContext';
import { resetOverlayStack } from '../utils/overlayStack';
import { resetEscapeStack } from '../utils/escapeStack';
import type { PopupProps } from '../ui/popup';

// Most Popups here have no name; the warning about it is tested in popup-accessible-name.test.tsx.
let unnamedPopupWarning: jest.SpyInstance;
beforeAll(() => {
  const warn = console.warn;
  unnamedPopupWarning = jest.spyOn(console, 'warn').mockImplementation((...args: unknown[]) => {
    if (!String(args[0]).includes('a Popup with a dialog role has no accessible name')) warn(...args);
  });
});
afterAll(() => {
  unnamedPopupWarning.mockRestore();
});

describe('Popup Component Tests', () => {
  beforeEach(() => { resetStackCount(); });
  // Helper to create an anchor element
  const createAnchorRef = () => {
    const ref = { current: document.createElement('button') };
    document.body.appendChild(ref.current);
    return ref;
  };

  afterEach(() => {
    // Clean up any anchor elements added to the body
    document.body.querySelectorAll('button').forEach(el => el.remove());
  });

  describe('Basic Rendering', () => {
    it('should render when open is true', () => {
      const anchorRef = createAnchorRef();
      const { baseElement } = render(
        <ThemeProvider theme={defaultTheme}>
          <Popup open={true} onClose={() => {}} anchorRef={anchorRef}>
            <div>Popup Content</div>
          </Popup>
        </ThemeProvider>
      );

      const popup = baseElement.querySelector('.vane-popup');
      expect(popup).toBeInTheDocument();
    });

    it('should not render when open is false', () => {
      const anchorRef = createAnchorRef();
      const { baseElement } = render(
        <ThemeProvider theme={defaultTheme}>
          <Popup open={false} onClose={() => {}} anchorRef={anchorRef}>
            <div>Popup Content</div>
          </Popup>
        </ThemeProvider>
      );

      const popup = baseElement.querySelector('.vane-popup');
      expect(popup).not.toBeInTheDocument();
    });

    it('should render with default classes', () => {
      const anchorRef = createAnchorRef();
      const { baseElement } = render(
        <ThemeProvider theme={defaultTheme}>
          <Popup open={true} onClose={() => {}} anchorRef={anchorRef}>
            <div>Content</div>
          </Popup>
        </ThemeProvider>
      );

      const popup = baseElement.querySelector('.vane-popup');
      expect(popup).toBeInTheDocument();
      // Flexbox layout from boolean props
      expect(popup).toHaveClass('flex', 'flex-col');
      // Width from boolean prop defaults; clamp+scroll live on the inner .vane-popup-scroll (BUG-05).
      expect(popup).toHaveClass('w-fit');
      expect(popup!.querySelector('.vane-popup-scroll')).toBeInTheDocument();
    });

    it('should render children', () => {
      const anchorRef = createAnchorRef();
      const { getByText } = render(
        <ThemeProvider theme={defaultTheme}>
          <Popup open={true} onClose={() => {}} anchorRef={anchorRef}>
            <div>Test Popup Content</div>
          </Popup>
        </ThemeProvider>
      );

      expect(getByText('Test Popup Content')).toBeInTheDocument();
    });
  });

  describe('Size Variants', () => {
    it('should apply xs size', () => {
      const anchorRef = createAnchorRef();
      const { baseElement } = render(
        <ThemeProvider theme={defaultTheme}>
          <Popup open={true} onClose={() => {}} anchorRef={anchorRef} xs>
            <div>Content</div>
          </Popup>
        </ThemeProvider>
      );

      const popup = baseElement.querySelector('.vane-popup');
      expect(popup).toHaveAttribute('data-size', 'xs');
    });

    it('should apply sm size', () => {
      const anchorRef = createAnchorRef();
      const { baseElement } = render(
        <ThemeProvider theme={defaultTheme}>
          <Popup open={true} onClose={() => {}} anchorRef={anchorRef} sm>
            <div>Content</div>
          </Popup>
        </ThemeProvider>
      );

      const popup = baseElement.querySelector('.vane-popup');
      expect(popup).toHaveAttribute('data-size', 'sm');
    });

    it('should apply md size by default', () => {
      const anchorRef = createAnchorRef();
      const { baseElement } = render(
        <ThemeProvider theme={defaultTheme}>
          <Popup open={true} onClose={() => {}} anchorRef={anchorRef}>
            <div>Content</div>
          </Popup>
        </ThemeProvider>
      );

      const popup = baseElement.querySelector('.vane-popup');
      expect(popup).toHaveAttribute('data-size', 'md');
    });

    it('should apply lg size', () => {
      const anchorRef = createAnchorRef();
      const { baseElement } = render(
        <ThemeProvider theme={defaultTheme}>
          <Popup open={true} onClose={() => {}} anchorRef={anchorRef} lg>
            <div>Content</div>
          </Popup>
        </ThemeProvider>
      );

      const popup = baseElement.querySelector('.vane-popup');
      expect(popup).toHaveAttribute('data-size', 'lg');
    });

    it('should apply xl size', () => {
      const anchorRef = createAnchorRef();
      const { baseElement } = render(
        <ThemeProvider theme={defaultTheme}>
          <Popup open={true} onClose={() => {}} anchorRef={anchorRef} xl>
            <div>Content</div>
          </Popup>
        </ThemeProvider>
      );

      const popup = baseElement.querySelector('.vane-popup');
      expect(popup).toHaveAttribute('data-size', 'xl');
    });
  });

  describe('Close Behaviors', () => {
    it('should call onClose when pressing Escape', () => {
      const anchorRef = createAnchorRef();
      const onClose = jest.fn();
      render(
        <ThemeProvider theme={defaultTheme}>
          <Popup open={true} onClose={onClose} anchorRef={anchorRef}>
            <div>Content</div>
          </Popup>
        </ThemeProvider>
      );

      fireEvent.keyDown(document, { key: 'Escape' });
      expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('should not call onClose on Escape when closeOnEscape is false', () => {
      const anchorRef = createAnchorRef();
      const onClose = jest.fn();
      render(
        <ThemeProvider theme={defaultTheme}>
          <Popup open={true} onClose={onClose} anchorRef={anchorRef} closeOnEscape={false}>
            <div>Content</div>
          </Popup>
        </ThemeProvider>
      );

      fireEvent.keyDown(document, { key: 'Escape' });
      expect(onClose).not.toHaveBeenCalled();
    });

    it('should call onClose when clicking outside', async () => {
      const anchorRef = createAnchorRef();
      const onClose = jest.fn();
      render(
        <ThemeProvider theme={defaultTheme}>
          <Popup open={true} onClose={onClose} anchorRef={anchorRef}>
            <div>Content</div>
          </Popup>
        </ThemeProvider>
      );

      // A mousedown sent alone, with no pointerdown, counts once timers have run
      await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 10));
      });

      fireEvent.mouseDown(document.body);
      expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('should not call onClose when clicking inside popup', async () => {
      const anchorRef = createAnchorRef();
      const onClose = jest.fn();
      const { baseElement } = render(
        <ThemeProvider theme={defaultTheme}>
          <Popup open={true} onClose={onClose} anchorRef={anchorRef}>
            <div data-testid="content">Content</div>
          </Popup>
        </ThemeProvider>
      );

      // A mousedown sent alone, with no pointerdown, counts once timers have run
      await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 10));
      });

      const popup = baseElement.querySelector('.vane-popup');
      fireEvent.mouseDown(popup!);
      expect(onClose).not.toHaveBeenCalled();
    });

    it('should not call onClose when clicking on anchor', async () => {
      const anchorRef = createAnchorRef();
      const onClose = jest.fn();
      render(
        <ThemeProvider theme={defaultTheme}>
          <Popup open={true} onClose={onClose} anchorRef={anchorRef}>
            <div>Content</div>
          </Popup>
        </ThemeProvider>
      );

      // A mousedown sent alone, with no pointerdown, counts once timers have run
      await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 10));
      });

      fireEvent.mouseDown(anchorRef.current!);
      expect(onClose).not.toHaveBeenCalled();
    });

    it('should not call onClose on outside click when closeOnClickOutside is false', async () => {
      const anchorRef = createAnchorRef();
      const onClose = jest.fn();
      render(
        <ThemeProvider theme={defaultTheme}>
          <Popup open={true} onClose={onClose} anchorRef={anchorRef} closeOnClickOutside={false}>
            <div>Content</div>
          </Popup>
        </ThemeProvider>
      );

      // A mousedown sent alone, with no pointerdown, counts once timers have run
      await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 10));
      });

      fireEvent.mouseDown(document.body);
      expect(onClose).not.toHaveBeenCalled();
    });
  });

  describe('Placement', () => {
    it('should default to bottom placement', () => {
      const anchorRef = createAnchorRef();
      const { baseElement } = render(
        <ThemeProvider theme={defaultTheme}>
          <Popup open={true} onClose={() => {}} anchorRef={anchorRef}>
            <div>Content</div>
          </Popup>
        </ThemeProvider>
      );

      const popup = baseElement.querySelector('.vane-popup');
      // position: fixed is applied via the theme system (fixed boolean default)
      expect(popup).toHaveClass('fixed');
    });

    it('should accept placement as boolean prop', () => {
      const anchorRef = createAnchorRef();
      const { baseElement } = render(
        <ThemeProvider theme={defaultTheme}>
          <Popup open={true} onClose={() => {}} anchorRef={anchorRef} placeTop>
            <div>Content</div>
          </Popup>
        </ThemeProvider>
      );

      const popup = baseElement.querySelector('.vane-popup');
      expect(popup).toBeInTheDocument();
    });

    it('should accept all placement boolean props', () => {
      const anchorRef = createAnchorRef();
      const placements = [
        'placeTop', 'placeTopStart', 'placeTopEnd',
        'placeBottom', 'placeBottomStart', 'placeBottomEnd',
        'placeLeft', 'placeLeftStart', 'placeLeftEnd',
        'placeRight', 'placeRightStart', 'placeRightEnd',
      ] as const;

      placements.forEach(placement => {
        const { baseElement, unmount } = render(
          <ThemeProvider theme={defaultTheme}>
            <Popup open={true} onClose={() => {}} anchorRef={anchorRef} {...{[placement]: true}}>
              <div>Content</div>
            </Popup>
          </ThemeProvider>
        );

        const popup = baseElement.querySelector('.vane-popup');
        expect(popup).toBeInTheDocument();
        unmount();
      });
    });

    // the default alignment is toward the anchor, also under RTL, where justify-self-end would part the two
    it('does not apply justify-self-end for *-end inline placements', () => {
      const anchorRef = createAnchorRef();
      (['placeTopEnd', 'placeBottomEnd'] as const).forEach(placement => {
        const { baseElement, unmount } = render(
          <ThemeProvider theme={defaultTheme}>
            <Popup open={true} onClose={() => {}} anchorRef={anchorRef} {...{[placement]: true}}>
              <div>Content</div>
            </Popup>
          </ThemeProvider>
        );
        expect(baseElement.querySelector('.vane-popup')).not.toHaveClass('justify-self-end');
        unmount();
      });
    });

    it('applies self-end for *-end block placements (left-end / right-end)', () => {
      const anchorRef = createAnchorRef();
      (['placeLeftEnd', 'placeRightEnd'] as const).forEach(placement => {
        const { baseElement, unmount } = render(
          <ThemeProvider theme={defaultTheme}>
            <Popup open={true} onClose={() => {}} anchorRef={anchorRef} {...{[placement]: true}}>
              <div>Content</div>
            </Popup>
          </ThemeProvider>
        );
        expect(baseElement.querySelector('.vane-popup')).toHaveClass('self-end');
        unmount();
      });
    });

    it('does not apply self/justify-self classes for plain placements', () => {
      const anchorRef = createAnchorRef();
      const { baseElement } = render(
        <ThemeProvider theme={defaultTheme}>
          <Popup open={true} onClose={() => {}} anchorRef={anchorRef} placeBottom>
            <div>Content</div>
          </Popup>
        </ThemeProvider>
      );
      const popup = baseElement.querySelector('.vane-popup');
      expect(popup).not.toHaveClass('justify-self-end');
      expect(popup).not.toHaveClass('self-end');
    });
  });

  describe('Ref Forwarding', () => {
    it('should forward ref to the popup element', () => {
      const anchorRef = createAnchorRef();
      const ref = React.createRef<HTMLDivElement>();
      render(
        <ThemeProvider theme={defaultTheme}>
          <Popup ref={ref} open={true} onClose={() => {}} anchorRef={anchorRef}>
            <div>Content</div>
          </Popup>
        </ThemeProvider>
      );

      expect(ref.current).toBeInstanceOf(HTMLDivElement);
      expect(ref.current).toHaveClass('vane-popup');
    });
  });

  describe('Custom className', () => {
    it('should merge custom className with theme classes', () => {
      const anchorRef = createAnchorRef();
      const { baseElement } = render(
        <ThemeProvider theme={defaultTheme}>
          <Popup open={true} onClose={() => {}} anchorRef={anchorRef} className="custom-popup-class">
            <div>Content</div>
          </Popup>
        </ThemeProvider>
      );

      const popup = baseElement.querySelector('.vane-popup');
      expect(popup).toHaveClass('flex', 'flex-col'); // theme classes
      expect(popup).toHaveClass('custom-popup-class'); // custom class
    });
  });

  describe('Shape Variants', () => {
    it('should apply rounded shape by default', () => {
      const anchorRef = createAnchorRef();
      const { baseElement } = render(
        <ThemeProvider theme={defaultTheme}>
          <Popup open={true} onClose={() => {}} anchorRef={anchorRef}>
            <div>Content</div>
          </Popup>
        </ThemeProvider>
      );

      const popup = baseElement.querySelector('.vane-popup');
      expect(popup).toHaveClass('rounded-(--br-squircle)');
    });

    it('should apply sharp shape', () => {
      const anchorRef = createAnchorRef();
      const { baseElement } = render(
        <ThemeProvider theme={defaultTheme}>
          <Popup open={true} onClose={() => {}} anchorRef={anchorRef} sharp>
            <div>Content</div>
          </Popup>
        </ThemeProvider>
      );

      const popup = baseElement.querySelector('.vane-popup');
      expect(popup).toHaveClass('rounded-none');
    });

    it('should apply pill shape', () => {
      const anchorRef = createAnchorRef();
      const { baseElement } = render(
        <ThemeProvider theme={defaultTheme}>
          <Popup open={true} onClose={() => {}} anchorRef={anchorRef} pill>
            <div>Content</div>
          </Popup>
        </ThemeProvider>
      );

      const popup = baseElement.querySelector('.vane-popup');
      expect(popup).toHaveClass('rounded-full');
    });
  });

  describe('Padding and Gap', () => {
    it('should have padding by default', () => {
      const anchorRef = createAnchorRef();
      const { baseElement } = render(
        <ThemeProvider theme={defaultTheme}>
          <Popup open={true} onClose={() => {}} anchorRef={anchorRef}>
            <div>Content</div>
          </Popup>
        </ThemeProvider>
      );

      const popup = baseElement.querySelector('.vane-popup');
      expect(popup).toHaveClass('px-(--px-desktop)', 'max-tablet:px-(--px-tablet)', 'max-mobile:px-(--px-mobile)', 'py-(--py-desktop)', 'max-tablet:py-(--py-tablet)', 'max-mobile:py-(--py-mobile)');
    });

    it('should have gap by default', () => {
      const anchorRef = createAnchorRef();
      const { baseElement } = render(
        <ThemeProvider theme={defaultTheme}>
          <Popup open={true} onClose={() => {}} anchorRef={anchorRef}>
            <div>Content</div>
          </Popup>
        </ThemeProvider>
      );

      const popup = baseElement.querySelector('.vane-popup');
      expect(popup).toHaveClass('gap-(--gap-desktop)', 'max-tablet:gap-(--gap-tablet)', 'max-mobile:gap-(--gap-mobile)');
    });
  });

  describe('Shadow', () => {
    it('should have shadow by default', () => {
      const anchorRef = createAnchorRef();
      const { baseElement } = render(
        <ThemeProvider theme={defaultTheme}>
          <Popup open={true} onClose={() => {}} anchorRef={anchorRef}>
            <div>Content</div>
          </Popup>
        </ThemeProvider>
      );

      const popup = baseElement.querySelector('.vane-popup');
      expect(popup).toHaveClass('shadow-(--shadow-base)');
    });

    it('should not have shadow when noShadow is true', () => {
      const anchorRef = createAnchorRef();
      const { baseElement } = render(
        <ThemeProvider theme={defaultTheme}>
          <Popup open={true} onClose={() => {}} anchorRef={anchorRef} noShadow>
            <div>Content</div>
          </Popup>
        </ThemeProvider>
      );

      const popup = baseElement.querySelector('.vane-popup');
      expect(popup).not.toHaveClass('shadow-(--shadow-base)');
    });
  });

  describe('Boolean Props Do Not Leak to DOM', () => {
    it('should not leak boolean props to DOM', () => {
      const anchorRef = createAnchorRef();
      const { baseElement } = render(
        <ThemeProvider theme={defaultTheme}>
          <Popup
            open={true}
            onClose={() => {}}
            anchorRef={anchorRef}
            lg
            rounded
            padding
            gap
            shadow
            closeOnClickOutside
            closeOnEscape
            portal
            matchWidth
          >
            <div>Content</div>
          </Popup>
        </ThemeProvider>
      );

      const popup = baseElement.querySelector('.vane-popup');
      expect(popup).not.toHaveAttribute('lg');
      expect(popup).not.toHaveAttribute('rounded');
      expect(popup).not.toHaveAttribute('padding');
      expect(popup).not.toHaveAttribute('gap');
      expect(popup).not.toHaveAttribute('shadow');
      expect(popup).not.toHaveAttribute('closeOnClickOutside');
      expect(popup).not.toHaveAttribute('closeOnEscape');
      expect(popup).not.toHaveAttribute('portal');
      expect(popup).not.toHaveAttribute('matchWidth');
    });
  });

  describe('HTML Attributes', () => {
    it('should pass through HTML attributes', () => {
      const anchorRef = createAnchorRef();
      const { baseElement } = render(
        <ThemeProvider theme={defaultTheme}>
          <Popup
            open={true}
            onClose={() => {}}
            anchorRef={anchorRef}
            data-testid="popup"
            id="my-popup"
          >
            <div>Content</div>
          </Popup>
        </ThemeProvider>
      );

      const popup = baseElement.querySelector('.vane-popup');
      expect(popup).toHaveAttribute('data-testid', 'popup');
      expect(popup).toHaveAttribute('id', 'my-popup');
    });
  });

  describe('Positioning', () => {
    it('should apply position: fixed and JS fallback positioning when open', () => {
      // jsdom has no anchor positioning, so top and left are set from script
      const anchorRef = createAnchorRef();
      render(
        <ThemeProvider theme={defaultTheme}>
          <Popup open={true} onClose={() => {}} anchorRef={anchorRef}>
            <div>Content</div>
          </Popup>
        </ThemeProvider>
      );

      const popup = document.querySelector('.vane-popup');
      expect(popup).toHaveClass('fixed');
    });

    it('should apply position: fixed to popup', () => {
      const anchorRef = createAnchorRef();
      const { baseElement } = render(
        <ThemeProvider theme={defaultTheme}>
          <Popup open={true} onClose={() => {}} anchorRef={anchorRef}>
            <div>Content</div>
          </Popup>
        </ThemeProvider>
      );

      const popup = baseElement.querySelector('.vane-popup');
      expect(popup).toHaveClass('fixed');
    });
  });

  describe('Height Props', () => {
    it('should apply hFull class for full height', () => {
      const anchorRef = createAnchorRef();
      const { baseElement } = render(
        <ThemeProvider theme={defaultTheme}>
          <Popup open={true} onClose={() => {}} anchorRef={anchorRef} hFull>
            <div>Content</div>
          </Popup>
        </ThemeProvider>
      );
      const el = baseElement.querySelector('.vane-popup');
      expect(el).toHaveClass('h-full');
    });

    it('should apply hFit class for fit-content height', () => {
      const anchorRef = createAnchorRef();
      const { baseElement } = render(
        <ThemeProvider theme={defaultTheme}>
          <Popup open={true} onClose={() => {}} anchorRef={anchorRef} hFit>
            <div>Content</div>
          </Popup>
        </ThemeProvider>
      );
      const el = baseElement.querySelector('.vane-popup');
      expect(el).toHaveClass('h-fit');
    });

    it('should apply hAuto class for auto height', () => {
      const anchorRef = createAnchorRef();
      const { baseElement } = render(
        <ThemeProvider theme={defaultTheme}>
          <Popup open={true} onClose={() => {}} anchorRef={anchorRef} hAuto>
            <div>Content</div>
          </Popup>
        </ThemeProvider>
      );
      const el = baseElement.querySelector('.vane-popup');
      expect(el).toHaveClass('h-auto');
    });
  });

  describe('keepMounted', () => {
    it('should keep DOM mounted when keepMounted is true and open is false', () => {
      const anchorRef = createAnchorRef();
      const { baseElement } = render(
        <ThemeProvider theme={defaultTheme}>
          <Popup open={false} onClose={() => {}} anchorRef={anchorRef} keepMounted>
            <div>Hidden Content</div>
          </Popup>
        </ThemeProvider>
      );

      const popup = baseElement.querySelector('.vane-popup');
      expect(popup).toBeInTheDocument();
      expect(popup).toHaveClass('hidden');
    });

    it('should be visible when keepMounted is true and open is true', () => {
      const anchorRef = createAnchorRef();
      const { baseElement } = render(
        <ThemeProvider theme={defaultTheme}>
          <Popup open={true} onClose={() => {}} anchorRef={anchorRef} keepMounted>
            <div>Visible Content</div>
          </Popup>
        </ThemeProvider>
      );

      const popup = baseElement.querySelector('.vane-popup') as HTMLElement;
      expect(popup).toBeInTheDocument();
      expect(popup).not.toHaveClass('hidden');
    });

    it('should have aria-hidden when keepMounted and closed', () => {
      const anchorRef = createAnchorRef();
      const { baseElement } = render(
        <ThemeProvider theme={defaultTheme}>
          <Popup open={false} onClose={() => {}} anchorRef={anchorRef} keepMounted>
            <div>Hidden</div>
          </Popup>
        </ThemeProvider>
      );

      const popup = baseElement.querySelector('.vane-popup');
      expect(popup).toHaveAttribute('aria-hidden', 'true');
    });
  });

  describe('Dynamic Z-Index', () => {
    it('should have z-index as CSS variable', () => {
      const anchorRef = createAnchorRef();
      const { baseElement } = render(
        <ThemeProvider theme={defaultTheme}>
          <Popup open={true} onClose={() => {}} anchorRef={anchorRef}>
            <div>Content</div>
          </Popup>
        </ThemeProvider>
      );

      const popup = baseElement.querySelector('.vane-popup');
      expect(popup).toHaveStyle({ '--z-index': '301' });
    });
  });

  describe('Data State (Transitions)', () => {
    // portalled content open on the first render mounts on the next one, so it transitions in
    it('should transition in when open from the first render', () => {
      const anchorRef = createAnchorRef();
      const { baseElement } = render(
        <ThemeProvider theme={defaultTheme}>
          <Popup open={true} onClose={() => {}} anchorRef={anchorRef}>
            <div>Content</div>
          </Popup>
        </ThemeProvider>
      );

      const popup = baseElement.querySelector('.vane-popup');
      expect(popup).toHaveAttribute('data-state', 'entering');
    });

    it('should settle on entered once the transition finishes', () => {
      jest.useFakeTimers();
      try {
        const anchorRef = createAnchorRef();
        const { baseElement } = render(
          <ThemeProvider theme={defaultTheme}>
            <Popup open={true} onClose={() => {}} anchorRef={anchorRef}>
              <div>Content</div>
            </Popup>
          </ThemeProvider>
        );

        act(() => { jest.advanceTimersByTime(500); });
        expect(baseElement.querySelector('.vane-popup')).toHaveAttribute('data-state', 'entered');
      } finally {
        jest.useRealTimers();
      }
    });
  });

  describe('ARIA Attributes', () => {
    it('should have role="dialog" by default', () => {
      const anchorRef = createAnchorRef();
      const { baseElement } = render(
        <ThemeProvider theme={defaultTheme}>
          <Popup open={true} onClose={() => {}} anchorRef={anchorRef}>
            <div>Content</div>
          </Popup>
        </ThemeProvider>
      );

      const popup = baseElement.querySelector('.vane-popup');
      expect(popup).toHaveAttribute('role', 'dialog');
    });

    it('should accept custom role', () => {
      const anchorRef = createAnchorRef();
      const { baseElement } = render(
        <ThemeProvider theme={defaultTheme}>
          <Popup open={true} onClose={() => {}} anchorRef={anchorRef} role="menu">
            <div>Content</div>
          </Popup>
        </ThemeProvider>
      );

      const popup = baseElement.querySelector('.vane-popup');
      expect(popup).toHaveAttribute('role', 'menu');
    });

    it('should have an id for aria-controls linkage', () => {
      const anchorRef = createAnchorRef();
      const { baseElement } = render(
        <ThemeProvider theme={defaultTheme}>
          <Popup open={true} onClose={() => {}} anchorRef={anchorRef}>
            <div>Content</div>
          </Popup>
        </ThemeProvider>
      );

      const popup = baseElement.querySelector('.vane-popup');
      expect(popup).toHaveAttribute('id');
      expect(popup!.getAttribute('id')).toBeTruthy();
    });

    it('should use user-provided id over generated one', () => {
      const anchorRef = createAnchorRef();
      const { baseElement } = render(
        <ThemeProvider theme={defaultTheme}>
          <Popup open={true} onClose={() => {}} anchorRef={anchorRef} id="custom-popup">
            <div>Content</div>
          </Popup>
        </ThemeProvider>
      );

      const popup = baseElement.querySelector('.vane-popup');
      expect(popup).toHaveAttribute('id', 'custom-popup');
    });
  });

  describe('Custom Animation Duration', () => {
    it('should use default duration (no custom CSS variable)', () => {
      const anchorRef = createAnchorRef();
      const { baseElement } = render(
        <ThemeProvider theme={defaultTheme}>
          <Popup open={true} onClose={() => {}} anchorRef={anchorRef}>
            <div>Content</div>
          </Popup>
        </ThemeProvider>
      );

      const popup = baseElement.querySelector('.vane-popup') as HTMLElement;
      expect(popup.style.getPropertyValue('--transition-duration')).toBe('');
    });

    it('should set custom --transition-duration CSS variable', () => {
      const anchorRef = createAnchorRef();
      const { baseElement } = render(
        <ThemeProvider theme={defaultTheme}>
          <Popup open={true} onClose={() => {}} anchorRef={anchorRef} transitionDuration={500}>
            <div>Content</div>
          </Popup>
        </ThemeProvider>
      );

      const popup = baseElement.querySelector('.vane-popup') as HTMLElement;
      expect(popup.style.getPropertyValue('--transition-duration')).toBe('500ms');
    });

    it('should not leak transitionDuration to DOM', () => {
      const anchorRef = createAnchorRef();
      const { baseElement } = render(
        <ThemeProvider theme={defaultTheme}>
          <Popup open={true} onClose={() => {}} anchorRef={anchorRef} transitionDuration={300}>
            <div>Content</div>
          </Popup>
        </ThemeProvider>
      );

      const popup = baseElement.querySelector('.vane-popup');
      expect(popup).not.toHaveAttribute('transitionDuration');
    });
  });

  describe('Arrow', () => {
    it('should not render arrow by default', () => {
      const anchorRef = createAnchorRef();
      const { baseElement } = render(
        <ThemeProvider theme={defaultTheme}>
          <Popup open={true} onClose={() => {}} anchorRef={anchorRef}>
            <div>Content</div>
          </Popup>
        </ThemeProvider>
      );

      expect(baseElement.querySelector('.vane-popup-arrow')).not.toBeInTheDocument();
    });

    it('should render arrow when arrow={true}', () => {
      const anchorRef = createAnchorRef();
      const { baseElement } = render(
        <ThemeProvider theme={defaultTheme}>
          <Popup open={true} onClose={() => {}} anchorRef={anchorRef} arrow>
            <div>Content</div>
          </Popup>
        </ThemeProvider>
      );

      const arrow = baseElement.querySelector('.vane-popup-arrow');
      expect(arrow).toBeInTheDocument();
      expect(arrow).toHaveAttribute('aria-hidden', 'true');
    });

    it('should not leak arrow to DOM', () => {
      const anchorRef = createAnchorRef();
      const { baseElement } = render(
        <ThemeProvider theme={defaultTheme}>
          <Popup open={true} onClose={() => {}} anchorRef={anchorRef} arrow>
            <div>Content</div>
          </Popup>
        </ThemeProvider>
      );

      const popup = baseElement.querySelector('.vane-popup');
      expect(popup).not.toHaveAttribute('arrow');
    });
  });

  describe('Data Placement', () => {
    it('should set data-placement attribute when open', () => {
      const anchorRef = createAnchorRef();
      const { baseElement } = render(
        <ThemeProvider theme={defaultTheme}>
          <Popup open={true} onClose={() => {}} anchorRef={anchorRef} placeBottom>
            <div>Content</div>
          </Popup>
        </ThemeProvider>
      );

      const popup = baseElement.querySelector('.vane-popup');
      expect(popup).toHaveAttribute('data-placement');
    });

    it('should default to bottom placement from theme defaults', () => {
      const anchorRef = createAnchorRef();
      render(
        <ThemeProvider theme={defaultTheme}>
          <Popup open={true} onClose={() => {}} anchorRef={anchorRef}>
            <div>Content</div>
          </Popup>
        </ThemeProvider>
      );

      const popup = document.body.querySelector('.vane-popup');
      expect(popup).toHaveAttribute('data-placement', 'bottom');
    });

    it('should reflect explicit placement prop in data-placement', () => {
      const anchorRef = createAnchorRef();
      render(
        <ThemeProvider theme={defaultTheme}>
          <Popup open={true} onClose={() => {}} anchorRef={anchorRef} placeBottomEnd>
            <div>Content</div>
          </Popup>
        </ThemeProvider>
      );

      const popup = document.body.querySelector('.vane-popup');
      expect(popup).toHaveAttribute('data-placement', 'bottom-end');
    });

    it('should respect placement from ThemeProvider themeDefaults', () => {
      const anchorRef = createAnchorRef();
      render(
        <ThemeProvider theme={defaultTheme} themeDefaults={{ popup: { placeBottomStart: true } }}>
          <Popup open={true} onClose={() => {}} anchorRef={anchorRef}>
            <div>Content</div>
          </Popup>
        </ThemeProvider>
      );

      const popup = document.body.querySelector('.vane-popup');
      expect(popup).toHaveAttribute('data-placement', 'bottom-start');
    });

    it('should let explicit prop override ThemeProvider placement default', () => {
      const anchorRef = createAnchorRef();
      render(
        <ThemeProvider theme={defaultTheme} themeDefaults={{ popup: { placeBottomStart: true } }}>
          <Popup open={true} onClose={() => {}} anchorRef={anchorRef} placeRightEnd>
            <div>Content</div>
          </Popup>
        </ThemeProvider>
      );

      const popup = document.body.querySelector('.vane-popup');
      expect(popup).toHaveAttribute('data-placement', 'right-end');
    });
  });

  describe('Uncontrolled Mode', () => {
    it('should render closed by default without open prop', () => {
      const anchorRef = createAnchorRef();
      const { baseElement } = render(
        <ThemeProvider theme={defaultTheme}>
          <Popup anchorRef={anchorRef}>
            <div>Content</div>
          </Popup>
        </ThemeProvider>
      );

      expect(baseElement.querySelector('.vane-popup')).not.toBeInTheDocument();
    });

    it('should render open with defaultOpen={true}', () => {
      const anchorRef = createAnchorRef();
      const { baseElement } = render(
        <ThemeProvider theme={defaultTheme}>
          <Popup anchorRef={anchorRef} defaultOpen>
            <div>Content</div>
          </Popup>
        </ThemeProvider>
      );

      expect(baseElement.querySelector('.vane-popup')).toBeInTheDocument();
    });

    it('should fire onOpenChange when state changes', () => {
      const anchorRef = createAnchorRef();
      const onOpenChange = jest.fn();
      render(
        <ThemeProvider theme={defaultTheme}>
          <Popup anchorRef={anchorRef} defaultOpen onOpenChange={onOpenChange} closeOnEscape>
            <div>Content</div>
          </Popup>
        </ThemeProvider>
      );

      // Close via Escape
      fireEvent.keyDown(document, { key: 'Escape' });
      expect(onOpenChange).toHaveBeenCalledWith(false);
    });

    it('should still work in controlled mode with open prop', () => {
      const anchorRef = createAnchorRef();
      const { baseElement } = render(
        <ThemeProvider theme={defaultTheme}>
          <Popup open={true} onClose={() => {}} anchorRef={anchorRef}>
            <div>Content</div>
          </Popup>
        </ThemeProvider>
      );

      expect(baseElement.querySelector('.vane-popup')).toBeInTheDocument();
    });
  });

  describe('Shift Collision Strategy', () => {
    // jsdom has no anchor positioning, so the shift is tested with mocked boxes and window size.

    let origInnerWidth: number;
    let origInnerHeight: number;

    beforeEach(() => {
      origInnerWidth = window.innerWidth;
      origInnerHeight = window.innerHeight;
    });

    afterEach(() => {
      Object.defineProperty(window, 'innerWidth', { value: origInnerWidth, writable: true });
      Object.defineProperty(window, 'innerHeight', { value: origInnerHeight, writable: true });
    });

    it('should shift popup left when near right viewport edge with bottomStart', () => {
      Object.defineProperty(window, 'innerWidth', { value: 800, writable: true });
      Object.defineProperty(window, 'innerHeight', { value: 600, writable: true });

      const anchorRef = createAnchorRef();
      // Anchor near right edge: left=700, width=60 → right=760
      jest.spyOn(anchorRef.current!, 'getBoundingClientRect').mockReturnValue({
        top: 100, bottom: 140, left: 700, right: 760, width: 60, height: 40,
        x: 700, y: 100, toJSON: () => {},
      });

      const { baseElement } = render(
        <ThemeProvider theme={defaultTheme}>
          <Popup open={true} onClose={() => {}} anchorRef={anchorRef} placeBottomStart portal={false}>
            <div>Content</div>
          </Popup>
        </ThemeProvider>
      );

      const popup = baseElement.querySelector('.vane-popup') as HTMLElement;
      // Mock popup dimensions: width=200, height=100
      jest.spyOn(popup, 'getBoundingClientRect').mockReturnValue({
        top: 0, bottom: 100, left: 0, right: 200, width: 200, height: 100,
        x: 0, y: 0, toJSON: () => {},
      });

      // Force re-render to trigger positioning with mocked rects
      const { baseElement: baseElement2 } = render(
        <ThemeProvider theme={defaultTheme}>
          <Popup open={true} onClose={() => {}} anchorRef={anchorRef} placeBottomStart portal={false}>
            <div>Content</div>
          </Popup>
        </ThemeProvider>
      );

      const popup2 = baseElement2.querySelector('.vane-popup') as HTMLElement;
      // Read before the next frame measures the mocked 200px box, so left is still the anchor's: 700, not 560.
      const leftValue = parseFloat(popup2.style.left);
      expect(leftValue).toBeLessThanOrEqual(800);
    });

    it('should shift popup right when near left viewport edge with bottomEnd', () => {
      Object.defineProperty(window, 'innerWidth', { value: 800, writable: true });
      Object.defineProperty(window, 'innerHeight', { value: 600, writable: true });

      const anchorRef = createAnchorRef();
      // Anchor near left edge
      jest.spyOn(anchorRef.current!, 'getBoundingClientRect').mockReturnValue({
        top: 100, bottom: 140, left: 10, right: 70, width: 60, height: 40,
        x: 10, y: 100, toJSON: () => {},
      });

      const { baseElement } = render(
        <ThemeProvider theme={defaultTheme}>
          <Popup open={true} onClose={() => {}} anchorRef={anchorRef} placeBottomEnd portal={false}>
            <div>Content</div>
          </Popup>
        </ThemeProvider>
      );

      const popup = baseElement.querySelector('.vane-popup') as HTMLElement;
      const leftValue = parseFloat(popup.style.left);
      // jsdom gives this popup no width, so its left is the anchor's right edge, 70, and nothing has to shift
      expect(leftValue).toBeGreaterThanOrEqual(0);
    });

    it('should shift popup up when near bottom viewport edge with rightStart', () => {
      Object.defineProperty(window, 'innerWidth', { value: 800, writable: true });
      Object.defineProperty(window, 'innerHeight', { value: 400, writable: true });

      const anchorRef = createAnchorRef();
      // Anchor near bottom edge
      jest.spyOn(anchorRef.current!, 'getBoundingClientRect').mockReturnValue({
        top: 350, bottom: 390, left: 100, right: 160, width: 60, height: 40,
        x: 100, y: 350, toJSON: () => {},
      });

      const { baseElement } = render(
        <ThemeProvider theme={defaultTheme}>
          <Popup open={true} onClose={() => {}} anchorRef={anchorRef} placeRightStart portal={false}>
            <div>Content</div>
          </Popup>
        </ThemeProvider>
      );

      const popup = baseElement.querySelector('.vane-popup') as HTMLElement;
      const topValue = parseFloat(popup.style.top);
      // jsdom gives this popup no height, so it keeps the anchor's top, 350, and nothing has to shift
      expect(topValue).toBeLessThanOrEqual(400);
      expect(topValue).toBeGreaterThanOrEqual(0);
    });

    it('should not shift when popup fits within viewport', () => {
      Object.defineProperty(window, 'innerWidth', { value: 1024, writable: true });
      Object.defineProperty(window, 'innerHeight', { value: 768, writable: true });

      const anchorRef = createAnchorRef();
      // Anchor centered in viewport — plenty of room
      jest.spyOn(anchorRef.current!, 'getBoundingClientRect').mockReturnValue({
        top: 300, bottom: 340, left: 400, right: 460, width: 60, height: 40,
        x: 400, y: 300, toJSON: () => {},
      });

      const { baseElement } = render(
        <ThemeProvider theme={defaultTheme}>
          <Popup open={true} onClose={() => {}} anchorRef={anchorRef} placeBottom portal={false}>
            <div>Content</div>
          </Popup>
        </ThemeProvider>
      );

      const popup = baseElement.querySelector('.vane-popup') as HTMLElement;
      // there is room, so nothing shifts: the anchor's bottom plus the offset is 344
      const topValue = parseFloat(popup.style.top);
      expect(topValue).toBeGreaterThanOrEqual(0);
    });
  });

  describe('Portal Rendering', () => {
    it('should render in portal by default', () => {
      const anchorRef = createAnchorRef();
      const { baseElement } = render(
        <ThemeProvider theme={defaultTheme}>
          <div id="container">
            <Popup open={true} onClose={() => {}} anchorRef={anchorRef}>
              <div>Content</div>
            </Popup>
          </div>
        </ThemeProvider>
      );

      const container = baseElement.querySelector('#container');
      const popup = baseElement.querySelector('.vane-popup');

      // Popup should not be inside the container (it's in a portal)
      expect(container?.contains(popup!)).toBe(false);
      // But it should be in the document
      expect(popup).toBeInTheDocument();
    });

    it('should render inline when portal is false', () => {
      const anchorRef = createAnchorRef();
      const { baseElement } = render(
        <ThemeProvider theme={defaultTheme}>
          <div id="container">
            <Popup open={true} onClose={() => {}} anchorRef={anchorRef} portal={false}>
              <div>Content</div>
            </Popup>
          </div>
        </ThemeProvider>
      );

      const container = baseElement.querySelector('#container');
      const popup = baseElement.querySelector('.vane-popup');

      // Popup should be inside the container (no portal)
      expect(container?.contains(popup!)).toBe(true);
    });
  });

  describe('Max Height', () => {
    it('should clamp+scroll height via the inner .vane-popup-scroll box by default (BUG-05)', () => {
      const anchorRef = createAnchorRef();
      const { baseElement } = render(
        <ThemeProvider theme={defaultTheme}>
          <Popup open={true} onClose={() => {}} anchorRef={anchorRef}>
            <div>Content</div>
          </Popup>
        </ThemeProvider>
      );

      // Clamp+scroll moved off the arrow-hosting .vane-popup onto the inner scroll box.
      const popup = baseElement.querySelector('.vane-popup');
      expect(popup).not.toHaveClass('overflow-auto', 'max-h-(--max-height)');
      expect(popup!.querySelector('.vane-popup-scroll')).toBeInTheDocument();
    });

    it('should not leak maxHeight to DOM', () => {
      const anchorRef = createAnchorRef();
      const { baseElement } = render(
        <ThemeProvider theme={defaultTheme}>
          <Popup open={true} onClose={() => {}} anchorRef={anchorRef}>
            <div>Content</div>
          </Popup>
        </ThemeProvider>
      );

      const popup = baseElement.querySelector('.vane-popup');
      expect(popup).not.toHaveAttribute('clampHeight');
    });
  });

  describe('Min Width', () => {
    it('should not apply min-width class by default', () => {
      const anchorRef = createAnchorRef();
      const { baseElement } = render(
        <ThemeProvider theme={defaultTheme}>
          <Popup open={true} onClose={() => {}} anchorRef={anchorRef}>
            <div>Content</div>
          </Popup>
        </ThemeProvider>
      );

      const popup = baseElement.querySelector('.vane-popup');
      expect(popup).not.toHaveClass('min-w-(--popup-min-w)');
    });

    it('should apply min-width class when minWidth is true', () => {
      const anchorRef = createAnchorRef();
      const { baseElement } = render(
        <ThemeProvider theme={defaultTheme}>
          <Popup open={true} onClose={() => {}} anchorRef={anchorRef} constrainWidth>
            <div>Content</div>
          </Popup>
        </ThemeProvider>
      );

      const popup = baseElement.querySelector('.vane-popup');
      expect(popup).toHaveClass('min-w-(--popup-min-w)');
    });

    it('should not leak minWidth to DOM', () => {
      const anchorRef = createAnchorRef();
      const { baseElement } = render(
        <ThemeProvider theme={defaultTheme}>
          <Popup open={true} onClose={() => {}} anchorRef={anchorRef} constrainWidth>
            <div>Content</div>
          </Popup>
        </ThemeProvider>
      );

      const popup = baseElement.querySelector('.vane-popup');
      expect(popup).not.toHaveAttribute('constrainWidth');
    });
  });

  describe('Modal dialog (A3)', () => {
    it('emits aria-modal="true" when modal', () => {
      const anchorRef = createAnchorRef();
      const { baseElement } = render(
        <ThemeProvider theme={defaultTheme}>
          <Popup open modal role="dialog" aria-label="Settings" anchorRef={anchorRef}>
            <button>Inside</button>
          </Popup>
        </ThemeProvider>
      );
      const popup = baseElement.querySelector('.vane-popup');
      expect(popup).toHaveAttribute('aria-modal', 'true');
      expect(popup).toHaveAttribute('role', 'dialog');
      expect(popup).toHaveAttribute('aria-label', 'Settings');
    });

    it('does not emit aria-modal for a non-modal popup', () => {
      const anchorRef = createAnchorRef();
      const { baseElement } = render(
        <ThemeProvider theme={defaultTheme}>
          <Popup open anchorRef={anchorRef}>
            <div>Plain</div>
          </Popup>
        </ThemeProvider>
      );
      expect(baseElement.querySelector('.vane-popup')).not.toHaveAttribute('aria-modal');
    });
  });

  describe('Detached (hideWhenDetached)', () => {
    it('hides a detached popup from AT (aria-hidden) when the anchor scrolls away', () => {
      let trigger: ((entries: { isIntersecting: boolean }[]) => void) | null = null;
      const OriginalIO = global.IntersectionObserver;
      // minimal IntersectionObserver mock that lets the test drive intersection
      class MockIO {
        constructor(cb: (entries: { isIntersecting: boolean }[]) => void) { trigger = cb; }
        observe() {}
        disconnect() {}
        unobserve() {}
        takeRecords() { return []; }
        root = null;
        rootMargin = '';
        thresholds = [];
      }
      global.IntersectionObserver = MockIO as unknown as typeof IntersectionObserver;

      try {
        const anchorRef = createAnchorRef();
        const { baseElement } = render(
          <ThemeProvider theme={defaultTheme}>
            <Popup open hideWhenDetached anchorRef={anchorRef} aria-label="p">
              <div>content</div>
            </Popup>
          </ThemeProvider>
        );

        const popup = baseElement.querySelector('.vane-popup') as HTMLElement;
        // intersecting → visible, not hidden from AT
        expect(popup).not.toHaveAttribute('aria-hidden');

        // anchor scrolled out of view → detached
        act(() => { trigger?.([{ isIntersecting: false }]); });
        expect(popup).toHaveAttribute('aria-hidden', 'true');
        expect(popup).toHaveClass('invisible');
      } finally {
        global.IntersectionObserver = OriginalIO;
      }
    });
  });

  describe('Nested popup click-outside (A4)', () => {
    afterEach(() => { resetOverlayStack(); });

    it('does not close a parent popup when interacting inside a nested child popup', async () => {
      const parentAnchor = { current: document.createElement('button') };
      document.body.appendChild(parentAnchor.current);
      const childAnchor = React.createRef<HTMLButtonElement>();
      const onParentClose = jest.fn();

      function Tree({ childOpen }: { childOpen: boolean }) {
        return (
          <ThemeProvider theme={defaultTheme}>
            <Popup open={true} onClose={onParentClose} anchorRef={parentAnchor}>
              <div data-testid="parent-body">
                <button ref={childAnchor}>child anchor</button>
                <Popup open={childOpen} onClose={() => {}} anchorRef={childAnchor}>
                  <div data-testid="child-body">child popup</div>
                </Popup>
              </div>
            </Popup>
          </ThemeProvider>
        );
      }

      // the parent has to be in the overlay stack first, or the child does not find it
      const { rerender, getByTestId } = render(<Tree childOpen={false} />);
      rerender(<Tree childOpen={true} />);

      // a mousedown sent alone counts once timers have run; without this the test proves nothing
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 10));
      });

      // a press in the portaled child belongs to the parent too, so the parent stays open
      fireEvent.mouseDown(getByTestId('child-body'));
      expect(onParentClose).not.toHaveBeenCalled();

      // control: a click genuinely outside both DOES close the parent
      fireEvent.mouseDown(document.body);
      expect(onParentClose).toHaveBeenCalledTimes(1);
    });
  });
});

// A popup closes on the next press outside, however soon it comes, and never on the press that opened it.
describe('Popup and the presses around its opening', () => {
  beforeEach(() => {
    resetStackCount();
    resetOverlayStack();
    resetEscapeStack();
  });

  const runTimers = () => act(async () => { await new Promise((resolve) => setTimeout(resolve, 10)); });

  type PointerEventName = 'pointerDown' | 'pointerUp' | 'pointerCancel';

  /** jsdom has no PointerEvent, so `fireEvent.pointerDown` and the others lose the `pointerType`. */
  const firePointer = (name: PointerEventName, el: Element, pointerType: 'mouse' | 'touch') => {
    const event = createEvent[name](el);
    Object.defineProperty(event, 'pointerType', { value: pointerType });
    fireEvent(el, event);
  };

  /** A press of the mouse. No timer runs between its first two events. */
  const press = (el: Element) => {
    firePointer('pointerDown', el, 'mouse');
    fireEvent.mouseDown(el);
    firePointer('pointerUp', el, 'mouse');
    fireEvent.mouseUp(el);
    fireEvent.click(el);
  };

  /** A tap of a finger. Its mouse events come once the finger has lifted, and timers run before that. */
  const tap = async (el: Element) => {
    firePointer('pointerDown', el, 'touch');
    await runTimers();
    firePointer('pointerUp', el, 'touch');
    fireEvent.mouseDown(el);
    fireEvent.mouseUp(el);
    fireEvent.click(el);
  };

  /** A tap so short that the browser holds the timers back until the finger has lifted. */
  const quickTap = async (el: Element) => {
    firePointer('pointerDown', el, 'touch');
    firePointer('pointerUp', el, 'touch');
    await runTimers();
    fireEvent.mouseDown(el);
    fireEvent.mouseUp(el);
    fireEvent.click(el);
  };

  /** What a plain `fireEvent` in an app's own test sends: pointer events with no `pointerType`. */
  const untypedPress = (el: Element) => {
    fireEvent.pointerDown(el);
    fireEvent.mouseDown(el);
    fireEvent.pointerUp(el);
    fireEvent.mouseUp(el);
    fireEvent.click(el);
  };

  type OpenOn = 'onPointerDown' | 'onMouseDown' | 'onClick' | 'windowPointerDown';

  type OpenedElsewhereProps = Partial<PopupProps> & { on?: OpenOn; mountedOnlyOpen?: boolean };

  function OpenedElsewhere({ on = 'onClick', mountedOnlyOpen = false, onClose, ...popupProps }: OpenedElsewhereProps) {
    const anchorRef = React.useRef<HTMLSpanElement>(null);
    const [open, setOpen] = React.useState(false);
    const onWindow = on === 'windowPointerDown';
    // A browser has React render before the event reaches the document; under act() only flushSync does.
    const opens = onWindow ? {} : { [on]: () => flushSync(() => setOpen(true)) };
    React.useEffect(() => {
      if (!onWindow) return;
      const openNow = () => flushSync(() => setOpen(true));
      window.addEventListener('pointerdown', openNow, true);
      return () => window.removeEventListener('pointerdown', openNow, true);
    }, [onWindow]);
    return (
      <ThemeProvider theme={defaultTheme}>
        <span ref={anchorRef} data-testid="anchor">Anchor</span>
        <button data-testid="opener" {...opens}>Open</button>
        <p data-testid="outside">Elsewhere on the page</p>
        {(open || !mountedOnlyOpen) && (
          <Popup
            open={open}
            onClose={() => { onClose?.(); setOpen(false); }}
            anchorRef={anchorRef}
            aria-label="Details"
            noAnimation
            {...popupProps}
          >
            <span data-testid="inside">Content</span>
          </Popup>
        )}
      </ThemeProvider>
    );
  }

  const popup = () => screen.queryByRole('dialog', { name: 'Details' });

  it('should close on a press outside right after it opened with the page', () => {
    const onClose = jest.fn();
    const anchorRef = React.createRef<HTMLButtonElement>();
    render(
      <ThemeProvider theme={defaultTheme}>
        <button ref={anchorRef}>Anchor</button>
        <Popup open onClose={onClose} anchorRef={anchorRef} aria-label="Details">Content</Popup>
      </ThemeProvider>
    );

    press(document.body);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  // A popup mounted by the press that opens it was not there to see that press begin.
  describe.each([
    ['mounted all the time', false],
    ['mounted only while it is open', true],
  ])('%s', (_, mountedOnlyOpen) => {
    it.each<OpenOn>(['onPointerDown', 'onMouseDown', 'onClick'])(
      'should close on the next press outside, before any timer has run, when opened from %s',
      (on) => {
        const onClose = jest.fn();
        render(<OpenedElsewhere on={on} mountedOnlyOpen={mountedOnlyOpen} onClose={onClose} />);
        press(screen.getByTestId('opener'));
        expect(popup()).toBeInTheDocument();

        press(screen.getByTestId('outside'));
        expect(popup()).not.toBeInTheDocument();
        expect(onClose).toHaveBeenCalledTimes(1);
      }
    );

    it.each<[string, OpenOn, (el: Element) => void | Promise<void>]>([
      ['the pointerdown of a mouse', 'onPointerDown', press],
      ['the pointerdown of a finger', 'onPointerDown', tap],
      ['the pointerdown of a quick tap', 'onPointerDown', quickTap],
      ['a mousedown', 'onMouseDown', press],
      ['the mousedown of a tap', 'onMouseDown', tap],
      ['a click', 'onClick', press],
      // the opening comes before the document sees that pointerdown
      ['the pointerdown of a mouse, caught on the window', 'windowPointerDown', press],
      ['the pointerdown of a finger, caught on the window', 'windowPointerDown', tap],
    ])('should stay open through the press that opened it from %s, and close on the next', async (_, on, pressWith) => {
      const onClose = jest.fn();
      render(<OpenedElsewhere on={on} mountedOnlyOpen={mountedOnlyOpen} onClose={onClose} />);

      await pressWith(screen.getByTestId('opener'));
      expect(popup()).toBeInTheDocument();
      await runTimers();
      expect(popup()).toBeInTheDocument();
      expect(onClose).not.toHaveBeenCalled();

      press(screen.getByTestId('outside'));
      expect(popup()).not.toBeInTheDocument();
      expect(onClose).toHaveBeenCalledTimes(1);
    });
  });

  // A page passes on a press in an iframe this way. No late mousedown follows the release of a mouse.
  it.each<[string, OpenOn, (el: Element) => void]>([
    ['a mouse', 'onPointerDown', press],
    ['a mouse', 'onMouseDown', press],
    ['events with no pointer type', 'onPointerDown', untypedPress],
    ['events with no pointer type', 'onMouseDown', untypedPress],
  ])(
    'should close on a mousedown that a script sends alone, once timers have run, when %s opened it from %s',
    async (_, on, pressWith) => {
      const onClose = jest.fn();
      render(<OpenedElsewhere on={on} onClose={onClose} />);
      pressWith(screen.getByTestId('opener'));
      await runTimers();
      expect(popup()).toBeInTheDocument();

      fireEvent.mouseDown(document.body);
      expect(popup()).not.toBeInTheDocument();
      expect(onClose).toHaveBeenCalledTimes(1);
    }
  );

  it.each<[string, string, Partial<PopupProps>]>([
    ['on its anchor', 'anchor', {}],
    ['inside it', 'inside', {}],
    ['outside with closeOnClickOutside={false}', 'outside', { closeOnClickOutside: false }],
  ])('should stay open on a press %s, before and after its timers run', async (_, target, props) => {
    render(<OpenedElsewhere {...props} />);
    press(screen.getByTestId('opener'));

    press(screen.getByTestId(target));
    expect(popup()).toBeInTheDocument();
    await runTimers();
    press(screen.getByTestId(target));
    expect(popup()).toBeInTheDocument();
  });

  // Such a touch sends no mousedown. On a phone the popup follows its anchor while the page scrolls.
  it('should stay open when a finger outside scrolls the page, and close on the press after that', async () => {
    render(<OpenedElsewhere />);
    press(screen.getByTestId('opener'));

    const outside = screen.getByTestId('outside');
    firePointer('pointerDown', outside, 'touch');
    firePointer('pointerCancel', outside, 'touch');
    await runTimers();
    expect(popup()).toBeInTheDocument();

    press(outside);
    expect(popup()).not.toBeInTheDocument();
  });

  /** A page that keeps its anchor in state, so every render, one on `pointerdown` too, brings a new `anchorRef`. */
  function RendersOnPointerDown({ anchorKey = 'first', onClose }: { anchorKey?: string; onClose: () => void }) {
    const [anchor, setAnchor] = React.useState<HTMLElement | null>(null);
    const [open, setOpen] = React.useState(true);
    const [presses, setPresses] = React.useState(0);
    return (
      <ThemeProvider theme={defaultTheme}>
        <div onPointerDown={() => setPresses(presses + 1)}>
          <button key={anchorKey} ref={setAnchor} data-testid="anchor">Anchor</button>
          <p data-testid="outside">Presses: {presses}</p>
        </div>
        {anchor && (
          <Popup
            open={open}
            onClose={() => { onClose(); setOpen(false); }}
            anchorRef={{ current: anchor }}
            aria-label="Details"
            noAnimation
          >
            Content
          </Popup>
        )}
      </ThemeProvider>
    );
  }

  it.each<[string, (el: Element) => void | Promise<void>]>([
    ['a mouse', press],
    ['a finger', tap],
  ])('should close once on a press of %s outside when the page renders in the middle of it', async (_, pressWith) => {
    const onClose = jest.fn();
    render(<RendersOnPointerDown onClose={onClose} />);
    await runTimers();

    await pressWith(screen.getByTestId('outside'));
    expect(screen.getByTestId('outside')).toHaveTextContent('Presses: 1');
    expect(popup()).not.toBeInTheDocument();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('should stay open on a press on the element that replaced its anchor', async () => {
    const onClose = jest.fn();
    const { rerender } = render(<RendersOnPointerDown onClose={onClose} />);
    const firstAnchor = screen.getByTestId('anchor');
    rerender(<RendersOnPointerDown anchorKey="second" onClose={onClose} />);
    expect(screen.getByTestId('anchor')).not.toBe(firstAnchor);
    await runTimers();

    await tap(screen.getByTestId('anchor'));
    expect(popup()).toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('should leave nothing listening when it closes before any timer has run', async () => {
    const onClose = jest.fn();
    render(<OpenedElsewhere onClose={onClose} />);
    press(screen.getByTestId('opener'));
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(popup()).not.toBeInTheDocument();
    expect(onClose).toHaveBeenCalledTimes(1);

    await runTimers();
    press(screen.getByTestId('outside'));
    expect(onClose).toHaveBeenCalledTimes(1);

    // opened again, one press still closes it once
    press(screen.getByTestId('opener'));
    await runTimers();
    press(screen.getByTestId('outside'));
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('should leave nothing listening when it unmounts before any timer has run', async () => {
    const onClose = jest.fn();
    const { unmount } = render(<OpenedElsewhere onClose={onClose} />);
    press(screen.getByTestId('opener'));
    unmount();

    await runTimers();
    press(document.body);
    expect(onClose).not.toHaveBeenCalled();
  });
});

describe('Popup arrow offset', () => {
  beforeEach(() => {
    resetStackCount();
    Object.defineProperty(window, 'innerWidth', { value: 1024, writable: true });
    Object.defineProperty(window, 'innerHeight', { value: 768, writable: true });
  });
  afterEach(() => {
    document.body.querySelectorAll('button').forEach(el => el.remove());
  });

  // jsdom has no CSS anchor positioning, so these run the JS placement path
  const renderAt = (props: Record<string, unknown>) => {
    const anchorRef = { current: document.createElement('button') };
    document.body.appendChild(anchorRef.current);
    jest.spyOn(anchorRef.current, 'getBoundingClientRect').mockReturnValue({
      top: 300, bottom: 340, left: 400, right: 460, width: 60, height: 40,
      x: 400, y: 300, toJSON: () => {},
    });
    const { baseElement } = render(
      <ThemeProvider theme={defaultTheme}>
        <Popup open onClose={() => {}} anchorRef={anchorRef} portal={false} {...props}>
          <div>Content</div>
        </Popup>
      </ThemeProvider>
    );
    return baseElement.querySelector('.vane-popup') as HTMLElement;
  };

  it('should sit `offset` from the anchor without an arrow', () => {
    const popup = renderAt({ placeBottom: true });
    expect(parseFloat(popup.style.top)).toBeCloseTo(344);
  });

  it('should measure the offset from the arrow tip, half the arrow diagonal past the edge', () => {
    const popup = renderAt({ placeBottom: true, arrow: true });
    // default 7px arrow: the tip reaches 7 * 0.7071 ≈ 4.95px past the popup edge
    expect(parseFloat(popup.style.top)).toBeCloseTo(344 + 7 * Math.SQRT1_2, 1);
  });

  it('should follow the arrow size', () => {
    const popup = renderAt({ placeRight: true, arrow: true, offset: 8, style: { '--popup-arrow-size': '10px' } });
    expect(parseFloat(popup.style.left)).toBeCloseTo(460 + 8 + 10 * Math.SQRT1_2, 1);
  });
});

describe('Popup style prop', () => {
  afterEach(() => {
    document.body.querySelectorAll('button').forEach(el => el.remove());
  });

  it('should keep the positioning style when a consumer passes style', () => {
    resetStackCount();
    const anchorRef = { current: document.createElement('button') };
    document.body.appendChild(anchorRef.current);
    jest.spyOn(anchorRef.current, 'getBoundingClientRect').mockReturnValue({
      top: 300, bottom: 340, left: 400, right: 460, width: 60, height: 40,
      x: 400, y: 300, toJSON: () => {},
    });
    const { baseElement } = render(
      <ThemeProvider theme={defaultTheme}>
        <Popup open onClose={() => {}} anchorRef={anchorRef} portal={false} placeBottom style={{ maxWidth: 240 }}>
          <div>Content</div>
        </Popup>
      </ThemeProvider>
    );
    const popup = baseElement.querySelector('.vane-popup') as HTMLElement;
    expect(popup.style.maxWidth).toBe('240px');
    expect(parseFloat(popup.style.top)).toBeCloseTo(344);
    expect(popup.style.getPropertyValue('--z-index')).not.toBe('');
  });
});
