import * as fs from 'fs';
import * as path from 'path';
import { ComponentKeys, PropDescriptions, getPropDescription, getCategoryDescription, getCategoryName } from '../ui/props';

describe('PropDescriptions', () => {

  describe('All categories have descriptions', () => {
    const categoryKeys = Object.keys(ComponentKeys) as (keyof typeof ComponentKeys)[];

    it.each(categoryKeys)('category "%s" should exist in PropDescriptions', (category) => {
      expect(PropDescriptions[category]).toBeDefined();
      expect(PropDescriptions[category].name).toBeTruthy();
      expect(PropDescriptions[category].description).toBeTruthy();
      expect(PropDescriptions[category].props).toBeDefined();
    });
  });

  describe('All props within each category have descriptions', () => {
    const categoryKeys = Object.keys(ComponentKeys) as (keyof typeof ComponentKeys)[];

    categoryKeys.forEach(category => {
      describe(`Category: ${category}`, () => {
        const props = ComponentKeys[category];

        it.each(props)('prop "%s" should have a description', (prop) => {
          const description = PropDescriptions[category]?.props[prop];
          expect(description).toBeDefined();
          expect(description?.description).toBeTruthy();
          expect(typeof description?.description).toBe('string');
          expect(description?.description.length).toBeGreaterThan(0);
        });
      });
    });
  });

  describe('No orphaned props in PropDescriptions', () => {
    const categoryKeys = Object.keys(PropDescriptions);

    categoryKeys.forEach(category => {
      describe(`Category: ${category}`, () => {
        it('should only contain props that exist in ComponentKeys', () => {
          const propDescriptionKeys = Object.keys(PropDescriptions[category].props);
          const componentKeyProps = ComponentKeys[category as keyof typeof ComponentKeys] as readonly string[];

          propDescriptionKeys.forEach(prop => {
            expect(componentKeyProps).toContain(prop);
          });
        });
      });
    });
  });

  describe('CategoryDescription structure', () => {
    it('should have correct structure for each category', () => {
      Object.entries(PropDescriptions).forEach(([_key, value]) => {
        expect(value).toHaveProperty('name');
        expect(value).toHaveProperty('description');
        expect(value).toHaveProperty('props');

        expect(typeof value.name).toBe('string');
        expect(typeof value.description).toBe('string');
        expect(typeof value.props).toBe('object');
      });
    });

    it('category names should be properly formatted (Title Case)', () => {
      Object.values(PropDescriptions).forEach(category => {
        // Name should start with uppercase
        expect(category.name[0]).toBe(category.name[0].toUpperCase());
        // Name should not be empty
        expect(category.name.length).toBeGreaterThan(0);
      });
    });
  });

  describe('Helper functions', () => {
    describe('getPropDescription', () => {
      it('should return description for valid category and prop', () => {
        expect(getPropDescription('size', 'xs')).toBe('Extra small size');
        expect(getPropDescription('size', 'md')).toBe('Medium size (default)');
        expect(getPropDescription('shape', 'pill')).toBe('Fully rounded corners (circular)');
      });

      it('should return undefined for invalid category', () => {
        expect(getPropDescription('invalidCategory', 'xs')).toBeUndefined();
      });

      it('should return undefined for invalid prop', () => {
        expect(getPropDescription('size', 'invalidProp')).toBeUndefined();
      });
    });

    describe('getCategoryDescription', () => {
      it('should return description for valid category', () => {
        expect(getCategoryDescription('size')).toBe('Size props for controlling component dimensions');
        expect(getCategoryDescription('shape')).toBe('Shape props for controlling component border radius');
      });

      it('should return undefined for invalid category', () => {
        expect(getCategoryDescription('invalidCategory')).toBeUndefined();
      });
    });

    describe('getCategoryName', () => {
      it('should return name for valid category', () => {
        expect(getCategoryName('size')).toBe('Size');
        expect(getCategoryName('fontWeight')).toBe('Font Weight');
        expect(getCategoryName('flexDirection')).toBe('Flex Direction');
      });

      it('should return undefined for invalid category', () => {
        expect(getCategoryName('invalidCategory')).toBeUndefined();
      });
    });
  });

  describe('Completeness check', () => {
    it('should have the same number of categories as ComponentKeys', () => {
      const componentKeysCount = Object.keys(ComponentKeys).length;
      const propDescriptionsCount = Object.keys(PropDescriptions).length;
      expect(propDescriptionsCount).toBe(componentKeysCount);
    });

    it('should have descriptions for all props across all categories', () => {
      let totalPropsInComponentKeys = 0;
      let totalPropsInDescriptions = 0;

      Object.keys(ComponentKeys).forEach(category => {
        const props = ComponentKeys[category as keyof typeof ComponentKeys];
        totalPropsInComponentKeys += props.length;
      });

      Object.values(PropDescriptions).forEach(category => {
        totalPropsInDescriptions += Object.keys(category.props).length;
      });

      expect(totalPropsInDescriptions).toBe(totalPropsInComponentKeys);
    });

    it('each prop description should be non-empty and meaningful', () => {
      Object.entries(PropDescriptions).forEach(([_categoryKey, category]) => {
        Object.entries(category.props).forEach(([propKey, prop]) => {
          // Description should be at least 5 characters (meaningful)
          expect(prop.description.length).toBeGreaterThanOrEqual(5);
          // Description should not be just the prop name
          expect(prop.description.toLowerCase()).not.toBe(propKey.toLowerCase());
        });
      });
    });
  });

  describe('Specific category validations', () => {
    it('appearance category should have all color appearances', () => {
      const expectedAppearances = ['primary', 'accent', 'secondary', 'tertiary', 'success', 'danger', 'warning', 'info'];
      const appearanceProps = Object.keys(PropDescriptions.appearance.props);

      expectedAppearances.forEach(appearance => {
        expect(appearanceProps).toContain(appearance);
      });
    });

    it('size category should have all size variants', () => {
      const expectedSizes = ['xs', 'sm', 'md', 'lg', 'xl'];
      const sizeProps = Object.keys(PropDescriptions.size.props);

      expectedSizes.forEach(size => {
        expect(sizeProps).toContain(size);
      });
    });

    it('variant category should have filled and outline', () => {
      const variantProps = Object.keys(PropDescriptions.variant.props);
      expect(variantProps).toContain('filled');
      expect(variantProps).toContain('outline');
    });

    it('shape category should have rounded, pill, and sharp', () => {
      const shapeProps = Object.keys(PropDescriptions.shape.props);
      expect(shapeProps).toContain('rounded');
      expect(shapeProps).toContain('pill');
      expect(shapeProps).toContain('sharp');
    });
  });
});

