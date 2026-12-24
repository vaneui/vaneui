# Changelog

All notable changes to `@vaneui/ui` are recorded here.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the
package follows [Semantic Versioning](https://semver.org/spec/v2.0.0.html): patch for
fixes, minor for additive props and components, major for anything that changes an
existing prop name, default, or rendered element. Releases ship when work is ready
rather than on a fixed calendar.

## Unreleased

## 1.16.0

`2026-12-24`

### Changed

Paddings, corners, sizes, line heights, icons, font weights and hover steps now follow one scale.
Each entry below changes how components look. No component prop changes. The `accordion.summary`
and `accordion.content` theme parts take one prop they did not take before, `responsiveSizing`,
and have it on by default, so the summary and the content of an Accordion item render with
`data-responsive` and the padding, gap and text classes for each width (see Surface padding). The
other defaults that change are the size a `ModalCloseButton` takes inside a `Modal` and three font
weights.

- **Surface padding.** A `Card` and a `Modal`, and their parts (`CardHeader`, `CardBody`,
  `CardFooter`, `ModalHeader`, `ModalBody`, `ModalFooter`), pad on one curve: 12 / 16 / 24 / 32 /
  40px from `xs` to `xl` on a desktop, 12 / 16 / 20 / 24 / 32px on a tablet and 8 / 12 / 16 / 20 /
  24px on a phone. Before, a Card padded 12 / 18 / 24 / 36 / 48px on a desktop and 12 / 16 / 20 /
  28 / 36px on a tablet, and a Modal 8 / 16 / 24 / 32 / 40px, 8 / 12 / 20 / 24 / 32px and 6 / 10 /
  16 / 20 / 24px. An `Alert` pads like a `Popup` of its size: 8 / 12 / 16 / 20 / 24px on a desktop,
  8 / 10 / 12 / 16 / 20px on a tablet and 6 / 8 / 10 / 12 / 16px on a phone (it was 8 / 10 / 12 /
  16 / 20px on a desktop and less below). An `Accordion` row (its summary and its content) takes a
  Card's inline padding at every width; it was 10 / 15 / 20 / 25 / 30px at every width. Its block
  padding (8 / 12 / 16 / 20 / 24px), its gap and its text size stay. For that the `accordion.summary`
  and `accordion.content` theme parts take `responsiveSizing`, on by default (`responsiveSizing:
  true` in their defaults files); `themeDefaults={{ accordion: { summary: { responsiveSizing:
  false }, content: { responsiveSizing: false } } }}` keeps the desktop inline padding at every
  width.
- **Surface corners.** Every surface has the same corners, 8 / 10 / 12 / 14 / 16px from `xs` to
  `xl` (times `--br-scale`, and a squircle times `--squircle-scale`). A `Popup` (and so a Menu
  dropdown) had 6 / 8 / 10 / 12 / 14px and an `Alert` 6 / 8 / 9 / 10 / 12px. The open list of a
  `Select` takes the corners of a Popup of the field's size (10px for the default `sm` field). The
  items, options and media inside keep following their surface's corners. A `Tooltip` keeps its own.
- **Panel text in a Popup and an Accordion.** Text in a `Popup` (not a `Tooltip`) and in an
  `Accordion`'s content reads at the panel scale of a Card or Modal: an unsized `Text`, `List` or
  `Blockquote` is 14px on a 20px line and a `Title` 18px at `md`, and text placed straight in them
  is 14px on 20px. It was the page's 16px. The Accordion row keeps its size.
- **Sizes on the control scale.** A `NavLink` and a `MenuItem` are as tall as a `Button` of their
  size, 24 / 32 / 36 / 40 / 48px, with a Button's text: at `lg` 14px on a 20px line and at `xl`
  16px on 24px (they were about 46 and 53px tall, with 18 and 20px text). An `Avatar` is 24 / 32 /
  36 / 40 / 48px (it was 20 / 24 / 32 / 40 / 48px, so a default `md` Avatar grows from 32 to 36px),
  with initials of up to three characters at 11 / 12 / 14 / 16 / 18px; a longer "+N" count still
  shrinks to stay inside the circle, and `AvatarGroup` follows. A `Chip` is as tall as a `Badge`,
  16 / 20 / 24 / 28 / 32px (it was 14 / 18 / 22 / 27 / 31px), with 11 / 12 / 14 / 16 / 18px text on
  14 / 16 / 20 / 24 / 24px lines and a Badge's inline padding (6 / 8 / 10 / 12 / 14px). A
  `MenuLabel` is set like the MenuItems it labels (12 / 14 / 14 / 14 / 16px on 16 / 20 / 20 / 20 /
  24px lines) and is never taller than one; at `md` it was 16px on a 23px line over 14px items. A
  `Skeleton` is one line of a `Text` of its size tall, 16 / 20 / 24 / 28 / 28px (it was 18 / 21 /
  24 / 27 / 30px).
- **No text under 11px.** The `xs` text of a `Badge`, a `Chip` and a `Tooltip`, and the `xs`
  initials of an `Avatar`, are 11px; they were 10px. An `xs` Tooltip stays 22px tall (11px on a
  14px line).
- **Line heights on the 4px grid.** A `Label`, and a `Field`'s label, sets its text on 16 / 20 /
  20 / 20 / 24px lines (17.14 / 20 / 20 / 20 / 22.86px before). Table cells (`Th`, `Td`,
  `Caption`) set theirs on 16 / 20 / 24 / 28 / 28px lines, by the size of the table or the cell
  (17.14 / 20 / 22.86 / 25.71 / 28.57px before). An `Alert`'s text is 12 / 14 / 14 / 16 / 18px (the
  `sm` text was 13px) on 16 / 20 / 20 / 24 / 28px lines (it took the body line height), and a
  `Text` in an Alert that follows its size takes the same line.
- **Label and Field gap.** A `Field` puts 4 / 6 / 8 / 10 / 12px between its label and its control,
  the gap of a `Label`; it was 6 / 8 / 10 / 12 / 14px. A form written with Labels lines up with one
  written with Fields. The gap is the Field's own, between all of its parts, so the space above its
  description and its error message shrinks by the same 2px. When a Field renders a `Checkbox` or
  a `Switch` itself (`checkbox`, `switch`, or that `type`), the row that puts it beside its label
  takes the same 4 / 6 / 8 / 10 / 12px between the control and the label (it was 6 / 8 / 10 / 12 /
  14px) and sets the label on the Label's lines, 16 / 20 / 20 / 20 / 24px (17.14 / 20 / 20 / 20 /
  22.86px before).
- **ModalCloseButton follows its Modal.** Inside a `Modal`, a `ModalCloseButton` without a label is
  square and one size below the dialog (`xs` for an `xs` or `sm` Modal, `sm` for `md`, `md` for
  `lg`, `lg` for `xl`), with that size's icon. It was a 40 by 32px `sm` button in every Modal. Its
  own size prop wins; a Modal size that was chosen (the prop, or a ThemeProvider default for
  `modal.content`) wins over a ThemeProvider default for `modal.closeButton`, which wins over the
  Modal's built-in `md`. A close button with a label keeps a Button's size.
- **One icon size per control size.** The icon of a field (an `Input` or `Select` section icon, the
  Select chevron, the error icon of a `Field`), a `NavLink`, a `MenuItem` and a `MenuLabel` is the
  icon of a `Button` of its size, 14 / 16 / 16 / 16 / 20px. Before, a section icon was 12 / 14 /
  14 / 14 / 16px, the chevron and the error icon 12 / 16 / 18 / 20 / 24px, and a NavLink or
  MenuItem icon 12 / 14 / 14 / 18 / 20px. An `Alert`'s leading icon is 14 / 16 / 16 / 18 / 20px
  (2px larger than its text; it was 8/7 of the text, 13.7 to 20.6px) and the `Accordion` chevron
  16 / 18 / 20 / 22 / 24px (it was 1.25 times the text, 15 to 25px).
- **One field color.** An outline `primary` `Input`, `Textarea` and `Select` (the default fields),
  on the page, on a Card and in a `Field`, paint `--color-bg-form`, the color the box of a
  `Checkbox` or `Radio` and the track of an outline or ghost `Switch` paint, so an app's value of
  it reaches all of them together. They painted `--color-bg-primary`, the page color: an app that
  set `--color-bg-primary` changed its text fields too, and now changes only the page and the
  surfaces that take it (set `--color-bg-form` as well to keep the fields on the page color). A
  checked outline or ghost `primary` toggle keeps `--color-bg-form` too (it took the page color
  when checked). In the dark scheme `--color-bg-form` is the page color, neutral-950, so a
  `Checkbox`, a `Radio` and a `Switch` track paint what the text fields paint; they painted a step
  above the page, neutral 17%. Their edges keep 3:1. A read-only field (gray), a disabled one, a
  filled one, a status appearance (its tint), a filled `Switch` and the open list of a `Select` (a
  raised surface, like a Menu dropdown) keep their own colors.
- **One font weight per role.** A `Chip`, an `IconButton` and a `MenuLabel` set their text at 500
  (`fontMedium` in their defaults, so a weight prop or a ThemeProvider default still changes it),
  like a Button, a Badge and a Label; they were 400.
- **Hover and pressed steps.** Every pressable part that tints under the pointer moves its
  background one OKLCH lightness step from what it paints at rest, in the hue of the tint it took
  before and in the direction that tint went: 0.045 hovered and 0.08 pressed in the light scheme,
  0.08 and 0.14 in the dark one. That covers a `Button` and an `IconButton` in every appearance and
  variant, a `NavLink`, a `MenuItem`, a linked `Card`, `Chip` or `Badge`, the `Accordion` row, a
  ghost or filled field, an option of the open `Select` list and the `ModalCloseButton`, on the
  page, on a Card and on a fill (where a ghost part takes the fill's steps). Before, the tints were
  fixed colors that moved 0.02 to 0.15 by appearance, variant and scheme. Where the step would take
  the text under 4.5:1 (such as the light `tertiary`, `warning` and `info` tints and the dark
  `accent`, `tertiary`, `danger` and `info` ones), the background keeps its step and the text moves
  away from it just enough to keep 4.5:1. The states that paint a step (an active `NavLink`, a current or selected `MenuItem`, the
  selected segment of a ghost `SegmentedControl`, the `glide` pill) paint the new steps too. In a
  fill nested three levels deep (fill, outline Card, fill, outline Card, fill), what sits in it
  keeps the colors it has in the outline Card around that fill, so a part steps from that Card's
  surface, not from the fill: the selected and current surfaces there keep their own tint under
  their own text, as before. A browser without relative colors keeps the tints.
- **Breadcrumb and segment hover.** A linked `BreadcrumbItem` and a segment of a
  `SegmentedControl` that is not selected now tint under the pointer and when pressed, a step from
  what is under them (the track, for a segment); only their text changed before. Where the
  selected surface slides between segments, the segment picked drops that tint at once, so it does
  not fade out over the surface sliding in under it.
- **Table row hover.** A row of a `hoverable` Table takes the hover step from the surface under it,
  toward its text, and has no pressed step; it mixed 8% of its text over the surface, a step of
  0.06 to 0.09. On a fill (a filled Table, or a filled Card around it) a hovered row paints the
  fill's hover step, the same lightness step; it painted the fill's pressed step. A hovered stripe
  of a `striped hoverable` Table on a fill paints the pressed step.
- **Seeded hover and pressed steps.** A filled seed under dark text lightens on hover and press
  below luminance 0.275 in the light scheme and 0.36 in the dark (it was 0.23 in both), and
  darkens from there up, by the same lightness steps as every other part. With the longer steps a
  seed just above 0.23 would have darkened too far for its text: `#3b82f6` (0.235) pressed was
  4.11:1. A seed takes dark text from luminance 0.17913, where white and black text read the same
  and `contrast-color()` turns; the shades turned at 0.179, so a seed between the two (`#478417`)
  took white text and the shades of dark text, and its pressed shade was 3.35:1 (2.69:1 dark).
  Every seed now keeps 4.5:1 at rest, hovered and pressed in both schemes.

## 1.15.1

`2026-12-21`

### Fixed

- The placeholder of an `Input` or a `Textarea`, and the prompt a `Select` shows as its selected
  disabled option, now take their color from what the field paints where it is: its own text color
  mixed a step toward the surface it shows at rest (its background, or, for a ghost field, the
  surface it sits on). So a placeholder reads on that surface and stays lighter than a value in the
  same field, at rest, under the pointer and pressed. Before, an outline or ghost field drew the
  neutral secondary text color in every appearance and on every surface:
  - a ghost field on a filled `Card`, `Alert` or `Section` took the fill's text for its value but
    kept that gray for its placeholder, 1.05 to 2.5:1 on the fill (1.07:1 on the light success
    fill); it now takes the placeholder of a filled field of the fill's appearance: at rest about
    3.5:1 on a colour fill (3.49:1 on the warning fill) and 4.8:1 or more on a neutral one, under
    the pointer and pressed 3.8:1 or more;
  - a ghost field of a status appearance off a fill fell to 3.51:1 under the pointer and 3.11:1
    pressed (warning, in the dark scheme); it now keeps 3.9:1 or more;
  - a read-only filled field kept its fill's placeholder on the read-only gray, 3.52 to 4.15:1; a
    read-only field now mixes its own text toward that gray, 4.54:1 or more on it;
  - a `secondary` field's placeholder was its value's own color, and `tertiary` values (5.19:1
    against a 5.27:1 placeholder on the light page) and accent and danger values in the dark scheme
    (danger 5.60:1 against 6.26:1) were lighter than their placeholder; every placeholder is now
    lighter than its value.

  An outline or ghost field of a status, `secondary` or `tertiary` appearance now shows its
  placeholder in a tone of its own text color rather than in gray. The default `primary` field
  keeps the secondary text color (`--color-ink-placeholder`), and a filled field keeps its
  placeholder.
- A `Select` showing its prompt (a selected disabled option) under `skeleton`, on the Select or on
  a `Card`, `Field` or other container around it, now draws the bar with nothing on it, like an
  `Input` or a `Textarea` with a placeholder. Before, already in 1.15.0, the prompt's text showed
  over the bar.
- The rules that take a field's text color as the origin of a relative color, which in a
  `data-theme` subtree is a `light-dark()` pair, now ask for a pair origin in their `@supports`
  condition rather than assume it works. caniuse lists relative colors as partial in Chrome 123 to
  130, Firefox 128 to 132 and Safari 17.5 to 17.6 (iOS 17.5 to 17.7), and a `light-dark()` origin
  is not shown to work there. A browser that cannot read one now skips those rules and keeps their
  fallback: the danger line of an invalid filled field is the mix of its text color and the danger
  color, and a placeholder mixes the text color as written. Before, the condition around the
  danger line's tone tested a plain origin (already in 1.15.0), so those browsers applied the
  rule, and in one that cannot read a pair the danger line of an invalid filled field in a dark,
  light or system subtree would lose its color. The placeholder rules above test a pair as well.

## 1.15.0

`2026-12-21`

### Added

- Role tokens, for a page's own elements to match the components: `--color-surface` (the page),
  `--color-surface-raised` (a primary `Card`), `--color-surface-overlay` (a `Popup`, Menu dropdown
  or `Modal`), `--color-ink`, `--color-ink-secondary`, `--color-ink-tertiary`,
  `--color-ink-placeholder`, `--color-line` (a `Divider`), `--color-line-strong` (the edge of an
  unchecked `Checkbox`, `Radio` or `Switch`), `--color-selected` and `--color-on-selected` (a
  checked accent `Checkbox` and its mark), and `--color-chart-1` to `--color-chart-8`, a copy of
  the series colors of `@vaneui/charts` for a page's own elements (a chart reads its own tokens, so
  setting one recolors no chart). They are declared on the root and on every `data-theme` element,
  so each resolves in the scheme around it and under `prefers-contrast: more`.
  `--color-selected`, `--color-on-selected` and `--color-chart-1` follow `--seed-accent` set on
  `:root` or on a `data-theme` element; a seed on a plain wrapper or on a component reaches the
  components inside it but not these tokens. Both stylesheets declare them, and a Tailwind v4 build
  has them as utilities (`bg-surface-raised`, `text-ink-secondary`, `border-line`, `bg-chart-3`). No
  component reads them: the components keep their own tokens, so setting a role token restyles
  nothing of VaneUI's.
- Text roles: `<Text lead>` (the props `lg secondary`), `label` (`sm fontMedium`), `caption` (`xs
  secondary`) and `metric` (`xl fontSemibold tabularNums`) name the common uses of body text. A role
  renders exactly like the props it stands for, on the page and in a Card. A prop of the same kind
  next to it wins with no warning (`<Text caption danger>` is `xs danger`); two roles keep the first
  of `lead`, `label`, `caption`, `metric` and log a development warning. A ThemeProvider sets one
  for every `Text` (`themeDefaults={{ text: { caption: true } }}`) and adds classes per role
  (`extraClasses={{ text: { lead: '...' } }}`). `TextProps` is now the type of `Text`'s own props,
  the typography props and the roles; it was another name for `TypographyProps`.
