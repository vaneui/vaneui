import '@testing-library/jest-dom';
import { render } from '@testing-library/react';

import { Modal, ThemeProvider, defaultTheme } from '../../index';
import type { ModalProps } from '../../index';

type ScrimProps = NonNullable<ModalProps['overlayProps']>;

// The Modal draws its scrim itself, so a prop that steers an Overlay does nothing there and ends up in the markup.
describe('Modal overlayProps', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('does not take the props that only an Overlay of its own can use', () => {
    const rejected: ScrimProps[] = [
      // @ts-expect-error the Modal's own `open` decides
      { open: false },
      // @ts-expect-error the Modal's own `onClose` is called
      { onClose: () => {} },
      // @ts-expect-error the Modal's own `portal` decides
      { portal: false },
      // @ts-expect-error the Modal's own `keepMounted` decides
      { keepMounted: true },
      // @ts-expect-error the Modal's own `noAnimation` decides
      { noAnimation: true },
      // @ts-expect-error the Modal's own `transitionDuration` decides
      { transitionDuration: 100 },
      // @ts-expect-error the Modal's own `onEnterComplete` is called
      { onEnterComplete: () => {} },
      // @ts-expect-error the Modal's own `onExitComplete` is called
      { onExitComplete: () => {} },
    ];
    expect(rejected).toHaveLength(8);
  });

  it('takes what styles, names and listens to the scrim', () => {
    const onMouseEnter = jest.fn();
    const accepted: ScrimProps = {
      backdropBlur: true,
      transparent: true,
      className: 'my-scrim',
      style: { opacity: 0.9 },
      id: 'scrim',
      onMouseEnter,
      onClick: () => {},
    };
    const error = jest.spyOn(console, 'error').mockImplementation(() => {});
    render(
      <ThemeProvider theme={defaultTheme}>
        <Modal open title="Terms" overlayProps={accepted}>You agree to pay.</Modal>
      </ThemeProvider>
    );
    const scrim = document.getElementById('scrim');
    expect(scrim).toHaveClass('my-scrim', 'vane-overlay');
    expect(scrim).toHaveStyle({ opacity: '0.9' });
    expect(error).not.toHaveBeenCalled();
  });
});