// ── What the descriptions tell a reader ───────────────────────────────────────────────────────
//
// The descriptions are the text of the docs' props tables and of the editor's hover card. A reader
// takes them at their word, so each one has to be true of what the prop paints.


const TOKENS_CSS = fs.readFileSync(path.resolve(__dirname, '../css/tokens.css'), 'utf8');

/** The first `@theme` declaration of a token (the light scheme), as an OKLCH lightness, chroma and hue. */
function oklchOf(name: string): { l: number; c: number; h: number } {
  const resolve = (value: string, depth = 0): string => {
    const ref = value.match(/^var\((--[\w-]+)\)$/);
    if (!ref || depth > 8) return value;
    const decl = TOKENS_CSS.match(new RegExp(`^\\s*${ref[1]}:\\s*([^;]+);`, 'm'));
    if (!decl) throw new Error(`${ref[1]} is not declared in tokens.css`);
    return resolve(decl[1].trim(), depth + 1);
  };
  const decl = TOKENS_CSS.match(new RegExp(`^\\s*${name}:\\s*([^;]+);`, 'm'));
  if (!decl) throw new Error(`${name} is not declared in tokens.css`);
  const value = resolve(decl[1].trim());
  const m = value.match(/^oklch\(\s*([\d.]+)%\s+([\d.]+)\s+([\d.]+)\s*\)$/);
  if (!m) throw new Error(`${name} resolves to ${value}, not an oklch() color`);
  return { l: parseFloat(m[1]), c: parseFloat(m[2]), h: parseFloat(m[3]) };
}

/**
 * The OKLCH hues a color word stands for, in degrees (a band may wrap past 360). A neutral word
 * stands for no hue at all: the token has to be a gray (chroma below 0.02).
 */
const HUE_WORDS: Record<string, Array<[number, number]>> = {
  red: [[0, 40], [345, 360]],
  rose: [[0, 22], [340, 360]],
  pink: [[340, 360], [0, 10]],
  crimson: [[0, 30], [345, 360]],
  orange: [[35, 65]],
  amber: [[55, 90]],
  yellow: [[60, 110]],
  gold: [[60, 100]],
  lime: [[110, 135]],
  green: [[125, 175]],
  emerald: [[150, 175]],
  teal: [[170, 200]],
  cyan: [[195, 235]],
  sky: [[220, 245]],
  blue: [[235, 275]],
  indigo: [[265, 285]],
  violet: [[280, 300]],
  purple: [[285, 315]],
  fuchsia: [[315, 340]],
  magenta: [[315, 345]],
};
const NEUTRAL_WORDS = ['gray', 'grey', 'neutral', 'ink', 'black', 'white', 'charcoal', 'slate'];
const TONE_WORDS = ['light', 'lighter', 'lightest', 'dark', 'darker', 'darkest', 'muted', 'soft', 'softer', 'strong', 'deep', 'pale', 'mid', 'medium', 'quiet', 'quieter'];
const COLOR_APPEARANCES = ['accent', 'success', 'danger', 'warning', 'info'] as const;
const NEUTRAL_APPEARANCES = ['primary', 'secondary', 'tertiary'] as const;

