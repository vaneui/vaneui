---
paths:
  - "**/*.tsx"
  - "**/*.jsx"
  - "**/*.ts"
---

# VaneUI Boolean Prop → Tailwind Class Mapping

This file enumerates every VaneUI boolean prop that replaces a standard Tailwind CSS utility class. When writing or reviewing VaneUI consumer code, use this table to spot `className="..."` values that should be converted to props.

**Source of truth**: `src/components/ui/theme/**/*ClassMapper.ts`. Regenerate by reading those files if the list here drifts.

## Rule

If a Tailwind class has a prop equivalent, **use the prop**. Never put these classes in a consumer `className` or in a component's base-class string.

---

## Display

| Prop | Tailwind Class |
|------|---------------|
| `inline` | `inline` |
| `block` | `block` |
| `inlineBlock` | `inline-block` |
| `flex` | `flex` |
| `inlineFlex` | `inline-flex` |
| `grid` | `grid` |
| `inlineGrid` | `inline-grid` |
| `contents` | `contents` |
| `table` | `table` |
| `tableCell` | `table-cell` |
| `hidden` | `hidden` |

## Flex Direction

| Prop | Tailwind Class |
|------|---------------|
| `row` | `flex-row` |
| `column` | `flex-col` |
| `rowReverse` | `flex-row-reverse` |
| `columnReverse` | `flex-col-reverse` |

## Flex Alignment (Cross-Axis)

| Prop | Tailwind Class |
|------|---------------|
| `itemsStart` | `items-start` |
| `itemsEnd` | `items-end` |
| `itemsCenter` | `items-center` |
| `itemsBaseline` | `items-baseline` |
| `itemsStretch` | `items-stretch` |

## Flex Alignment (Main-Axis)

| Prop | Tailwind Class |
|------|---------------|
| `justifyStart` | `justify-start` |
| `justifyEnd` | `justify-end` |
| `justifyCenter` | `justify-center` |
| `justifyBetween` | `justify-between` |
| `justifyAround` | `justify-around` |
| `justifyEvenly` | `justify-evenly` |
| `justifyStretch` | `justify-stretch` |
| `justifyBaseline` | `justify-baseline` (deprecated: does nothing in a row or a column) |

## Align Self (Per-Item Cross-Axis)

| Prop | Tailwind Class |
|------|---------------|
| `alignSelfAuto` | `self-auto` |
| `alignSelfStart` | `self-start` |
| `alignSelfEnd` | `self-end` |
| `alignSelfCenter` | `self-center` |
| `alignSelfStretch` | `self-stretch` |
| `alignSelfBaseline` | `self-baseline` |

## Justify Self (Per-Item Inline-Axis)

| Prop | Tailwind Class |
|------|---------------|
| `justifySelfAuto` | `justify-self-auto` |
| `justifySelfStart` | `justify-self-start` |
| `justifySelfEnd` | `justify-self-end` |
| `justifySelfCenter` | `justify-self-center` |
| `justifySelfStretch` | `justify-self-stretch` |

## Flex Wrap

| Prop | Tailwind Class |
|------|---------------|
| `flexWrap` | `flex-wrap` |
| `flexNowrap` | `flex-nowrap` |
| `flexWrapReverse` | `flex-wrap-reverse` |

## Flex Grow / Shrink

| Prop | Tailwind Class |
|------|---------------|
| `flex1` | `flex-1` |
| `flexAuto` | `flex-auto` |
| `flexNone` | `flex-none` |
| `noShrink` | `shrink-0` |

## Width

| Prop | Tailwind Class |
|------|---------------|
| `wFull` | `w-full` |
| `wFit` | `w-fit` |
| `wAuto` | `w-auto` |
| `wScreen` | `w-screen max-w-none` |

## Min Width

| Prop | Tailwind Class |
|------|---------------|
| `minW0` | `min-w-0` |

## Max Width

| Prop | Tailwind Class |
|------|---------------|
| `maxWXs` | `max-w-xs` |
| `maxWSm` | `max-w-sm` |
| `maxWMd` | `max-w-md` |
| `maxWLg` | `max-w-lg` |
| `maxWXl` | `max-w-xl` |
| `maxWProse` | `max-w-prose` |

