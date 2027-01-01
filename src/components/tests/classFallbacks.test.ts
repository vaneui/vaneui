import postcss, { type AtRule, type Container, type Rule } from 'postcss';
import { addClassFallbacks } from '../../../scripts/classFallbacks';

/** The build step that lets a theme class work under a second name, `vane-fallback:<class>`, at no specificity. */

const MARK = '.vane-fallback\\:';
const inUtilities = (css: string) => `@layer utilities{${css}}`;

type Written = { selector: string; declarations: string; around: string[] };

/** Every selector of the sheet on its own, with what it declares and the at-rules around it. */
function selectorsOf(css: string): Written[] {
  const all: Written[] = [];
  postcss.parse(css).walkRules((rule: Rule) => {
    const around: string[] = [];
    for (let parent = rule.parent as Container | undefined; parent && parent.type !== 'root'; parent = parent.parent as Container | undefined) {
      if (parent.type === 'atrule') around.unshift(`@${(parent as AtRule).name} ${(parent as AtRule).params}`);
    }
    const declarations = rule.nodes.filter(node => node.type === 'decl').map(node => `${node.prop}:${node.value}`).join(';');
    for (const selector of rule.selectors) all.push({ selector, declarations, around });
  });
  return all;
}

const fallbacksOf = (css: string) => selectorsOf(css).filter(({ selector }) => selector.startsWith(`:where(${MARK}`));
/** Without the fallbacks, and without the way a class steps aside for its own, which weighs nothing. */
const ownOf = (css: string) => selectorsOf(css)
  .filter(({ selector }) => !selector.startsWith(`:where(${MARK}`))
  .map(written => ({ ...written, selector: written.selector.replace(/:not\(:where\(\.vane-fallback\\:(?:\\.|[\w-])+\)\)/g, '') }));

describe('addClassFallbacks', () => {
  it('gives a utility a second selector of zero specificity with the same declarations', () => {
    const css = inUtilities(String.raw`.px-\(--px\){padding-inline:var(--px)}`);
    const out = addClassFallbacks(css);
    expect(fallbacksOf(out)).toEqual([
      { selector: String.raw`:where(.vane-fallback\:px-\(--px\))`, declarations: 'padding-inline:var(--px)', around: ['@layer utilities'] },
    ]);
    expect(ownOf(out)).toEqual(selectorsOf(css));
  });

  it('keeps a state on the fallback and the media query around it', () => {
    const css = inUtilities(String.raw`@media (hover:hover){.hover\:bg-\(--bg-hover-color\):hover{background-color:var(--bg-hover-color)}}`
      + String.raw`.focus-visible\:outline-2:focus-visible{outline-width:2px}@media (width<64rem){.max-tablet\:py-\(--py-tablet\){padding-block:var(--py-tablet)}}`);
    const out = addClassFallbacks(css);
    expect(fallbacksOf(out)).toEqual([
      { selector: String.raw`:where(.vane-fallback\:hover\:bg-\(--bg-hover-color\)):hover`, declarations: 'background-color:var(--bg-hover-color)', around: ['@layer utilities', '@media (hover:hover)'] },
      { selector: String.raw`:where(.vane-fallback\:focus-visible\:outline-2):focus-visible`, declarations: 'outline-width:2px', around: ['@layer utilities'] },
      { selector: String.raw`:where(.vane-fallback\:max-tablet\:py-\(--py-tablet\))`, declarations: 'padding-block:var(--py-tablet)', around: ['@layer utilities', '@media (width<64rem)'] },
    ]);
    expect(ownOf(out)).toEqual(selectorsOf(css));
  });

  it('leaves out a rule for another element than the one with the class', () => {
    const css = inUtilities(String.raw`.\[\&_svg\]\:shrink-0 svg{flex-shrink:0}.space-y-2>*{margin-top:8px}.peer-checked\:block~.x{display:block}`
      + String.raw`:is(.\*\:not-first\:border-t>*):not(:first-child){border-top-width:1px}`);
    expect(selectorsOf(addClassFallbacks(css))).toEqual(selectorsOf(css));
  });

  it('sets the line height alone, so a font size class of the app keeps its own', () => {
    const css = inUtilities(String.raw`.leading-\(--lh\){--tw-leading:var(--lh);line-height:var(--lh)}`);
    const out = addClassFallbacks(css);
    expect(fallbacksOf(out).map(({ declarations }) => declarations)).toEqual(['line-height:var(--lh)']);
    expect(ownOf(out)).toEqual(selectorsOf(css));
  });

  it('leaves the tokens, the component rules and the keyframes as they are', () => {
    const css = '@layer theme{:root{--px:1px}}@layer components{.vane-button{--py-unit:3}.vane-card[data-size=md]{--br-unit:3}}'
      + '.vane-fixed{position:fixed}@keyframes spin{to{transform:rotate(360deg)}}@property --tw-leading{syntax:"*";inherits:false}';
    expect(postcss.parse(addClassFallbacks(css)).toString()).toBe(postcss.parse(css).toString());
  });

  it('never shares a rule with nested ones, where it would weigh as much as the class', () => {
    // the watch build of the playground is not minified, and there `&` takes the weight of the heaviest selector
    const css = inUtilities(String.raw`.hover\:bg-\(--bg-hover-color\) { &:hover { @media (hover: hover) { background-color: var(--bg-hover-color); } } }`);
    const withNested: string[][] = [];
    postcss.parse(addClassFallbacks(css)).walkRules((rule) => {
      if (rule.some(node => node.type === 'rule' || node.type === 'atrule')) withNested.push(rule.selectors);
    });
    const isFallback = (selector: string) => selector.startsWith(`:where(${MARK}`);
    expect(withNested.filter(selectors => selectors.some(isFallback) && !selectors.every(isFallback))).toEqual([]);
  });
});