const wordsOf = (text: string) => text.toLowerCase().match(/[a-z]+/g) ?? [];
const inBand = (h: number, bands: Array<[number, number]>) => bands.some(([a, b]) => h >= a && h <= b);

describe('Prop descriptions: what they say is true', () => {
  const appearance = PropDescriptions.appearance.props;

  describe('every appearance names its color, and the color it names is the one it paints', () => {
    it.each([...COLOR_APPEARANCES, ...NEUTRAL_APPEARANCES])('%s', (name) => {
      const description = appearance[name].description;
      const token = oklchOf(`--color-text-${name}`);
      const words = wordsOf(description).filter(w => w in HUE_WORDS || NEUTRAL_WORDS.includes(w));
      expect({ description, namesAColor: words.length > 0 }).toEqual({ description, namesAColor: true });
      for (const word of words) {
        if (NEUTRAL_WORDS.includes(word)) {
          expect({ word, chroma: token.c < 0.02 }).toEqual({ word, chroma: true });
        } else {
          expect({ word, hue: token.h, chromatic: token.c >= 0.02, fits: inBand(token.h, HUE_WORDS[word]) })
            .toEqual({ word, hue: token.h, chromatic: true, fits: true });
        }
      }
    });
  });

  it('accent is described as the blue it paints, not rose', () => {
    const description = appearance.accent.description;
    expect(description).toMatch(/\bblue\b/i);
    expect(description).not.toMatch(/\b(rose|pink|red)\b/i);
  });

  it('primary, secondary and tertiary are told apart: each a neutral, each in words of its own', () => {
    const phrase = (name: string) => wordsOf(appearance[name].description)
      .filter(w => NEUTRAL_WORDS.includes(w) || TONE_WORDS.includes(w))
      .join(' ');
    const phrases = Object.fromEntries(NEUTRAL_APPEARANCES.map(name => [name, phrase(name)]));
    for (const name of NEUTRAL_APPEARANCES) {
      expect({ name, phrase: phrases[name], neutral: /\b(neutral|gray|grey|ink)\b/.test(phrases[name]) })
        .toEqual({ name, phrase: phrases[name], neutral: true });
    }
    expect({ phrases, distinct: new Set(Object.values(phrases)).size }).toEqual({ phrases, distinct: 3 });
  });

  describe('NavLink indicators describe both shapes they draw', () => {
    const indicator = PropDescriptions.indicator;

    it('indicatorStart: a 3px bar on a rounded item, and on a sharp item a 1px rail with a 2px mark', () => {
      const description = indicator.props.indicatorStart.description;
      expect(description).toMatch(/\bsharp\b/i);
      expect(description).toMatch(/\b(rounded|squircle|pill|other shape|any other|not sharp|non-sharp)\b/i);
      expect(description).toMatch(/\b3px\b/);
      expect(description).toMatch(/\b1px\b/);
      expect(description).toMatch(/\b2px\b/);
    });

    it('indicatorBottom: a 2px bar under the label, and a 2px bar on the bottom edge of a sharp item; never 1px', () => {
      const description = indicator.props.indicatorBottom.description;
      expect(description).toMatch(/\bsharp\b/i);
      expect(description).toMatch(/\b(rounded|squircle|pill|other shape|any other|not sharp|non-sharp)\b/i);
      expect(description).toMatch(/\b2px\b/);
      expect(description).not.toMatch(/\b1px\b/);
    });

    it('the category does not say every indicator is an inset shadow (only a sharp item draws one)', () => {
      const description = indicator.description;
      if (/shadow/i.test(description)) expect(description).toMatch(/\bsharp\b/i);
    });
  });

  describe('no em dash or en dash in any description (the docs style bans them)', () => {
    const entries = Object.entries(PropDescriptions).flatMap(([category, entry]) => [
      [`${category} (category)`, entry.description] as const,
      ...Object.entries(entry.props).map(([prop, d]) => [`${category}.${prop}`, d.description] as const),
    ]);
    it('holds for every category and prop', () => {
      const withDash = entries.filter(([, text]) => /[\u2013\u2014]/.test(text)).map(([where]) => where);
      expect(withDash).toEqual([]);
    });
  });

  it('inheritAppearance is told in the words of a reader, not the attributes and variables it sets', () => {
    const description = appearance.inheritAppearance.description;
    expect(description).not.toMatch(/data-appearance|data-variant|data-\w+/i);
    expect(description).not.toMatch(/CSS variable|custom propert/i);
    expect(description).toMatch(/\b(parent|around|surrounding|container)\b/i);
  });
});