With `truncate` or `autosize`, and on an `Img`, the class is `max-w-[min(100%,...)]`, so the component stays inside its parent.

## Min Height

| Prop | Tailwind Class |
|------|---------------|
| `minHDvh` | `min-h-dvh` |

## Grid Columns

| Prop | Tailwind Class |
|------|---------------|
| `tabletCols1` to `tabletCols4` | `max-tablet:grid-cols-1` to `max-tablet:grid-cols-4` (a phone shows no more) |
| `mobileCols1` to `mobileCols3` | `max-mobile:grid-cols-1` to `max-mobile:grid-cols-3` |

## Table Cell Alignment

| Prop | Tailwind Class |
|------|---------------|
| `alignTop` | `align-top` (the default; sets `--vane-cell-align`, which the cells read) |
| `alignMiddle` | `align-middle` |
| `alignBottom` | `align-bottom` |
| `alignBaseline` | `align-baseline` |

On a Table, section or row the value reaches every cell inside it.

## Height

| Prop | Tailwind Class |
|------|---------------|
| `hFull` | `h-full` |
| `hFit` | `h-fit` |
| `hAuto` | `h-auto` |
| `hScreen` | `h-screen max-h-none` |
| `hDvh` | `h-dvh max-h-none` |

## Position

| Prop | Tailwind Class |
|------|---------------|
| `relative` | `relative` |
| `absolute` | `absolute` |
| `fixed` | `fixed` |
| `sticky` | `sticky` |
| `static` | `static` |

## Cursor

| Prop | Tailwind Class |
|------|---------------|
| `cursorPointer` | `cursor-pointer` |
| `cursorDefault` | `cursor-default` |
| `cursorNotAllowed` | `cursor-not-allowed` |
| `cursorNone` | `cursor-none` |
| `cursorText` | `cursor-text` |
| `cursorMove` | `cursor-move` |
| `cursorWait` | `cursor-wait` |

## Pointer Events

| Prop | Tailwind Class |
|------|---------------|
| `pointerEventsNone` | `pointer-events-none` |
| `pointerEventsAuto` | `pointer-events-auto` |

## Object Fit

| Prop | Tailwind Class |
|------|---------------|
| `objectCover` | `object-cover` |
| `objectContain` | `object-contain` |
| `objectFill` | `object-fill` |
| `objectNone` | `object-none` |
| `objectScaleDown` | `object-scale-down` |

## Overflow

| Prop | Tailwind Class |
|------|---------------|
| `overflowAuto` | `overflow-auto` |
| `overflowHidden` | `overflow-hidden` |
| `overflowClip` | `overflow-clip` |
| `overflowVisible` | `overflow-visible` |
| `overflowScroll` | `overflow-scroll` |
| `overflowXAuto` | `overflow-x-auto` |
| `overflowYAuto` | `overflow-y-auto` |
| `overflowXHidden` | `overflow-x-hidden` |
| `overflowYHidden` | `overflow-y-hidden` |
| `overflowXClip` | `overflow-x-clip` |
| `overflowYClip` | `overflow-y-clip` |
| `overflowXVisible` | `overflow-x-visible` |
| `overflowYVisible` | `overflow-y-visible` |
| `overflowXScroll` | `overflow-x-scroll` |
| `overflowYScroll` | `overflow-y-scroll` |

## Text Alignment

| Prop | Tailwind Class |
|------|---------------|
| `textLeft` | `text-left` (physical) |
| `textCenter` | `text-center` |
| `textRight` | `text-right` (physical) |
| `textJustify` | `text-justify` |
| `textStart` | `text-start` (logical — flips under `dir="rtl"`) |
| `textEnd` | `text-end` (logical — flips under `dir="rtl"`) |

## Font Weight

| Prop | Tailwind Class |
|------|---------------|
| `fontThin` | `font-thin` |
| `fontExtralight` | `font-extralight` |
| `fontLight` | `font-light` |
| `fontNormal` | `font-normal` |
| `fontMedium` | `font-medium` |
| `fontSemibold` | `font-semibold` |
| `fontBold` | `font-bold` |
| `fontExtrabold` | `font-extrabold` |
| `fontBlack` | `font-black` |

## Font Style / Family