- Motion tokens: `--transition-duration-fast` (100ms), `--transition-duration-slow` (300ms, for a
  panel or a sheet), `--transition-timing-enter` (the components' ease-out, `--transition-timing`)
  and `--transition-timing-exit` (an ease-in, `cubic-bezier(0.4, 0, 1, 1)`), for a page's own
  elements. Both stylesheets declare these four on the root. `--transition-duration-fast` was in
  the theme before, but no stylesheet declared it, as no rule read it. `--transition-duration`
  (200ms) and `--transition-timing`, the two the components read, are declared as before, so an
  app's own value of them times the components where it did before. No component's timing changes.
- Elevation tokens: `--shadow-raised`, `--shadow-overlay` and `--shadow-dialog`, the shadows of a
  `<Card shadow>`, of a `Popup` or Menu dropdown and of a `Modal`, with the alphas of the scheme
  around them (a dark subtree composes them again), and `shadow-raised` and the others as utilities
  in a Tailwind v4 build.
- `data-theme="system"`: the page or subtree follows the operating system, dark while it prefers
  dark (`prefers-color-scheme: dark`) and light otherwise, with `color-scheme: light dark`. The
  colors, shadows, seed colours, raised surfaces, more contrast and print follow it; a `"dark"` or
  `"light"` island inside keeps its own scheme, a system region inside a dark page follows the
  system, and a Modal, Popup or Overlay opened from it opens in the system scheme. Builds that
  compile `light-dark()` for older browsers key it to the same media query. An app that sets its
  own dark `--color-bg-raised` under `data-theme="dark"` sets it for a dark `"system"` region too:
  on `:root[data-theme="system"], [data-theme="system"]:not(:root)` inside
  `@media screen and (prefers-color-scheme: dark)`, after the VaneUI stylesheet.
- `@vaneui/ui/tokens.json`: the design tokens in the Design Tokens (DTCG) format, for design tools
  and token pipelines. `light.color.*` and `dark.color.*` hold every color token with the value the
  stylesheet gives it in that scheme (the role tokens as aliases of the colors they name),
  `light.shadow.*` and `dark.shadow.*` the shadows, `transition.*` the durations and curves, and
  `breakpoint.*` the `mobile`, `tablet` and `desktop` widths. The build writes it from `tokens.css`.

### Changed

- The token names added in this release are now declared by the library: `--color-surface`,
  `--color-surface-raised`, `--color-surface-overlay`, `--color-ink`, `--color-ink-secondary`,
  `--color-ink-tertiary`, `--color-ink-placeholder`, `--color-line`, `--color-line-strong`,
  `--color-selected`, `--color-on-selected`, `--color-chart-1` to `--color-chart-8`,
  `--shadow-raised`, `--shadow-overlay`, `--shadow-dialog`, `--transition-duration-fast`,
  `--transition-duration-slow`, `--transition-timing-enter` and `--transition-timing-exit`. An app
  that already declares one of them for its own elements (a chart palette as `--color-chart-1` to
  `5`, a `--color-surface`) may see a change in two places. The library declares them in the
  `theme` cascade layer with no specificity (`:where()`), so an app's own value on `:root` still
  applies at the root when it is declared outside any layer, in a layer that comes after `theme`,
  in the `theme` layer itself, or in a Tailwind `@theme` (in either order of the imports).
  - Inside a `data-theme` subtree: before, an app's own `:root` value of a color or shadow name
    reached every `data-theme` subtree. Now the library declares the colors and shadows on every
    `data-theme` element as well, so its value applies there, in the subtree's scheme, unless the
    app also declares its own on `:root[data-theme], [data-theme]:not(:root)`. The four motion
    names are declared on the root only, so an app's root value of them still reaches every subtree.
  - In a cascade layer that comes before the library's `theme` layer: before, an app's value there
    applied; now it loses to the library's value, at the root too. With the prebuilt stylesheet
    that is a layer the app names before `@vaneui/ui/css` loads (`@layer app, theme;`, or `@layer
    app { ... }` in a stylesheet loaded first). To keep the app's value, declare it outside any
    layer or in a layer that comes after `theme`.
- The line of an outline `Input`, `Textarea` and `Select` reaches 3:1 against the page, a Card,
  the tint of a Field around it and the field's own background, a read-only field's gray too, in
  both schemes. `--color-border-form` moves from neutral 89% to 63% in the light scheme and from
  32% to 58% in the dark one; before, the line measured 1.27 to 1.38:1 in the light scheme and 1.20
  to 1.57:1 in the dark one, and the field showed mostly by its label and placeholder. A
  `secondary` or `tertiary` field takes that line too (its neutral-200 border was 1.16 to 1.26:1),
  and an `accent`, `success`, `danger`, `warning` or `info` field draws its line in its
  appearance's focus color (its 300 border was 1.32 to 1.92:1).
  An invalid field keeps its danger line. The short line between two unselected segments of a
  `SegmentedControl`, which read the same token, keeps its lighter shade in a token of its own,
  `--color-divider-segment`. Under `prefers-contrast: more` both are as strong as before. Inside
  a filled `Field` no line color reaches 3:1 against both the field and the fill; there the
  field shows by its own background, 3.08:1 or more against the fill. A read-only field's gray
  did not on the dark fills (2.36 to 2.88:1 on the accent, secondary, success, danger and info
  fills, its line 1.22 to 1.5:1), so on a fill (a filled `Field`, Card, Section or Alert) a
  read-only field draws its line in the fill's text color instead of `--color-border-form` or
  its appearance's focus color, as the edges of a `Checkbox`, `Radio` or `Switch` do there.
- Filled fields, invalid fields and fields on a fill show their edge at 3:1: `Input`, `Textarea`,
  `Select`, and the control a `Field` renders. A field shows by its line (3:1 against the surface
  and against its own background) or by its own background (3:1 against the surface). Before, an
  invalid filled field's danger line measured 1.07 to 2.45:1 against its own fill, on the page, a
  Card and every fill; a filled `secondary` field on a dark Card had no line and its background was
  2.85:1; filled fields on the light fills showed no edge; and on the dark fills 33 to 114 fields
  per fill showed none, 342 of them outline (a `secondary` Input on a dark `<Card secondary
  filled>`: line 1.47:1, background 2.85:1). Now a filled field draws a 1px line: on a fill in the
  fill's text color, and in the dark scheme off a fill in 80% of its own text color mixed into its
  fill (on the light page it still draws none, its background is the edge). In the dark scheme an
  outline field on a fill draws its line in the fill's text color too; in the light scheme it keeps
  `--color-border-form` or its focus color there. An invalid field shows it by its line on every
  surface, and the line reaches 3:1 on the field's own background; a focused invalid field keeps
  it. In the light scheme the danger line of an invalid filled field is 80% of its own text color
  with 20% of the danger color (a pale red on a dark field, a dark red on a light one). In the dark
  scheme that mix was 17 to 32 apart from the valid line in its most different color channel, so
  it read as the same line: there it is 35% of the danger color in white on a field with light
  text (rgb(255 204 201) with the default tokens, where it was a near white such as rgb(255 226
  224)) and in its own dark text color on the primary field (rgb(97 51 50), where it was rgb(64 39
  38) next to a valid rgb(58 58 58)), and a filled `danger` field off a fill, whose valid line is
  already pink, draws its white text color. A browser without relative colors keeps the 80% mix.
  On a dark fill an invalid outline field's line is the danger color 70% of the way to the
  primary text color (a light red). A field read-only and invalid at once (a form shown read-only
  with the errors of its last submit), outline or filled, draws the line of an invalid outline
  field: on the mid-tone dark fills, and in a filled `Field` of those appearances on any dark
  surface, it drew the plain danger color (rgb(255 100 103)) in every appearance, 1.82 to 2.22:1
  against the fill, and now draws that light red (rgb(255 208 205), 3.79 to 4.63:1). A required
  read-only `Select` the user had left invalid kept its read-only line after a submit attempt, the
  same as before it; it now draws the danger line of `:user-invalid`. In the dark scheme a valid
  `danger` field now draws its line in its focus color (the entry above), the red its invalid line
  used (rgb(255 100 103)), so off a fill its invalid line, outline or read-only, is now the danger
  color 40% of the way to the primary text color (rgb(255 165 161)), apart from the valid one.
  A `ghost` field still paints no surface and no line, so it shows only by what is around it:
  use it for inline editing, and outline or filled fields in forms.
- A disabled control looks and acts one way, whether its `disabled` prop or a `<fieldset
  disabled>` turns it off. Its text is dimmed once, to `--disabled-opacity`, in the color it has
  while on: a disabled `Select` also turned its text gray under the dimming (the gray of a
  placeholder, which now marks only a selected disabled option). The pointer over a disabled
  `Button`, `IconButton`, `NavLink`, `MenuItem`, field, `Checkbox`, `Radio`, `Switch`, segment or
  Accordion row, and over the `Label` or `Field` label around it, shows `not-allowed`. Before, a
  disabled `Button`, `IconButton`, `NavLink`, `MenuItem` or Accordion item let the pointer through
  to the page (`pointer-events: none`), which showed the arrow of whatever sat under it; a toggle
  showed the arrow of its wrapper; a `Field` label kept the hand; and a `MenuItem` in a `<fieldset
  disabled>` stayed at full strength with the hand. A click still does nothing, and nothing tints
  under the pointer or when pressed: a disabled link renders without its `href`, now on a
  `MenuItem` too, as on a `Button`, `IconButton` or `NavLink`, and a disabled `Button`,
  `IconButton` or `NavLink` rendered with a `tag` that cannot be disabled natively drops its
  `onClick`. In a `glide` Row or Col a disabled link under the pointer leaves the pill where it was.
  A loading `Button` or `IconButton` acts the same way: it let the pointer through to the page
  before (`pointer-events: none`), and now shows `not-allowed` and takes no click. A `cursor*` prop
  of its own on a disabled or loading `Button`, `IconButton`, `NavLink` or `MenuItem`
  (`cursorWait`, `cursorDefault`) wins over `not-allowed`; the stylesheet's `not-allowed` beat it.
  A `Tooltip` (or a hover `PopupTrigger`) around a disabled or loading control opens on hover, so
  it can say why the action is off: it opened from `mouseenter`, which React drops on a disabled
  `<button>`, and now opens from `pointerenter` for a mouse or pen. A tap still shows no Tooltip,
  keyboard focus still shows it at once and `openDelay` still applies to the pointer. Because the
  control takes pointer events, `onPointerDown` and `onPointerEnter` handlers on a disabled
  `Button` now run, while `onClick` does not. That was checked in Chrome 148 and Chromium 158; in
  Firefox and WebKit only the Tooltip opening on hover was checked, not these handlers.
- More of the components that take `disabled` follow the same rule: `Chip`, `Badge`, `Code`,
  `Kbd`, `Mark`, `Link`, the × of a `ModalCloseButton`, an `AccordionItem`, and a `Checkbox`,
  `Radio` or `Switch` on its own. In 1.14.0 a disabled `Chip`, `Badge`, `Code`, `Kbd` or `Mark` let
  the pointer through to the page (`pointer-events: none`), which showed its own cursor, and a
  `Tooltip` around one never opened. Now it keeps the pointer: it shows `not-allowed` (a `cursor*`
  prop of its own wins), a `Tooltip` around it opens on hover, and nothing tints under the pointer
  or when pressed. It takes no click in any form: rendered with a tag that cannot be disabled
  natively (the clickable `Chip` span, a `<div>`, the `<span>`, `<code>`, `<kbd>` or `<mark>` of a
  `Badge`, `Code`, `Kbd` or `Mark` with an `onClick`, a component passed as `tag`), it drops its
  `onClick`. In 1.14.0 only the missing pointer kept a click off those elements, so a dispatched
  click (`element.click()`) ran the handler of all but the clickable `Chip`. A `Chip`, `Badge` or
  `Code` rendered as a `<button>` stayed at full strength in a `<fieldset disabled>`; there it is
  now dimmed once and shows `not-allowed`, as with its prop. The × of a disabled
  `ModalCloseButton` is a `Button`: it now keeps the pointer as one (the entry above) and still
  paints no hover or pressed tint, by its prop or under a `<fieldset disabled>`; in 1.14.0 it let
  the pointer through, either way. A disabled `Link` with an `onClick` and no `href` (an action
  that reads as a link, "Resend code") drops its `onClick`: an `<a>` cannot be disabled natively,
  and in 1.14.0 it showed `not-allowed` and a click ran the handler. A disabled `Link`, with or
  without `href`, keeps its resting underline under the pointer: in 1.14.0 the underline took its
  full color there, and on a `noUnderline`, `lineThrough` or `overline` link `hover:underline` drew
  one. A disabled `AccordionItem` drops its `onClick`, which a click on its row ran: in 1.14.0 the
  item let the pointer through, so a click dispatched on the row ran it, and since it keeps the
  pointer (the entry above) a pointer click did too. A `Tooltip` around a disabled `Checkbox`,
  `Radio` or `Switch` opens on hover, whether its prop, a `<fieldset disabled>` or both turn it
  off: its `<input>` keeps the pointer, like a disabled `<button>`, and shows `not-allowed`, as
  does the `Label` around it. In 1.14.0 the input let the pointer through by its prop and by a
  fieldset, and the Tooltip never opened. A disabled control takes no click a script dispatches
  either (a test's `fireEvent.click`, `dispatchEvent(new MouseEvent('click'))`), by its prop or by
  a `<fieldset disabled>`, also one that turns disabled after mount. React holds back the click of
  a native control only by its `disabled` prop, so in 1.14.0 a click dispatched on a `Button`,
  `IconButton`, `NavLink` or `MenuItem` without `href`, a `ModalCloseButton`, or a `Chip`, `Badge`,
  `Code`, `Kbd` or `Mark` rendered as a `<button>`, that only a fieldset turned off, ran its
  `onClick` (a pointer click never reached it). The same went for an `Input`, `Textarea` or
  `Select` (on its own, with a section, or rendered by a `Field`): it ran its `onClick`, and a
  `PopupTrigger` or `Menu` around one opened its popup from a field that was off, where a `Button`
  in the same fieldset kept it closed. A click dispatched on a disabled `Checkbox`,
  `Radio`, `Switch` or segment checked it, as a browser does for a disabled box or radio, and ran
  its `onChange`, by its prop or a fieldset, and under a fieldset its `onClick` too. Now the click
  is cancelled, the box or radio stays as it was, and no handler runs, nor does a `PopupTrigger` or
  `Menu` around the control open. A control in the fieldset's first `<legend>` stays on, as the
  browser keeps it. The guard covers the library's own controls: a plain `<input>`, `<button>` or
  `<select>` of yours as the trigger of a `PopupTrigger` or `Menu` is left as the browser and React
  handle it.

### Fixed

- A read-only filled `Input`, `Textarea` or `Select` draws the line of an outline one. In 1.14.0
  it turned gray with the text of its appearance and no line, and that gray measured 1.09:1 on the
  light page and 1.31:1 on the dark one, so the field had no visible edge. A read-only ghost field
  on a fill, which rests on the fill's hover step, keeps that step when pressed: it went on to the
  fill's pressed step (`oklch(0.488 0.243 264.4)` to `oklch(0.424 0.199 265.6)` on the accent
  fill), as an editable field does.
- Text under the pointer and when pressed keeps 4.5:1 on the step painted under it, in every
  appearance and variant, on the light and dark page, a dark Card and the filled Cards: `Button`,
  `IconButton`, a linked `Badge`, `Chip` or `Card`, `NavLink`, `MenuItem`, the Accordion row and
  ghost fields. Before, tertiary text was 4.0:1 on its hover step and 3.4:1 pressed in the light
  scheme, status text 4.04 to 4.42:1 on its 200 tint, and in the dark scheme accent text 3.93:1 and
  danger text 3.47:1 on their hover step, tertiary text 3.91 and 3.21:1, status text 3.93 to
  4.12:1 pressed. The light text colors move a little darker at the same hue and chroma:
  `--color-text-secondary` 52% to 51%, `--color-text-tertiary` 54% to 51.5%, and accent, success,
  danger, warning and info from their 700 step to 47.8%, 46.2%, 46.2%, 50.6% and 47.7%
  lightness. The dark tertiary text moves from 65% to 69%. The light tertiary hover and pressed
  steps move to 95% and 92.8% (from neutral-200 and neutral-300), and the dark ones to 29.5% and
  32% (from 32% and 37.1%); the dark accent and danger hover steps move below their 900 step
  (32% and 30% lightness).
- Pressing an item paints a step of its own, beyond its hover step and in the same direction, at
  least 1.06:1 from it. A `NavLink`, a `MenuItem`, a linked `Card`, `Chip` or `Badge`, the
  Accordion row, an option of the open `Select` list and the close button of a `Modal`
  (`ModalCloseButton`, which now paints `--color-bg-active-secondary` pressed, neutral-200 in light
  and 34% in dark) kept their hover tint while pressed, and a ghost or filled field had no pressed
  step; a status outline `Button`, `IconButton`, `Badge` or `Chip` in the light scheme pressed on
  its hover tint (it now darkens that tint 6% toward its text); in the dark scheme the accent and
  danger pressed steps went back past the hover step toward their rest tint (`--color-bg-active-*`
  now step on from hover: accent 34%, success 39.5%, danger 32%, warning 44.5%, info 41.5%,
  tertiary 32% lightness). A filled `NavLink` or `MenuItem` that is not current paints the fill's
  hover step under the pointer; pressed it went back toward the page on the fill's pressed step in
  the dark scheme, and on primary's ink fill in the light one, and now paints the fill's rest color
  there. An outline field still takes no tint under the pointer or when pressed,
  and in a `glide` Row or Col the pill paints the pressed step under a pressed link.
- Seeded colors keep 4.5:1 at rest, under the pointer and pressed, for any seed: `--seed-accent`,
  `--seed-success`, `--seed-danger`, `--seed-warning` and `--seed-info` on `Button`, `IconButton`,
  a linked `Badge`, `Chip` or `Card`, `NavLink`, `MenuItem`, the Accordion row, ghost and filled
  `Input`, `Textarea` and `Select`, and the danger cue of an invalid field, `Checkbox`, `Radio`,
  `Switch` or `SegmentedControl`. The text kept the seed's lightness up to 0.5 in light and from
  0.78 in dark, which is a different luminance in each hue. In 1.14.0, on the light page, an
  outline `Button`, `Chip` or `Badge` seeded with `#10b981` measured 4.37:1 at rest and 3.89:1
  hovered and pressed (a ghost `Button` 3.89:1 pressed; a `NavLink`, `MenuItem`, Accordion row or
  ghost field 4.37:1 hovered and pressed), `teal` 4.15:1 hovered and pressed, and seven of the
  other ten seeds the tests sweep 4.29 to 4.43:1 (`#facc15` 4.29:1, `#ef4444` and `#777777`
  4.34:1); in the dark scheme an outline or ghost `Button` seeded with `#ef4444` measured 4.38:1
  pressed, and with `oklch(0.62 0.2 30)` 4.34:1. The text now also stays at or below luminance
  0.101 in light (its linear RGB scaled down, so the hue holds: `#10b981` text `#007c49` to
  `#00673c`, teal `#007373` to `#006464`, a violet one barely moves) and at or above 0.45 as
  painted in dark (mixed towards white in OKLab: `#ef4444` text `#ff877e` to `#ff998f`). A seeded
  status outline `Button`, `IconButton`, `Badge` or `Chip` in the light scheme rested on the
  seed's hover tint and painted its pressed tint both under the pointer and pressed, so a press
  showed nothing (`#10b981`: `#cef2df` at rest, `#b3e9ce` hovered and pressed). It now rests half
  a step lighter, half way from the seed's tint to its hover tint (`#daf7e7`), takes the hover
  tint under the pointer and the pressed tint when pressed; the dark scheme keeps its tints. The
  filled hover and pressed shades of a seed went back toward rest or barely moved: `#777777`
  lightened to `#7e7e7e` under the pointer and pressed went back past its rest color, to
  `#767676`, and `#0f172a` pressed was 1.03:1 from its hover color in both schemes. They now
  lighten a seed under dark text below luminance 0.23 and a seed below 0.03 (`#777777` pressed
  `#767676` to `#858585`, `#ef4444` hovered `#e64141` to `#f05555`, `#0f172a` hovered `#0b1121`
  to `#1b202f` and pressed `#070d1b` to `#232835`), and a filled `NavLink` or `MenuItem` that is
  not current presses away from the page for its seed. The rules that derive these colors from a
  seed apply only where one is set: without a seed, a status outline control takes the pressed
  step of the entry above, and a page looks as the other entries describe.
- The Accordion row draws the library's 2px focus ring in the color of the `Button` in its item,
  at 3:1, in light, dark and on a fill. Its ring color class was emitted only with an appearance,
  which the row never has, and in an outline Accordion inside a filled surface the ring took the
  fill's text color, drawn on the Accordion's own surface (1.0 to 1.17:1).

## 1.14.0

`2026-12-19`

### Changed

- Text starts at the reading start by default. `Text`, `Title`, `SectionTitle`, `PageTitle`,
  `NavLink`, `MenuItem`, `MenuLabel`, `Th`, `Td`, `Caption` and a `Field`'s description and error
  default to `textStart` instead of `textLeft`. Before, their text sat at the left edge in a
  right-to-left page, away from where an Arabic or Hebrew line starts, and a wrapped label hugged
  the far edge. A left-to-right page renders as before; `textLeft` still asks for the physical left.
- `strongBorder` inside a filled surface draws its border in the fill's text color, like the focus
  rings there, instead of its appearance's focus color, which a fill can match (the focus colors
  measure 1.0 to 2.8:1 against the fills, so such a border was barely visible). Off a fill, and
  inside an outline Card on a fill, it keeps the appearance's color.
- Read-only controls are no longer faded. `readOnly` on `Input`, `Textarea` and `Select` dimmed
  the field to 70% opacity, which took a colored value below 4.5:1 (2.8:1 for a warning field),
  though a read-only value is still read. A read-only field now paints the muted gray of a
  disabled one, with its value and edge at full strength; a filled one turns gray too, with the
  text of its appearance (it kept its fill and looked editable). On a filled surface a read-only
  ghost field paints the fill's hover step. A read-only `Checkbox`, `Radio`, `Switch` or
  `SegmentedControl` keeps its colors (its edge was 2.2:1 when faded). All of them still take the
  default cursor. A read-only field now also keeps its surface under the pointer: a ghost or filled
  one took its hover step there, like an editable field.
- Colored text on a filled surface takes the fill's text color. A component that paints no surface
  of its own (`Text`, the titles, `Link`, `Label`, `List`, `ListItem`, `Blockquote`, `Breadcrumb`,
  `MenuLabel`, a `Table` that is not filled, any `ghost` component but a toggle, an outline
  `NavLink` or `MenuItem`) kept its appearance's text color inside a filled Card, Section or Alert,
  which measured 1.0 to 3.6:1 there (accent text on the ink fill, primary text on it, success text
  on the success fill; a ghost `Input` on the ink fill was 1.10:1). Before, only the neutral
  appearances took the fill's color. With the fill's text, a ghost component (`Button`,
  `IconButton`, `Badge`, `Chip`, `Card`, a field, `Accordion`, `SegmentedControl`) also paints the
  fill's own hover and pressed steps under the pointer, while pressed and when selected, as a
  `NavLink` and a `MenuItem` do there: the colors a filled `Button` of the fill's appearance
  paints, which keep the fill's text at 4.5:1 (its own steps are made for its own text on the
  page). The list of a ghost `Select` still marks the option under the pointer with its
  appearance's tint, on the list's own surface.

  So on a fill the appearance of a ghost component no longer shows in its text or under the
  pointer: `<Button ghost danger>Delete</Button>` looks like `<Button ghost>Cancel</Button>` at
  rest, hovered and pressed, and focused too, as every focus ring drawn around a control there is
  the fill's text color. A destructive or colored action on a fill needs a surface of its own: an
  outline or filled `Button` keeps its colors, and so do the other outline and filled components
  (`IconButton`, `Badge`, `Chip`, `Code`, `Kbd`, `Mark`, `Avatar`, fields, `SegmentedControl`), a
  filled `NavLink` or `MenuItem` while it is current, selected or open, and the box or track of a
  checked toggle.

  A surface that paints its own background inside the fill (an outline Card, CardBody or Alert, a
  Popup or Menu rendered in place) starts over, as the focus ring does: a danger `Text` or a ghost
  `Button` in an outline Card on a filled Section keeps its own color, as in a Card on the page, and
  a fill inside that Card hands its text color on again. This holds two levels deep (a fill, an
  outline Card, a fill, an outline Card). A third fill inside those does not hand its text color
  on: the text and the ghost components in it keep their own appearance's colors, which can fall
  under 4.5:1 (an accent `Text` on the danger fill is 1.43:1). Do not nest fills more than two deep
  inside outline surfaces, or set the appearance of what sits in the innermost fill yourself, to
  one that reads on it.

### Fixed

