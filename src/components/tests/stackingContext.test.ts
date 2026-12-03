import { renderHook } from '@testing-library/react';
import { useStackingContext, resetStackCount } from '../utils/stackingContext';

describe('useStackingContext', () => {
  beforeEach(() => { resetStackCount(); });

  it('should return base z-index for overlay layer', () => {
    const { result } = renderHook(() => useStackingContext(true, 'overlay'));
    expect(result.current).toBe(201);
  });

  it('should return base z-index for modal layer', () => {
    const { result } = renderHook(() => useStackingContext(true, 'modal'));
    expect(result.current).toBe(201);
  });

  it('should return base z-index for popup layer', () => {
    const { result } = renderHook(() => useStackingContext(true, 'popup'));
    expect(result.current).toBe(301);
  });

  it('should default to overlay layer when no layer specified', () => {
    const { result } = renderHook(() => useStackingContext(true));
    expect(result.current).toBe(201);
  });

  it('should keep a later element above an earlier one across layers (newest on top)', () => {
    const { result: first } = renderHook(() => useStackingContext(true, 'overlay'));
    const { result: second } = renderHook(() => useStackingContext(true, 'popup'));

    // First: overlay floor (200) + 1 = 201
    expect(first.current).toBe(201);
    // Second: popup floor (300) wins over (prev max 201 + 1) → 301, still above first
    expect(second.current).toBe(301);
    expect(second.current).toBeGreaterThan(first.current);
  });

  it('B9: a modal opened AFTER a popup sits above it (no layer-floor inversion)', () => {
    // popup opens first — would historically pin to its higher floor (300) and
    // stay above any later modal (floor 200). Newest-on-top must win instead.
    const { result: popup } = renderHook(() => useStackingContext(true, 'popup'));
    const { result: modal } = renderHook(() => useStackingContext(true, 'modal'));

    expect(modal.current).toBeGreaterThan(popup.current);
  });

  it('should reset the counter when the last open element unmounts', () => {
    const { unmount: unmountFirst } = renderHook(() => useStackingContext(true, 'overlay'));
    // openCount is 1, stackCounter is 1

    unmountFirst();
    // last open element closed, so stackCounter resets to 0

    const { result } = renderHook(() => useStackingContext(true, 'overlay'));
    // Should be 200 + 1 = 201 (counter reset to 0, then incremented)
    expect(result.current).toBe(201);
  });

  it('should return base value when closed', () => {
    const { result } = renderHook(() => useStackingContext(false, 'popup'));
    expect(result.current).toBe(300);
  });

  it('should give a newly opened element a higher z-index than a still-open one (open A → open B → close A → open C)', () => {
    const { unmount: closeA } = renderHook(() => useStackingContext(true, 'popup'));
    const { result: b } = renderHook(() => useStackingContext(true, 'popup'));
    expect(b.current).toBe(302);

    // closing A must not let the next element collide with (or undercut) B
    closeA();
    const { result: c } = renderHook(() => useStackingContext(true, 'popup'));

    expect(c.current).toBeGreaterThan(b.current);
    expect(c.current).toBe(303);
  });

  it('should reset the counter only when every element has closed', () => {
    const { unmount: closeA } = renderHook(() => useStackingContext(true, 'overlay'));
    const { result: b, unmount: closeB } = renderHook(() => useStackingContext(true, 'overlay'));
    expect(b.current).toBe(202);

    // B still open — counter must stay monotonic
    closeA();
    const { result: c, unmount: closeC } = renderHook(() => useStackingContext(true, 'overlay'));
    expect(c.current).toBe(203);

    // everything closed — counter resets so values don't grow unbounded
    closeB();
    closeC();
    const { result: fresh } = renderHook(() => useStackingContext(true, 'overlay'));
    expect(fresh.current).toBe(201);
  });

  it('should update when open changes', () => {
    let open = false;
    const { result, rerender } = renderHook(() => useStackingContext(open, 'overlay'));

    expect(result.current).toBe(200); // closed = base

    open = true;
    rerender();
    expect(result.current).toBe(201); // open = base + 1
  });
});

describe('useStackingContext style reads', () => {
  beforeEach(() => { resetStackCount(); });
  afterEach(() => { jest.restoreAllMocks(); });

  it('does not read computed styles for an element that mounts closed', () => {
    const spy = jest.spyOn(window, 'getComputedStyle');
    renderHook(() => useStackingContext(false, 'modal'));
    renderHook(() => useStackingContext(false, 'popup'));
    renderHook(() => useStackingContext(false, 'overlay'));
    expect(spy).not.toHaveBeenCalled();
  });

  it('reads the layer variable when the element opens and again when it closes', () => {
    const spy = jest.spyOn(window, 'getComputedStyle');
    let open = false;
    const { result, rerender } = renderHook(() => useStackingContext(open, 'modal'));
    expect(spy).not.toHaveBeenCalled();

    open = true;
    rerender();
    expect(result.current).toBe(201);
    expect(spy).toHaveBeenCalledTimes(1);

    // a closing element stays mounted while it animates out, back at the base value
    open = false;
    rerender();
    expect(result.current).toBe(200);
    expect(spy).toHaveBeenCalledTimes(2);
  });

  it('uses the layer variable for the base value', () => {
    document.documentElement.style.setProperty('--z-modal', '500');
    try {
      let open = true;
      const { result, rerender } = renderHook(() => useStackingContext(open, 'modal'));
      expect(result.current).toBe(501);
      open = false;
      rerender();
      expect(result.current).toBe(500);
    } finally {
      document.documentElement.style.removeProperty('--z-modal');
    }
  });
});
