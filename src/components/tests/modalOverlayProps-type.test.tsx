import '@testing-library/jest-dom';
import { render } from '@testing-library/react';

import { Modal, ThemeProvider, defaultTheme } from '../../index';
import type { ModalProps } from '../../index';
import type { NO_EFFECT_ON_SCRIM } from './utils/noEffectProps';

type ScrimProps = NonNullable<ModalProps['overlayProps']>;

// The Modal draws its scrim itself, so a prop that steers an Overlay does nothing there, but an app that has it compiles.
describe('Modal overlayProps', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  /** Each with the values an app can give it. The name is missing from the type while a line does not compile. */
  const steering: { [Name in typeof NO_EFFECT_ON_SCRIM[number]]: ScrimProps[] } = {
    open: [{ open: true }, { open: false }],
    onClose: [{ onClose: jest.fn() }],
    portal: [{ portal: true }, { portal: false }],
    keepMounted: [{ keepMounted: true }, { keepMounted: false }],
    noAnimation: [{ noAnimation: true }, { noAnimation: false }],
    transitionDuration: [{ transitionDuration: 100 }, { transitionDuration: 0 }],
    onEnterComplete: [{ onEnterComplete: jest.fn() }],
    onExitComplete: [{ onExitComplete: jest.fn() }],
  };

  it('takes the props that only an Overlay of its own can use', () => {
    expect(Object.values(steering).flat()).toHaveLength(13);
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