| Prop | Tailwind Class |
|------|---------------|
| `italic` | `italic` |
| `notItalic` | `not-italic` |
| `fontSans` | `font-sans` |
| `fontSerif` | `font-serif` |
| `fontMono` | `font-mono` |
| `fontHeading` | `font-heading` |

## Text Decoration

| Prop | Tailwind Class |
|------|---------------|
| `underline` | `underline` |
| `lineThrough` | `line-through` |
| `noUnderline` | `no-underline` |
| `overline` | `overline` |

## Text Transform

| Prop | Tailwind Class |
|------|---------------|
| `uppercase` | `uppercase` |
| `lowercase` | `lowercase` |
| `capitalize` | `capitalize` |
| `normalCase` | `normal-case` |

## Text Wrap

| Prop | Tailwind Class |
|------|---------------|
| `textBalance` | `text-balance` |
| `textPretty` | `text-pretty` |

## Truncation / Line Clamp

| Prop | Tailwind Class |
|------|---------------|
| `truncate` | `truncate` |
| `lineClamp2` | `line-clamp-2` |
| `lineClamp3` | `line-clamp-3` |
| `lineClamp4` | `line-clamp-4` |
| `lineClamp5` | `line-clamp-5` |
| `noTruncate` | `line-clamp-none` |

## Digits (font-variant-numeric, inherited)

| Prop | Tailwind Class |
|------|---------------|
| `tabularNums` | `tabular-nums` |
| `proportionalNums` | `proportional-nums` |

## Letter Spacing

| Prop | Tailwind Class |
|------|---------------|
| `trackingTighter` | `tracking-tighter` |
| `trackingTight` | `tracking-tight` |
| `trackingNormal` | `tracking-normal` |
| `trackingWide` | `tracking-wide` |
| `trackingWider` | `tracking-wider` |
| `trackingWidest` | `tracking-widest` |

## Whitespace

| Prop | Tailwind Class |
|------|---------------|
| `whitespaceNowrap` | `whitespace-nowrap` |
| `whitespaceNormal` | `whitespace-normal` |
| `whitespacePre` | `whitespace-pre` |
| `whitespacePreWrap` | `whitespace-pre-wrap` |
| `whitespacePreLine` | `whitespace-pre-line` |
| `whitespaceBreakSpaces` | `whitespace-break-spaces` |

## Word Break

| Prop | Tailwind Class |
|------|---------------|
| `breakNormal` | `break-normal` |
| `breakWords` | `break-words` |
| `breakAll` | `break-all` |
| `breakKeep` | `break-keep` |

## List Style

| Prop | Tailwind Class |
|------|---------------|
| `listDisc` | `list-disc` (default for `<ul>`) |
| `listDecimal` | `list-decimal` (default for `<ol>`) |
| `listCircle` | `list-[circle]` |
| `listSquare` | `list-[square]` |
| `listLowerAlpha` | `list-[lower-alpha]` |
| `listLowerRoman` | `list-[lower-roman]` |

## List Position

| Prop | Tailwind Class |
|------|---------------|
| `listInside` | `list-inside` |
| `listOutside` | `list-outside` |

## Borders

| Prop | Tailwind Class |
|------|---------------|
| `border` | `border-[length:var(--bw)]` |
| `borderT` | `border-t-[length:var(--bw)]` |
| `borderB` | `border-b-[length:var(--bw)]` |
| `borderL` | `border-l-[length:var(--bw)]` |
| `borderR` | `border-r-[length:var(--bw)]` |
| `borderX` | `border-x-[length:var(--bw)]` |
| `borderY` | `border-y-[length:var(--bw)]` |
| `borderStart` | `border-s-[length:var(--bw)]` (logical inline-start — flips under `dir="rtl"`) |
| `borderEnd` | `border-e-[length:var(--bw)]` (logical inline-end — flips under `dir="rtl"`) |
| `noBorder` | (removes border) |

Side toggles **compose**: `borderT borderL` applies both sides; `noBorder` resets all sides and wins. Margin side toggles behave the same way (`marginT marginB`; `noMargin` resets and wins).

## Shape (Border Radius)

| Prop | Tailwind Class |
|------|---------------|
| `pill` | `rounded-full` |
| `sharp` | `rounded-none` |
| `rounded` | `rounded-(--br)` (size-driven) |
| `squircle` | `vane-squircle rounded-(--br-squircle)` (size-driven, the default; squircle corners at `--squircle-scale` times the rounded radius where `corner-shape` is supported, else `rounded`) |

