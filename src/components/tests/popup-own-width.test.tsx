import '@testing-library/jest-dom';
import { render } from '@testing-library/react';

import { Popup } from '../../index';
import { hasOwnPopupWidth } from '../ui/popup/Popup';
import { resetStackCount } from '../utils/stackingContext';

// A fit-width popup grows its scroll box to the width of its content, up to half the screen
// (rules.css), so it does not shrink into the sliver beside a trigger at a screen edge. A popup
// given a width of its own (matchWidth, a width or max-width in its style or class) must keep that
// width, or its content runs past it: `data-own-width` turns the rule off.

let warn: jest.SpyInstance;
beforeAll(() => {
  const original = console.warn;
  warn = jest.spyOn(console, 'warn').mockImplementation((...args: unknown[]) => {
    if (!String(args[0]).includes('has no accessible name')) original(...args);
  });
});
afterAll(() => warn.mockRestore());
beforeEach(() => resetStackCount());
afterEach(() => document.body.querySelectorAll('button').forEach((el) => el.remove()));

function renderPopup(props: Record<string, unknown>) {
  const anchorRef = { current: document.createElement('button') };
  document.body.appendChild(anchorRef.current);
  const { baseElement } = render(
    <Popup open onClose={() => {}} anchorRef={anchorRef} aria-label="Notes" {...props}>
      <div>Content</div>
    </Popup>,
  );
  return baseElement.querySelector('.vane-popup') as HTMLElement;
}

describe('Popup with a width of its own', () => {
  it.each([
    ['matchWidth', { matchWidth: true }],
    ['a width in style', { style: { width: '16rem' } }],
    ['a max-width in style', { style: { maxWidth: 320 } }],
    ['a logical width in style', { style: { inlineSize: '20rem' } }],
    ['a max-width class', { className: 'max-w-xs' }],
    ['a responsive max-width class', { className: 'shadow md:max-w-sm' }],
  ])('marks a popup with %s', (_, props) => {
    expect(renderPopup(props)).toHaveAttribute('data-own-width');
  });

  it.each([
    ['no width', {}],
    ['a style without a width', { style: { zIndex: 3 } }],
    ['a class without a max-width', { className: 'shadow-lg' }],
    ['a min-width in style', { style: { minWidth: '10rem' } }],
  ])('leaves a popup with %s to the width of its content', (_, props) => {
    expect(renderPopup(props)).not.toHaveAttribute('data-own-width');
  });

  it('reads the width props a consumer can set', () => {
    expect(hasOwnPopupWidth(false, { maxInlineSize: '30ch' }, undefined)).toBe(true);
    expect(hasOwnPopupWidth(false, { width: '' }, undefined)).toBe(false);
    expect(hasOwnPopupWidth(false, undefined, '!max-w-[20rem]')).toBe(true);
    expect(hasOwnPopupWidth(false, undefined, 'min-w-40')).toBe(false);
  });
});