- Keyboard focus of ghost, filled and invalid fields, and of segments: `Input`, `Textarea`,
  `Select`, `SegmentedControl`. A focused field draws a line along its edge and a halo around it,
  and a focused segment a ring on the control's track, in the appearance's focus color, a mid tone
  that a fill can match. A ghost field or a ghost `SegmentedControl` on a filled Card, Section or
  Alert drew it on the fill, under 3:1 on most fills in both schemes (1.0:1 on the accent fill). A
  filled field drew its line on its own fill (1.0:1 on an accent field), with only its
  half-strength halo to show the focus: 1.8 to 2.6:1 on the light page in every appearance but
  `primary`, 2.5 to 2.6:1 on the dark page in `primary`, `accent`, `secondary`, `tertiary` and
  `danger` (3.2 to 3.5:1 in `success`, `warning` and `info`), down to 1.0:1 on a fill. The ring of
  a warning segment had 2.9:1 on the gray track of an outline or filled control. An invalid field
  (the `invalid` prop, a `Field`'s `error` or `:user-invalid`) kept its danger line when focused
  and showed the focus only by a danger halo at half strength: 2.8:1 on the light page, 2.4 to
  2.5:1 on the dark page and a dark Card, 1.1 to 2.6:1 on the fills, and on the light danger fill
  it looked the same focused as at rest. Now the line and halo of a ghost field and the ring of a
  ghost segment take the color of any ring drawn around a control (the fill's text color on a
  fill), a filled field draws its line in its own text color, which reads on its fill, and its
  halo like a ring around it, and an invalid field keeps its danger line and draws its halo at
  full strength in the color of a ring around it (the appearance's focus color on the page, the
  fill's text color on a fill): 3.6:1 or more in the light scheme, 4.5:1 or more in the dark. The
  warning focus color (`--color-focus-warning`) is amber-700 in the light scheme instead of
  amber-600: 4.6:1 on the track and 5.1:1 on white (3.2:1 before), which also darkens the focus
  ring of every warning control there. An outline field or segment, on the page or on a fill,
  keeps its colors, and in forced colors a focused field still draws its ring in Highlight. A
  `--focus-color` set on the field or segment itself (through `style` or a `[--focus-color:...]`
  class) still draws the line and halo of a valid field and the ring of a segment in that color,
  as in 1.13.2. On an invalid field it now sets the color of the halo alone, at full strength,
  and the line stays the danger color; 1.13.2 drew a focused invalid field in the danger color
  whatever `--focus-color` was set to.
- Ghost controls on a fill, and disabled fields, under the pointer: `Button`, `IconButton`,
  `SegmentedControl`, `Input`, `Textarea`, `Select`. On a filled Card, Section or Alert a ghost
  `Button` or `IconButton` mixed 12% of its text color into the fill under the pointer and 20%
  while pressed, which held the text of a neutral one, the fill's text color, at 3.3 to 3.8:1. It
  now paints the fill's own hover and pressed steps, as a `NavLink` already did there: the colors a
  filled `Button` of the fill's appearance paints, which keep the fill's text at 4.5:1. A ghost
  `SegmentedControl` on a fill showed its labels in the gray text colors of the page, which are
  not made to be read on a fill; its labels now take the fill's text color, selected or not and
  under the pointer, and its selected segment paints the fill's pressed step, with anchor
  positioning and without. A disabled ghost or filled `Input`, `Textarea` or `Select` took its
  hover step under the pointer like an editable field, because the variant rules came after the
  rule that keeps its surface; it now keeps its surface.
- Switch, NavLink indicators, Progress and Breadcrumb follow their own direction in every build. The
  checked `Switch` thumb and the `indicatorStart` rail and bar of a `NavLink` were keyed to
  `:dir(rtl)`, which a Next.js build lowers to a `:lang()` list of right-to-left languages: in a
  `dir="ltr"` island of an Arabic page the thumb left its track and the rail sat on the wrong edge,
  and the same happened the other way in a `dir="rtl"` region of an English page or of a language
  the list does not name. A `Progress` filled from the right in a `dir="ltr"` island of a
  right-to-left page, and the `Breadcrumb` chevron pointed right in right-to-left text, away from
  the current page. All four now follow the nearest `dir` attribute through a custom property
  (`--vane-inline-sign`).
- Portaled overlays take the direction, theme and seeds of where they open. `Modal`, `Popup`,
  `Menu`, `Tooltip` and `Overlay` render at the end of `<body>` and inherited from it: opened from a
  right-to-left region of a left-to-right page they laid out left to right, opened from a
  `data-theme="dark"` subtree they were light, and a seed colour (`--seed-accent` and the others),
  `--br-scale` or `--squircle-scale` set on a wrapper did not reach them (default blue, default
  corners). They now take the direction, `lang`, `data-theme`, seed colours, corner scales and font
  stacks of the place they were opened from (a Popup's anchor, the spot a Modal or Overlay is
  rendered in) where these differ from `<body>`; the overlay's own props win. A portaled `Modal` or
  `Overlay` opens one render later than before (still before the browser paints) but takes
  its place in the stacking order in the render that asks it to open: overlays opened in one update (one
  click, or the first render after hydration) stack in markup order as in 1.13.2, so a `Popup`,
  `Menu` or `Tooltip` opened with a `Modal` or `Overlay` rendered before it sits above it, takes the
  clicks on its controls and closes first on Escape.
- Submenus open toward the inline end in right-to-left pages. A submenu (a `Menu` inside a `Menu`)
  opened on the right of its item in a right-to-left page, over the start side of its parent menu,
  and the arrow keys kept their left-to-right meaning: ArrowRight opened it and ArrowLeft, the key
  pointing into it, closed it. It now reads the direction of its trigger: in a right-to-left page it
  opens on the left, ArrowLeft opens it and ArrowRight closes it. Left-to-right pages are unchanged,
  and a `place*` prop on the submenu still wins.
- Code and Kbd read as written inside right-to-left text. Inline `Code` and `Kbd` took the direction
  of the sentence around them, so in Arabic or Hebrew text `useTheme()` read `()useTheme`,
  `--fs-unit` read `fs-unit--` and `Ctrl+/` read `/+Ctrl`. They are now isolated from the sentence
  and read in the direction of their own first letter (`unicode-bidi: plaintext`).
- Avatar initials keep whole letters. `Avatar` took the first code point of each word of `name`, so
  a letter typed with a separate accent lost the accent, a flag showed half of itself (a lone
  regional indicator), an emoji with a skin tone or a ZWJ sequence showed only its first part, and a
  Hangul syllable typed as its letters showed one letter. The initials now take the whole first
  letter of each word (after NFC composition), the same on a server and in every browser.
- Long tokens stay inside Link, Label, Alert, Tooltip and Menu text. A URL, an API key or a long
  compound word broke inside a `Text` but ran past the box in a `Link` placed on its own, a
  `Field`'s label, a `Label` beside its checkbox and an `Alert`'s plain message (the page scrolled
  sideways on a phone), and was cut off unread in a `Tooltip`, a `MenuItem` and a `MenuLabel`. These
  now break such a token anywhere, like `Text`. `Button`, `IconButton`, `Badge` and `Chip` keep
  their one-line labels.
- A long Select value stops before the chevron. With the customizable select (`appearance:
  base-select`), a selected option longer than the field ran under the chevron and past the border,
  and widened the page on a phone (387px at 320). The value is now clipped before the chevron.
  The styled list now also needs `overflow-clip-margin`, which does the clipping: Safari 27 has the
  customizable select but not that property, so there the value ran under the chevron, and Safari
  keeps its native list, which stops the value before the chevron. Safari's native select also
  counted a long value's full width as overflow, so a phone page scrolled sideways (392px at 320)
  though the value was drawn clipped; the field now clips it in every browser.
- Truncated and clamped text keeps the marks above its capitals. `truncate` and `lineClamp2` to
  `lineClamp5` clipped at the line box, so the marks Vietnamese stacks above a capital were cut
  ("Ẩn" read "Ấn") in `Text`, `Title`, `SectionTitle`, `PageTitle`, `Link`, `Blockquote`,
  `ListItem`, the `NavLink` label and `SegmentedControl` segments. A truncated line now clips only
  across and a clamp leaves a quarter of the font size above its first line; both still end in an
  ellipsis and shrink in a flex row. Browsers without `overflow-clip-margin` keep the old clip.
- Ordered lists make room for long numbers. A `List` that counted past 999 (`start={998}`, or
  Markdown that starts there) drew its numbers outside the list, across a `Card`'s border; a long
  `listLowerRoman` list did the same. An ordered `List` is now indented by its widest number, worked
  out from `start`, `reversed` and the number of items. Shorter lists keep their indent.
- Popup Tab order (`Popup`, `PopupTrigger`, `Tooltip`, `Menu`, `Modal`): an open popup is rendered
  at the end of `<body>`, so Tab from its trigger skipped the content of a hover card, a focus popup
  (`triggerOnFocus`) or a Tooltip with a link in it, which the keyboard could not reach at all, and
  Tab from the last control of a click-opened popup went to the end of the page instead of the
  control after the trigger. A popup's content now comes right after its trigger in the Tab order,
  forward and back, nested popups and popups opened inside a `Modal` included: the popup is shown
  with `showPopover({ source })` where the browser has it, and the library keeps the Tab key in the
  same order in every engine (Firefox puts the content after the trigger but, from its last
  control, went back to its first). A popup that is closing is inert during its exit animation.
- `Menu`: Tab and Shift+Tab in an open menu close it and should move on from its trigger. The
  browser's own Tab started from the item while the menu was still open, and Firefox left focus on
  the trigger. The menu now moves focus itself, to the control after its trigger (Shift+Tab: the
  one before), from a submenu too, and inside a `Modal` it wraps as the dialog's Tab does.
- `Popup`: the scroll box of every plain-content popup was a tab stop of its own, an empty stop
  between the trigger and the popup's first control. It is a tab stop only while its content
  overflows and holds no control.
- `PopupTrigger` and `Tooltip` moved focus where the user had not put it:
  - Pointing at a Tooltip or a hover trigger and moving away focused the trigger, so a field then
    took the next keys typed into the page. Focus now goes back to the trigger when a popup closes
    only if it was in the popup.
  - Tab out of a field that opens a popup on focus (`triggerOnFocus`) bounced back to the field.
    Focus that moved on to another control now stays there.
  - A Tooltip or hover card shown by keyboard focus closed when the pointer passed over its
    trigger. The pointer leaving no longer closes it while the trigger has keyboard focus or focus
    is inside it; leaving focus, Escape or a press outside still do.
- `MenuItem` with `href`: Ctrl/Cmd+Enter and Shift+Enter opened the link in the same tab, because
  the item replaced Enter with a click of its own that carried no modifier keys. Enter on a link
  item is now left to the browser, which opens a new tab or window and still runs the item's
  `onClick`. Space, Enter on a button item and Enter on a disabled link are as before.
- `Popup` and `Tooltip`: the scroll box cut off the focus ring of a control at the edge of the
  content: a full-width `Button` or `Input` at the top or bottom of a popup lost 4px of its ring on
  three sides, and a link at the start or end of a Tooltip's text lost its ring. On each axis the
  popup pads, the scroll box now leaves 4px for the ring (as Menu dropdowns already did), without
  moving the content.
- Focus rings on filled surfaces (`Button`, `IconButton`, `Checkbox`, `Radio`, `Switch`, `NavLink`,
  `Chip`, `Badge` and `Card` links, `BreadcrumbItem`, inside a filled `Card`, `Section`, `Alert`,
  `Accordion`, `Row`, `Col` or `Stack`): a control's ring is drawn on the surface around it, but it
  took the control's own focus color, which a fill can match. On an accent filled Card the ring of
  a Checkbox, Radio, Switch or Card link was the fill color itself (1.00:1), and on the other fills,
  in dark and on seed colors the rings measured 1.0 to 2.8:1. Inside a filled surface the ring now
  takes the fill's text color (4.5:1 or more); an outline Card on the fill starts over with the
  focus color. A `SegmentedControl` segment and a field keep their focus color, as their ring sits
  on their own background.
- `Modal` and modal `Popup`: a control with `position: fixed` inside the dialog (a "Back to top"
  button) was left out of the focus trap, so Tab from the control before it wrapped to the dialog's
  first control. It is now in the dialog's Tab order.
- State over time: Popup, PopupTrigger, Menu, Tooltip, Checkbox. A popup whose trigger element was
  replaced while it was open (a trigger remounted by a new key, a list row rendered again after a
  refresh) jumped to the corner of the screen, because its CSS anchor name stayed on the old
  element; with `hideWhenDetached` it also kept watching the old element and could hide itself. The
  name and the watch now move to the new element. A controlled `Checkbox` lost its dash after a
  click when its owner kept `indeterminate` (a "select all" over rows that cannot all be selected)
  or took no change: the browser clears it on every click and only `checked` was put back. The dash
  now comes back whenever the props still ask for it; an uncontrolled Checkbox is left to the
  browser.
- Menu: an item removed while it has focus. An item that removed itself (an action with
  `closeOnItemClick={false}`) dropped focus to the page, and the arrow keys reached no item while
  the menu stayed open. Focus now moves to the item that took its place, or to the new last item;
  focus that the action moved somewhere else stays there.
- Server markup of open in-place popups. An open `Popup`, `PopupTrigger`, `Menu` or `Tooltip`
  rendered in place (`portal={false}`) was in the server markup unpositioned, at the top-left corner
  of its containing block over the page, until hydration. It now opens on the first client commit,
  as a portaled popup always did (`keepMounted` content stays in the markup, hidden).
- ThemeProvider sizes inside a Label, Field or group: Label, Field, RadioGroup, AvatarGroup with
  Input, Textarea, Select, Checkbox, Radio, Switch, SegmentedControl, Avatar. A ThemeProvider
  default for a control's size was ignored inside a `Label` or `Field`: both passed their own
  built-in `sm` down as if it had been chosen, so `themeDefaults={{ checkbox: { input: { lg: true }
  } }}` left a Checkbox in a Label small, and a provider-`lg` Input in a Field was 32px next to a
  40px provider-`lg` Button. `AvatarGroup` did the same with its built-in `md`, and a `RadioGroup`
  passed only its size prop, never its provider default, to its radios. The order is now: the
  component's own size prop, a size chosen on the parent (a prop, or a provider default for the
  parent), the provider default for the component, the parent's built-in size, the component's
  built-in size. An invalid Input's error icon takes the size the Input resolved (before, a provider
  size on the Input left the icon at the Label's size).
- themeOverride with a spread of the defaults. The documented pattern `theme.button.main.defaults =
  { ...theme.button.main.defaults, lg: true }` did nothing for `lg`, `xl`, `ghost`, `danger` or
  `accent` (it worked for `filled` and `pill` by chance): the old key of the group stayed on and the
  canonical key order picked it. A key a `themeOverride` turns on, by a spread or an edit in place,
  now wins over the keys of its group that were on before, as in `themeDefaults`.
- ThemeProvider dev warning. A `themeDefaults` or `extraClasses` branch that is `undefined` or
  `null` (`button: compact ? { ... } : undefined`) warned that it "does not match any theme node".
  It is now skipped, as `deepMerge` skips it; the flat form of a component with sub-themes still
  warns.
- An invalid Input with a width: Input, Field. An `Input` with `invalid` (or in a `Field` with an
  `error`) and a width from `style`, `wFit`, a `className` width, `noShrink`, `maxWidth` or a hide
  prop drew its error icon at the far end of a full-width box, hundreds of pixels from a 200px
  field, and pushed a Button beside it across the row; a hidden (`mobileHide`) invalid field left
  its icon on the page. While invalid, those props now go to the wrapper the icon sits in, as they
  already did with a section: the field keeps its width and place, and the icon sits at its end.
- Controls in a `<fieldset disabled>`: Button, IconButton, NavLink, Input, Textarea, Select,
  Checkbox, Radio, Switch, SegmentedControl, Field, Label. A `<fieldset disabled>` disabled the
  controls in it natively, but they kept full strength, a pointer cursor and, on a segmented
  control, the hover color and the sliding surface, so a form that was off looked on. They now look
  like their `disabled` prop: the same dimming on the same element (a sectioned or invalid Input and
  a Select dim their wrapper, a toggle its wrapper, a Field its label, and a Label around a control
  still dims once), the not-allowed cursor, and no pointer on buttons and toggles.
- A Label around a Select with a placeholder option: Label. A `Label` dimmed itself and its Select,
  with a not-allowed cursor, when the Select had a disabled placeholder option (`<option value=""
  disabled>Choose</option>`): its rule matched any disabled element inside it. It now dims for a
  disabled `input`, `select`, `textarea` or `button` only.
- A disabled Select's cursor: Select. A `Select` with `disabled` kept the pointer cursor of its
  `cursorPointer` default, unlike a disabled Input or Textarea. It now shows the not-allowed cursor.
- Panel text behind plain wrappers and in nested text: Card, Modal, Alert with Title, Text, List,
  Blockquote. A `<form>` or `<fieldset>` between a Card or Modal and its copy switched the copy back
  to page sizes (a 16px Text and a 24px-scale Title next to the Card's 14px copy, and wider gaps),
  and so did the second and third level of a nested List, a Text placed inside a Text (an inline
  span in a paragraph, such as an inline error in Markdown) and a Text inside a Blockquote. They now
  keep the panel's sizes. In an Alert, a Text in a `<form>` or `<fieldset>` and an inline Text in a
  Text follow the Alert's size too.
- Accordion title font: Accordion. The title of an `AccordionItem` took the page's body font (a
  serif on a page that sets one) instead of the UI font every other component uses. The summary row
  now has `fontSans` (a new `fontFamily` category on `accordion.summary`, so `themeDefaults` can
  change it).
- Popups opened toward a screen edge: Popup, PopupTrigger. A Popup of its own width (`wFit`, the
  default) opened from a trigger near the right or left edge shrank into the sliver of room beside
  the trigger's start edge (73px on a 375px phone) and broke its words mid-word, where a Menu
  already kept its width and opened past the trigger's other edge. Every fit-width popup but a
  Tooltip now keeps the width of its content (up to half the screen) and opens past the other edge;
  where `calc-size()` is missing it keeps at least the size's minimum width (`--popup-min-w`, 8rem
  at `md`), so a sliver still sends it to the other side. A popup given a width of its own
  (`matchWidth`, or a width or max-width in its `style` or `className`) keeps that width.
