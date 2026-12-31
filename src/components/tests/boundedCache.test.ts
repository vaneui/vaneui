import { createBoundedCache } from '../utils/boundedCache';
import { seeded } from './utils/seeded';

const LIMITS = [1, 2, 3, 7, 50];

/** The keys the cache still answers for. Reading may drop entries but never brings one back. */
const heldOf = (cache: { get(key: string): unknown }, keys: readonly string[]) =>
  keys.filter(key => cache.get(key) !== undefined);

describe('createBoundedCache', () => {
  it('gives back what was stored, and nothing for a key it never saw', () => {
    const cache = createBoundedCache<number>(10);
    expect(cache.get('a')).toBeUndefined();
    cache.set('a', 1);
    cache.set('b', 2);
    expect(cache.get('a')).toBe(1);
    expect(cache.get('b')).toBe(2);
    expect(cache.get('c')).toBeUndefined();
  });

  it('keeps the last value of a key', () => {
    const cache = createBoundedCache<string>(10);
    cache.set('a', 'first');
    cache.set('a', 'second');
    expect(cache.get('a')).toBe('second');
  });

  it.each([['an empty string', ''], ['zero', 0], ['false', false], ['null', null]])('keeps %s as a value', (_name, value) => {
    const cache = createBoundedCache<unknown>(10);
    cache.set('a', value);
    expect(cache.get('a')).toBe(value);
  });

  // a className is the app's own text, and these name something on every plain object
  it.each(['__proto__', 'constructor', 'toString', 'hasOwnProperty', 'valueOf', ''])('treats %j as any other key', (key) => {
    const cache = createBoundedCache<string>(10);
    expect(cache.get(key)).toBeUndefined();
    cache.set(key, 'own');
    expect(cache.get(key)).toBe('own');
  });

  it('shares nothing between two caches', () => {
    const one = createBoundedCache<number>(10);
    const other = createBoundedCache<number>(10);
    one.set('a', 1);
    expect(other.get('a')).toBeUndefined();
  });

  it.each(LIMITS)('never holds more than twice its limit of %i', (limit) => {
    const cache = createBoundedCache<number>(limit);
    const keys = Array.from({ length: limit * 20 }, (_, i) => `key-${i}`);
    keys.forEach((key, i) => cache.set(key, i));
    expect(heldOf(cache, keys).length).toBeLessThanOrEqual(2 * limit);
    // also when the same keys are read and written over and over
    for (let round = 0; round < 3; round++) keys.forEach((key, i) => { cache.get(key); cache.set(key, i); });
    expect(heldOf(cache, keys).length).toBeLessThanOrEqual(2 * limit);
  });

  it.each(LIMITS)('with a limit of %i keeps the last entries read or written, and never an old value', (limit) => {
    const random = seeded(limit);
    const cache = createBoundedCache<number>(limit);
    const latest = new Map<string, number>();
    /** Every key by its last use, the newest at the end. */
    let used: string[] = [];
    const use = (key: string) => { used = [...used.filter(other => other !== key), key]; };
    const wrong: string[] = [];

    for (let step = 0; step < 4000; step++) {
      const key = `key-${random.below(limit * 3 + 2)}`;
      if (random.chance(0.4)) {
        cache.set(key, step);
        latest.set(key, step);
        use(key);
        continue;
      }
      const isRecent = used.slice(-limit).includes(key);
      const value = cache.get(key);
      if (isRecent && value === undefined) wrong.push(`step ${step}: ${key} is gone, though among the last ${limit}`);
      if (value !== undefined && value !== latest.get(key)) wrong.push(`step ${step}: ${key} is ${value}, not ${latest.get(key)}`);
      if (value !== undefined) use(key);
    }
    expect(wrong.slice(0, 5)).toEqual([]);
  });

  it('keeps an entry in use while thousands of others come and go', () => {
    const cache = createBoundedCache<string>(20);
    cache.set('hot', 'kept');
    for (let i = 0; i < 5000; i++) {
      cache.set(`once-${i}`, 'x');
      if (cache.get('hot') !== 'kept') throw new Error(`gone after ${i} others`);
    }
    expect(cache.get('once-0')).toBeUndefined();
  });
});