## Shadow / Ring / Focus

| Prop | Tailwind Class |
|------|---------------|
| `shadow` | `shadow-(--shadow-base)` |
| `noShadow` | (removes shadow) |
| `insetRing` | `ring-[length:var(--rw)] ring-inset` |
| `noInsetRing` | (removes ring) |
| `focusVisible` | `focus-visible:outline-2 focus-visible:outline-offset-2` (Input, Select and Textarea add `vane-field-focus`) |
| `noFocusVisible` | (removes focus outline; on Input, Select and Textarea also the `vane-field-focus` border and halo) |

## Responsive Breakpoints (Desktop-First)

| Prop | Tailwind Class |
|------|---------------|
| `mobileStack` | `max-mobile:flex-col` |
| `tabletStack` | `max-tablet:flex-col` |
| `laptopStack` | `max-desktop:flex-col` |
| `mobileHide` | `max-mobile:hidden` |
| `tabletHide` | `max-tablet:hidden` |
| `laptopHide` | `max-desktop:hidden` |

The `laptop*` props act below 1280px, the `desktop` breakpoint of Tailwind. Their old names
(`desktopStack`, `desktopHide`, ...) and `flexNoWrap` still work.

## Misc

| Prop | Tailwind Class |
|------|---------------|
| `transition` | `transition-[color,background-color,border-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,translate,scale,rotate,filter,backdrop-filter] duration-(--transition-duration) ease-(--transition-timing)` (Tailwind's `transition` list without `outline-color`, so a focus ring shows at once; Input, Textarea and Select also leave out `box-shadow`, their focus) |
| `noTransition` | `transition-none` |
| `backdropBlur` | `backdrop-blur-(--overlay-blur)` |
| `noBackdropBlur` | (removes blur) |
| `horizontal` | `h-(--bw) w-full` |
| `vertical` | `w-(--bw) h-(--vane-divider-h)` (100%, or the height of the Row it is in) |
| `transparent` | `bg-transparent` |

---

## Not Listed Here (Intentionally)

These do not map 1:1 to Tailwind utilities — they drive the CSS variable system:

- **Size**: `xs`, `sm`, `md`, `lg`, `xl` → set `--fs-unit`, `--py-unit`, `--gap-unit`, `--br-unit`
- **Appearance**: `primary`, `accent`, `secondary`, `tertiary`, `success`, `danger`, `warning`, `info` → set `data-appearance` for color tokens
- **Variant**: `filled`, `outline`, `ghost` → set `data-variant`
- **Padding / Gap**: `padding`, `noPadding`, `gap`, `noGap` → use `px-(--px) py-(--py)` and `gap-(--gap)` (size-driven)
- **Font size**: controlled by size props via `text-(length:--fs)`

---

## Size-Driven Gap and Padding (Never Use Arbitrary Values)

Gap and padding are **controlled by the size prop**, not by Tailwind utility classes. Do not write `className="gap-[10px]"`, `className="gap-4"`, `className="p-[24px]"`, or any similar arbitrary-value class when a size prop will do the job.

### Layout components (`data-vane-type="layout"` — Col, Row, Stack, Card, Section, Container, Grid*, Divider, Img)

| Prop | `--gap-unit` | `--py-unit` | `--br-unit` |
|------|-------------:|------------:|------------:|
| `xs` | 2 | 2 | 2 |
| `sm` | 3 | 3 | 2.5 |
| `md` (default) | 4 | 4 | 3 |
| `lg` | 6 | 6 | 3.5 |
| `xl` | 8 | 8 | 4 |

`gap`/`py` units follow a shared curve anchored at `md` (`.5 / .75 / 1 / 1.5 / 2` ×), so `md`→`xl` doubles. Card, Section and Container override these with their own per-size values on the same curve (e.g. Card and Modal padding `12/16/24/32/40`px on a desktop, `12/16/20/24/32` on a tablet and `8/12/16/20/24` on a phone; Section desktop padding `24/36/48/72/96`px).

### UI components (`data-vane-type="ui"` — Button, Badge, Chip, Text, Title, etc.)

Base curve (the fallback for any `ui` component that doesn't override it):

| Prop | `--gap-unit` |
|------|-------------:|
| `xs` | 1 |
| `sm` | 1.5 |
| `md` (default) | 2 |
| `lg` | 2.5 |
| `xl` | 3 |

**Role-aware icon gap.** The icon-to-label gap tracks component ROLE, not size alone (matching mainstream design systems), so two tiers override the base curve in `rules.css`. Navigation rows run one notch looser (so the `sm` default lands at 8px instead of 6px); Chip runs about half that (so the icon stays close to the label rather than a gap as wide as the chip's own padding). Button, IconButton and Badge set their own gap per size next to their other size units (Button 4/6/6/8/8px, Badge 3/4/4/6/6px from `xs` to `xl`):

| Prop | Rows (NavLink, MenuItem, MenuLabel) | Chip |
|------|-------------:|-------------:|
| `xs` | 1.5 (6px) | 0.5 (2px) |
| `sm` | 2 (8px) | 0.75 (3px) |
| `md` | 2.5 (10px) | 1 (4px) |
| `lg` | 3 (12px) | 1.25 (5px) |
| `xl` | 3.5 (14px) | 1.5 (6px) |

An svg placed directly in running text (`Text`, `Link`, `ListItem`, headings) stays inline and sits on the text baseline. `ListItem`'s `icon` uses the full base `--gap` and sits in the marker gutter.

### Rendered pixels

Actual pixel gap = `gap-unit × spacing`. The value of `spacing` depends on where your component is mounted — outside any scaled container, `--spacing` is 0.25rem (≈ 4px at the default Tailwind base), so layout `md` renders at `4 × 4px = 16px`. In a consumer that overrides `--spacing` (e.g., a template system that sets `--spacing: calc(--th / 300)`), the same prop re-scales automatically. **This is the point.** Hardcoding `gap-[10px]` locks in one pixel value and breaks every other context.

### Anti-pattern → recommended

```tsx
// ❌ Fixed pixel — bypasses --gap-unit, doesn't scale with --spacing overrides
<Col className="gap-[10px]">
<Row className="gap-[8px]">
<Card className="gap-4">       // Tailwind scale also bypasses the system
<Stack className="p-[24px]">

// ✅ Size prop — flows through the --gap-unit × --spacing pipeline
<Col lg>                        // 12.6px at spacing=2.1, 24px at spacing=4, etc.
<Row>                           // md is the default; no prop needed
<Card>                          // md default
<Stack xl>                      // padding scales with the same size prop
```

### Escape hatches

Asymmetric padding (`px-*` only, `py-*` only) has no VaneUI prop — `className="px-[14px]"` / `className="py-[20px]"` is acceptable. The same applies when a design genuinely requires a pixel value no size prop can hit (e.g., matching a third-party embed's exact dimensions); in that case, prefer a Tailwind scale class (`gap-14`) over an arbitrary value (`gap-[56px]`) so it at least participates in the spacing scale. Such a class needs the consumer's own Tailwind build; with the prebuilt `@vaneui/ui/css` give the value in `style` (`style={{ paddingInline: '14px' }}`).

---

## When to Use `className` Anyway

`className` is still appropriate for things VaneUI props don't cover:

- Custom widths/heights beyond `full/fit/auto/screen/dvh` (e.g., `w-64`, `max-w-3xl`, `min-h-96`)
- Positioning offsets (`top-0`, `left-4`, `inset-0`, `z-10`)
- Grid-specific utilities (`col-span-2`, `grid-cols-[...]`)
- Inline-side margins or specific values — layout components and block typography have size-driven `margin`/`marginX`/`marginY`/`marginT`/`marginB`/`noMargin` props; for the inline sides (`ml-*`/`mr-*`) or an exact value use `className="ml-4"`
- Gradients, backgrounds beyond appearance system
- Hover/focus variants not covered by component state
- Accessibility utilities without a prop (`srOnly` covers the typography, Label, Checkbox, Radio and Switch)

These classes need the consumer's own Tailwind build. The prebuilt `@vaneui/ui/css` holds only the classes VaneUI's components use, so with it a width, an offset or a margin goes in `style` instead (`style={{ width: '16rem' }}`, `style={{ zIndex: 10 }}`).
