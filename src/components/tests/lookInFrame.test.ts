import { lookInFrame, stopLooking, type Look } from '../ui/popup/lookInFrame';

// A popup that closed in the frame's render has cleaned up, so it must not be looked at once more.
describe('lookInFrame: popups looked at in one frame', () => {
  const NAMES = ['first', 'second', 'third'] as const;
  type Name = (typeof NAMES)[number];
  let looked: Name[];
  let looks: Record<Name, Look>;
  /** What the change of a popup does, once. */
  let changes: Partial<Record<Name, () => void>>;
  /** Draws a frame and returns who was looked at in it. */
  const frame = () => {
    looked = [];
    jest.advanceTimersByTime(16);
    return looked;
  };

  beforeEach(() => {
    jest.useFakeTimers();
    changes = {};
    looks = Object.fromEntries(NAMES.map((name): [Name, Look] => [name, () => {
      looked.push(name);
      const change = changes[name];
      delete changes[name];
      return change;
    }])) as Record<Name, Look>;
    NAMES.forEach((name) => lookInFrame(looks[name]));
  });
  afterEach(() => {
    NAMES.forEach((name) => stopLooking(looks[name]));
    jest.runOnlyPendingTimers();
    jest.useRealTimers();
  });

  it('should look at all of them again after one has changed, and then no more', () => {
    changes.first = () => {};
    expect(frame()).toEqual(NAMES);
    expect(frame()).toEqual(NAMES);
    expect(frame()).toEqual([]);
  });

  it.each([
    ['a later one', 'first', ['third'], ['first', 'second']],
    ['an earlier one', 'third', ['first'], ['second', 'third']],
    ['itself', 'second', ['second'], ['first', 'third']],
    ['all of them', 'first', ['first', 'second', 'third'], []],
  ] as const)('should never look again at one that stopped while the change of another was rendered: it stops %s', (_, by, stopped, others) => {
    changes[by] = () => stopped.forEach((name) => stopLooking(looks[name]));
    expect(frame()).toEqual(NAMES);
    expect(frame()).toEqual(others);
    expect(frame()).toEqual([]);
  });
});
