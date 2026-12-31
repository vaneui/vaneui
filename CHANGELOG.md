# Changelog

What changed in each version of `@vaneui/ui`, newest first.

The version number tells you what to expect: a patch has fixes, a minor adds props and
components, and a major changes an existing prop name, default or rendered element.

These are short notes. The longer technical notes for 1.16.0 and earlier are in
[the old changelog on GitHub](https://github.com/vaneui/vaneui/blob/v1.16.0/CHANGELOG.md).

## Unreleased

### Changed

- `Title`, `SectionTitle`, `PageTitle` and `IconButton`: `textBalance` and `aspectSquare` are now
  default props, so a prop or a `ThemeProvider` can replace them.
- `List`: a marker prop on a nested List wins, for example `<List listSquare>`. Without one, a nested
  List still changes its marker per level.
- `Caption`: the caption of an outline or ghost `Table` is secondary text, and takes a color of its own
  from a prop such as `danger`.
- `Modal`: TypeScript rejects the props in `overlayProps` that had no effect, such as `portal`.
- `Field`, `Input`, `Textarea`, `Select`: TypeScript rejects props that had no effect there, such as
  `minW0` on a Field or `breakAll` on an Input.

### Deprecated

- `justifyBaseline`, `inheritBg`, `noInheritBg`, `inheritBorder` and `noInheritBorder`: they never did
  anything, so you can delete them.

### Fixed

- `Menu`: a click on an item that opens a submenu no longer closes the menu, and the item runs an
  `onMouseEnter` of its own.
- `MenuItem`: picking one inside a form no longer submits the form.
- `PopupTrigger`: with `triggerOnFocus` and `triggerOnClick`, the first click opens the popup, and
  Escape closes it for good.
- `PopupTrigger`: a hover or focus handler in `popupProps` no longer closes a hover card early.
- `Tooltip`, `PopupTrigger` and `Menu`: the trigger keeps its own `aria-describedby` and
  `aria-controls`.
- `Popup`: a `className` no longer shows a popup hidden by `keepMounted` or `hideWhenDetached`.
- `Checkbox`, `Radio` and `Switch`: `alignSelf*`, `*Hide`, `*Show`, `hidden` and the position and
  width props act on the whole control.
- `Select` and an `Input` with a `prefix` or `suffix`: `hidden` and the position props act on the
  whole field.
- `Field`: a control in the `prefix` or `suffix` of its `Input` no longer takes the label.
- `Modal`: a `ModalBody` with its own `id`, or a second one, describes the dialog to a screen reader.
- `Modal`, `Popup` and `Overlay`: a new `transitionDuration` while closing no longer leaves them on
  the page.
- `AccordionItem`: disabling an open one calls `onOpenChange(false)`.
- `AvatarGroup` and ordered `List`: children in a fragment are counted.
- `Checkbox`: with `invalid`, only the input has `aria-invalid`.
- With React 19, a ref callback can return a cleanup on every component.
- `Divider`: a `vertical` one in a `Row` is as tall as the row, and takes the `alignSelf` props.
- `Row`, `Col`, `Stack`: with `href`, their focus ring has the theme's color. A linked `Card` straight in
  a filled one shows its ring too.
- `Title`, `SectionTitle`, `PageTitle`: `inheritSize` works.
- `ThemeProvider`: two sides set as defaults, such as `borderT` and `borderB`, both show, and
  `extraClasses` for each of them apply.
- `ThemeProvider`: `listDecimal`, `vertical` and `noFocusVisible` as defaults do the same as the props,
  also for screen readers.
- Editor hints for the size, shape, variant, placement and focus props describe what they do.

### Upgrading

- A width or height in the `style` of a `Checkbox`, `Radio` or `Switch` now sizes the space around the
  drawn box. Use a size prop to change the box.

## 1.20.2

`2026-12-30`

A press outside closes a popup or menu from the moment it opens, and menus and dialogs put the focus
in the right place.

### Fixed

- `Popup` and `Menu`: a press outside closes them, however soon after opening it comes. In a `Modal`
  that press no longer closes the dialog together with the menu.
- `Popup`: one opened by the `pointerdown` of a finger stays open when the finger lifts.
- `Modal`: when it closes right after opening, for example with Escape, the focus stays on the button
  that opened it.
- `Menu`: after ArrowUp opened it and Escape closed it at once, a click on the trigger focuses the
  first item again, not the last.

## 1.20.1

`2026-12-30`

Small changes no longer restyle the whole page, and skeleton placeholders fade smoothly.

### Changed

- Comments in the shipped types and stylesheets are one line of at most 120 characters, so an editor
  describes a prop in one line.

### Fixed

- A change to one element, such as disabling a Button, no longer makes Chromium restyle the whole
  page, which slowed down large pages. One rule of the skeleton placeholders caused it since 1.8.0.
- `skeleton`: the placeholders fade smoothly, also on a slow or busy page and in older versions of
  Firefox, at almost no processor cost.

### Upgrading

- With `skeleton`, give a sticky header a `z-index`, or the placeholders show above it. Hide a part
  with `visibility`, not with `opacity` in `style`.
- With `@vaneui/ui/css`, the class `list-none` no longer works on a `ListItem` or a list of your own:
  use `style={{ listStyle: 'none' }}`.

## 1.20.0

`2026-12-29`

Focus shows at once, filled text paints its fill, sizes step apart and `@vaneui/ui/css` is smaller.

### Added

- `tokens.json` adds more contrast colors, shadow parts, font size steps, container
  widths, `Card` padding and the serif font; motion and breakpoints name their CSS variable.

### Changed

- Focus rings and a field's focus show at once, in full.
- A `filled` `Text`, `Title`, `SectionTitle`, `PageTitle` or `Blockquote` paints its fill; a
  `filled` `Label`, `List`, `MenuLabel`, `Caption` or `Spinner` looks like an outline one, content
  included.
- With more contrast, a `Progress` track is gray with an edge.
- Sizes step apart in `Checkbox`, `Radio`, `Alert` gaps, `Tooltip` text, and `Title` and
  `SectionTitle` on a phone.
- A `Spinner` at `lg` or `xl` is larger.
- A `Badge`'s text is set like a `Chip`'s and its dot in whole pixels, both larger from `md` up.
- Text and title lines are on the 4px grid, a `Table`'s first row whole pixels; no `Text` is under
  11px.
- `--color-chart-2` to `--color-chart-4` follow the new `@vaneui/charts` palette.
- `@vaneui/ui/css` holds only the components' utilities; a bare `transition` in it runs on their
  timing.

### Fixed

- On a fill, a `Spinner` or `Caption` takes the fill's text color; a `List` with
  `transparent={false}` keeps its own.
- A filled `Table`'s caption, what sits in it and a filled `ListItem`'s marker no longer take the
  fill's colors.
- A dot-only `Badge` or `Progress` shows on a highlighted `NavLink` or `MenuItem`; the `glide` pill
  leaves filled ones readable.
- The editor describes eight props and `NavLink` indicators correctly.
- `tokens.json` no longer calls every padding and gap a `spacing.base` step.
- Marks above truncated or clamped text show whole in Safari, large headings, an open `Accordion`,
  `Link` and `Label`.
- A focused clamped link shows its whole focus ring.

### Upgrading

- In `tokens.json`, `overlay.background` is now `overlay.background.light` and
  `overlay.background.dark`.
- With `@vaneui/ui/css`, a Tailwind class in `className` or `extraClasses` that worked only because
  the sheet happened to hold it may stop working: use your own Tailwind build or `style`.
- `--disabled-opacity` is `0.5` where it was `50%`, the same dimming. Where your CSS reads it as a
  percentage, write `calc(var(--disabled-opacity) * 100%)`.
- A clamped text adds no room to scroll and has no baseline: in a `Row itemsBaseline` it sits by its
  bottom edge. Where the row's text is one size, `itemsStart` lines it up as before.

## 1.19.1

`2026-12-28`

### Fixed

- `Menu` and `Popup`: a long list stays beside its trigger, fits the window and keeps its scroll position
  while the page moves. In Safari a submenu opens beside its item on a scrolled page.
- `Popup`, `Tooltip` and `Menu`: in some older Safari and Firefox versions, a long text on the left or
  right of the trigger wraps beside it instead of covering it.

## 1.19.0

`2026-12-27`

An `Alert` is tinted in its color, or gray with no color set, so a message no longer looks like one
more `Card`.

### Changed

- An outline `Alert` is a tint of its color with a border of that color, and gray when no color is
  set, so it no longer looks like a `Card`.
- Every `Alert`, filled and ghost too, has tighter corners, 8px at `md`.
- On an outline `Alert` in the light scheme, a secondary `Button`, a `Badge`, `Code` and other gray
  parts are a slightly darker gray, so they still show.

### Fixed

- With more contrast, a `Card`, `Alert`, `Accordion` or other surface in a status color has a strong
  border, also with a `--seed-*` color.

## 1.18.0

`2026-12-26`

Warning turns amber, secondary text stands apart from tertiary, popups and dialogs cast the shadow
of their layer, the grays form one ramp, and `tokens.json` grows.

### Added

- `@vaneui/ui/tokens.json` adds the type scale, spacing, corners, control heights, z-index,
  opacity, border, focus ring and overlay values.
- The built stylesheets hold the neutral ramp, `--color-neutral-50` to `--color-neutral-950`, and
  `--z-overlay`, `--z-modal` and `--z-popup`.

### Changed

- `warning` and `danger` are apart when filled; as text they stay close for red-green color
  blindness: pair them with a word or icon.
- Warning's light focus ring and dark border and tints are more yellow; a warning `Progress` takes
  its ring's color.
- A filled `warning` that alone shows a state draws an edge: a checked toggle, a selected segment, a
  current `NavLink` or `MenuItem`, a dot-only `Badge`, and on a fill any dot-only `Badge`.
- Fields filled `warning` or on its fill draw a dark edge, as with a light `--seed-*`.
- Dark filled `danger` is the light scheme's red, the light danger tint a little stronger.
- Secondary text is a step stronger, tertiary about where secondary was; placeholders follow
  secondary.
- With more contrast, secondary and tertiary text, borders, field and toggle edges, the light
  segment divider and a `Switch`'s light off track are stronger, the dark divider softer.
- Light field and toggle edges, a `Switch`'s off track and the segment divider are darker; dark
  layout borders and pressed secondary moved a step.
- Popups, menus, tooltips and the open `Select` list share one shadow, a `Modal` a deeper one.
- A filled `Table`'s caption takes the text color of what it sits on.
- A `NavLink`'s indicator follows a filled item's text and the fill it sits on.
- `Code` and `Kbd` text is never under 11px.

### Upgrading

- In `tokens.json`, 64 grays of `light.color` and `dark.color` are aliases such as
  `{palette.neutral.950}`. If your pipeline reads their `$value` as a color, resolve aliases first.
- `light.color` in `tokens.json` gains `bg-raised`, an alias of the page color, so both schemes have
  the same keys.

## 1.17.0

`2026-12-25`

Six props have clearer names. The old names still work, so you can switch at your own pace.

### Added

- `as` sets the element a component renders: `<Card as="article">`, or your router's link in
  `<Button as={RouterLink} href="/docs">`.
- `Input`, `Field`: `prefix` and `suffix` put an icon, some text or a button inside the field.
  `Select` takes `prefix`.
- `laptopHide`, `laptopShow`, `laptopStack` and `laptopWFull` act on laptops and smaller screens,
  below 1280px.
- `PopupTrigger`: `content` is what the popup shows, as on `Tooltip`.
- `flexNowrap` keeps items on one line, and `radioGroup` (or `type="radioGroup"`) makes a `Field` a
  group of radio buttons.
- `DeprecatedKeys` lists the renamed on/off props with their new names, for lint rules and tools.

### Changed

- TypeScript rejects `color`, `content` and `prefix` on components where they had no visible effect.
  For a color, write a prop such as `danger` or `success`.
- `Td`, `Th`: TypeScript rejects the HTML attribute `align`, and `valign` on `Td`. Write `textRight`
  or `alignMiddle`.

### Deprecated

- `tag`: use `as`.
- `startSection` and `endSection`: use `prefix` and `suffix`.
- `desktopHide`, `desktopShow`, `desktopStack` and `desktopWFull`: use the `laptop` names. The old
  ones never applied on a desktop.
- `popup` on `PopupTrigger`: use `content`.
- `flexNoWrap`: use `flexNowrap`.
- `radiogroup` on `Field`: use `radioGroup`.

### Fixed

- `ThemeProvider`: a `themeOverride` may return a frozen theme. Turning a default on in one threw an
  error.

### Upgrading

- If you render Markdown with `@vaneui/md`, update it to 1.7.2 or later. It checks which element a
  `vaneui` code block may render, and older versions check `tag` but not `as`.
- If you spread `React.HTMLAttributes` on a `Field`, omit their `radioGroup`:
  `Omit<React.HTMLAttributes<HTMLElement>, 'radioGroup'>`.
- If your props extend `InputProps` and React's input attributes, omit their `prefix`:
  `Omit<React.InputHTMLAttributes<HTMLInputElement>, 'prefix'>`. The same goes for `SelectProps`.
- If the component you pass as `tag` has an `as` prop of its own, as some router links do, wrap it in
  a component that sets that prop. VaneUI now reads `as` and does not pass it on.
- If your props extend both ours and such a router link's, omit the link's `as`.
- `ComponentKeys` lists both names of a renamed prop. Keep both in a list of allowed props, skip the
  keys of `DeprecatedKeys` in a list you show, and turn a key into its new name before you compare it.
- If a `themeOverride` rebuilds a component's `defaults` or `extraClasses`, write only the new names
  there. Turn a default off with `false` instead of deleting it.

## 1.16.1

`2026-12-24`

### Changed

- The changelog is shorter and in plain words, for every version.

## 1.16.0

`2026-12-24`

Sizes, spacing and hover colors follow one scale, so components line up when you put them side by
side. No props were renamed or removed.

### Changed

- `NavLink`, `MenuItem` and `Avatar` are as tall as a `Button` of the same size. The default
  `Avatar` grows from 32px to 36px.
- At `lg` and `xl`, `NavLink` and `MenuItem` text is smaller, like the text of a `Button`.
- A `Chip` is as tall as a `Badge`.
- `Card`, `Modal`, `Alert` and `Accordion` take their padding from one scale. Large cards have
  less, alerts a little more, and accordion rows more on a desktop and less on a phone.
- `Popup`, `Menu` and `Alert` have the same corners as a `Card`.
- In a `Popup` or an open `Accordion` item, `Text` is 14px and a `Title` 18px, as in a `Card`.
- Icons in fields, menus and `NavLink` are the size of a `Button` icon.
- `Field` has 2px less space between the label and the control.
- `ModalCloseButton` grows and shrinks with its `Modal`.
- `Chip`, `IconButton` and `MenuLabel` text is medium weight. Add `fontNormal` for the old one.
- `Badge`, `Chip`, `Tooltip` and `Avatar`: the `xs` text is 11px instead of 10px.
- Hover and pressed colors change by the same amount on every component. `Breadcrumb` links and
  `SegmentedControl` options now have a hover background too.

### Upgrading

- Text fields take their background from `--color-bg-form`. If you colored them through
  `--color-bg-primary`, set `--color-bg-form` too.

## 1.15.1

`2026-12-21`

### Fixed

- `Input`, `Textarea`, `Select`: placeholders are readable in every color and on colored cards, and
  always lighter than a typed value.
- `Select`: the prompt text no longer shows through a loading placeholder.

## 1.15.0

`2026-12-21`

Design tokens for your own elements, a theme that follows the system setting, and clearer fields,
buttons and links.

### Added

- `data-theme="system"` follows the light or dark setting of the reader's device.
- [Color tokens](https://vaneui.com/docs/foundations/color) for your own elements, such as
  `--color-surface`, `--color-ink` and `--color-line`. With Tailwind they are classes too, such as
  `bg-surface`.
- Tokens for chart colors, [shadows](https://vaneui.com/docs/foundations/elevation) and
  [motion](https://vaneui.com/docs/foundations/motion).
- [Text](https://vaneui.com/docs/typography-components/text) roles: `lead`, `label`, `caption` and
  `metric`. `<Text caption>` is short for `<Text xs secondary>`.
- `@vaneui/ui/tokens.json` has the colors, shadows, motion and breakpoints in one file, for design
  tools.

### Changed

- `Input`, `Textarea`, `Select`: the border is stronger, so you can see an empty field. Read-only
  and invalid fields, and fields on a colored surface, have a clear edge too.
- Disabled controls look and act the same everywhere: dimmed, with a not-allowed cursor, and no
  clicks.
- A `Tooltip` around a disabled control opens on hover, so you can explain why it is off.

### Fixed

- Text stays readable when you hover or press, in every color and with `--seed-*` colors.
- Every clickable component looks different when pressed than when hovered.
- `Accordion`: the focused row has a visible ring.

### Upgrading

- If your app already has a token with one of the new names, such as `--color-surface`, your value
  on `:root` still wins. For a nested element with `data-theme`, set it there too.
- If you set such a token in a CSS cascade layer, use the `theme` layer or one that comes after it.
- `onPointerDown` and `onPointerEnter` on a disabled `Button` now run (`onClick` does not), so
  don't start an action from them.

## 1.14.0

`2026-12-19`

Fixes for right-to-left pages, keyboard use, colored surfaces, high-contrast mode and print.

### Changed

- Text aligns to the reading direction by default (`textStart`), so it starts on the right in
  Arabic and Hebrew. Add `textLeft` to keep it on the left.
- Read-only fields are gray instead of faded, so their value stays readable.
- Text, links and `ghost` components on a filled `Card`, `Section` or `Alert` take the text color of
  that surface. For a colored action there, use an outline or filled `Button`.

### Fixed

- Right to left: `Switch`, `NavLink`, `Progress`, `Breadcrumb` and submenus follow the direction of
  the text around them. `Code` and `Kbd` keep their punctuation in place.
- `Modal`, `Popup`, `Menu`, `Tooltip` take the theme, direction and seed colors of the place they
  open from.
- Tab moves in and out of an open popup in the order you see, and hovering a tooltip no longer moves
  the focus.
- `MenuItem` links open in a new tab with Ctrl or Cmd and Enter.
- Focus rings are visible on filled surfaces and on every kind of field.
- Long words, links and `Select` values stay inside their box.
- `Popup` keeps its width near the edge of the screen, and long menus scroll in Safari.
- Checked, selected and focused states show in Windows high-contrast mode.
- Dark pages print in light colors, and checked and filled components keep their color on paper.
- `ThemeProvider` size defaults reach the controls inside a `Label` or `Field`.
- Controls inside `<fieldset disabled>` look disabled.

## 1.13.2

`2026-12-17`

### Fixed

- `Menu`, `PopupTrigger`: a text field that opens a popup is no longer announced as a collapsed
  button by screen readers, and the popup has a name.
- `Tooltip`: it now shows around a `Menu` or `PopupTrigger`.
- `Menu`, `PopupTrigger`: a warning in development says when a keyboard can't reach the trigger.

## 1.13.1

`2026-12-16`

### Fixed

- `Code`: prop names and keys in a table cell stay in one piece on a phone.

## 1.13.0

`2026-12-16`

Fixes from testing the components in real pages, most of them on phones.

### Added

- `--color-border-toggle` sets the edge color of an unchecked `Checkbox` or `Radio`, and of an
  `outline` or `ghost` `Switch`.

### Changed

- `Code` wraps with the sentence around it. Add `whitespaceNowrap` to keep a snippet on one line.

### Fixed

- `Menu`, `Popup`, `Select`: they open where there is room, and no longer cover their trigger or run
  off the screen.
- `Modal`: Escape on an open `Select` closes only the list, not the dialog.
- `Overlay`: with `portal={false}` and `absolute`, it covers the box around it again.
- `SegmentedControl`, long emails in a `Row` and loading placeholders stay inside a narrow
  card.
- `Alert`: the title and description keep their look inside nested rows and columns.
- `ListItem`: a shortened item keeps its bullet or number.
- `Label`: a sentence with `Code` or a `Link` in it stays one sentence.
- `Checkbox`, `Radio`, `Switch`: the unchecked state is easier to see.
- `MenuItem`: `aria-current` marks the current page.
- `Avatar`: a `primary` avatar has an outline.
- Active menu items, tertiary text and placeholders in filled fields are easier to read.

### Upgrading

- If you colored the edge of a `Checkbox`, `Radio` or `Switch` with `--color-border-form`, set
  `--color-border-toggle` too.

## 1.12.1

`2026-12-15`

Layout and text props that used to need a CSS class.

### Added

- `minHDvh` makes a layout box at least as tall as the visible screen, and `hDvh` exactly as tall,
  also on phones with a browser bar.
- `textBalance` evens out the lines of a heading, and `textPretty` avoids a single word on the last
  line.
- `flex1`, `flexAuto`, `flexNone` and `noShrink` work on text components and `Divider`.
- `Code` takes `truncate`, `lineClamp*` and `minW0`, so a long key can end in an ellipsis.
- `Input`, `Select` and `Textarea` take `alignSelf*`. `Row`, `Col` and `Stack` take `cursor*`.
- `Checkbox`, `Radio`, `Switch`: `srOnly` hides the control but keeps it usable, for choices you draw
  yourself, such as color swatches.

## 1.12.0

`2026-12-14`

More control over how a [Grid](https://vaneui.com/docs/layout-components/grid) changes on small
screens.

### Added

- `noCollapse` on `Grid2` to `Grid6` keeps the same number of columns on every screen.
- `autoFit` shows as many columns as fit, up to the number in the grid's name. `--grid-min` sets
  the smallest column width.

### Changed

- `Grid4` shows 2 columns on tablets instead of 3, so the fourth item is not alone on a row. The
  class `max-tablet:grid-cols-3` keeps the old layout.

## 1.11.1

`2026-12-14`

### Fixed

- `skeleton`: wide drawings, such as a chart, no longer get stretched corners.

## 1.11.0

`2026-12-14`

### Changed

- The npm package lists a contact address, hello@vaneui.com.

### Fixed

- `Select`, and `Input` with a section: `flex1` works, so a search box with an icon fills its row.

## 1.10.2

`2026-12-12`

### Fixed

- `Input`, `Select`, `Textarea`: `noFocusVisible` turns off the focus ring again.

## 1.10.1

`2026-12-10`

### Fixed

- `Select`: the highlighted option is visible again.
- `Menu`, `Select`: the corners of the items follow the corners of the dropdown.
- `Textarea`: the default size has the same padding and corners as an `Input` again.
- `Popup`, `Menu`, `Tooltip`: the border and shadow show in Safari.

## 1.10.0

`2026-12-10`

A new default look: neutral grays, near-black buttons, blue for checked and focused controls, and
softer corners. No prop or component changed its name, but most components look different. By the
versioning rules this would be a major version; it shipped as a minor.

### Changed

- Colors: the grays are neutral, the filled primary is near-black, and the accent is blue instead of
  rose.
- `Checkbox`, `Radio`, `Switch` and `Progress` are blue when checked or filled.
- Corners are `squircle` by default, a smoother curve. Browsers without support show `rounded`.
- `Button`, `IconButton` and the fields share the same heights, with 14px text from `sm` to `lg`.
- `Avatar`, `Badge`, `Progress`, `Switch`, `Table` and `Tooltip` have new sizes.
- Headings are smaller. For a large page heading, use `<PageTitle lg>` or `<PageTitle xl>`.
- `Button`, `Badge`: the text is medium instead of semibold. `secondary` and status colors have no
  border.
- `Alert` is neutral by default. A status color shows on its icon and title.
- `Table` is `primary` by default instead of `secondary`.
- `Kbd` and `Avatar` are flat gray, without a border. Add `border` to bring it back.
- `Kbd` uses the normal text font. Add `fontMono` for the old one.
- A focused field has a colored border with a soft halo.

### Added

- Stronger text and borders when the reader's system asks for more contrast.
- A click area of at least 24px around a small `Checkbox`, `Radio` or `Switch`.

### Fixed

- `Checkbox`, `Radio`: a click on the check mark itself works.
- `Textarea`: the default height fits three full lines.

### Upgrading

- To bring back parts of the old look, set them in a `ThemeProvider`, and the rose accent in CSS:

```tsx
<ThemeProvider
  themeDefaults={{
    // Round corners and semibold text
    button: { main: { squircle: false, rounded: true, fontMedium: false, fontSemibold: true } },
    // Near-black when checked. The same works for radio and switch
    checkbox: {
      input: { accent: false, primary: true },
      wrapper: { accent: false, primary: true },
    },
  }}
>
```

```css
:root { --seed-accent: #f43f5e; }
```

## 1.9.1

`2026-12-09`

### Fixed

- `SegmentedControl`: the corners of the selected option follow the corners of the control.

## 1.9.0

`2026-12-09`

Better tables, and small props for rows and columns.

### Added

- [Table](https://vaneui.com/docs/layout-components/table): `alignTop`, `alignMiddle`, `alignBottom`
  and `alignBaseline` on the table, a row or a cell.
- `tabularNums` gives every digit the same width, so numbers line up in a column.
- `minW0` lets a layout box shrink, so long text inside it can be shortened.
- `divided` on `Row`, `Col` and `Stack` draws a line between the children.

### Fixed

- `truncate` ends long text in an ellipsis on `Text`, `Title` and `Badge`.
- `NavLink`: `indicatorStart` and `indicatorBottom` draw a straight bar on rounded items. Add `sharp`
  for a line on the edge.

### Upgrading

- `Th` and `Td` no longer have the `align-top` class. Cells still sit at the top, so this matters
  only if your CSS or tests look for that class.

## 1.8.6

`2026-12-06`

An accordion, brand colors from one value, and effects on scroll.

### Added

- [Accordion](https://vaneui.com/docs/layout-components/accordion): sections that open and close, one
  at a time or several with `multiple`.
- Seed colors: set `--seed-accent` to your brand color and everything in the accent color follows, in
  light and dark. The status colors have one too, such as `--seed-success`.
- `squircle`, a new corner shape next to `rounded`, `pill` and `sharp`.
- `glide` on `Row` and `Col`: a highlight that slides between `NavLink`s.
- Scroll effects: `scrollHighlight` on `Mark`, `scrollProgress` on `Progress`, and `scrollShadow` and
  `scrollFade` on layout boxes.
- `Input`, `Select`: `autosize` makes the field as wide as its content.

### Changed

- `Modal`, `Popup`, `Menu`, `Tooltip` always open above the rest of the page, whatever its `z-index`.
- `SegmentedControl`: the highlight slides to the option you pick.
- Fields a user leaves invalid turn red on their own. Pass `invalid` or an `error` so screen readers
  hear it too.
- `skeleton`: bars for empty text have different lengths, so they look like text.
- `Menu`: a dropdown that scrolls fades at the edge where there are more items.
- `Textarea`: `autosize` needs a recent browser. In older ones the box keeps its size and a handle.

### Fixed

- Closing a popup with a click elsewhere no longer scrolls the page back to its trigger.
- `Popup`, `Menu`, `Tooltip`: they open at their trigger inside a `Modal` in Safari.

### Upgrading

- Mark an element that must stay above dialogs, such as a toast, with `data-vane-overlay`.

## 1.8.5

`2026-12-03`

### Changed

- Faster rendering: updating a page of components takes about a quarter of the time. The output is
  the same.

### Fixed

- `Modal`, `Overlay`, `Popup`: closed ones no longer slow the page down.

## 1.8.4

`2026-12-02`

Fixes for keyboard focus, forms, colored surfaces and loading placeholders.

### Added

- `SegmentedControl`: `readOnly` and `invalid`.

### Changed

- `SegmentedControl` is as wide as its options. Add `wFull` to fill the row.
- `Breadcrumb`: long items wrap, so the trail fits a phone.

### Deprecated

- `Breadcrumb`: `filled`, `outline` and `ghost` have no effect. The next major version removes
  them.

### Fixed

- `Modal`: Tab stays inside the dialog, `autoFocus` works, and closing it returns the focus to the
  button that opened it.
- `Menu`: the focus stays where a menu action moved it.
- `Tooltip`: it shows at once on keyboard focus, and no longer opens on a tap.
- `Modal`, `Popup`: they can be closed while they show a loading placeholder.
- `skeleton`: the placeholders are visible on dark and colored cards.
- `Textarea`: `autosize` starts at the height you set with `rows`.
- `Field`: its size, error and read-only state reach a `SegmentedControl`, and its size reaches a
  `Label` inside.
- `Card`, `Modal`: the smaller text size reaches nested rows and grids.
- `Table`, `Breadcrumb`, `NavLink`: the text is readable on colored surfaces.
- `Title`, `SectionTitle`, `PageTitle`: `truncate` works.
- `AvatarGroup`: avatars overlap evenly in every direction.

## 1.8.3

`2026-11-26`

### Changed

- `Card`, `Modal`: text is one step smaller than on the page. A `Title` is 18px and a `Text` is 14px.

### Fixed

- `Breadcrumb`: the text follows the size prop.

## 1.8.2

`2026-11-25`

### Changed

- Dark theme: cards, menus, dialogs and outline buttons are a step lighter than the page.
  `--color-bg-raised` sets their color.
- Dark theme: hover colors are lighter, so they show on a card and in a menu.

## 1.8.1

`2026-11-24`

### Fixed

- `SegmentedControl`: the selected option stands out in the dark theme.

## 1.8.0

`2026-11-23`

New components, loading placeholders, and icons and buttons inside fields.

### Added

- [Avatar](https://vaneui.com/docs/basic-components/avatar) and `AvatarGroup`: a photo, initials or an
  icon, alone or in an overlapping row.
- [Breadcrumb](https://vaneui.com/docs/basic-components/breadcrumb): the path to the current page.
- [SegmentedControl](https://vaneui.com/docs/form-components/segmented-control): one choice out of a
  few, for a filter or a view switch.
- [Skeleton](https://vaneui.com/docs/basic-components/skeleton), and a `skeleton` prop on every
  component: loading placeholders in the same layout.
- `Input`: `startSection` and `endSection` for an icon, a prefix, a unit or a button. `Select` takes
  `startSection`.
- `Textarea`: `autosize` grows with the text, and `resizeNone`, `resizeX` and `resize` change the
  handle.
- `Table`: `striped` and `hoverable`.
- `Badge`: `dot` shows a status dot. `Progress`: `indeterminate` is for work of unknown length.
- `gapXs` to `gapXl` set one gap, whatever the size of the component.
- `aspectSquare` and `aspectVideo` set the shape of an image or a box.
- `srOnly` hides text on the page and keeps it for screen readers.
- `--br-scale` makes the corners of every component sharper or rounder at once.

### Changed

- `Card`, `Modal`, `Img`: the corners are smaller, 12px instead of 20px at the default size.
- `Card`: an image at the top or bottom takes the corners of the card.
- `Select`: the open list looks like a `Menu`.

### Fixed

- `Icon`: a filled icon has corners that fit its size.

### Upgrading

- `Label` wraps its text in a `<span>`. In tests, `getByText` returns that span; use `getByLabelText`
  to find the field.

## 1.7.2

`2026-11-22`

Fixes for stacked dialogs, focus, `Switch`, `Table` and placeholders.

### Changed

- `Alert`: a `Text` inside follows the size of the alert.
- `Button`, `IconButton`: turning `loading` on and off no longer resets what is inside.
- `Modal`: clicks inside a dialog reach click handlers on the page and on its React parents.

### Fixed

- `Modal`: closing one of several open dialogs no longer hides the page from screen readers.
- `Modal`, `Popup`, `Menu`: Escape or a click outside closes only the top one.
- `Tooltip`: empty content shows nothing.
- `Popup`, `Menu`: they follow their trigger when the page layout moves.
- `padding={false}` removes the padding.
- `Switch`: the track of a checked outline or ghost switch is visible.
- `Table`: a color on a row, a section or a filled cell shows.
- Shadows match the theme of the light or dark area they are in.
- `Select`: a width in `style` applies to the whole control.
- `Input`, `Textarea`, `Select`: placeholders are easier to read.
- `NavLink`: it keeps the `aria-current` value you pass.
- `filled={false}` works when a `ThemeProvider` turns `filled` on.

## 1.7.1

`2026-11-20`

Fields, badges and tables start at the size of a `Button`.

### Changed

- `Input`, `Textarea`, `Select` and `Field` are `sm` by default, so they are as tall as a `Button`.
- `Badge` and `Table` are `sm` by default.
- `Icon`: every size is smaller. The default is 20px instead of 32px.
- `Card`, `Modal`: less empty space between the header, the body and the footer.

### Upgrading

- For a larger icon, pass a larger size (`<Icon xl>` is 32px) or give the SVG a `size-*` class.
- Pass `md` to a field, badge or table to keep its old size, or set it once for the app:

```tsx
<ThemeProvider
  themeDefaults={{
    input: { md: true },
    textarea: { md: true },
    select: { md: true },
    field: { main: { md: true } },
    badge: { md: true },
    table: { main: { md: true } },
  }}
>
```

## 1.7.0

`2026-11-20`

### Changed

- Text in `Button`, `Badge`, `Chip`, `NavLink`, `Alert`, `Tooltip` and menus is centered by the height
  of its capital letters, so it looks centered in any font.

### Upgrading

- These components now wrap their text in a `<span>`. In tests, find a button with
  `getByRole('button', { name: 'Save' })` instead of `getByText('Save')`.

## 1.6.3

`2026-11-20`

### Changed

- `Alert` looks like a message, not a card: smaller corners, icon and text, and all of them follow the
  size prop.
- `Alert`: a `Button` after the message sits at the end of the row.

## 1.6.2

`2026-11-19`

### Fixed

- `Table`: a filled table keeps the lines between its rows.
- Text on filled danger, accent and tertiary components is easier to read.

## 1.6.1

`2026-11-19`

### Fixed

- `import '@vaneui/ui/css'` works in TypeScript 6 and later.

## 1.6.0

`2026-11-16`

Fixes for dialogs, forms, cards and tables, and help for using your own controls and overlays.

### Added

- [Field](https://vaneui.com/docs/form-components/field): `useFieldControlProps` connects your own
  input, such as a date picker, to the label and error.
- [Modal](https://vaneui.com/docs/overlay-components/modal): `data-vane-overlay` and
  `useOverlayRegistration` keep an element, such as a toast, usable while a dialog is open.
- `Modal`: `inertBackground={false}` keeps the page behind it usable.
- Import paths for nine more components, such as `@vaneui/ui/alert` and `@vaneui/ui/select`.

### Fixed

- `Modal`, `Popup`, `Menu`: the content stays in place until the closing animation ends.
- `Modal`: selecting text and letting go outside the dialog no longer closes it.
- `Input`: it keeps the focus and the text when `invalid` changes.
- `Menu`: a long menu scrolls instead of running off the screen.
- `Checkbox`, `Switch`, `Radio`: `readOnly` no longer calls `onChange`.
- `Chip`, `Badge`, `Code`: a disabled link can't be followed.
- `Card`: no double padding when its header, body or footer comes from your own component or a
  Server Component.
- `Table`: a color or `filled` on the table reaches its rows and cells.
- A `className` such as `py-8` applies on every screen size.
- `Menu`, `PopupTrigger`: the popup has a name for screen readers.

### Upgrading

- `Input` has a wrapper `<span>` around the `<input>`. A selector such as `.form > input` no longer
  matches.
- `Td` and `Th` no longer have `data-appearance` and `data-variant`, in case your CSS or tests look
  for them.
- `Checkbox`: `ref` points to the `<input>`, not to the wrapper.

## 1.5.0

`2026-10-31`

More control over form states.

### Added

- `RadioGroup`: `disabled`, `readOnly`, `required` and `invalid`.
- `Field`: `invalid` marks the field without an error message.
- `Select`: `placeholder`.
- `ModalCloseButton`: it takes `Button` props and a text label, such as "Cancel".

### Fixed

- `Tooltip`: it works around the trigger of a `Menu` or `PopupTrigger`.
- `MenuItem`: it keeps the `role` you pass, for checkbox and radio items.
- `Chip`: a clickable chip works with the keyboard.
- `sticky` works without a `top-*` class. `--sticky-top` sets the distance from the top.
- `Popup`: a `style` prop no longer breaks its position, and the arrow no longer touches the trigger.
- `Field`: a disabled field has a dimmed label.

## 1.4.6

`2026-10-29`

### Added

- `mobileShow`, `tabletShow` and `desktopShow` show an element only on screens narrower than 768,
  1024 or 1280px.
- `mobileWFull`, `tabletWFull` and `desktopWFull` make a component full width below those same
  widths.

## 1.4.5

`2026-10-29`

A progress bar, lines and indicators, and light areas inside a dark page.

### Added

- [Progress](https://vaneui.com/docs/basic-components/progress): a progress bar.
- `divided` on `Grid2` to `Grid6` draws lines between the cells.
- `strongBorder` gives a layout box a border in a stronger shade of its color.
- `NavLink`: `indicatorStart` and `indicatorBottom` mark the active link with a line.
- `shadowXs` to `shadowXl` set the size of the shadow.
- `pointerEvents*` and `whitespace*` work on layout components, as in Tailwind.
- `Img`: `noShrink` keeps an image at its size in a tight `Row`.
- `NavLink`, `MenuItem`: `aria-selected` highlights the item.

### Fixed

- `data-theme="light"` works inside a dark page.

### Upgrading

- To change a color in both themes, set it with `light-dark()`. See the
  [dark mode guide](https://vaneui.com/docs/customization/dark-mode).

## 1.4.4

`2026-10-10`

A smaller, darker `Tooltip`.

### Added

- `Tooltip` takes `Popup` props directly, such as `<Tooltip lg placeBottom arrow>`.

### Changed

- `Tooltip` is near-black instead of gray, and near-white in the dark theme. `<Tooltip secondary>` is
  still gray.
- `Tooltip`: the text and padding follow the size prop, and long text wraps.

### Fixed

- `Popup`, `Tooltip`: they stay on the screen when the trigger is at its edge.

## 1.4.3

`2026-09-30`

Fixes from building dashboards, forms, landing pages and a store with the library.

### Changed

- `Input` and `Select` are as tall as a `Button` at every size.
- `List`: the bullets and numbers sit inside the list.
- `Table` and `Alert` use the library font.

### Fixed

- Words no longer break in the middle in rows and tables.
- `RadioGroup`: no radio looks selected until one is.
- `Input`, `Select`, `Textarea`: an invalid field stands out.
- `NavLink`: the active link stands out.
- Text, links and ghost buttons are readable on filled surfaces.
- The dark theme colors the whole page.
- `Modal`: it returns the focus to the button that opened it, and keeps a margin on a phone.
- `Menu`: Escape closes only the menu.
- `Popup`, `Tooltip`: they keep their own width next to a small trigger.
- `Checkbox`, `Select`: `readOnly` works.
- `Field`: `disabled`, `required` and `readOnly` reach the control inside.
- `Link`: it follows its size prop, and looks disabled when it is.
- `Textarea`: `rows` works below three lines.

## 1.4.2

`2026-08-22`

### Fixed

- `Field`: the label, help and error text follow the size of the field.
- `Field`: a checkbox or switch lines up with its label.
- `Field`: the help and error text are readable on filled surfaces.

## 1.4.1

`2026-08-22`

### Added

- `Field` can render its own control: `<Field type="email" label="Email" />` or `<Field select>`.

### Fixed

- `<Card borderT borderL>` and other side props together no longer warn in development.

### Upgrading

- `Field`: TypeScript now accepts only real control types in `type`.

## 1.4.0

`2026-08-20`

### Changed

- `Popup`, `Modal`, `Overlay`: one that is open on the first render appears once the page has
  hydrated. This fixes hydration errors in server-rendered apps.

## 1.3.1

`2026-08-20`

### Fixed

- `Select`: the open list of a `sharp` field is sharp too.

## 1.3.0

`2026-08-20`

### Added

- `Label`: `disabled`. A label around a disabled control is dimmed too.

### Changed

- `Select`: the open list takes the colors of the field.

### Fixed

- `Select`: the list opens below the field when there is room.
- `Field`: the help and error text are readable on a filled field.

## 1.2.1

`2026-08-20`

### Fixed

- `Img`: the border takes the color you set, such as `<Img border danger>`.

## 1.2.0

`2026-08-19`

### Changed

- `Button` and `IconButton` show the `Spinner` component while loading.

### Upgrading

- Style the loading ring through `theme.spinner`. `theme.button.spinner.spinnerElement` and the class
  `vane-button-spinner-ring` are gone.

## 1.1.3

`2026-08-19`

### Fixed

- `Spinner`: color props such as `danger` work.
- `Spinner`: the ring is thicker at small sizes, and the same as in a loading `Button`.

## 1.1.2

`2026-08-18`

### Added

- `Select`: the open list is styled like a `Menu` in browsers that allow it.

### Fixed

- `Switch`: the knob follows the `sharp` and `rounded` shapes.

## 1.1.1

`2026-08-18`

### Changed

- `Select`: the arrow turns red when the field is invalid.

### Fixed

- `Input`: the error icon shows an exclamation mark.
- `Select`: the open list uses the theme colors.

## 1.1.0

`2026-08-18`

Form fields with labels and errors, and three new components.

### Added

- [Field](https://vaneui.com/docs/form-components/field): connects a control to its label, help text
  and error message.
- [Tooltip](https://vaneui.com/docs/overlay-components/tooltip): a hint on hover and keyboard focus.
- [Spinner](https://vaneui.com/docs/basic-components/spinner): a loading indicator.
- [Alert](https://vaneui.com/docs/basic-components/alert): a message that screen readers announce.

### Changed

- `Card`, `Stack`, `Container`, `Modal` and `Popup` have less padding on tablets and phones.
  `responsiveSizing={false}` turns that off.

### Fixed

- `Container`: with `padding`, the sides have twice the padding of the top and bottom.

## 1.0.2

`2026-08-17`

### Added

- The changelog comes with the npm package.

## 1.0.1

`2026-08-17`

### Fixed

- `import { Table } from "@vaneui/ui/table"` works.

## 1.0.0

`2026-08-16`

The first stable release: 55 components for layout, text, forms and overlays, styled with boolean
props and themed with `ThemeProvider`.

### Added

- [Table](https://vaneui.com/docs/layout-components/table) and its parts.
- Dark mode with `data-theme="dark"`.
- Right-to-left support, with `textStart` and `textEnd`.
- [Menu](https://vaneui.com/docs/overlay-components/menu): submenus and full keyboard support.
- `Icon`: padding, shape and border.
- `List`: more marker styles, and custom icons.
- Margin props on layout and text components.
- `borderStart` and `borderEnd` draw a border on one side, following the reading direction.
- `alignSelf*` and `justifySelf*` place one item in a row or grid, and `inherit*` props take the
  size or the colors from the parent.
- `Row`, `Col` and `Stack` can be links with `href`.

### Changed

- Prop names match the Tailwind class they stand for, such as `fontLight` and `listInside`.
- `Label`: the text sits above the control. Use `row` to put them side by side.
- `Badge`: the text is no longer uppercase. Add `uppercase` to bring it back.
- `List`: the markers sit outside the text by default. `listInside` puts them inside.
- `Modal`: it always has a close button.

### Removed

- The `brand` and `link` colors. `primary` has the color `brand` had.
- `reverse`. Use `rowReverse` or `columnReverse`.

### Fixed

- `Menu`, `Popup`: they open above a `Modal`, and Escape closes only the top one.
- `Popup`: wide or tall content scrolls instead of running off the screen.
- `Input`: errors are announced by screen readers and have an icon.
- `Modal`: it keeps the focus inside, and is named by its title.
- `NavLink`, `MenuItem`, `Link`, `Card`, `Chip`: focus rings for keyboard use.
