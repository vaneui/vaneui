import { ComponentCategories, ComponentKeys } from '../../index';
import * as categoryBuilders from '../ui/props/categoryBuilders';
import * as keys from '../ui/props/keys';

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

  it('the shared lists of categories hold only categories, and no old name that nothing reads', () => {
    const lists = Object.entries(categoryBuilders).filter(([, list]) => Array.isArray(list));
    expect(lists.length).toBeGreaterThan(30);
    for (const [name, list] of lists) expect({ name, unknown: (list as readonly string[]).filter(c => !(c in ComponentKeys)) }).toEqual({ name, unknown: [] });
    // no entry point exports these, so nobody can use the old names either
    const old = ['BASIC_LAYOUT_CATEGORIES', 'FLEX_LAYOUT_CATEGORIES', 'INTERACTIVE_CATEGORIES'];
    expect(old.filter(name => name in categoryBuilders)).toEqual([]);
    expect(old.filter(name => name in keys)).toEqual([]);
  });
});