- A long menu in WebKit: Menu, Popup, PopupTrigger. In WebKit a Menu (or an edge-aligned popup)
  taller than the room above and below its trigger covered the trigger and ran from the top of the
  screen to the bottom without scrolling, and one beside its trigger (a submenu, `placeRightStart`)
  ran off the bottom of the screen. The capped position options used `anchor()` in their insets and
  relied on the box stretching between them, which WebKit does not do. They now size the box from
  the room in their own position area, so the menu takes the roomier side, keeps its trigger in view
  and scrolls, in WebKit as in Chrome. WebKit also runs a popup's position options again from the
  first one whenever a style inside it changes (an item's hover color, a fade at the scroll edge),
  and under the first option the menu was not capped, so a scrolled menu jumped back to its top as
  the pointer crossed it, and End focused an item below the visible part. Once the browser has
  placed a popup that scrolls, the Popup now keeps that box until the page scrolls, the window
  resizes or the content changes size, and then lets the browser place it again.
- Toggles and Progress on fills and in the dark scheme: `Checkbox`, `Radio`, `Switch` and
  `Progress`. On a filled `Card`, `Alert` or `Section`, a checked toggle of the fill's own color
  melted into it (an accent Checkbox on an accent Card was 1.0:1, and an on Switch showed only its
  knob). Toggles of other colors sat at 1.0 to 1.2:1 on most fills, and unchecked boxes and off
  tracks fell under 3:1 on several. On a fill, the box, ring and track edge of every toggle now
  take the fill's text color. Outside a fill nothing changes.
  In the dark scheme a `Progress` drew its value in the filled shade of its appearance, 2.3 to
  2.9:1 against the track for every appearance but `primary`. It now paints the appearance's text
  color there. On a fill, the value took the fill's own color, so the empty track read as the
  value. There the value now takes the fill's text color over a tint of it. The track's class is
  now `bg-(--vane-progress-track)`.
- Seed colors under a dark system: `--seed-accent`, `--seed-success`, `--seed-danger`,
  `--seed-warning` and `--seed-info` picked their light or dark side by the used `color-scheme`,
  while every other color follows `data-theme`. On a page without `data-theme` that declares
  `color-scheme: light dark`, a dark system turned the seeded colors dark on the light page. That
  covered Buttons, Badges, tints, borders, focus rings, the invalid cue of a field and the NavLink
  indicator. They now follow `data-theme`, like the tokens.
- Forced colors (a Windows contrast theme): what the library drew with a tint, a box-shadow or a
  gradient disappeared, because forced colors drop them.
  - Selected and pressed states: the selected segment of a `SegmentedControl` and the on state of
    a `Switch` looked the same as the off state. So did the current `NavLink` (also in a tab bar,
    with an indicator, or in a `glide` Row or Col) and the current or selected `MenuItem`, and a
    pressed `Button`, `IconButton` or `Chip`.
  - Edges: `Input`, `Select`, `Textarea`, `Button`, `IconButton`, `Chip` and the
    `SegmentedControl` track had no edge (an empty field was invisible), and neither did `Modal`
    or `Popup` (`Tooltip` and `Menu` dropdowns too).
  - Focus: a focused field showed no focus.
  - Marks: a `Progress` showed neither track nor value. The `Spinner` drew a closed ring. A `Badge`
    dot, a `Divider` and the shapes of a skeleton vanished, and the placeholder text of a skeleton
    showed through its bar.
  
  These are now drawn in system colors:
  - edges in ButtonBorder
  - a field's focus in Highlight
  - a selected, current or pressed item in Highlight with HighlightText, like a selected list item
  - the Switch knob in the text color
  - the Progress value in Highlight inside an edge
  - marks in the text color
  - skeleton shapes and bars in GrayText
- `Select`: the option under keyboard focus in the open list showed only a tint, 1.09:1 against
  the list, and none at all in forced colors. It now takes the focus ring, inside the option, in the
  field's focus color; the list of a filled field is the field's own fill, and there the ring is
  the fill's text color. Either reaches 3:1 or more against the option, also for a field on a
  filled surface: 3.2:1 for a `success` or `info` field in the light scheme, 3.5:1 for a `danger`
  one in the dark, 3.05:1 for a `success` field under a lime `--seed-success` (#a3e635), and 3.9:1
  or more for every other field.
- Print: a page or region with `data-theme="dark"` printed its light text on white paper (1.04 to
  2.6:1). It now prints in the light scheme. What showed a state with a background printed nothing
  (browsers leave out backgrounds by default):
  - a checked `Checkbox`, `Radio` or `Switch` printed as an empty box or track
  - a `Progress` printed no value
  - the selected segment of a `SegmentedControl` looked like the others
  - a `Badge` dot and a `Divider` vanished
  - a filled `Button`, `Badge`, `Card` or `Alert` printed its white text on white, at 1 to 1.14:1

  These now print their backgrounds (`print-color-adjust: exact`). `Input`, `Textarea`, `Select`,
  `Button`, `IconButton` and `Chip` take it too: their edge is an inset ring (a box-shadow), not a
  border. Chromium prints a box-shadow even when it leaves out backgrounds (checked in Chrome 158),
  so there these edges printed before too; the declaration keeps them in a browser that leaves
  box-shadows out with the backgrounds.
- Filled items that paint no surface at rest: `NavLink`, `MenuItem`. A `filled` NavLink or
  MenuItem that was not the current, selected or open one painted nothing but took the fill's text
  color, so its label was white on a light page (1.0:1) until hovered. It now takes the text of an
  outline item at rest, paints its fill's hover step with the fill's text under the pointer and
  while pressed (5.8 to 8.4:1), and fills when current, selected or open.
- Text that paints no surface on a fill: `MenuItem`, `MenuLabel`, the `cite` line of a
  `Blockquote`. On a filled Card, Alert or Section they kept their page colors (a MenuItem 1.1:1; a
  MenuLabel 3.27:1 on the ink fill, 1.0 to 1.4:1 on the colored fills and 1.8 to 2.5:1 on the
  fills of the dark scheme); like a NavLink, Breadcrumb or muted Text they now take the fill's text
  color, and a MenuItem takes the fill's own hover and pressed tints.
- `MenuLabel` takes `disabled`: it dims like the disabled items it heads. The prop was accepted
  and did nothing.
- Accordion focus ring: `AccordionItem`. The summary row has no appearance of its own, so its focus
  ring took the browser's default color, which disappeared on a filled Accordion (1.0:1). It now
  takes the Accordion's focus color, and the fill's text color on a fill.
- Forced colors: an invalid `Input`, `Textarea`, `Select`, `Checkbox`, `Radio`, `Switch` or
  `SegmentedControl` looked like a valid one (an Input showed only its error icon). A field and a
  SegmentedControl track now draw their edge three times as thick, a toggle a dashed ring. A ghost `Mark` was dark on dark with a dark system palette (the
  browser paints a mark's text in the system highlight's text color); every Mark now takes the
  system highlight behind it.

## 1.13.2

`2026-12-17`

### Fixed

- Trigger ARIA of `PopupTrigger`, `Menu` and `Tooltip`: the attributes they add to the element
  that opens them now depend on what that element renders. Before, `PopupTrigger` gave every
  component trigger `aria-expanded` and `aria-haspopup`, and `Menu` gave them to any trigger, so an
  `Input`, an `Input` with a section, a `Textarea`, a `Badge`, a `Card`, a `Text`, an `Avatar` (an
  image) and a link without `href` carried attributes ARIA does not allow on them, and screen
  readers announced a text field as a collapsed button. Now a button, a link or a menu item gets
  `aria-haspopup`, `aria-expanded` and `aria-controls`; a text field, textarea or select only
  `aria-controls`; an element with `role="combobox"` gets `aria-expanded` (which a combobox
  requires, also when disabled); any other element only `aria-controls`, and a development warning
  says to use a `Button` or `IconButton` (with the `Avatar` or `Badge` inside), since a keyboard
  cannot reach it. The server markup follows the trigger's element too.
- `PopupTrigger`: `aria-haspopup` took the popup's role as its value, which is invalid for
  `alertdialog`, `region`, `group`, `status` and the other roles ARIA has no value for. An
  `alertdialog` is now announced as `dialog`, and a popup role without a value sets no
  `aria-haspopup`.
- `PopupTrigger` and `Menu` opened from a text field: the popup was named after the field, and a
  reference to a field reads its value, so a dialog opened from an empty field had no name. The
  popup now takes the field's own name: its `aria-labelledby`, `aria-label`, the `Label` or `Field`
  label around it (which gets an id when it has none), or its `title` or `placeholder`.
- `Tooltip` around a `Menu` or a `PopupTrigger`: the tooltip went to the menu's dropdown or was
  dropped, so it never showed, and around a `Menu` the tooltip's ref replaced the menu's own, so
  the first item no longer took focus when the menu opened. The `Tooltip` now moves onto the
  button that opens the menu or popup, and describes it.
- `Input` with `readOnly` and `type` `button`, `submit`, `reset` or `image`: it carried
  `aria-readonly`, which ARIA does not allow on a button. Text, number and the other field types,
  and `Checkbox`, keep it.

## 1.13.1

`2026-12-16`

### Fixed

- `Code` in a table cell keeps a prop name or a key on one line again. Since 1.13.0 a token in
  `Code` could break anywhere, and a table sizes its columns from their narrowest content, so a
  column of prop names on a phone shrank until each name broke into pieces (`mobile` / `Hide`). In a
  cell the token now counts at its whole width; a token longer than a cell the table cannot widen
  still breaks at the cell's edge. Code in running text still wraps anywhere.

## 1.13.0

`2026-12-16`

### Added

- `--color-border-toggle`, the edge color of an unchecked `Checkbox` and `Radio` and of the knob of
  an outline or ghost `Switch` (see Fixed). Set it to change those edges without touching the text
  fields' `--color-border-form`.

### Changed

- `Code`: inline code now wraps with the sentence around it. Before, `Code` defaulted to
  `whitespaceNowrap`, so a sentence with a longer snippet (`import { Button } from "@vaneui/ui"`)
  could not wrap and stuck out of its column on a phone. Now the code breaks at its spaces, a token
  longer than the line (a key, a hash) breaks anywhere, and every line keeps the chip's padding and
  corners. Add `whitespaceNowrap` to keep a snippet on one line.

### Fixed

- `Menu`, and a `Popup` placed at an edge of its anchor (`placeBottomStart`, `placeTopEnd`,
  `placeRightStart` and the others): in a corner of the screen (a row menu on the last row of a
  table, a trigger in the bottom-right corner) the dropdown covered its own trigger or ran off the
  screen. Its list of fallback positions held six entries and Chrome tries no more than five, so the
  one that flips both ways was never reached. Now the popup tries the other side, the other edge,
  then both, and only then a capped position on the roomier side, so in a corner it opens above the
  trigger and lines up with its other edge. A popup with more items than the screen holds still
  scrolls, with its last item on screen.
- `Menu`: near the right edge of the screen a menu shrank into the room left beside its trigger and
  wrapped every item onto two lines (on a 768px screen, items 52px tall instead of 32px). A menu of
  its own width now keeps the width of its longest item, up to half the screen, and opens past the
  other edge of its trigger when its own side is too narrow. Browsers without `calc-size()` (Chrome
  before 129) shrink the menu into the room as before.
- `Select`: a field near the bottom of the screen opened its list in the few pixels left below it,
  one option tall and scrolling, although the whole list fit above it. The list now opens below only
  when all of it, or 12rem of a long list, fits there, and above otherwise; a list that fits below
  still opens below, also when there is more room above. Browsers without `calc-size()` keep the
  list below as before. This applies where the list is drawn by the page (`appearance: base-select`,
  Chrome 135); elsewhere the browser places its own list.
- `Modal` (and `Popup`, `Overlay`): pressing Escape on an open `Select` list inside the dialog
  closed the list and the dialog together, losing what was typed in it. The first Escape now closes
  only the list and the next one closes the dialog. Browsers without the `:open` selector behave as
  before.
- `Overlay` with `portal={false}` and `absolute` covers its nearest positioned ancestor again (a
  scrim over one Card). Since 1.8.6 every open Overlay went into the browser's top layer, where an
  absolute element is placed against the viewport: the scrim covered the top of the page, out of
  sight once the page was scrolled, and nothing appeared on the Card. An Overlay rendered in place
  that is not `fixed` now stays in the page with its `z-index` and still closes on Escape; a fixed
  one (the default), portaled or not, sits in the top layer as before.
- `SegmentedControl` stays inside its container. The track was as wide as its labels and a segment
  could not shrink below its label, so in a narrow Card (a phone's 288px Card with Available,
  Focusing and Out of office) the control ran past the Card's edge, and with `wFull` the track fit
  but the last segment spilled out of it. The track now stops at the container's width, the segments
  shrink, and a label without room ends in an ellipsis. The selected surface still covers its
  segment.
- `Alert`: a title and description one wrapper deeper now look like the ones placed straight in the
  message block. Before, an Alert colored its title, made the description secondary and set its own
  text size only for a `Text` in a `Col`, `Stack` or `Row` placed straight in the Alert, so a `Col`
  of title and description above a `Row` of buttons (or a `Row` holding the `Col` and an action)
  showed 16px text in the default color. Now `Col`, `Stack` and `Row` wrappers at any depth count as
  the message block, and any other component inside it (a `Button`, a `Card`) keeps its own text.
  Browsers without `@scope` (Firefox before 146) keep the one-wrapper rule.
- `ListItem`: a truncated or clamped item keeps its bullet or number. Before, `truncate` clipped the
  marker (the item got `overflow: hidden`), `lineClamp2` to `lineClamp5` removed it (the item was no
  longer a list item), and `noTruncate` removed it too. Now the item cuts its text in an inner
  `span.vane-list-item-text` and stays a list item, with an `icon` kept on the same line.
- `Text` in a `Row`: a long token (an email, a URL) beside a label now wraps inside the row. Before,
  the token kept its whole width as the row's minimum, so in a 220px row "billing@northwind.example"
  ran 48px past the edge while the label beside it wrapped. Now, in browsers with `calc-size()`
  (Chrome 129), a word in a row keeps its width but a token longer than 12 characters can shrink and
  wrap; ordinary words still never break mid-word. Other browsers keep the old width; `breakAll` on
  the value wraps it there.
- `Label`: a sentence with inline `Code`, `Kbd`, `Mark`, `Link` or emphasis stays one piece next to
  its control. Before, `<Label row><Checkbox />Explicit <Code>xs</Code> checkbox overrides the
  <Code>lg</Code> label</Label>` split into five narrow columns beside the checkbox (and in a column
  Label each code word sat on a line of its own). Now the text and the inline elements in it share
  one `span.vane-label-text` that wraps as a paragraph.
- `Breadcrumb`: the separator before an item that wraps onto more lines stays on the item's first
  line. It was centred against the whole item, so it sat between the item's lines.
- `skeleton`: the bar of an empty text stays inside a narrow container. Before, a fit-width `Title`
  or `Text` with nothing in it took the width of its 8 to 16-character bar, so in a narrow Card (on
  a 320px phone) a long bar ran past the Card's padding and edge, and beside an `Avatar` in a `Row`
  it pushed the row wider. Now the bar stops at the container's content edge.
- `Checkbox`, `Radio` and `Switch`: an unchecked box, an unchecked radio and the off track of a
  `Switch` reach 3:1 against the page and a Card, in the light and the dark scheme (WCAG 1.4.11 asks
  3:1 for the edge that shows where a control is). The gray edge was 1.4:1 on a white Card and on a
  dark one, and the off track of a filled Switch 1.3:1, so the unchecked boxes of a settings matrix
  all but vanished. The edge takes the new `--color-border-toggle` token (neutral 62% light, 55%
  dark), the off track `--color-bg-toggle` (now neutral 62% light, 52% dark), and the knob of an
  outline or ghost Switch takes the edge color. Text fields keep the lighter `--color-border-form`,
  which drew these controls before; their label, placeholder and size already show where they are.
- `MenuItem` with `aria-current` (`"page"`, or any value but `"false"`) takes the tint and the
  semibold weight of an active `NavLink`, and keeps the tint under the pointer. MenuItem had a style
  for `aria-selected` only, so a phone navigation menu built from MenuItems showed its current page
  like every other item.
- `Avatar` with `primary` (an `outline` Avatar, the default variant) draws a hairline in
  `--color-border-primary` around its shape, as a primary outline Button or Chip does. It was
  painted in the page color with no border, so its initials floated with no circle around them, and
  two of them in an `AvatarGroup` read as one word ("AL AT"). The other appearances keep their tint.
- Tertiary text (`--color-text-tertiary`) is neutral 54% in the light scheme, from 55.6%
  (neutral-500), so a tertiary `Button`, `Badge` or `Chip` reaches 4.5:1 on its own tint: it was
  4.35:1. It stays lighter than secondary text (52%), and the dark scheme keeps 65%.
- `NavLink` with `active`, a `MenuItem` with `aria-current`, and a NavLink or MenuItem with
  `aria-selected="true"`: their text, and a secondary or tertiary `Text` (or other typography)
  inside them, is drawn 30% closer to the primary text color, so it keeps 4.5:1 on the selection
  tint in every appearance and both schemes. The tint is the pressed (or, for `aria-selected`, the
  hover) step of the appearance, which the text tokens are not tuned for: an active success NavLink
  was 4.2:1 light and 3.9:1 dark, a tertiary one 3.2:1, and the tertiary preview line of an active
  conversation row 3.9 to 4.05:1. A primary NavLink looks the same as before; on a fill the links
  keep the fill's text color.
- `Input`, `Textarea` and `Select` with `filled`: the placeholder reads on the fill. It kept the
  browser's half-transparent text color, 1.9 to 3.2:1 on a fill (danger 1.9:1, primary 3.2:1 in the
  dark scheme). On the primary and secondary fills it is now the text color mixed 35% and 15% toward
  the fill, 4.5:1 or more and lighter than a value (primary 7.0:1 against a 17.2:1 value). A status
  or tertiary fill, and a seeded one, gives its own text only 4.5 to 5.3:1, so a placeholder at 4.5:1
  would look like a value; there it is the text color mixed 20% toward the fill, 3.5 to 4:1.

## 1.12.1

`2026-12-15`

### Added

- `minHDvh` on `Row`, `Col`, `Stack`, `Card`, `Section`, `Container` and `Grid2` to `Grid6` makes
  the box at least as tall as the visible viewport (`min-height: 100dvh`), for a sign-in page or
  an error page that centres its content and still grows with it. `hDvh` (on every component with
  the height props) makes it exactly that tall, for an app shell whose panes scroll on their own.
  Both follow a phone's browser bars, where `hScreen` (`100vh`) runs under them. A
  `min-h-dvh` or `h-dvh` class did this before.
- `textBalance` and `textPretty` on `Text`, `Title`, `SectionTitle`, `PageTitle`, `Link`,
  `Blockquote` and `ListItem` set `text-wrap`: `textBalance` gives a heading or a short centred
  line lines of even length, `textPretty` keeps a single word off the last line of a paragraph.
- `flex1`, `flexAuto`, `flexNone` and `noShrink` on the typography components and `Divider`, for a
  label that keeps its width next to a growing line in a `Row`, or a `Divider` that fills the room
  between two labels. They took `flex-1` and `shrink-0` classes before.
- `truncate` (and the `lineClamp*` values) and `minW0` on `Code`, so a long key or URL in a `Row`
  ends in an ellipsis. `Kbd` keeps its categories.
- `alignSelf*` on `Input`, `Select` and `Textarea`. On an Input with a section and on a Select it
  goes to the wrapper box, which is the item its parent aligns, next to the width and flex props.
- `cursor*` on `Row`, `Col` and `Stack`, as on `Card`, for a box that is a label or a click target.
- `srOnly` on `Checkbox`, `Radio` and `Switch` hides the whole control and keeps its input in the
  tab order, for a choice drawn by something else (a colour swatch, a card around a label). A
  `sr-only` class did this before.

## 1.12.0

`2026-12-14`

### Added

- `noCollapse` on `Grid2` to `Grid6` keeps the grid's column count at every width. A grid drops to
  fewer columns below 1024px and 768px by default, which split short figures such as three counts
  in a card onto three rows on a phone; it took a `max-tablet:grid-cols-*` and a
  `max-mobile:grid-cols-*` class to keep them.
- `autoFit` on `Grid2` to `Grid6` lays the columns out by the grid's own width instead of the
  screen's: as many columns as are at least `--grid-min` wide (12rem by default), up to the grid's
  count, and one column when the grid is narrower than that. A card grid in a sidebar or a narrow
  card took a `grid-cols-[repeat(auto-fit,minmax(...))]` class for every breakpoint before.

### Changed

- `Grid4` drops to 2 columns below 1024px, as it already did below 768px. It showed 3 columns
  between 768px and 1024px, which left the fourth item of a row of four alone on a second row.
  A `max-tablet:grid-cols-3` class keeps the old layout.

## 1.11.1

`2026-12-14`

### Fixed

- `skeleton`: an `<svg>` inside a placeholder took its corners as a share of each side, 21.74% of
  its width and of its height. On a square icon that is the corner of an `Icon`, but a wide drawing
  (a banner or a chart across a Card) got a long ellipse at each corner: on a 384x88 banner, 83px
  wide and 19px tall. The radius now stops at the corner of the largest Icon (about 7px), so icons
  keep their corners and a wide drawing gets round ones.

## 1.11.0

`2026-12-14`

### Fixed

- `Input` with `startSection` or `endSection`, and `Select`: `flex1`, `flexAuto` and `flexNone` went
  to the inner field instead of the wrapper box around it, which is the flex item. In a `Row`, a
  sectioned Input or a Select with `flex1` kept its own width while a plain Input next to it
  grew, so a search box with an icon did not fill the row. The flex props now go on the wrapper,
  next to the width props and `noShrink`; an Input without a section keeps them, as before.

### Changed

- The package's `author` field names VaneUI with the contact address
  [hello@vaneui.com](mailto:hello@vaneui.com) and https://vaneui.com, so npm and package tools show
  where to write, and the README lists it under Links. The `author` field was empty before.

## 1.10.2

`2026-12-12`

### Fixed

- `Input`, `Select` and `Textarea`: since 1.10.0 `noFocusVisible` did not turn off a field's focus
  look. The focus border and 3px halo came from a stylesheet rule that no prop reached, so a field
  that should blend into its container (a search bar in a dialog, a borderless message box) still
  showed a ring when focused. `noFocusVisible` now drops both. A field with `focusVisible` (the
  default) carries the `vane-field-focus` class, which the rule reads.

## 1.10.1

`2026-12-10`

### Fixed

- `Select`: in 1.10.0 the option under the pointer or keyboard focus in the list of an outline field
  (the default) had the list's own background, white on white, so the focused option could not be
  seen. It takes the appearance's hover tint again, the one a `Menu` item shows.
- `Menu` items and `Select` options had corners worked out from their own height, so they did not
  follow the dropdown around them: 19.2px items in a 24px default `Menu` and 11.5px options in a
  24px list. They now take the dropdown's corners less its padding and border (17px in both
  defaults, 3px with `rounded`), at every size, with `squircle` and with `--br-scale`, like the
  selected segment of a `SegmentedControl`. A `Menu` item with a shape of its own keeps its own
  corners.
- `Textarea` at `sm`, the default size, had the padding of `md` (8px above and below the text), so
  it had more padding and rounder corners than an `Input` next to it. It has the `Input`'s padding
  at every size again: 6px above and below at `sm`, and the same corners. A three-line `Textarea`
  at `sm` is 72px tall (76px in 1.10.0).
- `Popup`, and so every open `Menu` dropdown and `Tooltip`, had no border and no shadow in Safari 26:
  WebKit drops the default values of the stylesheet's registered custom properties on an element
  with anchor position fallbacks, and the border style and the shadow layers read them. The popup
  now declares those values itself.

## 1.10.0

`2026-12-10`

A new default look: neutral grays, ink buttons, a blue accent on state, squircle corners and one
height scale for controls. No prop, export or rendered element changes, but most components look
different. By the rules above that is a major version; this release ships it as a minor at the
maintainer's call. "Keeping the old look" below lists the settings that bring parts of it back.

### Changed

- **Colors.** The grays are neutral (no blue tint) for text, surfaces, borders and the filled
  primary, which is near-black ink (neutral-900; neutral-200 in the dark scheme). Hover and pressed
  steps are a visible step apart (the primary hover was 1.04:1 on white). The accent is blue
  (blue-600, blue-400 in the dark scheme) instead of rose, and the focus ring of the neutral
  appearances takes it. The dark raised surface is neutral-900.
- **Checked controls are blue, actions stay ink.** `Checkbox`, `Radio`, `Switch` and the `Progress`
  fill default to `accent`. An unchecked control keeps its neutral border. A control with its own
  appearance keeps it.
- **Squircle corners by default.** Every component that defaulted to `rounded` defaults to
  `squircle`: `corner-shape: squircle` at `--squircle-scale` (a new token, 2.4) times the rounded
  radius where the browser supports it, and exactly the rounded radius where it does not. `rounded`
  still draws round corners; `pill` and `sharp` are unchanged. The squircle factor was a fixed 1.8.
- **Controls share one height scale**: 24 / 32 / 36 / 40 / 48px from `xs` to `xl` for `Button`,
  `IconButton`, `Input`, `Select`, `Textarea` rows and the `SegmentedControl` track, with 14px text
  up to `lg` and 16px at `xl` (a larger control is taller, not louder; `md` and `lg` were 16 and
  18px). Corners are a quarter of the height (a filled `Icon` too, which had 22% of its box like
  the old Button). A `Button` has 8 / 12 / 14 / 16 / 20px sides, 14 to
  20px icons and a 4 to 8px icon gap; a field's sides are 12px up to `md`. `MenuItem` and `NavLink`
  rows are 24 / 32 / 36px at `xs` to `md` with 14px text from `sm`.
- **Line heights on a 4px grid, no tracking.** `--lh-base` is 20/14 (was 1.6) and `--ls-base` is 0
  (was -0.011em). `Text` runs 12/16, 14/20, 16/24, 18/28 and 20/28 from `xs` to `xl`; `List`,
  `ListItem` and `Blockquote` are 1.5. In a `Card` or `Modal` an unsized `Text` is 14/20, the
  surface sets 14px text on itself (bare text and a `Link` match it), and a `Row` or `Col` of
  content there has an 8 or 12px gap at `md` (one that holds Cards keeps the page gap).
- **Heading scale for app screens.** At `md` on a desktop `PageTitle` is 30px (was 48),
  `SectionTitle` 20px (was 36) and `Title` 18px (was 24); `lg` and `xl` are the hero sizes
  (`PageTitle` 48 and 60px).
