import { ComponentCategories } from '../../index';

// A category listed twice renders its props twice in the docs table and gives React duplicate keys.

describe('Component categories', () => {
  it('should list every component', () => {
    expect(Object.keys(ComponentCategories).length).toBeGreaterThan(40);
  });

  it('should name each category at most once per component', () => {
    const offenders: string[] = [];

    for (const [key, cats] of Object.entries(ComponentCategories)) {
      const seen = new Set<string>();
      const duplicated = new Set<string>();
      for (const category of cats as readonly string[]) {
        if (seen.has(category)) duplicated.add(category);
        seen.add(category);
      }
      if (duplicated.size) offenders.push(`${key}: ${[...duplicated].sort().join(', ')}`);
    }

    expect(offenders).toEqual([]);
  });
});
