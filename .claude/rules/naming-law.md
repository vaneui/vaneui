# VaneUI Prop Naming Law

The rule every multi-value prop category follows, and the guard that enforces it.

## The law

> **A prop name is `camelCase(tailwind-class)`, keeping the CSS-property prefix** — *except* the design-system **semantic layer**, which intentionally abstracts above Tailwind.

The target users know Tailwind, so mirroring the class name is the disambiguation. Dropping the prefix is what made `light` (font-weight 300) read as a color and `inside`/`circle` read as shapes. The fix is always to *restore the prefix Tailwind already uses* (`font-light` → `fontLight`, `list-inside` → `listInside`), never to invent a parallel scheme (`weight*`, `grow*`) that corresponds to no class.

## Two buckets

Every category in `ComponentKeys` is exactly one of these. The guard test (`src/components/tests/namingLaw.test.ts`) fails if a category is unclassified, so a new category forces a conscious decision.

### 1. Prefixed (Tailwind-utility mirroring)

Every value carries the category's CSS-property prefix. This is where the `light` sin recurs, so it is enforced: each value must start with the prefix (or be its single `no*` negation).

`fontWeight`/`fontFamily` (`font`), `listStyle`/`listPosition` (`list`), `textAlign` (`text`), `items`, `justify`, `justifySelf`, `alignSelf`, `overflow`, `cursor`, `whitespace`, `objectFit` (`object`), `wordBreak` (`break`), `letterSpacing` (`tracking`), `width` (`w`), `height` (`h`), `padding`, `margin`, `border`, `gap`, `shadow`, `transition`, `focusVisible`, `ring` (`insetRing`), `blur` (`backdropBlur`), `pointerEvents`, `wrap`/`flex` (`flex`), `placement` (`place`), `resize`, `aspect`, `srOnly`, `verticalAlign` (`align`: `alignMiddle` → `align-middle`, read by table cells), `minW` (`minW0` → `min-w-0`), `maxW` (`maxWMd` → `max-w-md`), `minH` (`minHDvh` → `min-h-dvh`), `textWrap` (`text`: `textBalance` → `text-balance`, `textPretty` → `text-pretty`).

The prefix is enforced, not the full class, so a deliberate logical/suffix divergence still passes as long as the prefix holds:
- `borderStart`/`borderEnd` emit `border-s`/`border-e` (logical, RTL-aware) but keep the `border` prefix.
- `alignSelf*` emit `self-*` but keep the `alignSelf` prefix (symmetry with `justifySelf*`).
- `place*` are computed to floating-placement strings but keep the `place` prefix.

### 2. Semantic (abstracted above Tailwind — allow-listed)

Named for clarity, not class-correspondence. Not prefix-checked.

- **Design-system layer:** `appearance`, `variant`, `shape`, `size`, `control`.
- **Bare Tailwind values** (individually class-correct, no shared prefix): `display`, `position`, `flexDirection`, `fontStyle`, `textDecoration`, `textTransform`, `truncate`, `fontVariantNumeric` (`tabularNums`, `proportionalNums`).
- **Responsive/semantic:** `breakpoint` (`mobileStack`…), `hide`, `show` (`mobileShow`…), `responsiveWidth` (`mobileWFull`…), `mobileCols`, `tabletCols` (`mobileCols1`…: the columns of a Grid), `orientation`, `responsiveSizing`. The three steps are `mobile`, `tablet` and `laptop`, each named for the widest screen it reaches: `mobileHide` hides on a phone, `tabletHide` on a tablet and below, `laptopHide` on a laptop and below (under 1280px). The last one was `desktop*`, which read as "hidden on a desktop" while the element shows on one. The Tailwind variants (`desktop:`, `max-desktop:`) and `--breakpoint-desktop` keep their name: there `desktop` is where a desktop starts.
- **Deliberately-clearer renames** (from the prop-naming review): `validity` (`invalid`), `constrainWidth`, `clampHeight`.
- **Single-flag state:** `transparent`, `disabled`, `readOnly`, `shrink`, `autosize` (emits `field-sizing-content`).
- **Component behaviours** (not one utility each): `dot` (Badge), `striped`, `hoverable` (Table), `multiple` (Accordion), `glide` (Row and Col: a pill that slides between NavLinks), `skeleton` (the loading placeholder on any component), `scrollHighlight` (Mark), `scrollProgress` (Progress), `scrollShadow`, `scrollFade` (layout boxes): animations on a scroll timeline.
- **Text roles:** `textRole` (`lead`, `label`, `caption`, `metric` on Text): a use of body text that stands for several props at once (`lead` = `lg secondary`), named for the use, not for one utility.
- **Inherit family:** `inheritSize`, `inheritColor`, and the deprecated `inheritBg` and `inheritBorder`, which do nothing (appearance's `inheritAppearance` value lives in the design-system layer).

## Props that are not on/off

A prop that takes a value names what the value is, in the words an app developer already uses:

- **`as`** is the element or component to render (`<Card as="article">`, `<Button as={NextLink}>`). It was `tag`, which fits a tag name but not a component passed to it.
- **`prefix` / `suffix`** are what sits before and after the text of a field (`prefix="$"`, `suffix="kg"`). They were `startSection` / `endSection`, which name a box of the library, not what it is for. They follow the reading direction like the `start` and `end` props.
- **`content`** is what a floating part shows, on `PopupTrigger` (it was `popup`) as on `Tooltip`.

React types `prefix`, `content` and `color` on every element, as old HTML attributes that show nothing. `CleanHTMLProps` drops them, so TypeScript rejects one on a component that has no prop of its own by that name.

Spell a name the way its source does: `flexNowrap` for `flex-nowrap` (it was `flexNoWrap`), `radioGroup` for `RadioGroup` (it was `radiogroup`).

## Renaming a prop

A renamed prop keeps its old name as a deprecated alias until the next major version, and gives exactly the same result under both:

1. Put the new key right before the old one in its category in `ComponentKeys`, and the pair in `DeprecatedKeys` (`props/deprecatedKeys.ts`). Consumers build allow-lists from the first, lint rules and docs read the second.
2. Keep the old prop in the types with `` /** @deprecated Use `newName`. The same prop under its old name. */ `` and no console warning.
3. The new name wins when both are given, unless it is `undefined`. `false` and a provider's `themeDefaults`, `extraClasses` and `themeOverride` cross between the names, and a `themeOverride` or `useTheme()` reads the same value under both; the engine does that for every key in `DeprecatedKeys` (`withBothNames`). In a `themeOverride` that writes both names, the one whose value changed decides, and the new name when both did; values rebuilt without a spread (`structuredClone`, `Object.fromEntries`) carry no record of what was stored, so there the new name wins. Tell app code to write the new names only.
4. In the class mapper, hold the class in the new field and make the old one an accessor of it, so an override of either reaches both.

## Adding a category

Classify it in `namingLaw.test.ts`: give it a prefix in `PREFIXED_CATEGORIES` if its values mirror a Tailwind utility, else add it to `SEMANTIC_CATEGORIES` with a one-line reason. An unclassified category fails the test.