- **Sizes.** `Badge` is 16 / 20 / 24 / 28 / 32px tall with 12px text at `sm` and `md`. `Kbd` is a
  flat key in the UI font, medium weight and no border; it still scales with the text around it,
  at 6/7 of it at `md` (was 3/4), so in 14px text it is a 20px key with 12px text. `Avatar`
  is 20 / 24 / 32 / 40 / 48px (`md` was 40px). `Progress` is 2 / 4 / 6 / 8 / 12px (`md` was 8px).
  `Switch` is 32 x 18px at `md`. `Checkbox` and `Radio` are 16px at `sm`. `Table` rows are 36px at
  `sm` under a 40px header row, with 12px sides. A `md` `Card` has a 16px gap (was 12px). A `Field`
  has 8px from its label to its control at `sm`. A `Label` and a `Field`'s help and error text are
  the text size of a control of their size, 12 / 14 / 14 / 14 / 16px from `xs` to `xl` (a `sm`
  Field's help was 12px, and an `md` Label was 16px over a 14px field). A `Tooltip` has 10 / 12 /
  12 / 12 / 14px text, 2px under a Button of its size (`md` to `xl` were 14 to 18px). An `Alert` at `md` has a 12px inset, an 8px gap, 9px corners and a
  16px icon.
- **Weights.** `Button`, `Badge` and `Th` are medium (500, were semibold); headings stay semibold.
- **Defaults.** `Alert` is `primary` (was `info`), `Table` is `primary` (was `secondary`), `Avatar`
  has no border, `Kbd` is `fontSans fontMedium noBorder`, and a `Switch` is centred in its row
  (`alignSelfCenter`).
- **One cue per state.** A `secondary` outline or ghost `Button`, `IconButton`, `Badge` or `Chip` is
  ink text on a gray fill with no ring. A status outline one (`accent`, `success`, `danger`,
  `warning`, `info`) is a tint and its text with no ring, the light tint one step stronger. An
  outline `Alert` is a neutral bordered strip on the raised surface: a status Alert colors its
  leading icon and its title (the first `Text` of the message block), and the `Text` after the
  title is secondary; a status Alert with no icon and no message block colors its text instead.
  `Kbd` and `Avatar` are flat gray. A `Link` underline is 1px, 0.2em below the
  text and at 45% until hover.
- **Fields.** A focused `Input`, `Select` or `Textarea` draws its border in the focus color with a
  3px halo, instead of an outline 2px outside its border (an invalid one keeps the danger color).
  An outline field does not tint on hover, its placeholder is the secondary text color (lighter
  than before), and a disabled one sits on the tertiary gray.
- **Switch and buttons.** A filled `Switch` that is off is a gray track with a white knob with a
  small shadow (new tokens `--color-bg-toggle` and `--color-bg-toggle-knob`); outline and ghost keep
  the field track. A pressed `Button` or `IconButton` moves down 1px, and an open menu trigger keeps
  its hover color.

### Added

- A `prefers-contrast: more` layer: when the system asks for more contrast, secondary and tertiary
  text are darker (lighter in the dark scheme) and the borders of surfaces and fields and the off
  Switch track reach 3:1 against the page.
- Targets of at least 24px: a `Checkbox`, `Radio` or `Switch` smaller than that takes the pointer
  in an invisible area around its box, without changing the layout. Up and down the area stops at
  the line the control sits on, so it adds nothing to a scroll box.
- Tokens: `--squircle-scale`, `--color-bg-toggle`, `--color-bg-toggle-knob`.

### Fixed

- A click on the check mark, dash or dot of a `Checkbox` or `Radio` that was not inside a `Label`
  landed on the mark and did not toggle the control. The marks let the pointer through.
- A `Textarea` without `rows` was at least three lines tall including its padding, so it showed
  about two lines and a fifth. Its floor is three lines plus the padding.
- A `Text` in an `Alert` had a taller line than the Alert's leading icon, so the two sat up to
  half a pixel apart. A `md` (or unsized) `Text` there takes the Alert's line height.

### Keeping the old look

- Round corners: set `rounded` on a component, or for all of one kind through `ThemeProvider`
  (`themeDefaults={{ button: { main: { squircle: false, rounded: true } } }}`).
- Ink checked controls: `themeDefaults={{ checkbox: { input: { accent: false, primary: true },
  wrapper: { accent: false, primary: true } } }}`, and the same for `radio` and `switch`.
- The rose accent: `:root { --seed-accent: #f43f5e; }`.
- Semibold buttons and badges: `{ button: { main: { fontMedium: false, fontSemibold: true } } }`
  and `{ badge: { fontMedium: false, fontSemibold: true } }`.
- Larger headings: use the next size up (`<PageTitle lg>` is 48px), or give the heading a size class.
- The colors: re-declare the `--color-*` tokens (see the dark mode guide for the pairs).

## 1.9.1

`2026-12-09`

### Fixed

- The selected segment of a `SegmentedControl` had corners worked out from its own height, so they
  were 1 to 3px rounder than the track around it and the two curves did not run side by side (a
  `squircle` control was up to 1px off). The segment's corners are now the track's radius less the
  track's padding, on the sliding indicator and on a segment that paints itself, at every size, with
  `squircle` and with `--br-scale`. A segment with a shape of its own keeps its own corners, and
  `pill` and `sharp` controls look as before.

## 1.9.0

`2026-12-09`

### Added

- Table cell alignment: `alignTop`, `alignMiddle`, `alignBottom` and `alignBaseline` on `Table`,
  `Thead`, `Tbody`, `Tfoot`, `Tr`, `Th` and `Td`. Set it once on the Table and every cell follows;
  a section, a row or a cell with its own value wins, and a table nested in a cell starts at the
  top again. Cells still sit at the top by default. Before, the cells carried a fixed `align-top`
  class and a table of avatars or badges needed `className="align-middle"` on every cell.
- `tabularNums` gives every digit the same width, so amounts in a column and live counters line
  up and do not shift; `proportionalNums` undoes it. It is on `Text`, `Title`, `SectionTitle`,
  `PageTitle`, `Link`, `List`, `ListItem`, `Blockquote`, `Badge`, `Table`, `Th`, `Td`, `Card`,
  `Row`, `Col`, `Stack`, `Grid2` to `Grid6`, `Section` and `Container`, and the setting is
  inherited, so `<Table tabularNums>` or `<Card tabularNums>` reaches the text inside. Before, the
  `tabular-nums` class did nothing with the prebuilt `@vaneui/ui/css`, which did not contain it.
- `minW0` on `Row`, `Col`, `Stack`, `Card`, `Grid2` to `Grid6`, `Section` and `Container`: the box
  can shrink below its content's width (`min-width: 0`), so a long line inside it truncates or
  wraps instead of pushing its parent wider.
- `divided` on `Row`, `Col` and `Stack`: a 1px line in the divider color between each pair of
  children, in place of the gap (a divided Grid also draws lines around its cells). A column
  draws it above each child after the first, a row on the inline start; a row that stacks
  (`mobileStack`, `tabletStack`, `desktopStack`) turns its lines horizontal below that width. The
  children bring their own padding.

### Changed

- `Th` and `Td` no longer carry the `align-top` class: the stylesheet aligns the cells, through
  the variable the new alignment props set. Cells still sit at the top, and an `align-*` class
  given to a cell still wins. An `extraClasses` or `className` rule that expected `align-top` in
  the cell's class list no longer finds it.

### Fixed

- `truncate` on a fit-width component (`Text`, `Title`, `Badge` and the other typography) now cuts
  a long line at the edge of its parent. With `white-space: nowrap` the component's fit-content
  width was the whole line, so it overflowed its parent and never showed the ellipsis; `truncate`
  now adds `max-width: 100%`.
- `NavLink` `indicatorStart` and `indicatorBottom` on a rounded, pill or squircle item (`rounded` is
  the default) draw a straight bar inside the item: a 3px accent bar half the item's height, 4px in
  from the start edge, or a 2px bar under the label. Before, both were inset shadows, which follow
  the corner radius, so the active mark bent into a crescent, the bottom bar curved up at its ends
  and the grey start rail bent into a bracket on every item. Inactive rounded items now draw no
  rail. A `sharp` item keeps the edge rail and bottom bar as before, so a docs sidebar rail or a
  tab bar on a border takes `sharp`.

## 1.8.6

`2026-12-06`

### Changed

- `Modal`, `Overlay` and `Popup` (with the `Menu` and `Tooltip` built on it): an open one sits in
  the browser's top layer, as a manual popover. A sticky header or a widget with a higher
  `z-index` no longer covers a menu or a dialog, and an ancestor with `overflow: hidden` or a
  `transform` no longer clips a popup rendered in place (`portal={false}`). The order is the one the
  `z-index` stacking gave: the latest opened on top, a popup opened from a dialog above it. Focus,
  the inert background, Escape and outside clicks work as before. An element outside the top layer
  now paints under an open overlay whatever its `z-index`, so the overlays a page marks with
  `data-vane-overlay` or registers with `useOverlayRegistration()` (a toast region) are lifted into
  the top layer above it while it is open, and put back after. A browser without the popover API
  (before Chrome 114, Firefox 125 and Safari 17) stacks by `z-index` as before.
- `Popup` (and the `Menu` and `Tooltip` built on it): a popup taller than the room on both sides
  of its anchor takes the roomier side and scrolls inside itself, placed by the browser. Popup
  measured the room beside a menu's trigger on every scroll and resize and wrote it to
  `--popup-scroll-max-height`; four `@position-try` options in the stylesheet now do it, listed
  after the plain flips, so a popup that fits on its own side or the other one goes there as
  before. Every popup gets them, not only a menu, so a long popup no longer runs off the screen.
  Popups centred beside their anchor (`placeLeft`, `placeRight`) get none, as before. The
  `--popup-scroll-max-height` variable is gone.
- `Popup` in browsers without CSS anchor positioning (before Safari 26 and Firefox 147): the
  script that placed the popup there is a quarter of its size. It places the popup on open, on
  scroll and resize and when the popup changes size: on the requested side, or the other one when
  it does not fit and that one has more room, kept in the window and no taller than the room. It
  no longer watches the whole page for layout changes that move the anchor without a scroll or a
  resize, and a popup beside its anchor is not capped there.
- `Textarea autosize`: the script that fitted the box to its text in browsers without
  `field-sizing` (before Safari 26.2 and Firefox 152) is gone. There the box keeps its rows and
  gets its resize handle back.
- Card and Modal type scale: a `Title`, `Text`, `List` or `Blockquote` inside `Col`, `Stack`,
  `Row` and `Grid` wrappers in a Card or Modal takes the panel sizes at any depth; the selector
  chains that did it stopped at four wrappers. One `@scope` rule replaces them. A browser without
  `@scope` (before Safari 26.4 and Firefox 146) shows these at the page sizes.
- `SegmentedControl`: the selected surface slides to the segment picked next. The control draws it
  once, placed on the selected segment with CSS anchor positioning, and the segment's own
  background turns transparent; the colors, shadow and corners are the ones the segment painted,
  for every variant, appearance and size and in the dark scheme. With reduced motion it moves at
  once. A segment with its own appearance, size, variant or shape, or a disabled one, paints its
  surface itself as before, and a skeleton control draws none. A browser without anchor
  positioning (before Safari 26 and Firefox 147) keeps the look it had.
- `Popup` (and the `Menu` and `Tooltip` built on it): the inline `anchor-name` a popup writes on its
  anchor now starts with `var(--vane-anchor-name, --vane-anchor-none)`, so a name the stylesheet
  gives the element (the `glide` pill's) stays while the popup is open. The inline value read
  `--popup-1` before; it reads `var(--vane-anchor-name, --vane-anchor-none), --popup-1` now.
- `Input`, `Textarea`, `Select`, `Checkbox`, `Radio` and `Switch`: a field the user has left
  invalid (`:user-invalid`: a `required` field emptied, a value of the wrong `type`, or any
  invalid field after a submit attempt) takes the danger border and ring of the `invalid` prop,
  and a Select's chevron turns danger. These fields kept their normal look until the prop was set;
  an untouched field still does. The stylesheet adds no `aria-invalid` and no error icon: pass
  `invalid`, or an `error` to a `Field`, so assistive technology hears about the error.
- `skeleton`: an empty text draws a bar of its own length, 8 to 16 characters
  (`random(8ch, 16ch)`), so a column of placeholders reads as lines of text. Every bar was 12
  characters. A bar keeps its length while the page lives, `--skeleton-text-width` still sets one
  length for all, and a browser without `random()` (before Chrome 156, Firefox 161 and Safari 26.2)
  keeps 12.

### Added

- `glide` on `Row` and `Col`: one pill for the `NavLink`s that are direct children. It slides to
  the link under the pointer or keyboard focus and rests on the current one (`active`, or
  `aria-selected="true"`), in the tint each link paints itself (hover, or the pressed tint of the
  current link) and with its corners, also in the dark scheme and on a fill. The links' own tints
  turn transparent; their text, rails, bars and focus rings stay above the pill. With no link to
  rest on it fades out, and with reduced motion it moves at once. A disabled link does not take
  it, and a skeleton container draws none. A browser without CSS anchor positioning (before
  Safari 26 and Firefox 147) shows the links' own tints, as without `glide`.
- `squircle`, a fourth shape for every component that takes `pill`, `sharp` or `rounded`. Where the
  browser supports `corner-shape` (Chrome 139, Safari 27.3), the corners are squircles at 1.8 times
  the `rounded` radius, so they read as round as `rounded` with a smoother curve; `--br-scale`
  reaches them too. Elsewhere `squircle` looks exactly like `rounded`. The Switch thumb, the
  selected surface of a SegmentedControl, the `glide` pill, the list of a Select and an Img on the
  edge of a Card of parts take the squircle corners of their component. `rounded` comes before
  `squircle` in the canonical order, so `<Button rounded squircle>` stays `rounded` (with the dev
  warning).
- `Mark`: `scrollHighlight` sweeps the highlight in from the start of the line as the mark
  scrolls into view, in the mark's own color, and the highlight is complete once the mark passes
  the middle of the viewport. It is a CSS scroll-driven animation (Chrome 115, Safari 26,
  Firefox 159) and sweeps from the right under `dir="rtl"`. A browser without scroll-driven
  animations, or a reader who asks for reduced motion, sees the full highlight, as without the
  prop.
- `Progress`: `scrollProgress` makes the bar a reading indicator. Its fill follows the page's
  scroll position, empty at the top and full at the bottom (from the right under `dir="rtl"`), and
  it needs no `value`. The bar is decoration: it renders `aria-hidden="true"` with no
  `progressbar` role or value, since the page's scrollbar already tells the position. A browser
  without scroll-driven animations does not show the bar at all.
- `Section`, `Container`, `Row`, `Col`, `Stack` and `Card`: `scrollShadow` fades a drop shadow in
  over the first 32px of page scroll, so a sticky header lifts off the content under it. At the
  top of the page the component keeps its own box-shadow, and the scroll shadow is added after it.
  `--scroll-shadow` sets the shadow, the md layout shadow by default. A browser without
  scroll-driven animations draws no scroll shadow.
- `Col`, `Stack`, `Row`, `Card`, `ModalBody` and `Popup`: `scrollFade` fades the edges of a scroll
  box where more content is scrolled away: the end at the top, both edges in between, the start
  at the end, over `--scroll-fade-size` (1.5rem). A `Row` fades along the inline axis, from the
  inline start in RTL too, and a Popup fades its inner scroll box. The box needs a height and
  overflow, and one that does not overflow does not fade. The border, a box-shadow and a focus
  outline stay; the surface fades with the content. `Menu` dropdowns fade by default
  (`menu.popup` theme default). A browser without scroll-driven animations shows no fade.
- Seed colours: `--seed-accent`, `--seed-success`, `--seed-danger`, `--seed-warning` and
  `--seed-info` derive the whole palette of their appearance, in light and dark, from one colour.
  Set one on `:root`, on a wrapper or on a component. The filled background is the seed, and the
  text, the tints with their hover and pressed steps, the border and the focus ring are built from
  it in OKLCH, so text keeps its contrast on the page and on the tints, and the dark tints sit
  above a Card's raised surface. Filled text is white or black by `contrast-color()`, or by a
  luminance check in browsers without it, and the filled hover and pressed shades keep that text
  at 4.5:1. The invalid cue of a field follows `--seed-danger` and the NavLink indicator
  `--seed-accent`. `primary`, `secondary` and `tertiary` are the neutral grays and take no seed.
  Without a seed, or in a browser without relative colour syntax, every colour is the token it was.
- `Input` and `Select`: `autosize`, which `Textarea` already took. An autosize `Input` grows and
  shrinks with its text (`field-sizing: content`), from 4 characters inside its padding, or its
  placeholder, up to the width of its container; an autosize `Select` is as wide as its selected
  option. The wrapper of a field with a section or the error icon, and the Select's wrapper, fit
  the field, so the sections and the chevron stay at its edges. A width class in `className` still
  wins, a responsive width (`mobileWFull`) applies below its breakpoint, and `Field` passes
  `autosize` to the text field or Select it renders. A browser without `field-sizing` (before
  Safari 26.2 and Firefox 152) keeps the field at full width.
- `Accordion` and `AccordionItem`: a Card split into rows, built on the native `<details>`
  element, so the browser owns the open state, Enter and Space on the focused row, and
  find-in-page (which opens the item it finds). By default one item is open at a time: the items
  share one `name` (generated, or the `name` prop), which the browser enforces. `multiple` lets
  several stay open. An item takes `title` (the summary, with a chevron at the end that turns
  when it opens), `defaultOpen`, a controlled `open` with `onOpenChange(open)`, and `disabled`
  (the row is out of the tab order and ignores clicks, the item stays closed). The Accordion
  takes the size, appearance, variant and shape props: `outline` (default) draws a border and
  corners around the group with 1px dividers between items, `ghost` keeps only the dividers, and
  `filled` tints the group. The size scales the row inset, text, gap and corners; a primary
  Accordion is a raised surface in the dark scheme, like a Card. `skeleton` works as on other
  components. Theme nodes: `accordion.main`, `accordion.item`, `accordion.summary`,
  `accordion.content` and `accordion.chevron`; the chevron icon can be replaced through
  `themeOverride`. Opening animates the height (`::details-content` with `interpolate-size`,
  Chrome 131 and later, Safari 26 and later); a browser without them, and a reader who prefers
  reduced motion, sees the item open at once. Also at `@vaneui/ui/accordion`.

### Fixed

- A `Menu`, `Tooltip` or `PopupTrigger` popup closed by a press outside on something that takes no
  focus (text, a plain box) sent focus back to its trigger and scrolled the page to it, so a Tooltip
  left open further up the page pulled the view back there. Focus still goes back to the trigger,
  without moving the page.
- In Safari 26.4, a `Popup`, `Menu` or `Tooltip` whose trigger sits inside a fixed box (a `Modal`, a
  fixed header) showed one page-scroll offset away from the trigger on a scrolled page, often off
  the screen. When a popup lands there, it is placed by script from then on.

## 1.8.5

`2026-12-03`

Faster prop resolution: a component resolves only the prop categories its props name, so
re-rendering a page of components takes about a quarter of the time. Closed overlays no longer
read computed styles when they mount.

### Changed

- Faster prop resolution. On every render a component resolved each of its prop categories by
  checking every prop name of the category in its props and again in its defaults: about 40
  categories and 180 names for a Button, the largest part of a re-render. A component now resolves
  only the categories its props name and takes the others from an answer worked out once per
  theme, and it reuses the merged class string of a prop combination when there is no `className`
  or `extraClasses`. Resolution is about 12 times faster per component, re-rendering a page of
  components takes about a quarter of the time, and the rendered classes and attributes are the
  same. A theme's `defaults` can still be replaced (`theme.defaults = { ... }`); an edit to the
  defaults object itself after the theme has rendered is not picked up, as with `base` already.

### Fixed

- `Modal`, `Overlay` and `Popup` (with the `Menu` and `Tooltip` built on it) no longer read
  computed styles when they mount closed. Each one read its z-index variable with
  `getComputedStyle` in a layout effect, which made the browser recalculate styles in the middle
  of a render, once for every closed overlay on the page. The variable is read when the overlay
  opens and when it closes, as before.

[Full diff](https://github.com/vaneui/vaneui/compare/v1.8.4...v1.8.5)

## 1.8.4

`2026-12-02`

Fixes from an independent review of 1.8.3: overlays and focus, forms, colors on a fill, avatars,
RTL and Server Components. SegmentedControl is as wide as its segments, long Breadcrumb items wrap,
and a Modal keeps focus that leaves an iframe.

### Changed

- `SegmentedControl`: the control is as wide as its segments by default (`wFit`). In a `Card`,
  `Col`, `Stack` or `Field`, which stretch their children, it ran to the full width, so it looked
  like a `wFull` control. `wFull` still stretches the segments to fill the width.
- `Breadcrumb`: a long item wraps onto more lines, so the trail stays inside a phone screen. Items
  kept to one line (`whitespaceNowrap`), and a long current page ran past the edge of a 320px
  screen. Short items still move to the next line whole. `whitespaceNowrap` on an item keeps it on
  one line.
- `Breadcrumb`: `filled`, `outline` and `ghost` are deprecated. A trail paints no surface, so they
  never changed it; they are no longer in the props tables and are ignored until the next major
  version, which removes them.

### Added

- `SegmentedControl`: `readOnly` and `invalid` props of its own. It took them only from a `Field`
  around it; a prop on the control wins over the Field.

### Fixed

- `Table` with `striped` or `hoverable` that is not filled itself, on a filled `Card` or another
  fill: the stripes took a 4% tint of the fill's text color and hardly showed on a saturated fill.
  They now take the fill's hover step, and the hovered row its pressed step, as on a filled Table.
- `Modal`: Tab pressed inside an iframe at the end (or Shift+Tab at the start) of a dialog moved
  focus out of the dialog, because the page never sees a key pressed in an iframe. A focus guard on
  each side of the dialog, inside its overlay, now sends that focus back to the dialog's first (or
  last) stop. The guards are two `span` elements with `tabindex="0"` and the `vane-focus-guard`
  class, rendered only while the dialog is open with its focus trap.

- `Modal`, `Popup`, `Menu`, `PopupTrigger`: Escape closed the top overlay during an IME composition,
  or after a widget inside it had already handled the key with `preventDefault()`. Those presses are
  now left alone.
- `Modal`: a field with `autoFocus` lost focus to the first control a frame later, and closing
  returned focus to that field instead of the button that opened the dialog. The field keeps focus
  and the opener gets it back.
- `Modal` and modal `Popup`: Tab wrapped at stops the browser skips (a `skeleton` placeholder, a
  disabled fieldset, the content of a closed `details`), so focus left the dialog. An iframe, a
  video with controls, an editing host or a control in an open shadow root was never a stop. The
  trap now wraps at the real first and last stops and includes those.
- `Modal`: a Modal opened from a button inside a `PopupTrigger` popup closed with the popup on the
  first click inside the dialog. A press in the dialog now keeps both open, and Escape closes the
  dialog first.
- `Menu` and click `PopupTrigger`: closing moved focus back to the trigger even after an action had
  moved it on purpose, such as a rename field a menu item showed. Focus now returns only when it was
  still in the popup or went down with it.
- `Menu`: a `skeleton` item took the first focus and stopped the arrow keys. The first focus and the
  arrow keys now pass over placeholder items.
- `Modal` and `Popup`: `skeleton` made the whole dialog inert, so it could not be focused or closed,
  and the initial focus never ran once the content loaded. Now the dialog is marked `aria-busy`, its
  body, footer and title are inert placeholders, the close button stays usable, and focus moves to
  the initial target when `skeleton` turns off.
- `Menu`, `PopupTrigger`, `Tooltip`: with an `id` on the Menu, in `popupProps` or on the Tooltip,
  the popup took that id but the trigger's `aria-controls` / `aria-describedby` still pointed at the
  generated one. They now follow the popup's id.
- `Tooltip`: a tap on a touch screen opened the tooltip. A tap no longer does, and a hovering mouse
  still does.
- `Tooltip`: keyboard focus waited for the 300ms hover delay, so a screen reader read the trigger
  without its description. Keyboard focus now shows it at once, and the delay stays for hover and
  for focus from a pointer press.
- `Modal`: an element registered with `useOverlayRegistration` or marked `data-vane-overlay`, or a
  popup rendered in place inside the app root, kept the whole root usable behind an open Modal. Only
  those elements and the path to them are spared now.
- Docs: `clampHeight` was described as the only height cap. A Popup's content box is always capped
  at 20rem; `clampHeight` adds the padding to that cap on a Popup and is the only cap on a Menu.
- `Textarea`: `autosize` ignored `rows` wherever the browser supports `field-sizing`, so `<Textarea
  autosize rows={4}>` started one line tall. An autosize box now starts at its `rows`, as tall as
  the same box without `autosize`, and grows from there.
- `Textarea`: in browsers without `field-sizing`, an `autosize` box kept its typed height after a
  form reset, clipped its text when it got narrower, kept its hidden height when shown after
  `display: none`, and scrolled the page while typing. It now fits its text again in all four cases
  and leaves the scroll position alone.
- `Textarea`: a skeleton Textarea still showed its resize grip on the placeholder shape. It is now a
  plain shape.
- `SegmentedControl`: in a `Field` it kept its own `sm` size, ignored the Field's `error` and
  `readOnly`, and the Field's label had a `for` that pointed at nothing. It now takes the Field's
  size, `error` (danger ring and `aria-invalid`) and `readOnly` (`aria-readonly`, selection kept by
  pointer and keyboard), and the label names it through `aria-labelledby`.
- `SegmentedControl`: the selected segment's text on an `outline` or `ghost` control fell below
  4.5:1 for several appearances (as low as 3.3:1 for ghost tertiary). It is now drawn toward the
  body text color and stays at 4.5:1 or more for every appearance in both schemes.
- `Label`: a Label inside a `Field` stayed `sm`, so RadioGroup options written as `<Label
  row><Radio/>…</Label>` (and a Label around a Checkbox) did not grow with an `lg` or `xl` Field. A
  Label now takes the Field's size, and passes it to the control inside it.
- `Input`, `Select`: section text such as "https://" or "kg" took its font family and weight from
  around the field: medium inside a `Label`, serif on a serif page. A section now uses the field's
  font family and weight.
- `Input`, `Select`: in server-rendered markup, before hydration, a text section reserved one icon's
  width and overprinted the value. The field now reserves an estimate from the text length until it
  is measured.
- `Label`: `srOnly` on a Label that wraps its control hid the control too. It now hides only the
  label text; the control stays visible and keeps the text as its name.
- `ThemeProvider` `extraClasses`: a class that overrides a padding, gap or font size of a responsive
  component (`Section`, `Card`, `Stack`, `Container`, `Alert`, `Modal`, `Popup`, the titles) held
  only from 1024px up, and the theme's tablet and mobile values came back below that. It now holds
  at every width, like the same class given through `className`.
- `Title`, `SectionTitle` and `PageTitle`: `truncate` wrapped the heading onto several lines instead
  of ending it in an ellipsis, because the titles' balanced wrapping turned wrapping back on. They
  now stay on one line.
- `NavLink` `indicatorStart` and `indicatorBottom`, and the `Switch` thumb, took their direction
  from any `dir="rtl"` ancestor. In a `dir="ltr"` region of a right-to-left page the rail sat on the
  right and the checked thumb slid off the track. They now follow the element's own direction.
- Server Components: the build marked the modules that render the Avatar fallback icon, the
  Breadcrumb separator, the Checkbox marks, the Input error icon, the Radio dot and the Select
  chevron as client code because they use JSX. So `defaultTheme` read in a Server Component held
  client references for those parts. Only modules that import React itself are client modules now.
- On a filled surface, three parts kept the muted text of a light surface, down to about 1.1:1
  against the fill: the `Breadcrumb` trail, the header cells of a `Table` that is not filled itself,
  and an outline or ghost `NavLink`. They now take the fill's text color. A `NavLink`'s hover and
  active tints use the fill's own hover and pressed colors.
- `Breadcrumb` with `filled` paints no surface, yet drew its links in fill text, near-white on a
  light page (about 1.1:1). Its own variant no longer changes its text color; a Breadcrumb on a
  filled surface still follows that fill.
- `Card` and `Modal`: the smaller type inside them stopped one wrapper deep. A `Title` in a `Row`
  and `Col` (an Avatar next to a name and role) or in a `Grid` was 24px, next to 18px titles in the
  same Card. The smaller type now reaches through up to four nested `Col`, `Stack`, `Row` and `Grid`
  wrappers.
- `Card` and `Modal` built from parts: `gapXs` to `gapXl` opened a gap between the header, body and
  footer (24px with `gapLg`). The parts now meet as they do with the default gap.
- `Table` with `striped` or `hoverable` on a fill: the stripes hardly showed on a colored fill and
  took the text below 4.5:1 on six of the eight fills. Striped rows now take the fill's hover color
  and the hovered row its pressed color, the colors of a filled Button.
- `Card` `noBorder` with an `Img` on its edge: the image corners were 1px tighter than the Card's,
  so a sliver of the Card showed along the curve. They now match.
- `Breadcrumb`: items inside a Fragment each get their own separator, and only the last item of the
  whole trail (or the one with `current`) is the current page.
- `Avatar`: initials are upper-cased the same way in every locale, so the server and the browser
  render the same letters (`IY`, not `İY`, on a Turkish-locale host).
- `Avatar`: `alt=""` hides the avatar from assistive tech when it shows initials or the icon, not
  only when it shows the image.
- `Divider`: a padded Divider (`padding`, `paddingX`, or `paddingY` when vertical) stays inside its
  parent, with the line inset by the padding at both ends. Before, it was wider than its parent by
  twice the padding.
- `skeleton`: the placeholder fill is a tint of the surface it sits on, so bars show on a raised
  dark Card and on a fill. Before, they all but vanished on a dark Card and were pale bars on a
  filled Card or Alert. A light page looks the same.
- `Avatar`: initials are set in the sans font instead of the font of the surrounding page.
- `AvatarGroup`: the "+N" avatar is read as "N more", and a long count such as "+1247" stays inside
  its circle.
- `AvatarGroup`: `rowReverse`, `column` and `columnReverse` groups overlap each avatar by the same
  amount. Before, the overlap was uneven, and missing in a column.
- `Progress`: an indeterminate bar runs right to left on any `dir="rtl"` page, including when a
  build for older browsers turns `:dir()` into `:lang()`. An LTR block inside an RTL page runs left
  to right.
- Docs: the usage guide's link-button sample did not compile, because its label held a bare `<a>`,
  and its list of components that default to `sm` missed `Breadcrumb` and `SegmentedControl`. The
  1.8.0 entry below listed the Avatar fallbacks in the wrong order: an Avatar shows its children
  before the initials.

## 1.8.3

`2026-11-26`

Card and Modal type reads one step smaller than the page, and Breadcrumb text follows its size prop.

### Changed

- `Card` and `Modal`: a `Title` placed in the surface, in one of its parts (`CardHeader`,
  `CardBody`, `CardFooter`, `ModalHeader`, `ModalBody`, `ModalFooter`) or in a `Col`, `Stack` or
  `Row` there was 24px (20px on phones) and an unsized `Text` 16px, the sizes of page headings and
  page copy, so a card title sat 6 to 8px above the 16 to 18px most component libraries use. There
  a `Title` now runs 14/16/18/20/24px from `xs` to `xl` (18px by default) at every width, and an
  unsized `Text`, `List` or `Blockquote` is 14px, the size of `Text sm` (list items follow their
  `List`). One with `xs`, `sm`, `lg` or `xl` keeps its size, so a `<Text sm>` already used for card
  copy renders as before. Text placed straight in a Card, without a `Text`, keeps the page size.

### Fixed

- `Breadcrumb` ignored its size prop for the text: it was 16px at every size, also next to the
  14px controls of its default `sm`. It now follows the size like the other `sm`-default
  components: 12/14/16/18/20px from `xs` to `xl`, 14px by default.

## 1.8.2

`2026-11-25`

In the dark scheme Cards, menus, modals and outline Buttons sit one step above the page, and hover shows on them.

### Changed

- Dark scheme: Cards, Modals, Popups (Menu dropdowns too), the open Select list and outline
  Buttons in the primary appearance painted the page color, the darkest gray of the scheme, so on
  a `secondary` panel they sat darker than the panel and looked sunken. In the dark scheme they now
  take the new `--color-bg-raised` (gray-900), one step above the page, as in most component
  libraries; on a gray panel they are level with it, and their border sets them apart. The light
  scheme leaves `--color-bg-raised` unset, so there they keep `--color-bg-primary` and an override
  of it, scoped ones included. A `Section` keeps the page color, and fields keep `--color-bg-form`.
- Dark scheme: the primary hover is gray-800 (was gray-900) and the pressed color gray-700 (was
  gray-800), the colors the secondary appearance already uses, so a hover shows on a Card and in a
  menu, whose surface is now gray-900. An active `NavLink` takes the pressed color too.
- `SegmentedControl`: the track is the tertiary gray in both schemes (gray-800 in the dark one,
  was a mix of gray-900 and gray-800), one step above a Card.

## 1.8.1

`2026-11-24`

The selected segment of a SegmentedControl is raised above its track in the dark scheme too.

### Fixed

- `SegmentedControl` in the dark scheme: the selected segment of an outline control painted the
  page color, the darkest color of the scheme, so it sat darker than its track and read as a hole
  instead of a raised button. It is now the track lifted toward the text color, tinted by the
  appearance and lighter than the track, with text that keeps at least 4.5:1. The dark track sits
  between the gray-panel color and the one above it, so the control also shows on a `secondary`
  Section or Card. The light scheme is unchanged.

## 1.8.0

`2026-11-23`

New components (Avatar, AvatarGroup, Breadcrumb, SegmentedControl, Skeleton), loading placeholders
through one `skeleton` prop, start and end sections on fields, small props that used to need a
class or a wrapper, and gentler corners on cards, modals and images with one setting that scales
every radius.

### Added

- `Avatar`: a picture of a person or thing. It shows `src`, then its children when there is no
  image or it fails to load, then the initials of `name`, then a person icon. The `name` is the
  image's text alternative (or `alt`), and initials or children get `role="img"` with the name as
  their label. It takes the size, appearance, variant and shape props (a circle by default,
  `rounded` for a square with size-driven corners), and `imgProps` for the `<img>`.
- `AvatarGroup`: a row of overlapping avatars with a ring in the surface color between them. Its
  size reaches the avatars, `max` shows that many and counts the rest in one "+N" avatar, and
  `total` counts against a list you only load in part. It renders `role="group"`.
- `Breadcrumb` and `BreadcrumbItem`: a `nav` labelled "Breadcrumb" (pass `aria-label` to
  translate it) around an ordered list. An item with `href` is a link, one without is text, and
  the last item is the current page (`aria-current="page"`) unless an item sets `current`.
  `separator` replaces the chevron, and `tag` takes a router link.
- `SegmentedControl` and `SegmentedControlItem`: one choice out of a few, shown side by side on a
  track, for a filter or a view switch. The control is a `radiogroup` and each segment a `<label>`
  around a native radio, so a click, the arrow keys and form submission work without script. It
  takes `value` or `defaultValue`, `onChange`, `name` (generated when omitted), `disabled` and
  `required`. It is as tall as a Button of its size (`sm` by default) with a Button's corners; its
  size, appearance, variant and shape reach the segments, and a segment's own prop wins. The
  selected segment is a raised surface by default and takes the fill with `filled`, on a neutral
  track; with `ghost` there is no track and the selected segment is tinted. `wFull` stretches
  it, and a `Field` names it. A segment's `className` and `style` go to the segment, and `ref`
  and the other attributes to its radio.
- `startSection` and `endSection` on `Input`, and `startSection` on `Select` (its end holds the
  chevron): an icon, a prefix such as `https://`, a unit or a button inside the field. The field
  reserves the measured width of each section, the section follows the field's size, and the
  input keeps its place in the tree when a section comes or goes, so it keeps focus and text.
  `Field` passes them to the control it renders. With a section, `className`, the width props
  and the sizing part of `style` go to the wrapper, as on `Select`.
- `gapXs`, `gapSm`, `gapMd`, `gapLg` and `gapXl` on the layout components: a fixed gap step that
  stays the same at every size and width, where `gap` follows the size prop.
- `Textarea`: `autosize` grows the box with its text (`field-sizing: content`, with a script
  fallback for browsers without it), and `resizeNone`, `resizeX` and `resize` change the handle.
  The default `resizeY` keeps the vertical handle it had.
- `Table`: `striped` tints every other body row and `hoverable` the row under the pointer, both
  with a tint of the row's own text color.
- `Badge`: `dot` draws a status dot before the text. With no text and an `aria-label`, the badge
  is the dot and gets `role="img"`.
- `Progress`: `indeterminate` for work of unknown length. `value` becomes optional, the bar drops
  `aria-valuenow`, and the fill slides across the track (the other way in RTL, still with reduced
  motion).
- `srOnly` on the typography components and `Label`: visually hidden, still read by screen
  readers.
- `aspectSquare`, `aspectVideo` and `aspectAuto` on `Img`, `Card`, `Row`, `Col` and `Stack`.
- `skeleton` on every component: it shows the component as a loading placeholder in its own
  layout. On a container (`Card`, `Row`, `Col`, `Stack`, `Section`, `Table`, `Field` and the
  others) it reaches every component inside: text turns into bars as long as each line, and
  buttons, badges, chips, fields, toggles, segmented controls, avatars, images and icons into
  solid shapes of their own size and corners, while the container keeps its surface and border.
  The element gets `data-skeleton`, `aria-busy="true"` and `inert`, so nothing inside takes focus
  or clicks, and the placeholders pulse (still with reduced motion). `--skeleton-color` tints
  them. A text that has nothing in it yet draws one bar 12 characters long
  (`--skeleton-text-width`), and an empty Button, Badge, Chip, Code, Kbd or Mark takes the room
  of a 6-character label (`--skeleton-label-width`), so a placeholder needs no filler text.
- `Skeleton`: a placeholder box for an area that has no component of its own, such as a chart or
  a map. It is full width and one line of text tall at its size, with size-driven corners; the
  aspect, height and shape props or a class set its shape. It is hidden from assistive tech.
- `--br-scale` (in the tokens, 1 by default) multiplies the corner radius of every component:
  `0` gives square corners everywhere, `2` twice as round. `--br-base` used to move only the
  layout components (Card, Modal, Img, Popup, Tooltip, Alert), and the controls ignored it.
  `pill` and `sharp` keep their own shape.

### Changed

- Card, Modal and Img have gentler corners: 8, 10, 12, 14 and 16px from `xs` to `xl`, where they
  were 12, 16, 20, 24 and 28px (`--br-unit` 2 to 4 on the layout scale, was 3 to 7). A `md` Card
  now has about 1.5 times the corners of the Button inside it, where it had three times. A
  rounded Stack, Section, Row, Col or Container follows the same scale; Popup, Tooltip and Alert
  keep their own.
- An Img that opens or closes a Card built from parts (`CardHeader`, `CardBody`, `CardFooter`)
  takes the Card's corners on that edge, less the border, and is square where it meets the
  parts. It used to keep its own corners on all four sides, which did not line up with the Card.
  An Img inside a padded Card, a `sharp` or `pill` Img, and one with a radius class of your own
  keep their corners.
- The open list of a `Select` has the corners and inset of a Menu dropdown (10px and 6px at the
  default size, growing with the size), and its options the corners of a MenuItem. It used to
  take the field's corners and half its padding, so the two dropdowns looked different side by
  side.

- `Label` renders each run of its own text in a `<span class="vane-label-text">`, so a
  `skeleton` draws a full bar over it in Safari, which drew a hairline over text placed straight
  in a flex container. The span has no styles of its own and the layout does not change; in tests,
  `getByText` on the label's text returns the span, not the label. White space and text passed as
  an element are not wrapped.

### Fixed

- A filled `Icon` has corners sized for its own box (about 22% of its size, as on a Button). Its
  corners were still worked out from the 32px box it had before 1.7.1, so a 20px Icon had 7px
  corners and an `xs` Icon looked almost round.

## 1.7.2

`2026-11-22`

Fixes from a bug check of 1.7.1: stacked Modals, Escape and focus in overlays, the Switch
track, `padding={false}`, Table appearances, Text in an Alert, and field placeholders.

### Accessibility

- Closing stacked `Modal`s out of order (a confirm dialog closed together with the dialog that
  opened it, two dialogs closed in one handler, or the lower one closed first) left
  `aria-hidden="true"` on the app root, so screen readers lost the whole page, and the page
  behind the remaining dialog became live too early. The page now comes back only when the last
  dialog closes, with exactly the `inert` and `aria-hidden` values it had before.
- Tab from the checked radio of a `RadioGroup` at the end of a `Modal` (or a modal `Popup`) moved
  focus out of the dialog. The focus trap now counts one tab stop per radio group, in both
  directions, and skips elements with a negative `tabIndex`.
- A `Tooltip` with `undefined`, `null`, `''` or `false` content opened an empty bubble and
  pointed `aria-describedby` at it. It now shows nothing.
- `useFieldControlProps` around a VaneUI `Input` listed each `aria-describedby` id twice, so the
  help text was read twice. Field wiring now names each id once (also in a radio group's
  `aria-labelledby`).
- `Select`, `Input` and `Textarea` placeholders sat at 3.4:1. Outline and ghost fields now draw
  them in `--color-text-secondary`, at least 4.5:1 on every appearance in both schemes.
- `NavLink` replaced an `aria-current` the caller passed (`"location"` for a table of contents
  entry, `"true"` for a section link) with `"page"` or nothing. A caller's value now wins.

### Fixed

- `padding={false}`, and `padding: false` in `themeDefaults`, left the padding on (Button, Card,
  Stack, Section, Badge, Chip, Alert, Code, Kbd, NavLink, Input, List and others). They now turn
  it off, like `noPadding`.
- Turning off a variant that a `ThemeProvider` set (`<Button danger filled={false}>` under
  `filled: true`) left the component with no variant and no appearance colors. It now falls back
  to the component's own default variant, or to `outline`.
- A checked `outline` or `ghost` `Switch` drew its track border in the page color, so only the
  thumb showed. The track border now takes the appearance's text color, in both schemes.
- Escape closed the dialog under a top layer that does not close on Escape (a `Modal` or modal
  `Popup` with `closeOnEscape={false}`, a portaled `Overlay` without `onClose`). That layer now
  keeps Escape.
- An `Overlay` with an inline `onClose` registered for Escape again on every render, so Escape
  closed it instead of a `Modal` opened over it. It now registers once per open and calls the
  latest `onClose`.
- One click on a `Modal`'s backdrop closed both the `Menu` or `Popup` open in it and the Modal.
  It now closes only the popup, like Escape.
- A `Tooltip`, `PopupTrigger` or `Menu` disabled while open opened again by itself when it was
  enabled. Disabling now closes it and drops a pending open.
- On browsers without CSS anchor positioning, a `Popup` or `Menu` stayed put when layout moved
  or resized its anchor. It now follows.
- Opening a `Modal` shifted the page by the scrollbar width when `html` had
  `scrollbar-gutter: stable`. No padding is added then.
- An appearance on `Tr`, `Thead`, `Tbody` or `Tfoot` without a variant painted nothing. It now
  paints as `outline`, the same as with `outline` written out.
- `<Td success filled>` and `<Th ... filled>` painted no fill and left a gap in the row rule.
  They now paint their fill and text color and keep the row rule beside them.
- A `data-theme="dark"` subtree drew the light-scheme shadows, and a `data-theme="light"` island
  in a dark page the dark ones. Each subtree now draws its own scheme's shadows. Pages without
  `data-theme` are unchanged.
- With `responsiveSizing={false}` on a `Card`, its header, body and footer still shrank their
  padding on tablet and mobile. They now keep the fixed inset (Modal parts too).
- `<Mark rounded>` drew a pill and clipped its first and last letters. It now has corners that
  grow with the size prop; `pill` and the default `sharp` are unchanged.
- A `style` width on a `Select` (or `<Field select style>`) narrowed only the field and left the
  chevron at the far edge. Sizing and placement styles now go to the whole control.
- A `RadioGroup` inside a `Field` kept `md` spacing at every Field size. It now follows the
  Field's size unless it has its own.
- `NavLink` moved an element placed between two pieces of text to the end. Children keep their
  order.
- `textRight` and the other text-align props on a `Field` that renders its own text control
  landed on the wrapper and did nothing. They now align the control's value.
- The README described `@vaneui/mcp` as having two tools and needing Node.js 24. It has three
  (`search_docs`, `get_doc` and `get_component_props`) and runs on Node.js 20 or later. The
  README also links to the vaneui.com home page and to the AI assistants setup guide.

### Changed

- A `Text` in an `Alert` (the documented pattern for a message followed by an action) kept the
  body size, 16px, at every Alert size and sat off the leading icon. It now takes the Alert's
  text size (14px at `md`), and `<Text sm>` sits one step below it.
- Clicks inside a `Modal` now reach `document` click listeners (analytics, outside-click
  handlers). The dialog stopped their propagation before. Like any portal, a click inside a
  Modal also reaches the `onClick` of its React ancestors now. A press that starts on the
  backdrop and ends in the dialog no longer closes it.
- Turning `loading` on and off on `Button` or `IconButton` remounted the children, which reset
  their state. They now stay mounted and keep their idle layout while a spinner shows over
  them. The loading state no longer renders the `vane-button-loading-label` span; the spinner's
  wrapper has the class `vane-button-spinner`.

### Added

- `TdTheme` and `ThTheme` have a `surface` slot, which paints a filled cell.

## 1.7.1

`2026-11-20`

Controls, Badge and Table default to the size Button has, Icon sizes are smaller, and the parts
of a Card and a Modal sit one inset apart.

### Changed

- `Input`, `Textarea`, `Select` and `Field` default to `sm`, the size `Button` already
  defaults to. A field and a button written with no size prop were 37px and 30px tall, with
  16px and 14px text; both are now 30px with 14px text. Pass `md` to keep the earlier size.
  To keep it everywhere, set
  `themeDefaults={{ input: { md: true }, textarea: { md: true }, select: { md: true }, field: { main: { md: true } } }}`.
- `Badge` defaults to `sm`: 12px text and 20px tall, where it was 14px and 25px. Pass `md`
  for the earlier size.
- `Table` defaults to `sm`: 14px text and 6px by 12px cell padding, where it was 16px and 8px
  by 16px. Pass `md` for the earlier size.
- `Icon` sizes are 12, 16, 20, 24 and 32px for `xs` to `xl`. They were 16, 24, 32, 48 and
  64px, so a default `Icon` next to body text was 32px. For a larger glyph, give the SVG a
  `size-*` class.
- The parts of a `Card` and a `Modal` meet one inset apart. Each part padded all four sides
  and the surface added its gap, which left 64px between a Modal title and its body at `md`
  (60px in a Card). The body keeps its padding, the header drops its bottom padding, the
  footer drops its top padding, and the surface has no gap between parts: 24px at `md`. A
  header with `borderB`, a footer with `borderT` and a `filled` part keep their padding on
  that side, and a padding class on a part still wins.

## 1.7.0

`2026-11-20`

The text of Button, Badge, Chip and six more components is centered by the height of its
capital letters.

### Changed

- Text in [Button](https://vaneui.com/docs/basic-components/button), IconButton, Badge, Chip,
  MenuItem, MenuLabel, Alert, Tooltip and NavLink is centered by the height of its capital
  letters. A browser centers the line box of the font, which is rarely even around the letters,
  so a label sat up to 1.4px above or below the middle of its component, in a direction that
  depended on the font. Measured over five sizes, seven fonts and three display densities, a
  capital was 0.5px from the middle on average and is now 0.2px. The size of each component
  and the place of its icons stay the same.

  The components now render each run of their own text in a `<span class="vane-text-run">`,
  and the stylesheet trims that span to the capital height with `text-box` and pads it back to
  the line height. NavLink trims the label span it already had. What to check in an app:

  - A test or a style that reaches the text by its tag (`button > span`,
    `querySelector('span')`), or that expects `getByText('Save')` to return the button itself,
    now finds the new span. Find the component by its role or its class instead.
  - Text passed as an element (a translation component, a fragment, a span of your own) is
    not wrapped and renders as before. Give your own span `className="vane-text-run"` to
    center it the same way.
  - In a row aligned by baseline (`itemsBaseline`) and inline in a paragraph, the text keeps
    its baseline, so the box around it moves by up to 1.2px and the line can change height
    by up to 1px. In a flex or grid parent with any other alignment nothing moves.
  - The line box of the trimmed text reaches up to 2px past its span. The padding of the
    component covers that. A component with `noPadding` that touches the end edge of a
    scroll container can add that much scrolling to it.

  The trim needs `text-box` (Chrome and Edge 133, Safari 18.2, Firefox 154). Other browsers
  render the text where it was. Label, Input, Select, Textarea, table cells, Code, Kbd and
  Mark are not changed.
- The label of a [NavLink](https://vaneui.com/docs/basic-components/navlink) clips its
  overflow (`overflowClip`) where it hid it. The ellipsis of a long label is the same; the
  label can no longer be scrolled sideways by a text search or a selection drag.

## 1.6.3

`2026-11-20`

Alert is sized as a message strip, and a trailing action sits at its end edge.

### Changed

- [Alert](https://vaneui.com/docs/basic-components/alert) is sized as a message strip, and
  every part of it follows the size prop. It used the Card scale before: a 20px radius at
  `md`, a leading icon as wide as its library rendered it (24px for most) at every size, and a
  gap between icon and text of up to 32px. Its text did not follow the size at all and stayed
  at the size of the page, 16px on most. The values are now:

  | Size | Text | Radius | Icon | Gap | Padding |
  |------|------|--------|------|-----|---------|
  | `xs` | 12px | 6px | 17px | 6px | 8px |
  | `sm` | 13px | 7px | 19px | 8px | 12px |
  | `md` | 14px | 8px | 20px | 12px | 16px |
  | `lg` | 16px | 10px | 23px | 16px | 20px |
  | `xl` | 18px | 12px | 26px | 20px | 24px |

  At `md` the radius was 20px and the gap 16px; at `lg` and `xl` the padding was 24px and
  32px. On a phone the `md` padding stops at 12px, where it went down to 8px. An icon with a
  `size-*` class keeps that size, and a font-size, padding, gap or radius class on the Alert
  still wins. A `Text` inside an Alert sets its own size, as before.
- A `Text`, `Col`, `Stack` or `Row` placed directly in an Alert takes the free width of the
  row, so a `Button` after the message sits at the end edge. Before, the button followed the
  text and stopped in the middle of a wide Alert. A message block with `flexNone` keeps
  its content width.

## 1.6.2

`2026-11-19`

A filled Table keeps the lines between its rows, and text on the danger, accent and tertiary
fills is readable at small sizes.

### Fixed

- A filled [Table](https://vaneui.com/docs/layout-components/table) keeps its row lines. Since
  1.6.0 a filled Table, section or row passed its fill to the cells, and the lines between the
  rows had no color. The cells now draw them in `--color-divider-filled`, the color a `Divider`
  takes on a fill. The nearest row or section with its own variant decides, a cell with its own
  appearance keeps its colors, and the Table's own border is as before. A `ghost` Table still
  has no row lines.

### Accessibility

- Text on the danger, accent and tertiary fills reaches 4.5:1. In the light scheme a filled
  `Badge`, `Chip` or `Button` sat at 3.9:1 in danger and tertiary and at 3.8:1 in accent.
  `--color-text-filled-danger` and `--color-text-filled-accent` are now white (they were
  `red-100` and `rose-100`) and `--color-text-filled-tertiary` is `gray-50` (it was `gray-200`
  in the light scheme and `gray-50` in the dark one). The fills are unchanged, and a project
  that sets these tokens keeps its own values. In the dark scheme the danger and accent text
  changes from the same tints to white, which was above 4.5:1 before and after.

### Changed

- The package is built with updated development tools, which clears every advisory `npm audit`
  reported for them. None of them ships in the package: its one runtime dependency,
  `tailwind-merge`, is unchanged. The built files export the same names and render the same
  markup as 1.6.1; some list their internal imports in a different order.

## 1.6.1

`2026-11-19`

The stylesheet import paths resolve for TypeScript, so a project on TypeScript 6 or later can
import `@vaneui/ui/css` from a `.ts` or `.tsx` file.

### Fixed

- `import '@vaneui/ui/css'` in a TypeScript file passes the type check on TypeScript 6 and
  later. The stylesheet import paths (`@vaneui/ui/css`, `/vars` and `/tokens`) had no type
  declarations. TypeScript 6 reports a side-effect import it cannot resolve as an error
  (`TS2882`), where earlier versions skipped it unless `noUncheckedSideEffectImports` was set.
  Each path now has a `types` target, an empty module, under the `bundler`, `node16` and
  `nodenext` resolution modes. `@import "@vaneui/ui/css"` in a CSS file was not affected and
  resolves to the same file as before.

## 1.6.0

`2026-11-16`

Fixes from a review of 1.5.0, each covered by tests. Overlays keep their content while they
close, an `Input` keeps focus while it is validated, read-only toggles stop reporting changes,
a `Card` finds its parts wherever they render, and a `className` overrides a responsive value
at every width. Some fixes change the rendered markup or where a `ref` points; those are under
Changed.

### Added

- `inertBackground` on [Modal](https://vaneui.com/docs/overlay-components/modal), `true` by
  default. An open Modal makes the rest of the page inert, and `false` turns that off for one
  modal.
- `data-vane-overlay`: a child of `<body>` with this attribute stays usable while a Modal is
  open. Use it on a toast region or on a container another library portals to `<body>`.
- `useOverlayRegistration()`, with the `OverlayRegistrationRef` type: the ref it returns
  registers an element as an overlay while it is mounted, so an open Modal leaves the
  element's container under `<body>` usable.
- `useFieldControlProps`, with the `FieldControlProps` type: a control VaneUI does not ship (a
  plain `<input>`, a masked input, a date picker) takes the
  [Field](https://vaneui.com/docs/form-components/field)'s `id`, `aria-describedby`,
  `aria-invalid`, `required`, `disabled` and `readOnly` by spreading
  `useFieldControlProps(props)`. The control's own props win, and outside a Field the props
  come back unchanged.
- Import paths for nine more components: `@vaneui/ui/alert`, `/field`, `/progress`, `/radio`,
  `/select`, `/spinner`, `/switch`, `/textarea` and `/tooltip`. They were built like the other
  component entries but missing from the package's `exports`, so the import failed.

### Changed

- [Input](https://vaneui.com/docs/form-components/input): the root element is a wrapper
  `<span>` with the `<input>` inside, in every state. Before, the wrapper was rendered only
  while the input was invalid. A valid Input's wrapper is `display: contents`, so the layout
  is the same, and `ref`, `className` and `style` still go to the `<input>`. A selector that
  expects the `<input>` as a direct child of its parent (`.form > input`) no longer matches.
- [Checkbox](https://vaneui.com/docs/form-components/checkbox): `ref` points at the `<input>`
  and is typed `HTMLInputElement`, like `Radio` and `Switch`. It pointed at the wrapper span.
  Code that used the ref to reach the wrapper reads `ref.current.parentElement`.
- [Table](https://vaneui.com/docs/layout-components/table): `Td` and `Th` default to
  `inheritAppearance` where they had `secondary`, so they follow the Table (see Fixed). The
  default table looks the same, but its cells no longer carry `data-appearance` and
  `data-variant` attributes.
- [Menu](https://vaneui.com/docs/overlay-components/menu): the item focused last is the
  menu's one tab stop (`tabindex="0"`, every other item `-1`), and hovering an item focuses
  it.
- `Menu` and `PopupTrigger` give a trigger without an `id` a generated one, which the popup's
  `aria-labelledby` points at (see Accessibility).
- `Modal`: when the element that opened a dialog is gone at close, focus goes to the opener of
  the overlay that element was in, or stays where it is. It went to the first focusable
  element of the page.

### Fixed

- Closing a `Modal`, [Popup](https://vaneui.com/docs/overlay-components/popup), `Menu`,
  [Tooltip](https://vaneui.com/docs/overlay-components/tooltip) or
  [Overlay](https://vaneui.com/docs/overlay-components/overlay) keeps its content mounted
  until the exit animation ends. Before, the content was unmounted and mounted again for the
  exit: child effects ran twice on every close, and text typed into an uncontrolled field was
  gone during the fade.
- `Input` keeps focus and the typed text when `invalid` changes, on its own and through
  `<Field error>`. Before, the `<input>` was replaced each time, so validating while the user
  typed dropped the focus.
- A `Tooltip` and a `Menu` or `PopupTrigger` on one trigger keep separate anchors. Before, in
  browsers with CSS anchor positioning, the menu jumped to the corner of the page once the
  tooltip had closed.
- `Modal`: selecting text inside the dialog and releasing the mouse over the backdrop no
  longer closes it. A press that starts on the backdrop closes it as before.
- `Modal`: with two modals open, Escape closes the top one. Before, a lower modal that
  rendered again could close first.
- `Modal`: a dialog opened from a `MenuItem` returns focus to the menu's trigger when it
  closes. Before, focus jumped to the first focusable element of the page and the page
  scrolled to it.
- `Menu`: a menu with more items than fit on screen scrolls, and `clampHeight` limits the
  scrolling area. Before, the last items ran off the screen, or out of the clamped box.
- An `Overlay` opened while a `Modal` is open stays usable. Before, the Modal made it inert.
- `Checkbox`, [Switch](https://vaneui.com/docs/form-components/switch) and
  [Radio](https://vaneui.com/docs/form-components/radio): a `readOnly` control no longer calls
  `onChange`, also when the state comes from a `RadioGroup` or a Field. Before, a controlled
  form received the flipped value while the control on screen stayed as it was. `onClick` is
  still called.
- [Chip](https://vaneui.com/docs/basic-components/chip),
  [Badge](https://vaneui.com/docs/basic-components/badge) and
  [Code](https://vaneui.com/docs/basic-components/code): `disabled` with `href` renders a link
  that cannot be followed (no `href`, `aria-disabled="true"`, still focusable), like a
  disabled `Button` link. Before, the link stayed in the tab order and Enter followed it.
- `Checkbox` and `Radio`: the checked state is visible in the `outline` and `ghost` variants.
  Before, the box took the page color and the mark floated on the page, and a `ghost` Checkbox
  showed no mark at all.
- `Field`: an empty string for `error` or `description` means no message. Before,
  `error=""` marked the control invalid and rendered an empty paragraph.
- [Card](https://vaneui.com/docs/layout-components/card): `CardHeader`, `CardBody` and
  `CardFooter` are found inside a fragment, behind `memo()`, when your own component renders
  them and when they come from a Server Component. Before, such a Card kept its own padding
  and the inset doubled. A Card with an explicit `padding`, `paddingX` or `paddingY` keeps its
  inset next to its parts.
- `Table`: an appearance or variant on the Table reaches its rows and cells. `<Table success>`
  colors the row rules and the header text, and `<Table filled>` fills the table. Before, both
  changed nothing. A `Tr`, `Thead`, `Tbody` or `Tfoot` with its own appearance and variant
  passes them to its cells, and a cell with its own appearance (`<Td danger>`) keeps it.
- A `className` that overrides a responsive value holds at every width:
  `<Section className="py-8">` keeps `py-8` on a phone. Before, the class replaced the desktop
  value only, and the component's own tablet and mobile padding, gap or font size came back
  below 1024px. This covers `py-*`, `px-*`, `p-*`, `gap-*` and font-size classes; a one-sided
  class such as `pt-*` still gives way below 1024px.
- `ThemeProvider` with `themeDefaults`, `extraClasses` or `theme` copies only the theme nodes
  it changes. `Tooltip` and `Menu` each mount one, and rendering 300 of either on the server
  took about 270ms; it now takes about 20ms.

### Accessibility

- The popup of a `PopupTrigger` or a `Menu` is named by its trigger through
  `aria-labelledby`. Before, the dialog had no accessible name. An `aria-label` or
  `aria-labelledby` you set on the popup is kept. A `Popup` used on its own warns in
  development when it opens with a dialog role and no name.
- `Radio`: a read-only radio no longer carries `aria-readonly`, which the radio role does not
  allow. The `RadioGroup` keeps it.

[Full diff](https://github.com/vaneui/vaneui/compare/v1.5.0...v1.6.0)

## 1.5.0

`2026-10-31`

Fixes for the bugs found in the 1.4.6 component review, each covered by tests. A few fixes need
a new prop to work, so this is a minor release.

### Added

- `disabled`, `readOnly`, `required` and `invalid` on `RadioGroup`: they reach every `Radio` in
  the group, and a `Radio`'s own prop wins. The group also gets the matching `aria-*`
  attributes.
- `invalid` on `Field`: marks the control invalid without showing error text, for checks
  reported elsewhere on the page.
- `placeholder` on `Select`: a muted first option that can't be picked again. An uncontrolled
  select starts on it, and with `required` the empty value fails validation. `<Field select
  placeholder>` passes it through.
- `ModalCloseButton` takes every `Button` prop and children. With children it renders a
  labelled close button, such as a footer "Cancel", with Button's own look.

### Fixed

- A `Tooltip` can be the trigger of a `Menu` or `PopupTrigger`. Its ref, event handlers and
  `aria-*` attributes now go to the child element, so the menu opens on click and anchors to
  the button. Before, the menu never opened.
- `RadioGroup` and `<Field radiogroup>` honour `readOnly` and `error` from the Field (and now
  their own state props). Before, only `disabled` and `required` reached the radios.
- `MenuItem` keeps a passed `role`, so `menuitemcheckbox` and `menuitemradio` items work.
- `ModalCloseButton`: a passed size or appearance wins over its defaults (before, `lg` lost to
  the built-in `sm` with a conflict warning); a passed `onClick` runs before the close instead
  of replacing it, and `event.preventDefault()` in it keeps the modal open.
- `sticky` sticks at the top edge without a `top-*` class. Set `--sticky-top` to stick below a
  fixed header; a `top-*` class still wins, and an element with a `bottom-*` class gets no top.
- `indicatorBottom` draws the accent bar for `aria-selected="true"` (a tab), like
  `indicatorStart` does.
- `Field`: `error={true}` marks the control invalid without rendering an empty error paragraph,
  and a disabled Field (or a disabled child control) dims its label.
- A clickable `Chip` (`onClick` without `href`) is reachable by keyboard: it gets
  `role="button"`, a tab stop, and Enter and Space activation. A disabled one stays focusable
  but does nothing.
- A `Popup` or `Tooltip` with `arrow` measures `offset` from the arrow tip, so the tip no longer
  touches or overlaps the trigger (by up to 3px at `xl`).
- A `style` passed to `Popup` merges with its positioning instead of replacing it, which left
  the popup unpositioned.

[Full diff](https://github.com/vaneui/vaneui/compare/v1.4.6...v1.5.0)

## 1.4.6

`2026-10-29`

Breakpoint props for showing an element only on smaller screens and for full width below a
breakpoint, so sites no longer need `lg:hidden` or `max-mobile:w-full`.

### Added

- `mobileShow`, `tabletShow` and `desktopShow`: show an element only below 768, 1024 or 1280px,
  the reverse of `mobileHide` and friends. They combine with a hide prop, so
  `<Row mobileHide tabletShow>` shows only between 768 and 1024px.
- `mobileWFull`, `tabletWFull` and `desktopWFull`: full width below 768, 1024 or 1280px,
  keeping the component's base width above it. `<Button mobileWFull>` fills a stacked row on a
  phone and stays fit width on desktop. A `Select` applies both families to its wrapper.

[Full diff](https://github.com/vaneui/vaneui/compare/v1.4.5...v1.4.6)

## 1.4.5

`2026-10-29`

Additions that let vaneui.com drop most of its custom CSS: a progress bar, divided grids,
strong borders, NavLink indicators, shadow sizes and real light subtrees.

### Added

- `Progress`: a determinate bar, `<Progress value={40} aria-label="Upload" />`. A
  `role="progressbar"` track with `aria-valuenow`, `aria-valuemin` and `aria-valuemax`;
  `value` is clamped to 0 to `max` (100 by default). The fill is its own themed element
  (`progress.fill`), a filled bar in the appearance color over a neutral track, and it follows
  the track's shape and `transition`/`noTransition`. Heights run 2, 4, 8, 12 and 16px from `xs`
  to `xl`; `pill` by default. The fill eases to a new value, with no motion under reduced motion.
- `divided` on `Grid2` to `Grid6`: 1px lines in the divider color between and around
  the cells, in place of the gap.
- `strongBorder` on layout components (`Row`, `Col`, `Stack`, `Grid*`, `Container`, `Card`,
  `Section`): the border takes the appearance's strong color, the one its focus ring uses. A
  filled `Card`, whose border is otherwise transparent, shows it too.
- `indicatorStart` and `indicatorBottom` on `NavLink`: a 1px rail on the start edge that
  turns into a 2px accent mark when `active` or `aria-selected`, or an accent bar under the
  active tab. They are inset shadows, so the text does not move. The rail flips in
  right-to-left text.
- `shadowXs` to `shadowXl`: fix the drop shadow size on the component's own ramp
  (compact for UI components, deeper for layout ones), whatever the component's size.
  `shadow` still follows the size.
- `pointerEventsNone`/`pointerEventsAuto` and the `whitespace*` props on layout
  components: `Row`, `Col`, `Stack`, `Grid*`, `Container`, `Card` and `Section`.
- `noShrink` on `Img`, so an image keeps its size in a tight `Row`.
- Selected options: a `NavLink` or `MenuItem` with `aria-selected="true"` (an option in a
  listbox, like a search result) takes the hover fill.

### Changed

- Dark mode colors are `light-dark()` pairs. The dark block's colors are now one list of
  `light-dark(light, dark)` pairs on every `data-theme` element, and `data-theme` sets
  `color-scheme`, which picks the side. Pages without `data-theme` keep the `@theme` values and
  are unaffected. Uncompiled, `light-dark()` needs Chrome 123, Firefox 120 or Safari 17.5;
  bundlers that compile it for older browsers (Next.js does by default) keep those working. To
  change a color in both schemes, re-declare it as a pair under
  `:root[data-theme], [data-theme]:not(:root)`, after the VaneUI stylesheet.

### Fixed

- `data-theme="light"` makes a subtree light inside a dark page or wrapper. It only reset
  `color-scheme`, so the dark colors still came through. It now resolves every pair to its light
  side. On `<html>` it changes nothing, so token customizations made with `@theme` keep working.

## 1.4.4

`2026-10-10`

A consistency pass on `Tooltip`: it is now sized and coloured as a label, not a panel.

### Added

- `Tooltip` takes `Popup` props directly, like `Menu`: `<Tooltip lg placeBottom arrow>`.
  Size, appearance, variant, shape, placement, `arrow`, `offset` and `className` style the
  tooltip. `popupProps` still works and is combined with them.

### Changed

- `Tooltip` is filled in ink: near-black, and near-white in dark mode, like a filled
  primary `Button`. It was gray. `<Tooltip secondary>` or
  `themeDefaults={{ tooltip: { secondary: true } }}` brings the gray back.
- `Tooltip` text follows its size: 10, 12, 14, 16 and 18px from `xs` to `xl`, one step
  under a `Button` of the same size. It inherited the page's text (16px at every size).
- `Tooltip` padding and radius follow the `Button` ramp, so a tooltip is about as tall as a
  `Button` of the same size (29px instead of 44px at the default `sm`). Padding no longer
  shrinks on tablets and phones.
- Long tooltips wrap inside a cap that grows with size (16–32rem, 20rem at `sm`) instead
  of running on one line across the page.

### Fixed

- Popups placed above or below stay on screen next to an anchor at the viewport edge in
  browsers with CSS anchor positioning. They were centred on the anchor and cut off; they
  now line up with the anchor's edge, and the arrow follows.

## 1.4.3

`2026-09-30`

Fixes from a review of the components composed into real screens (dashboards, forms,
landing pages, articles, overlays, a storefront).

### Added

- `Table` and `Alert` take a font family (`fontSans`, `fontMono`, …) and default to
  `fontSans`. Their cells and raw text used to fall back to the page's own font (a serif
  on an unstyled page), because the scoped reset never sets one.

### Changed

- `Input` and `Select` are as tall as `Button` at every size. They used a looser line
  height, so a field was 4.8px taller than the button beside it at `md`. Their corner
  radius now matches too. Every `Input` and `Select` gets slightly shorter.
- List markers sit inside the list box. The marker gutter was 12px at `md`, so bullets
  and `10.` hung outside it; it is now 16–32px by size. An `icon` item's icon moves into the
  same gutter, so icon items and plain items share one text column.
- `transition` no longer animates the focus ring, only colors, shadows and transforms.

### Fixed

- Words no longer break mid-word in rows and tables. The long-token wrapping added for
  URLs let a short label beside a full-width control shrink to one letter per line, and
  split prices and names in table cells. Titles, lists and blockquotes now wrap long tokens
  too, instead of overflowing on a phone.
- An unselected `RadioGroup` no longer shows every radio as selected.
- The invalid state is visible. `Input`, `Select` and `Textarea` drew their danger ring at
  30% strength, fainter than a normal field; it is now full strength. Text fields also use
  the form-control border token, like `Checkbox`, `Radio` and `Switch`.
- The active `NavLink` stands out: it is semibold on a stronger tint, and hover no longer
  looks the same as the current page. A trailing `Badge` sits at the row's end.
- `Link` and a `Card` with `href` draw a visible focus ring in dark mode and on colored
  surfaces. It used the browser's default color.
- Text stays readable on filled surfaces. Secondary and tertiary text, ghost buttons and
  links on a filled `Card` or `Section` take the surface's text color.
- `filled` without an appearance no longer turns text white on an unpainted surface.
- Whole-page dark mode paints the page, so cards no longer sit darker than the page.
  Any background you set on `html` or `body` still wins.
- `Mark` shows a visible highlight.
- An svg in running text stays inline instead of breaking the line.
- `Tooltip`, `Popup` and menus render in the library font. A string `title` on `Modal`
  renders as a `Title`.
- `Modal` returns focus to the button that opened it on every close path.
- Escape inside a `Menu` closes only that menu, not the `Modal` around it or the whole
  menu tree.
- Menu items sit flush again; a 16px gap had appeared between them.
- Popups placed above or below keep their own width instead of shrinking to a small
  trigger, so tooltips no longer wrap one word per line.
- End-aligned and left popups stay at their trigger under `dir="rtl"`.
- `Modal` keeps a margin on a phone instead of running edge to edge.
- `ModalCloseButton` keeps its own look under app-wide `button.main` defaults (a filled
  default made the × invisible) and is square like `IconButton`.
- A loading `Button` with an icon keeps its size.
- A read-only `Checkbox` no longer toggles, a read-only `Select` can no longer be changed,
  and read-only toggles dim like read-only text fields.
- `Field` passes `disabled`, `required` and `readOnly` to a child control, including every
  `Radio` of a child `RadioGroup`. Control-only attributes no longer land on its wrapper div.
- `<Link sm>` renders at `sm`; an explicit size used to be ignored.
- A size set on the switch input theme reaches the track.
- A disabled `Link` looks disabled, and disabled fields show the not-allowed cursor.
  Disabled opacity now reads the `--disabled-opacity` token.
- `Select` stays on one line in a row, `noShrink` reaches it, and a placeholder option
  is muted like an `Input` placeholder.
- `Textarea` honours `rows` below three lines.
- A clickable `Chip` shows the focus ring, and linked `Card`, `Chip` and `Badge` get a hover
  tint.
- Hovering another menu item closes an open sibling submenu, and a submenu's trigger keeps
  its tint while the submenu is open.
- `Alert` text uses body line-height and a leading icon centres on the first line.
- A `Card` with `href` warns in development when it contains a button, link or field.

## 1.4.2

`2026-08-22`

### Fixed

- `Field`'s label now scales with the field. The label, description and error
  were pinned to `sm` at every size, so `<Field xl>` grew the control and left its
  label behind. The label now takes the field's size and the help and error text
  sit one step below it.
- `Field`'s inline checkbox and switch line up with their label. The control
  resolved its line box against the page root instead of the label's font
  metrics, so it sat high and the switch track overflowed its own box.
- `Field`'s help and error text stay readable on a filled surface. Their pinned
  secondary and danger colors lost contrast on a fill; under any filled ancestor,
  the field itself or a `Card` or `Row` above it, they now take that surface's
  text color.

## 1.4.1

`2026-08-22`

### Added

- `Field` can render its own control, instead of only wrapping one passed as
  a child. Pass `type` (a control kind such as `select`, or a native input type
  such as `password`, `email`, `date`) or one of the six booleans `textInput`,
  `textarea`, `select`, `checkbox`, `switch`, `radiogroup`. Surface props
  (`appearance`, `variant`, `shape`, `border`, `ring`, `shadow`, `transparent`)
  route to the rendered control, native attributes go to the control, and
  `ref` now points at the control instead of the wrapper. Layout props and
  `className` stay on the wrapper. Children still reach the control, so
  `<option>` and `<Radio>` children keep working. `checkbox` and
  `switch` lay out inline, control first and label beside it, unless an
  explicit `row`/`column` falls back to the plain stacked layout. Naming no
  control leaves today's children mode completely unchanged.

### Changed

- `Field`'s `type` prop is now a closed union of the control kinds and
  native input types above. It previously accepted any string, inherited from
  the anchor attributes `Field` spreads for tag switching, and Field has no
  `href`-based tag switching of its own, so a value like `<Field type="button">`
  was already reaching the wrapper `<div>` and emitting an invalid `type`
  attribute at runtime. The type change surfaces that pre-existing bug at
  compile time rather than removing a working option.

### Fixed

- The conflicting-props dev warning no longer fires on composable side
  toggles. `border` and `margin` side toggles compose by design, so
  `<Card borderT borderL>` and `<Card marginT marginB>` are correct usage, yet
  every component warned that they conflicted. The warning now skips composable
  categories, matching the rule the resolver itself already used. It still warns
  in the one case that is genuinely ambiguous there: when a `no*` reset is
  combined with a side toggle (`<Card borderT noBorder>`), where the reset
  discards the toggle and wins.
- `Field` no longer emits a dangling `htmlFor` for a radio group. A
  `radiogroup` is not a labelable element and never claims the generated id, so
  the label pointed at nothing. `Field` now omits `htmlFor` for a radio group in
  both modes; the accessible name continues to come from `aria-labelledby`.

## 1.4.0

`2026-08-20`

### Changed

- Portalled floating content waits for hydration before it mounts. A portal
  has no server markup, so `Popup`, `Modal` and `Overlay` returned `null` during
  SSR — but the *first client render* portalled immediately, giving React DOM it
  never emitted server-side and forcing it to throw the subtree away and rebuild
  it. They now stay closed through the hydrating render and mount on the next one.

  The gate is on the open state rather than the portal call, so the transition
  and every element-dependent effect sit downstream of it and run once the
  element actually attaches. Two consequences worth knowing:

  - Portalled content that is open on its first render now transitions in
    (`entering` → `entered`) instead of appearing already `entered`. Content
    opened by interaction is unaffected: hydration is long since complete.
  - `portal={false}` is untouched. Inline content has server markup, so it still
    renders server-side and still starts `entered` — the SSR test that pins this
    behaviour is unchanged.

  `Menu` now tracks its content element in state rather than a bare ref. Its
  "focus the first item on open" effect was keyed on the open flag alone, so a
  `defaultOpen` menu focused nothing once the content mounted a render later.

## 1.3.1

`2026-08-20`

### Fixed

- A `sharp` Select opened a rounded dropdown. The shape props emit Tailwind
  classes onto the field and never touch `--br`, so the list — a pseudo-element
  that cannot take a class — always painted the size-driven radius. `Select` now
  publishes its resolved shape as `data-shape`, which the picker rules read.
  `pill` deliberately still keeps `--br`: its own radius is effectively infinite
  and a tall list box given that radius swallows its first and last rows.

- `Modal`, `Popup` and `Tooltip` listed the `shape` category twice.
  `VISUAL_LAYOUT` already folds `SHAPE` in, and all three spread `...SHAPE` over
  it again. The duplicate is invisible to the type system — the `as const` union
  is identical either way — but every consumer that iterates the array saw the
  category twice, which rendered the shape props twice in generated prop tables
  and produced duplicate React keys. `categoryUniqueness.test.ts` now asserts no
  component names a category more than once.

## 1.3.0

`2026-08-20`

### Added

- `Label` supports `disabled`. It was the only form control without the
  category, so a disabled field kept a full-strength label. `<Label disabled>`
  now dims to the same `opacity-50` every other control uses, and a Label
  containing a disabled control dims with it, so you disable the field rather
  than both. The dim is opacity-only: a Label wraps its control, so
  `pointer-events-none` would have made the control it labels unclickable.

  A wrapper that dims what it contains must not let the contained control fade
  a second time. `Label` and the `Select` wrapper now cancel the nested
  `opacity-50`, which previously rendered a disabled `Select` field at a
  quarter strength rather than a half.

### Changed

- The `Select` dropdown takes its colours from the field. `option`,
  `optgroup` and `::picker(select)` were pinned to `--color-bg-primary` /
  `--color-text-primary`, so a `filled` or `danger` Select opened a plain light
  list. They now resolve `--bg-color` / `--text-color` / `--border-color`, which
  options already inherit as children of the field. `ghost` resolves its
  background to transparent, which would let the page show through the popup,
  so it falls back to the theme surface.

  A disabled option, typically a placeholder, was pinned to
  `--color-text-secondary` and sat at 1.58:1 on a filled list. It now fades
  toward the list's own background instead, which reproduces the previous
  contrast on the default surface and lifts the filled case to 2.71:1.

### Fixed

- The `Select` dropdown opened upward over the page. The UA styles
  `::picker(select)` with `position-try-order: most-block-size`, which picks
  whichever side has MORE room rather than the first side that fits — so any
  field past the middle of the window opened its list above itself even with
  several hundred pixels free below. Pinning the order back to `normal` opens
  the list downward and keeps the flip for when it genuinely does not fit. The
  gap between field and list is now `margin-block` rather than
  `margin-block-start`, because the flipped-up position anchors the picker's
  bottom edge and a top margin left it touching the field.

- `Field`'s help and error text could vanish on a filled `Field`. Both are
  rendered by the component with pinned appearances (`secondary` and `danger`),
  which an author cannot reach from outside, and `--color-text-secondary` IS
  `--color-bg-filled-secondary` — so `<Field filled secondary>` painted its
  description at exactly 1.00:1 against its own surface. On a filled `Field`
  both now take the surface's own text colour. A plain `Field` keeps its muted
  description.

## 1.2.1

`2026-08-20`

### Fixed

- Every appearance on `Img` painted the same neutral border. An appearance is
  only a palette: it sets the intermediate `--app-*` variables, and the variant
  axis is what maps those onto `--border-color`. `data-variant` is emitted only
  when a variant key is extracted, and `Img` declared the variant category but
  set no variant default, so `<Img border danger>` and `<Img border success>`
  resolved identically. `Img` now defaults to `outline`, like every other
  component. A plain `<Img>` is unchanged: with no appearance it still emits
  neither attribute.

  This is the same failure as `Spinner` in 1.1.3, reached a different way, so it
  is now a test rather than a fix. `appearanceResolution.test.ts` asserts that
  every component declaring an appearance also resolves a variant, with `Link`
  as the one documented exception (its `LinkVariantClassMapper` consumes
  `--app-text` directly). Class-name assertions cannot see this class of bug:
  the class list is identical whether or not the colour resolves.

## 1.2.0

`2026-08-19`

### Changed

- `Button` and `IconButton` now render the `Spinner` component for their
  loading state, instead of a private ring the library maintained separately.
  There was one ring drawn two ways: `.vane-button-spinner-ring` and
  `.vane-spinner` had already drifted to different stroke rules once, and every
  future change to the spinner had to be made in both places.

  The button forwards its own size, so the ring still matches the button rather
  than falling back to `Spinner`'s `md` default, and the ring still inherits the
  button's text color, so a filled button gets a light ring. It stays decorative:
  `aria-busy` on the button already conveys the state, so the `Spinner`'s
  `role="status"` is suppressed and the wrapper is `aria-hidden`.

  Two things change for consumers who reach into the theme:

  - The `.vane-button-spinner-ring` class no longer exists. The element a
    loading button renders is now `.vane-spinner`.
  - `theme.button.spinner.spinnerElement` is gone. Restyle the ring through
    `theme.spinner` instead, which now covers standalone spinners and buttons
    at once:

    ```tsx
    <ThemeProvider extraClasses={{ spinner: { primary: 'border-4' } }}>
    ```

## 1.1.3

`2026-08-19`

### Fixed

- `Spinner`'s appearance props did nothing. `<Spinner danger>` emitted
  `data-appearance="danger"` and resolved the danger palette, but an appearance
  only reaches `--text-color` through the variant axis, and `Spinner` had no
  `variant` category, so no `data-variant` was emitted and the mapping never
  fired. Every appearance rendered the same inherited color. `Spinner` now
  carries `variant` (defaulting to `outline`, with `inheritAppearance`), so:

  ```tsx
  <Spinner danger />               {/* the danger color */}
  <Spinner danger filled />        {/* the on-danger-fill color */}
  <Spinner />                      {/* still inherits its surface */}
  ```

  A bare `Spinner` is unchanged: it emits neither attribute and keeps inheriting,
  which is what makes it readable inside a filled `Button`, `Badge` or `Card`.
  The variant carries no background here, since a ring has nothing to fill; it
  only selects which color of the appearance the ring paints in.

- The spinner ring was a 1px hairline at `xs` and `sm`. Its stroke was
  `0.125em`, and browsers floor `border-width` to whole pixels, so 1.5px and
  1.75px both painted as 1px. The stroke now floors at 2px.

- `Button`'s loading ring and `Spinner` had drifted to different strokes
  (a pinned 2px against the scaling `0.125em`), so the same ring rendered at two
  weights depending on where it came from. Both now share one rule.

## 1.1.2

`2026-08-18`

### Added

- A `Select`'s dropdown list is now styled where the engine allows it. A native
  `<select>` hands its option list to the operating system, which draws a flat,
  square, unpadded menu: the options get no layout box at all, so padding, radius
  and shadow were inert and only their colors landed. Behind
  `@supports (appearance: base-select)` the list becomes real DOM and is themed to
  match a `Menu` (surface, border, radius, shadow, padded rows, hover, and a
  checkmark on the selected option). Engines without it keep the OS picker
  unchanged, and the control is the same `<select>` either way.

### Fixed

- A `sharp` or `rounded` `Switch` reshaped only its track. The knob was
  rendered with no props and its theme pins `pill`, so a square track kept a
  circular knob. The shape now reaches the knob, and its radius insets from the
  track's by the track padding, so the two corners stay concentric rather than
  sharing one radius across boxes of different sizes.

`2026-08-18`

### Fixed

- The `Input` error icon rendered as a solid disc with a slot cut through it,
  not an exclamation mark. Its stem and dot are meant to be holes punched in the
  disc, which under the nonzero fill rule requires them to wind opposite to it.
  The stem did; the dot did not, so it merged into the disc and vanished. The
  glyph is now sampled pixel-by-pixel in the e2e suite, because both the class
  list and the icon's geometry are identical either way.

- A `Select`'s dropdown list ignored the theme. `<option>` and `<optgroup>`
  default to a transparent background, and the browser paints the popup from the
  option's own colors, so the list fell back to user-agent colors instead of the
  field's. Both now carry the surface and text tokens, group labels lose the
  user-agent italic, and a disabled option is muted.

### Changed

- A `Select`'s chevron turns danger when the field is invalid. The chevron is
  a sibling of the field rather than a descendant, so the error state was not
  reaching it and the control's trailing edge stayed neutral while `Input` and
  `Textarea` both changed.

## 1.1.0

`2026-08-18`

### Added

- `Field` wires a form control to its label, help text and error message.
  `invalid` already emitted `aria-invalid`, but nothing associated an error
  message, so a screen reader announced that a control was invalid without
  saying why. `Field` owns one id and publishes it, the label id, the
  `aria-describedby` list and the validity to whichever control it wraps.
  `Input`, `Textarea`, `Select`, `Checkbox`, `Radio` and `Switch` all read it,
  and an explicit prop on the control still wins.

  ```tsx
  <Field label="Email" description="We never share it." error={errors.email}>
    <Input type="email" />
  </Field>
  ```

  Passing an `error` also marks the control invalid, so the danger cue and the
  message can never disagree. A `RadioGroup` is not a labelable element, so it
  takes the label by reference through `aria-labelledby` instead. `Field`'s own
  size becomes the control's default, the same way `Label` already worked.

- `Tooltip` describes its trigger on hover and on keyboard focus. Built on
  `PopupTrigger`'s tooltip semantics: the trigger gets `aria-describedby` while
  open and never `aria-haspopup` or `aria-expanded`, which do not apply.

- `Spinner` promotes the ring that already existed inside `Button` to a
  component of its own. `role="status"`, sized by the size prop and coloured by
  the appearance prop.

- `Alert` is a live-region surface: `role="alert"` by default, or
  `role="status"` with `polite` for messages that should wait for a pause.

### Changed

- `Card` and `Stack` now scale their padding down on small viewports, matching the
  behavior `Section` already had. A surface's inset is chrome rather than rhythm: it
  used to stay at its desktop value while the viewport shrank, so nesting a `Stack`
  inside a `Card` inside a `Section` left as little as 220px of content on a 390px
  phone. Both axes step down together so the box stays square.

  | Size | `Card` desktop / tablet / mobile | `Stack` desktop / tablet / mobile |
  | ---- | ------------------------------- | --------------------------------- |
  | `xs` | 12 / 12 / 8 | 8 / 8 / 4 |
  | `sm` | 18 / 16 / 12 | 12 / 10 / 8 |
  | `md` | 24 / 20 / 16 | 16 / 12 / 8 |
  | `lg` | 36 / 28 / 20 | 24 / 16 / 12 |
  | `xl` | 48 / 36 / 24 | 32 / 24 / 16 |

  Desktop values are unchanged, so nothing moves above 1024px. `CardHeader`, `CardBody`
  and `CardFooter` follow the parent `Card`'s curve. To keep the previous fixed padding,
  turn the ramp off per component:
  `<ThemeProvider themeDefaults={{ card: { main: { responsiveSizing: false } } }}>`.

- `Container`, `Modal` and `Popup` ramp their padding the same way, so every surface now
  behaves consistently. `Container` follows `Section` rather than `Card`, capping its
  gutter independently of its block rhythm because a page margin is bounded by the
  viewport. `ModalHeader`, `ModalBody` and `ModalFooter` follow the parent `Modal`.
  Menu dropdowns keep their existing tighter padding at every viewport.

### Fixed

- `Container` now applies the 2:1 inline-to-block padding ratio it has always declared.
  `--aspect-ratio: 2` sat at a lower specificity than the per-size layout rule that
  resets it to `1`, so the declaration never reached the computed value and a padded
  `Container` rendered a square inset. The reset moved to a selector components can
  override. `Container` is `noPadding` by default, so this only affects callers that
  opted in, where the inline padding doubles: 32px to 64px at `md` on desktop.

  `Divider` declared the same ratio and is deliberately left at `1`: it renders with
  `box-sizing: content-box` and `width: 100%`, so inline padding is added outside the
  100% and overflows the parent rather than insetting the rule.

[Full diff](https://github.com/vaneui/vaneui/compare/v1.0.2...v1.1.0)

## 1.0.2

`2026-08-17`

### Added

- `CHANGELOG.md` now ships inside the published package. It is the single source of
  truth for release notes, and
  [the changelog page](https://vaneui.com/docs/reference/changelog) renders it directly
  from the installed package rather than keeping a second copy.

[Full diff](https://github.com/vaneui/vaneui/compare/v1.0.1...v1.0.2)

## 1.0.1

`2026-08-17`

### Fixed

- Added the missing `./table` subpath export. `import { Table } from "@vaneui/ui/table"`
  threw `ERR_PACKAGE_PATH_NOT_EXPORTED` even though the built chunks shipped, because
  `table` was the only component directory absent from the `exports` map. The
  main-barrel import was never affected.

[Full diff](https://github.com/vaneui/vaneui/compare/v1.0.0...v1.0.1)

## 1.0.0

`2026-08-16`

First stable release. The `latest` dist-tag previously pointed at `0.2.0` while all
development shipped under the `alpha` tag, so this is the first time the current
architecture is installable with a plain `npm install @vaneui/ui`.

`1.0.0` marks the public API as stable: 55 exported components across layout,
typography, controls, and overlays, driven by the boolean props API and themed
through `ThemeProvider`.

### Added

- [Table](https://vaneui.com/docs/layout-components/table) family. `Table`, `Thead`,
  `Tbody`, `Tfoot`, `Tr`, `Th`, `Td`, `Caption`, with the size prop cascading from any
  container element down to the cells.
- Dark mode through the `data-theme="dark"` token contract. No component code
  changes are required, and consumers can declare their own themes by re-declaring the
  same tokens under any selector.
- RTL support. Logical CSS utilities behind the existing props, plus `textStart` and
  `textEnd` alongside the physical `textLeft` and `textRight`.
- Nested submenus on [Menu](https://vaneui.com/docs/overlay-components/menu), with
  the full keyboard model including typeahead, `Home`, `End`, and arrow-key traversal.
- Icon container mode. [Icon](https://vaneui.com/docs/basic-components/icon) gained
  opt-in padding, shape, border, and ring, and its glyph size decoupled from the
  font-size variable.
- List markers and spacing. `listCircle`, `listSquare`, `listLowerAlpha`,
  `listLowerRoman`, inside/outside positioning, per-item gap control, automatic marker
  progression on nested lists, and a
  [ListItem](https://vaneui.com/docs/typography-components/list) `icon` prop for custom
  markers.
- Size-driven margin props on layout components and block typography, on the same
  scale as gap and padding.
- Per-side border widths and logical `borderStart` / `borderEnd` props.
- `alignSelf` and `justifySelf` props, with
  [Popup](https://vaneui.com/docs/overlay-components/popup) edge alignment driven
  through them.
- Granular inherit props (`inheritSize`, `inheritColor`, `inheritBg`,
  `inheritBorder`) alongside `inheritAppearance`.
- `wordBreak` category, and `whitespace` extended to typography components.
- `href` support on `Row`, `Col`, and `Stack`, with a conditional focus ring.

### Changed

- Prop names now mirror the Tailwind class they emit, keeping the CSS-property prefix:
  `fontLight`, `listInside`, `insetRing`, `backdropBlur`, `placeTop`, and so on. Emitted
  classes, `data-*` values, and computed styles are unchanged. The rule is in
  `.claude/rules/naming-law.md`.
- List position defaults to `listOutside`.
- Gaps and padding scale on a shared accelerating curve, and the icon-to-label gap is
  role-aware so controls and compact pills space differently at the same size.
- [Button](https://vaneui.com/docs/basic-components/button) and `IconButton` share a
  control height.
- [Badge](https://vaneui.com/docs/basic-components/badge) no longer sets `uppercase` by
  default.
- [Label](https://vaneui.com/docs/form-components/label) defaults to a stacked column
  layout, which suits forms. Use `row` for inline controls such as a checkbox.
- [Modal](https://vaneui.com/docs/overlay-components/modal) always offers a close
  button, floating it when there is no title.

### Removed

- The `brand` and `link` appearance values. `primary` keeps the same color `brand` had,
  and [Link](https://vaneui.com/docs/typography-components/link) still renders its blue
  through the `--link-text` cascade, so `<Link>` itself is unchanged.
- The `reverse` category. Use `rowReverse` or `columnReverse`.

### Fixed

- Popups and menus opened inside a `Modal` now render above the backdrop, and
  <kbd>Escape</kbd> closes the innermost overlay rather than the whole modal.
- `Popup` gained a maximum width and an inner scroll box, so wide or tall content no
  longer runs off-screen on small viewports.
- Popup arrow alignment for the `*Start` and `*End` placements, and a spurious vertical
  flip in the JavaScript positioning fallback.
- Responsive breakpoints are exclusive (`width <` the boundary), and combining several
  `*Stack` or `*Hide` props resolves to the widest.
- `Modal` no longer strands focus on `<body>` when the trigger unmounts.
- Error state is announced, not just colored: `invalid` emits `aria-invalid` and a
  `data-status` attribute, and [Input](https://vaneui.com/docs/form-components/input)
  renders a non-color alert icon.
- Keyboard focus rings on `NavLink`, `MenuItem`, `Link`, `Card`, and `Chip`.

### Accessibility

- `Modal` wires `aria-labelledby` and `aria-describedby` from `ModalHeader` and
  `ModalBody` automatically, and traps focus.
- `Input` gained a muted read-only treatment with `aria-readonly`.
- [Blockquote](https://vaneui.com/docs/typography-components/blockquote) gained a `cite`
  prop for source attribution.

[Full history](https://github.com/vaneui/vaneui/commits/v1.0.0)
