# VaneUI Component Usage Guide

This guide is for consuming projects that use `@vaneui/ui`. It covers correct component usage, composition patterns, and common mistakes.

## Setup

### Required CSS — pick exactly ONE of the two options

`@vaneui/ui/css` is fully self-contained (it embeds everything `@vaneui/ui/vars` contains). Importing both ships ~40 KB of duplicate rules at two different cascade strengths — never do it.

**Option A — no Tailwind setup (prebuilt styles):**

```tsx
import '@vaneui/ui/css';   // self-contained: tokens + rules + utilities
import { ThemeProvider, Button, Card, Row, Stack, Text, Title } from '@vaneui/ui';
```

The prebuilt stylesheet holds the utilities VaneUI's own components use and no others; it does not contain Tailwind's full utility set. A Tailwind class passed through `className` or `extraClasses` has no effect unless a component uses the same class, and most (`w-80`, `p-6`, `size-8`, `ms-auto`, `z-40`) are not. A bare `transition` class in it runs on the components' `--transition-duration` and `--transition-timing`. For arbitrary utilities, use Option B or the `style` prop.

**Option B — your own Tailwind v4 build.** Add all four lines to your main CSS file:

```css
/* your app.css */
@import "tailwindcss";
@import "@vaneui/ui/tokens";  /* design tokens and the mobile / tablet / desktop breakpoints */
@import "@vaneui/ui/vars";    /* CSS variables + component rules (no utilities) */
@source "../node_modules/@vaneui/ui";
```

`@source` lets your Tailwind build emit the utilities VaneUI's components use by scanning the library. Its path is relative to the CSS file that contains it.

The tokens import is required. It registers VaneUI's breakpoints with your Tailwind build, and without it Tailwind emits no CSS for any `max-mobile:`, `max-tablet:` or `max-desktop:` class: `mobileStack`, the `*Hide`, `*Show` and `*WFull` props and responsive padding and font sizes then do nothing, with no build error.

### ThemeProvider

Wrap your app in `ThemeProvider` to customize the theme. Without it, each component falls back to its built-in default theme.

```tsx
<ThemeProvider>
  <App />
</ThemeProvider>
```

Customize defaults globally. Components with sub-themes (Button, Card, Modal, Menu, NavLink, Checkbox, Field, Switch, Radio, Table, Progress, Breadcrumb, SegmentedControl, Accordion) need the nested form — Button's main element lives at `button.main`:

```tsx
<ThemeProvider themeDefaults={{ button: { main: { filled: true, lg: true } } }}>
  {/* All buttons are now filled + large by default */}
  <Button>Save</Button>
</ThemeProvider>
```

Components without sub-themes (Badge, Chip, Text, Row, ...) use the flat form: `themeDefaults={{ badge: { success: true } }}`. A path that matches no theme node does nothing (a dev-mode console warning calls it out). `IconButton` has its own node (`iconButton`), so `button.main` defaults do not reach it; set both when they should match.

A parent that hands its size down (Label, Field, RadioGroup, AvatarGroup, SegmentedControl, Accordion) and a provider default for the component inside it settle the size in this order, strongest first: the component's own size prop, a size chosen on the parent (its prop, or a provider default for the parent), the provider default for the component, the parent's built-in size (Label and Field are `sm`), the component's built-in size. So `themeDefaults={{ checkbox: { input: { lg: true } } }}` makes a Checkbox in a plain `<Label>` large, and `<Field xs>` still makes its control small.

Add extra CSS classes per prop:

```tsx
<ThemeProvider extraClasses={{ button: { main: { primary: "custom-primary-class" } } }}>
  <Button>Styled</Button>
</ThemeProvider>
```

Nested providers inherit from parent (`mergeStrategy="merge"`, default) or reset (`mergeStrategy="replace"`):

```tsx
<ThemeProvider themeDefaults={{ button: { main: { filled: true } } }}>
  <Button>Filled (inherited)</Button>
  <ThemeProvider themeDefaults={{ button: { main: { danger: true } } }} mergeStrategy="replace">
    <Button>Danger outline (reset, not filled)</Button>
  </ThemeProvider>
</ThemeProvider>
```

## Dark Mode

`data-theme` is the official dark-mode extension point: `"system"`, `"dark"` or `"light"`. The shipped CSS declares each scheme color as a `light-dark(light, dark)` pair on every `data-theme` element, and `data-theme` sets `color-scheme`, which picks the side; no component code changes. Pages without `data-theme` keep the `@theme` values.

**Follow the system — `<html data-theme="system">`:**

```html
<html data-theme="system">
```

The page is dark while the operating system prefers dark (`prefers-color-scheme: dark`) and light otherwise, and it switches when the system does, with no script and no flash on load. It sets `color-scheme: light dark`, and the shadows, the seed colours, the raised surfaces, more contrast and print follow the same scheme as the colors. On a wrapper it makes that subtree follow the system, also inside a dark or light page; a `data-theme="dark"` or `"light"` island inside it keeps its own scheme, and a Modal, Popup or Overlay opened from it opens in the system scheme. A bundler that compiles `light-dark()` for older browsers keys it to the same media query. Use `"dark"` and `"light"` below for a toggle that overrides the system.

**Dark — `<html data-theme="dark">`:**

```html
<html data-theme="dark">
```

This themes the whole page, including portaled content and native controls (`color-scheme: dark` gives dark scrollbars and form fields). To avoid a light-mode flash with SSR, the attribute must already be present in the server-rendered markup, or be set by an inline script in `<head>` that runs before first paint:

```html
<script>
  if (localStorage.theme === 'dark') document.documentElement.dataset.theme = 'dark';
</script>
```

**Subtree mode — for in-flow content:**

```tsx
<div data-theme="dark">
  <Card>...</Card>  {/* primary Card paints the dark raised surface, one step above the page */}
</div>
```

Tokens are CSS custom properties, so the dark values inherit down the wrapper's subtree. Give the subtree a surface: a `Card`, or a `Section` with an explicit appearance (`<Section primary>`). A bare `Section` and the wrapper div paint nothing.

**Raised surfaces:** in the dark scheme a primary `Card`, `Modal`, `Popup` (a Menu dropdown too), the open `Select` list and an outline `Button` or `IconButton` paint `--color-bg-raised` (neutral-900), one step lighter than the page color a `Section primary` paints (`--color-bg-primary`, neutral-950). The primary hover and pressed colors sit above it, so they show on a Card and in a menu. The light scheme leaves `--color-bg-raised` unset, so there these surfaces take `--color-bg-primary` like the page, and an override of it (scoped too) still reaches them. Fields keep `--color-bg-form`, the page color in both schemes: an outline `primary` `Input`, `Textarea` and `Select`, the box of a `Checkbox` or `Radio` and the track of an outline or ghost `Switch` paint it, on the page and on a Card, so a value of yours reaches them all. `--color-bg-primary` no longer reaches those fields (it did for the text fields before): set `--color-bg-form` too when they should follow the page. A read-only, disabled or filled field, a status appearance's tint and a filled `Switch` keep their own colors, and the open `Select` list stays a raised surface. To change the dark step, set `--color-bg-raised` for both ways a region turns dark, `data-theme="dark"` and `data-theme="system"` under a dark system preference, after the VaneUI stylesheet:

```css
@media screen {
  :root[data-theme="dark"], [data-theme="dark"]:not(:root) { --color-bg-raised: oklch(24% 0 0); }
}
@media screen and (prefers-color-scheme: dark) {
  :root[data-theme="system"], [data-theme="system"]:not(:root) { --color-bg-raised: oklch(24% 0 0); }
}
```

A rule under `[data-theme="dark"]` alone does not reach a `"system"` page that is dark. `screen` keeps print light, where the library unsets the step again.

**Portals:** `Modal`, `Popup`, and `Overlay` render into a portal at the end of `<body>`. When they open, they take from the place they were opened from (a Popup's anchor, the spot a Modal or Overlay is rendered in) what differs from `<body>`: the direction, `lang`, `data-theme`, the seed colours, `--br-scale`, `--squircle-scale` and the font stacks (`--font-sans`, `--font-heading`, `--font-mono`), as attributes and inline custom properties on the overlay's root; the overlay's own props win. Other tokens re-declared on a wrapper (a `--color-*` under a class of your own) stay behind: declare them on a `data-theme` selector, on `:root`, or render the overlay in place (`portal={false}`).

**Forcing light:** `data-theme="light"` makes a subtree light again inside a dark page or wrapper: it sets `color-scheme: light`, so the pairs resolve to their light side. On `<html>` it changes nothing, so light-page customizations stay. A color you customize for dark should be a pair too, so light subtrees inside it get your light value (see below).

**Print and forced colors:** in print, `data-theme="dark"` and `"system"` resolve to the light scheme, and checked toggles, Progress, the selected segment, the Badge dot, Divider and filled components print their backgrounds. In forced colors (a Windows contrast theme) the library draws edges, focus and selected, current or pressed items again in system colors.

**More contrast:** when the system asks for more contrast (`prefers-contrast: more`), secondary and tertiary text are a step stronger in both schemes, each still a level apart from the one above it (secondary is neutral-300 in the dark scheme), and the edges of surfaces, fields and toggles and the off track of a filled `Switch` reach 3:1 against the page. A `Progress` track turns gray with a 1px edge, so the track stands out from its surface and the value from the track; in a `NavLink` or `MenuItem` that paints its fill or tint the edge is the item's text color. A surface with a status appearance (`<Card danger>`, an outline `Alert`, an `Accordion`) draws its border and dividers in the color of its focus ring, seeded or not; a status `Divider` or `Table` line straight on a filled surface takes the fill's text color.

**Custom themes:** consumers can re-declare any `--color-*` token under their own selectors:

```css
[data-theme="ocean"] {
  --color-bg-info: oklch(95% 0.02 220);
  --color-text-info: oklch(45% 0.12 220);
}
```

To change a color in both schemes, re-declare it as a pair on the `data-theme` elements, and set the light value on `:root` for pages without `data-theme`. Put both rules after the VaneUI stylesheet: `[data-theme]:not(:root)` carries the same weight as the built-in light-subtree rule, so the pair also wins in a light region inside a dark page (a bare `[data-theme]` loses there).

```css
:root {
  --color-bg-info: oklch(95% 0.02 220);
}

:root[data-theme],
[data-theme]:not(:root) {
  --color-bg-info: light-dark(oklch(95% 0.02 220), oklch(30% 0.05 220));
}
```

Keep `light-dark()` pairs off a `:root`-only rule: bundlers that compile it for older browsers (Next.js does by default) resolve it where it is declared, so nested `data-theme` subtrees would not switch. Uncompiled, `light-dark()` needs Chrome 123, Firefox 120 or Safari 17.5.

**Seed colours:** one colour derives the whole palette of an appearance in both schemes. Set `--seed-accent`, `--seed-success`, `--seed-danger`, `--seed-warning` or `--seed-info` on `:root`, on a wrapper or on a component; no `data-theme` pair is needed:

```css
:root { --seed-accent: #7c3aed; }
.billing { --seed-success: teal; }
```

The filled background is the seed itself. The text (at most 0.5 OKLCH lightness and luminance 0.101 in light, at least 0.78 and luminance 0.45 in dark), the tints with their hover and pressed steps, the border and the focus ring keep the seed's hue, and the dark tints sit above a Card's raised surface. Whatever the seed, the text keeps 4.5:1 at rest, under the pointer and pressed, on the page and on a Card in both schemes, and the pressed step goes on from the hover step in the same direction: a filled seed under dark text that is close to its limit (luminance 0.179 to 0.275 in the light scheme and to 0.36 in the dark, such as `#ef4444` and `#3b82f6`) and a near-black seed (below 0.03, such as `#0f172a`) lighten on hover and press instead of darkening. Filled text is white or black by `contrast-color()` (Chrome 147, Firefox 146, Safari 26), or a luminance check that picks the same where it is missing, and the filled hover and pressed shades keep it at 4.5:1. The invalid cue of a field follows `--seed-danger`, the NavLink indicator `--seed-accent`. A seed wins over the appearance's `--color-*` tokens; without a seed, or without relative colour syntax, the tokens apply. `primary`, `secondary` and `tertiary` are the neutral grays and take no seed: change their `--color-*` tokens instead.

## Design Tokens

### Role tokens

For your own elements, read the colors the components paint by what they are, not by appearance. No component reads them, so setting one restyles nothing of VaneUI's: change the `--color-*` token it names instead. Each resolves in the scheme around it (a dark subtree, a `"system"` region) and under more contrast.

| Token | What it is |
|-------|-----------|
| `--color-surface` | the page, a primary `Section` |
| `--color-surface-raised`, `--color-surface-overlay` | a primary `Card`; a `Popup`, Menu dropdown or `Modal` (one step lighter than the page in the dark scheme) |
| `--color-ink`, `--color-ink-secondary`, `--color-ink-tertiary` | primary, secondary and tertiary text |
| `--color-ink-placeholder` | the placeholder of an outline or read-only `primary` field (the default `Input`), and of a ghost one off a fill; other appearances, a filled field and a ghost field on a fill mix their own text color a step toward their surface instead |
| `--color-line`, `--color-line-strong` | a `Divider`; the 3:1 edge of an unchecked `Checkbox`, `Radio` or `Switch` |
| `--color-selected`, `--color-on-selected` | a checked accent `Checkbox` and its mark; both follow `--seed-accent` |
| `--color-chart-1` to `--color-chart-8` | a copy of the series colors of `@vaneui/charts`, light and dark, for your own elements; the first follows `--seed-accent`. A chart reads its own tokens, so setting one recolors no chart |

The three that follow `--seed-accent` follow a seed set on `:root` or on a `data-theme` element. A seed on a plain wrapper or on a component recolors the components inside it, not these tokens.

In a Tailwind v4 build they are utilities too: `bg-surface-raised`, `text-ink-secondary`, `border-line`, `bg-chart-3`.

```tsx
<aside className="bg-surface-raised text-ink-secondary border border-line">...</aside>
```

**Elevation:** `--shadow-raised`, `--shadow-overlay` and `--shadow-dialog` are the shadows of a `<Card shadow>` (at `md`; it grows with the Card's size), of a `Popup`, Menu dropdown, Tooltip or the open `Select` list (at every size) and of a `Modal` (at every size), with the scheme's alphas (`shadow-raised` and the others in a Tailwind build). Each sits higher than the one before it, deeper in offset and blur.

**Motion:** `--transition-duration-fast` (100ms) and `--transition-duration-slow` (300ms, a panel or a sheet); `--transition-timing-enter` is the components' ease-out, for something coming in, and `--transition-timing-exit` an ease-in for something leaving. The components themselves read `--transition-duration` (200ms) and `--transition-timing` (the ease-out). Those two are declared as before the motion tokens existed, so a value of your own times the components where it did before: on `:root` outside any layer, after the VaneUI stylesheet, it does with either stylesheet; in a cascade layer or in a Tailwind `@theme` it does not under `@vaneui/ui/vars`, which declares them outside any layer.

**Your own value wins, at the root.** An app that declares one of the role, chart, elevation or motion names above (not `--transition-duration` or `--transition-timing`) keeps its value at the root: the library declares them in the `theme` cascade layer with no specificity (`:where()`), so your declaration on `:root` wins when it is outside any layer, in the `theme` layer, in a layer after it, or in a Tailwind `@theme` (in either order of the imports). A declaration in a layer that comes before `theme` loses: with the prebuilt stylesheet, a layer you name before `@vaneui/ui/css` loads (`@layer app, theme;`). The library also declares the colors and shadows on every `data-theme` element, so inside a `data-theme` subtree its value applies, in the subtree's scheme, and your `:root` value does not reach there; to reach every subtree, declare it on `:root[data-theme], [data-theme]:not(:root)` too. The motion names are declared on the root only, so your root value of them reaches every subtree.

**`@vaneui/ui/tokens.json`:** the same tokens in the Design Tokens (DTCG) format, for design tools and token pipelines: `light.color.*` and `dark.color.*` (the same keys in both), `moreContrast.light.color.*` and `moreContrast.dark.color.*` (the colors `prefers-contrast: more` changes), `light.shadow.*` and `dark.shadow.*` (with the shadow `color`, `alpha` and `alpha-soft` they are made of; `--shadow-color` holds the color's RGB channels, `0 0 0`, which a shadow reads as `rgb(var(--shadow-color) / var(--shadow-alpha))`), `transition.*` and `breakpoint.*` (each with its CSS name), the neutral ramp as `palette.neutral.*` (every gray of the schemes is an alias of a step, such as `{palette.neutral.950}`: resolve aliases before you read a `$value` as a color), and what the components paint: `typography.*` (the families, sans, serif, heading and mono, the weights, the letter spacing as a share of the font size (`--ls-base` and `--ls-display` hold it in `em`), the font size steps and the type scale of `Text`, `Title`, `SectionTitle` and `PageTitle` per size and screen width), `spacing.*`, `radius.surface.*` and `radius.control.*`, `controlHeight.*`, `containerWidth.*`, `surfacePadding.*` (a `Card`'s padding per size and screen width), `zIndex.*`, `opacity.disabled` (`--disabled-opacity`, `0.5`), `borderWidth.default`, `focusRing.*` and `overlay.*` (the scrim in each scheme, `overlay.background.light` and `.dark`, its blur and the `Modal` widths). The role tokens are aliases (`{dark.color.bg-raised}`) of the colors they name. The hover and pressed tints (`bg-hover-*`, `bg-active-*`) are the fallback for a browser without relative colors: elsewhere a component moves its own background one lightness step, so build your own hover states the same way. Every other public custom property of the stylesheet is in the file too, with its CSS name in `$extensions["com.vaneui"].css`.

## Renamed Props

Write the new name. The old one still works, on the component and in a `ThemeProvider`, and is marked
`@deprecated`; when both are given the new name wins.

| Old name | New name | Where |
|----------|----------|-------|
| `tag` | `as` | every component that renders an element of your choice |
| `startSection`, `endSection` | `prefix`, `suffix` | `Input` and `Field`; `Select` takes `prefix` only |
| `popup` | `content` | `PopupTrigger` |
| `desktopHide`, `desktopShow`, `desktopStack`, `desktopWFull` | `laptopHide`, `laptopShow`, `laptopStack`, `laptopWFull` | everywhere; they act below 1280px |
| `flexNoWrap` | `flexNowrap` | everywhere |
| `radiogroup`, `type="radiogroup"` | `radioGroup`, `type="radioGroup"` | `Field` |

## Component Selection Guide

| Need | Component | Notes |
|------|-----------|-------|
| Clickable action | `Button` | Renders `<button>`, or `<a>` with `href` |
| Icon-only button | `IconButton` | Square button, renders `<button>` or `<a>` with `href`. Give an icon-only `IconButton` (and `ModalCloseButton`) an `aria-label` for an accessible name |
| Page trail | `Breadcrumb` + `BreadcrumbItem` | `nav` labelled "Breadcrumb" around an `<ol>`. An item with `href` is a link; the last item is the current page unless one sets `current`. `separator` replaces the chevron |
| Expandable sections (FAQ, settings groups) | `Accordion` + `AccordionItem` | Native `<details>` rows in a bordered group; one open at a time (shared `name`), `multiple` for several. Item `title` is the summary, `defaultOpen`, or controlled `open` + `onOpenChange`, `disabled`. A summary holds no controls: put buttons in the content |
| One choice out of a few (filter, view switch) | `SegmentedControl` + `SegmentedControlItem` | A row of radio buttons on a neutral track; the selected segment is raised. Takes `value`/`defaultValue`/`onChange` like `RadioGroup`. Give it an `aria-label` |
| Navigation link | `NavLink` | For sidebars/nav menus. Has `active` prop with `aria-current="page"`. Renders `<a>` with `href`, `<button>` without |
| Content container with border | `Card` | Renders `<div>`, or `<a>` with `href`. Sub-components: `CardHeader`, `CardBody`, `CardFooter` |
| Horizontal layout | `Row` | Flexbox row, `itemsCenter` by default |
| Vertical layout | `Stack` | Flexbox column with padding |
| Vertical layout (no padding) | `Col` | Flexbox column, no padding |
| Page-width wrapper | `Container` | Centered, max-width, no padding |
| Semantic page section | `Section` | Flex column with padding, responsive |
| Equal-column grid | `Grid2`-`Grid6` | CSS Grid with N columns, fewer below 1024px and 768px. `noCollapse` keeps N at every width, `autoFit` fits the columns to the grid's own width (at least `--grid-min`, 12rem, at most N). `tabletCols1` to `tabletCols4` and `mobileCols1` to `mobileCols3` set the count below 1024px and 768px. `divided` draws 1px lines between cells instead of the gap |
| Page heading | `PageTitle` | Renders `<h1>`, responsive |
| Section heading | `SectionTitle` | Renders `<h2>`, responsive |
| Subsection heading | `Title` | Renders `<h3>`, responsive |
| Body text | `Text` | Renders `<p>` |
| Hyperlink | `Link` | Renders `<a>`, underline by default, blue link color by default |
| Status indicator | `Badge` | Pill-shaped, medium weight, ink on gray by default (normal case; add `uppercase` for status-chip look). `dot` adds a status dot; with no text and an `aria-label` the badge is the dot |
| Person or team picture | `Avatar` | Image (`src`), else its children, else initials of `name`, else a person icon. `name` is the text alternative, and `alt=""` makes the avatar decorative (hidden from assistive tech). Circle by default, `rounded` for a square |
| Loading placeholder | `skeleton` prop, or `Skeleton` | `skeleton` on a component (or a container) draws it and everything inside as a placeholder in the same layout. `Skeleton` is a plain box for an area with no component, such as a chart |
| Overlapping avatars | `AvatarGroup` | Takes the size for its avatars; `max` and `total` add a "+N" avatar, read as "N more". Give it an `aria-label` |
| Tag / filter token | `Chip` | Rounded, sans-serif, secondary by default |
| Inline code | `Code` | Monospace, rounded, with padding. Wraps with the sentence around it; `whitespaceNowrap` keeps it on one line |
| Keyboard shortcut | `Kbd` | A flat gray key in the UI font; `border` adds an edge, `fontMono` the monospace font |
| Text highlight | `Mark` | Background highlight, defaults to warning (yellow) |
| Quoted content | `Blockquote` | Left border accent, inherits parent appearance |
| Text input | `Input` | Renders `<input>`, all HTML input attrs. `prefix` / `suffix` put an icon, some text, a unit or a button inside the field |
| Toggle | `Checkbox` | Custom styled, use inside `Label` |
| Form field (label + help + error) | `Field` | Owns the id, points the label at the control, links help/error with `aria-describedby`. Can render its own control via `type` or one of `textInput`/`textarea`/`select`/`checkbox`/`switch`/`radioGroup`, or wrap one passed as a child. An `error` also marks the control invalid |
| Inline status message | `Alert` | Live region: `role="alert"`, or `role="status"` with `polite` |
| Busy indicator | `Spinner` | `role="status"`; give it an `aria-label` |
| Progress | `Progress` | `role="progressbar"` with `value` (and `max`, 100 by default), or `indeterminate` for work of unknown length; give it an `aria-label`. `scrollProgress` makes it a decorative page-scroll indicator instead. The fill takes the appearance color (its text color in the dark scheme, and the fill's text color on a filled surface); restyle it with `themeDefaults={{ progress: { fill: {...} } }}` |
| Hover/focus hint | `Tooltip` + trigger | Ink label that describes its trigger (no `aria-haspopup`/`aria-expanded`). Shows on hover after `openDelay` and at once on keyboard focus; a tap does not show it. Takes size, appearance and `place*` props directly: `<Tooltip lg placeBottom>` |
| Input label | `Label` | Flex **column** (label above field) with gap, sm size, `inheritAppearance`. Use `row` for inline controls (e.g. Checkbox) |
| Bullet/number list | `List` + `ListItem` | `<ul>` default, `<ol>` with `listDecimal` |
| Horizontal rule | `Divider` | Thin line separator |
| Image | `Img` | Rounded by default. `aspectSquare` / `aspectVideo` fix the shape |
| Fullscreen backdrop | `Overlay` | Portal-rendered, click-to-close, optional blur |
| Dialog | `Modal` | Accessible dialog with focus trap, scroll lock. Sub-components: `ModalHeader`, `ModalBody`, `ModalFooter`, `ModalCloseButton` |
| Floating element | `Popup` + `PopupTrigger` | CSS Anchor Positioning; 12 `place*` placement props (see Popup placement below) |
| Dropdown menu | `Menu` + `MenuItem` + `MenuLabel` | Button-triggered dropdown with keyboard navigation. Use `Divider` between groups |

## Common Patterns

### Page layout

```tsx
<Container>
  <Section>
    <PageTitle>Dashboard</PageTitle>
    <Text>Welcome back.</Text>
  </Section>
  <Section>
    <SectionTitle>Overview</SectionTitle>
    <Row mobileStack>
      <Card>
        <Title>Revenue</Title>
        <Text>$12,000</Text>
      </Card>
      <Card>
        <Title>Users</Title>
        <Text>1,234</Text>
      </Card>
    </Row>
  </Section>
</Container>
```

### Form

```tsx
<Card>
  {/* Col, not Stack: the Card already pads, so a padded Stack would double the inset */}
  <Col>
    <Title>Sign Up</Title>
    {/* Label stacks label-above-field by default (flex column) */}
    <Label>
      Email
      <Input type="email" placeholder="you@example.com" />
    </Label>
    <Label>
      Password
      <Input type="password" placeholder="********" />
    </Label>
    {/* inline control + text: use `row` (optionally `itemsCenter`) */}
    <Label row>
      <Checkbox />
      I agree to the terms
    </Label>
    <Button filled>Create Account</Button>
  </Col>
</Card>
```

`Button` and `IconButton` set no `type`, so inside a `<form>` the browser treats each one as a
submit button: a click, or Enter in a field, submits the form. Pass `type="button"` on every
button that does not submit (Cancel, Add row, a toggle) and `type="submit"` on the one that does.
A `<fieldset disabled>` around controls gives them the look of their `disabled` prop: dimmed once, in the color they have while on, with a not-allowed cursor over the control and over the `Label` or `Field` label around it. That includes a `Chip`, `Badge` or `Code` rendered as a `<button>` (`as="button"`). A click does nothing and nothing tints under the pointer; a disabled link (`href` with `disabled`) renders without its `href`. A click event dispatched from script (`dispatchEvent`, or `fireEvent.click` in a test) does nothing either, by the prop or by the fieldset: the component runs no `onClick` (an `Input`, `Textarea` or `Select` too, so a `PopupTrigger` or `Menu` around one stays closed), and a `Checkbox`, `Radio`, `Switch` or segment does not change and runs no `onChange`. A control in the fieldset's first `<legend>` stays on. This covers VaneUI's own controls: a plain `<input>`, `<button>` or `<select>` of yours is left to the browser and React.

A disabled or loading `Button`, `IconButton`, `NavLink` or `MenuItem`, and a disabled `Chip`, `Badge`, `Code`, `Kbd`, `Mark` or `ModalCloseButton`, still takes pointer events: it shows `not-allowed`, and a `Tooltip` around it opens on hover, so it can say why the action is off. A `cursor*` prop of its own (`cursorWait` on a loading Button) wins over `not-allowed`. Nothing tints under the pointer or when pressed, and its `onClick` does not run, also when `as` renders an element that cannot be disabled natively (a `<span>`, a `<div>`, a component of yours). A `Tooltip` around a disabled `Checkbox`, `Radio` or `Switch` opens on hover too, by its prop or under a `<fieldset disabled>`: the input keeps the pointer and shows `not-allowed`. A disabled `Link` takes no hover step and, without `href`, runs no `onClick`; a disabled `AccordionItem` runs no `onClick` from a click on its row. A loading Button let the pointer through to the page before (`pointer-events: none`). Its `onClick` does not run, but `onPointerDown` and `onPointerEnter` handlers on a disabled `<button>` do (checked in Chrome 148 and Chromium 158; other engines were not checked and may run them too), so do not hang an action on them.

```tsx
<Tooltip content="Add a payment method first">
  <Button filled disabled>Upgrade</Button>
</Tooltip>
<Button filled loading cursorWait>Saving</Button>
```

```tsx
<form onSubmit={save}>
  <Field label="Name"><Input name="name" /></Field>
  <Row>
    <Button type="button" secondary onClick={cancel}>Cancel</Button>
    <Button type="submit" filled>Save</Button>
  </Row>
</form>
```

Prefer `Field` when a control needs help text or an error message: it generates the
id, points the label at the control and links both messages with `aria-describedby`,
which `Label` alone does not do.

```tsx
<Field label="Email" description="We never share it." error={errors.email}>
  <Input type="email" />
</Field>
```

In a `Row` of Fields where only some have help or error text, use `<Row itemsStart>` so the controls stay aligned.

### Field sections

`prefix` and `suffix` put content inside an `Input`: an icon, some text, a unit or a
button. The field reserves the section's measured width, and the section follows the field's
size, font and, when it is `filled`, text color (with classes of yours on that look, in `extraClasses`, it keeps
the gray of an outline field's section). `Select` takes `prefix` only (its end holds the chevron), and `Field` passes both to
the control it renders. A section ignores the pointer, so a click on an icon focuses the field;
a button or link in a section stays clickable.

```tsx
<Input aria-label="Search" prefix={<Search />} placeholder="Search docs" />
<Input aria-label="Site" prefix="https://" />
<Input aria-label="Weight" type="number" suffix="kg" />
<Field type="url" label="Homepage" prefix="https://" />
```

With a section, or while `invalid` (the error icon sits in the same wrapper), `className` and what
places the field apply to the wrapper around it, as on `Select`: the width and flex props (`flex1`,
`flexAuto`, `flexNone`, `noShrink`), `alignSelf*`, `*Hide`, `*Show`, `hidden`, the position props and
the same keys of `style` (width, margin, flex, position). So `<Input flex1 prefix={...}>` in a `Row`
grows like a plain field, and `<Select mobileHide>` hides its chevron too. A control of its own in a
section (a `Select` for the currency) is no part of the `Field` around the Input: give it an
`aria-label`, and its own `disabled` or `readOnly`.

`<Textarea autosize>` grows with its text and has no resize handle; `rows` sets the height it
starts from. `resizeNone`, `resizeX` and `resize` change the handle; the default is `resizeY`.

`<Input autosize>` grows and shrinks with its text instead of filling the line: from 4 characters
inside its padding (or its placeholder) up to the width of its container, sections included.
`<Select autosize>` is as wide as its selected option. Browsers without `field-sizing` (before
Safari 26.2 and Firefox 152) keep the field at full width. `Field` passes `autosize` to the text
field, textarea or Select it renders.

```tsx
<Row>
  <Text>Show</Text>
  <Select autosize aria-label="Rows per page"><option>10</option><option>100</option></Select>
  <Text>rows</Text>
</Row>
```

Mark a field's validation state with the `invalid` validity prop — it layers a danger border/ring over the input's current appearance: `<Input invalid />`.

Without the prop, a field the user has left invalid takes the same danger border and ring through `:user-invalid` (Input, Textarea, Select, Checkbox, Radio, Switch): a `required` field emptied, a value of the wrong `type`, or any invalid field after a submit attempt. A read-only `Select` that is `required` and empty takes it too after a submit attempt (a read-only Input or Textarea is left out of validation and never does). An untouched field keeps its look. The stylesheet adds no `aria-invalid` and no error icon, so assistive technology hears nothing: pass `invalid`, or an `error` to `Field`, to announce the error.

An outline field's line reaches 3:1 against the page, a Card and the field's own background: the neutral appearances draw it in `--color-border-form`, the status ones (`accent`, `success`, `danger`, `warning`, `info`) in their focus color. A read-only field paints a muted gray and draws that line whatever its variant; on a fill (a filled `Field`, Card, Section or Alert) it draws it in the fill's text color. A filled field draws a line as well where its fill alone does not stand out: on a fill, in the fill's text color; in the dark scheme off a fill, in a tone of its own text color (on the light page its background is the edge, but a light filled field with dark text, such as `warning`, draws its text color). In the dark scheme an outline field on a fill draws its line in the fill's text color too, and so does one on a light fill under dark text in the light scheme (a filled `warning` Card, a light seed). An invalid field shows it by its danger line on every surface, at 3:1 on its own background and apart from the line it draws when valid: on a filled field it is its own text color with a fifth of the danger color in it in the light scheme, and a pink (on a field with light text) or dark red (on the light primary field) tone in the dark scheme; on an outline field on a dark fill a light danger tone, on an outline or read-only `danger` field in the dark scheme a lighter red than its valid line, and on a `ghost` field on a fill the fill's text color with a fifth of the danger color in it. A field that is read-only and invalid at once (a form shown read-only with the errors of its last submit), outline or filled, draws the line of an invalid outline field, so on a dark fill it takes that light danger tone too. A `ghost` field paints no surface and no line, so nothing marks it as a field on its own: use it for inline editing, where the context shows the field (a cell, a title to rename), and outline or filled fields in forms. A focused field draws a line along its edge and a 3px halo around it, both at full strength and there at once: no transition fades them in. An outline field draws both in its appearance's focus color, so its halo shows on the page and on a Card, while on a fill of a near color (an accent field on `<Card accent filled>`) only its line shows the focus; a ghost field in the color of a ring around a control (the fill's text color on a filled surface); a filled field its line in its own text color and its halo in that ring color. A focused invalid field keeps its danger line and shows the focus by its halo, drawn at full strength in the ring color. `--focus-color` set on the field itself sets the color of its line and halo (of the halo alone on an invalid field), and on a `SegmentedControlItem` the color of its focus ring:

```tsx
<Input aria-label="Name" style={{ '--focus-color': '#7c3aed' } as React.CSSProperties} />
<Input aria-label="Name" className="[--focus-color:#7c3aed]" />
```

The class form needs your own Tailwind build (Option B), since the prebuilt stylesheet does not hold it. A `className` goes to the wrapper of a `Select`, and of an `Input` with a section or while invalid, where it does not reach the field: give those the `style` form. In forced colors a focused field draws a Highlight outline instead.

`Field` can also render the control itself — name a `type` or a control boolean and drop the child:

```tsx
<Field type="email" label="Email" description="We never share it."/>
```

A control VaneUI does not ship (a plain `<input>`, a masked input, a date picker) takes the Field's `id`, `aria-describedby`, `aria-invalid`, `required`, `disabled` and `readOnly` by spreading `useFieldControlProps(props)`. The control's own props win, and outside a Field the props come back unchanged.

```tsx
function DateInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input type="date" {...useFieldControlProps(props)} />;
}

<Field label="Start date" error={errors.start}>
  <DateInput />
</Field>
```

An empty string for `error` or `description` means no message, so `error={errors.email ?? ''}` leaves the field valid.

### Button group

```tsx
<Row>
  <Button secondary>Cancel</Button>
  <Button filled>Save</Button>
</Row>
```

`Button`, `Input`, `Textarea` and `Select` all default to `sm`, so a field and a button written with no size prop are the same height. Give them the same size prop when you change one (`<Input md>` next to `<Button md>`).

```tsx
<Row>
  <Input placeholder="Email" />
  <Button filled>Subscribe</Button>
</Row>
```

### Button variants

```tsx
<Button>Default (primary outline)</Button>
<Button filled>Primary filled</Button>
<Button danger>Danger outline</Button>
<Button danger filled>Danger filled</Button>
<Button success filled lg>Large success</Button>
<Button href="/docs">Link button</Button>  {/* renders an <a> */}
<Button pill>Pill shaped</Button>
<Button sharp>Sharp corners</Button>
```

### Card as link

```tsx
<Card href="/details">
  <Title>Clickable card</Title>
  <Text>Renders as an anchor tag.</Text>
</Card>
```

A `Text`, `Title`, `SectionTitle` or `PageTitle` with `href` renders an `<a>` too. With the keyboard it
draws the same focus ring as a linked `Card`, unless your CSS sets an outline on focused links.

### Feature grid

```tsx
<Grid3>
  <Card>
    <Title>Feature 1</Title>
    <Text>Description of feature one.</Text>
  </Card>
  <Card>
    <Title>Feature 2</Title>
    <Text>Description of feature two.</Text>
  </Card>
  <Card>
    <Title>Feature 3</Title>
    <Text>Description of feature three.</Text>
  </Card>
</Grid3>
```

### Status badges

```tsx
<Row>
  <Badge success filled>Active</Badge>
  <Badge warning filled>Pending</Badge>
  <Badge danger filled>Error</Badge>
</Row>
```

### Alert with a title and an action

```tsx
<Alert warning itemsCenter>
  <Col noGap>
    <Text fontSemibold>Your trial ends in three days</Text>
    <Text>Add a payment method to keep your projects running.</Text>
  </Col>
  <Button warning filled>Add card</Button>
</Alert>
```

A `Text`, `Col`, `Stack` or `Row` placed directly in an Alert takes the free width, so the Button after it sits at the end edge. Wrap a bare-text message in `Text` when an action follows it. `itemsCenter` centres the action on a short message; leave it out when the Alert has a leading icon and a message of several lines, so the icon stays on the first line. For a long message, put the buttons in the `Col`, under the text.

Alert text is one step below body text (12 / 14 / 14 / 16 / 18px on 16 / 20 / 20 / 24 / 28px lines, 14px at `md`), and its radius (6 / 7 / 8 / 10 / 12px, tighter than a Card's), padding (a Popup's, 16px at `md`), gap and a leading icon (2px larger than the text) follow the size prop. A `Text` that carries the message, on its own, in that `Col` or in `Col`, `Stack` and `Row` wrappers, a `<form>` or a `<fieldset>` inside it (at any depth, such as a `Col` of title and description above a `Row` of buttons), follows the Alert's size too: an unsized `Text` takes the Alert's text size, and `<Text sm>` sits one step below it (12px at `md`, too small for a description, so give the title and the description the same size and set them apart with `fontSemibold`). Every size of `Text` there takes a line on the 4px grid, no shorter than its text, and none is under 11px: in a `md` Alert they are 11 / 12 / 14 / 16 / 18px from `xs` to `xl` on 16 / 16 / 20 / 24 / 28px lines, and `<Text xs>` and `<Text sm>` are both 11px in an `xs` Alert. An outline Alert with a status appearance (`danger`, `success`, ...) is a tint of the status color with a border of that color: its leading icon and its title (the first `Text` of a `Col` or `Stack` in the message) take the status color, and the `Text` after the title is secondary text. Without a status it is gray. Gray parts on any outline Alert (a `secondary` Button, a `Badge`, a `Chip`, `Code`, `Kbd`) paint a slightly darker gray in the light scheme, and in the dark scheme a checked toggle, a `Switch` that is off and a filled dot are a little lighter, so they still show. A component other than those wrappers (a `Card`, a `Button`) keeps its own text. A status Alert with neither an icon nor a `Col` (a plain message) takes the status color for its text. A `filled` Alert paints the whole strip in the status color. A plain `<svg>` icon is sized by the Alert; to set your own, give it a `width` and `height` in `style`, or a `size-*` class in your own Tailwind build.

A status dot before the text, or a dot on its own:

```tsx
<Badge success dot>Online</Badge>
<Badge danger dot aria-label="Offline" />
```

The dot is a whole number of pixels: 6 / 6 / 7 / 8 / 9px before the text and 7 / 8 / 9 / 10 / 11px on its own, from `xs` to `xl`, centered on the Badge.

A dot on its own carries the status alone, so it reaches 3:1 on what it sits on. On a filled
surface it draws a 1px edge in the fill's text color, whatever its appearance, as a checked toggle
does there; off a fill a filled `warning` dot (amber) draws one in the warning ring color. In a
`NavLink` or `MenuItem` that paints its fill or tint (current, selected, open, hovered or pressed,
or under a `glide` pill) the edge is the item's text color. The dot keeps its own color inside the
edge.

### Avatars

```tsx
<Avatar src={user.photo} name={user.name} />
<Avatar name="Ada Lovelace" />            {/* initials AL */}
<AvatarGroup aria-label="Editors" max={3}>
  {editors.map(e => <Avatar key={e.id} src={e.photo} name={e.name} />)}
</AvatarGroup>
```

### Loading placeholders

`skeleton` shows a component as a placeholder in its own layout. On a container it reaches
everything inside: text turns into bars as long as each line, the box components (Button, Badge,
Chip, fields, toggles, segmented controls, Avatar, Img, Icon, Progress) into solid shapes of their own size, and the
container keeps its surface and border. Render the real components with the data, or with
placeholder text of the expected length, so the loaded page does not jump:

```tsx
<Card skeleton={loading}>
  <Row>
    <Avatar src={user?.photo} name={user?.name} />
    <Title>{user?.name}</Title>{/* empty while loading: a bar of 8 to 16 characters */}
  </Row>
  <Text>{user?.bio ?? 'A line of placeholder text about this long.'}</Text>
  <Button filled>Follow</Button>
</Card>
```

The element with the prop gets `aria-busy="true"` and `inert`: nothing inside takes focus or
clicks, and it is hidden from screen readers, so announce the wait elsewhere (for example a
`<Text srOnly role="status">Loading profile</Text>`). A text with nothing in it yet (`{user?.name}`
while `user` is undefined) draws one bar 8 to 16 characters long, a length of its own (12 in a
browser without `random()`) and never wider than its container (in a narrow Card it stops at the
Card's padding); set `--skeleton-text-width` to give every bar one length. An empty Button, Badge, Chip, Code, Kbd or Mark takes the room of a 6-character label
(`--skeleton-label-width`). Placeholder text of the expected length matches the loaded layout
more closely. Keep text in a component of its own (`Text`, `Title`, a cell): Safari draws the bar
over text placed straight in a `Row`, `Col`, `Card`, `Stack`, `Section` or `Container` as a thin
line. The fill of a placeholder is a tint of the surface it sits on (the page, a Card, an Alert, a
fill), so it shows on a dark Card or a filled one too. Set `--skeleton-color` to change the tint.

The placeholders fade in and out while the surfaces and lines around them stay. With reduced motion
or in forced colors nothing moves. Some text stands still: text without a component of its own, the
own text of a filled `Text`, title, `Blockquote`, `ListItem` or cell (its fill would fade with it),
and the own text of a `Text`, `Link`, `Blockquote`, `ListItem` or cell that also holds a `Card` or
another painted surface. The bar of a `Blockquote`, a `divided` line that belongs to a `Text`, and
what a `Text`, `ListItem` or cell holds besides a painted surface (a `Divider`, the tint of a current
`NavLink`) fade with it.

The fade is the element's `opacity`, which paints a part above a sticky header that has no `z-index`:
give the header one. Hide a part with `visibility` or the `opacity-0` class (your own Tailwind build),
not with `opacity` in `style`, which the fade replaces, or leave the part out while loading. A
part with another `opacity-*` class fades from full strength like the others, and so do most disabled
parts (a `Select` or a toggle keeps its dimming).

On a `Modal` or a `Popup`, `skeleton` makes the content the placeholder, not the dialog, so the
dialog can still take focus and be closed while it loads. The dialog gets `aria-busy="true"`; a
Modal's body, footer and title turn into placeholders and its close button stays usable (a part
with its own `skeleton` prop keeps it), and a Popup's content box does. When `skeleton` turns off,
the dialog's initial focus (`initialFocus`, or its first control) runs again, unless the user has
moved focus since.

`Skeleton` is a box for an area with no component of its own. It is full width and one line of
text tall at its size; aspect props, a width or height in `style`, or a class from your own
Tailwind build set its shape.

```tsx
<Skeleton aspectVideo />                      {/* a chart or a video */}
<Skeleton lg style={{ width: '50%' }} />
```

### Breadcrumb

```tsx
import NextLink from 'next/link'; // your router's link component

<Breadcrumb>
  <BreadcrumbItem href="/" as={NextLink}>Home</BreadcrumbItem>
  <BreadcrumbItem href="/docs" as={NextLink}>Docs</BreadcrumbItem>
  <BreadcrumbItem>Button</BreadcrumbItem>
</Breadcrumb>
```

`as` takes a router's link component for client-side navigation. VaneUI's own `Link` is not
meant here: it brings the link color and underline, and the item would no longer read as part of
the trail. Without `as` an item with `href` renders a plain `<a>`.

A long item wraps onto more lines, so the trail fits a phone screen, and the separator before it
stays on its first line; `whitespaceNowrap` on an item keeps it on one line. A Breadcrumb has no variant (it paints no surface): `filled`, `outline` and
`ghost` are deprecated and change nothing.

### Segmented control

```tsx
const [status, setStatus] = useState('open');

<SegmentedControl aria-label="Status" value={status} onChange={e => setStatus(e.target.value)}>
  <SegmentedControlItem value="all">All</SegmentedControlItem>
  <SegmentedControlItem value="open">Open</SegmentedControlItem>
  <SegmentedControlItem value="closed">Closed</SegmentedControlItem>
</SegmentedControl>
```

Each segment is a native radio, so the arrow keys move the selection and a form submits the
value under `name`. The control is as tall as a Button of its size (`sm` by default), and its size,
appearance, variant and shape reach the segments: `<SegmentedControl accent filled>` fills the
selected segment with the accent color, and `ghost` drops the track and tints the selected segment. A segment with its own appearance keeps it, `disabled` on a
segment skips it. The control is as wide as its segments, also in a `Card`, `Col` or `Field`, and
`wFull` stretches the segments to fill the width. It never runs past its container: in a narrow one
(a phone's Card) the segments shrink and a label without room ends in an ellipsis, so keep the
labels short. A segment's `className`
and `style` go to its `<label>`; `ref` and the other attributes go to its radio. `readOnly` keeps
the selection and `invalid` draws a danger ring with `aria-invalid`. In a `Field` the
control takes the Field's size, its `error` (as `invalid`) and `readOnly`, and the
Field's label names it; the control's own `readOnly` or `invalid` wins.

Where the browser supports CSS anchor positioning, the selected surface slides to the segment picked
next (at once with reduced motion), and the selected segment's own background is transparent. A
segment with its own appearance, size, variant or shape, or a disabled one, paints its surface itself.
Other browsers show the selected segment's own surface.

### Accordion

```tsx
<Accordion>
  <AccordionItem title="What does it cost?" defaultOpen>
    <Text>Nothing: the library is open source.</Text>
  </AccordionItem>
  <AccordionItem title="Can I theme it?">
    <Text>Yes, through ThemeProvider or CSS variables.</Text>
  </AccordionItem>
</Accordion>

<Accordion multiple ghost lg>...</Accordion>   {/* several open, dividers only, large */}
<AccordionItem title="Locked" disabled>...</AccordionItem>
<AccordionItem title="Controlled" open={open} onOpenChange={setOpen}>...</AccordionItem>
```

Each item is a native `<details>`, so the browser owns the open state, Enter and Space on the
row, and find-in-page. The items of an Accordion share a `name` (generated, or the `name` prop),
which makes the browser keep one open; `multiple` drops it. The size, appearance, variant and
shape go on the `Accordion` (`outline` draws the border and dividers, `ghost` the dividers only,
`filled` tints the group), and the items follow its size. Wrap the content in `Text` or other
components: the item pads it. The height animates where the browser supports `::details-content`
and `interpolate-size` (Chrome 131), and opens at once elsewhere (Safari, Firefox) and with reduced
motion. The content is clipped only while its height moves, so the accents of its first line and a
focus ring at its top show once it is open. Keep buttons and links out of the `title`: the whole row
is the toggle.

### Tables

`<Table striped>` tints every other body row, `<Table hoverable>` the row under the pointer. On a
fill (a filled Table, or a filled Card around a Table) the rows take the fill's hover and pressed
colors instead of a tint, so they show on any appearance.

Cells sit at the top of their row by default. `alignMiddle` (or `alignBottom`, `alignBaseline`,
`alignTop`) on the Table moves every cell; a `Thead`, `Tbody`, `Tfoot`, `Tr` or cell with its own
value wins, and a table nested in a cell starts at the top again. `tabularNums` gives every digit
the same width, so the amounts in a column line up; it is inherited, so setting it on the Table
reaches every cell and the text inside them.

```tsx
<Table alignMiddle tabularNums>
  <Thead><Tr><Th>Customer</Th><Th textRight>Amount</Th></Tr></Thead>
  <Tbody>
    <Tr>
      <Td><Row sm><Avatar sm name="Halcyon Labs" />Halcyon Labs</Row></Td>
      <Td textRight>$12,480.00</Td>
    </Tr>
  </Tbody>
</Table>
```

### Text roles

`Text` takes a role for the four common uses of body text, in place of the props each stands for:

| Role | Same as | For |
|------|---------|-----|
| `lead` | `lg secondary` | the paragraph that opens a page or section |
| `label` | `sm fontMedium` | the name above a value, a small heading in a panel |
| `caption` | `xs secondary` | a timestamp, a note under a figure |
| `metric` | `xl fontSemibold tabularNums` | a KPI figure |

```tsx
<Card>
  <Text label>Monthly revenue</Text>
  <Text metric>$48,210.00</Text>
  <Text caption>Updated 3 minutes ago</Text>
</Card>
```

A prop of the same kind next to a role wins: `<Text caption danger>` is `xs danger`, `<Text metric fontBold>` bold. A role reads like its props everywhere, also inside a Card. Set one for every `Text` below a provider with `themeDefaults={{ text: { caption: true } }}`, and add classes per role with `extraClasses={{ text: { lead: '...' } }}`. Pass one role per `Text`: with two, the first of `lead`, `label`, `caption`, `metric` wins and a development warning names both.

### Numbers, narrow boxes and dividers

`tabularNums` also works on the typography components, `Badge`, `Card` and the layout boxes:
use it for numbers in columns, KPI figures and counters that update in place. `proportionalNums`
undoes it below an ancestor that set it.

A flex item does not shrink below its content's width, so a `Col` holding a long name or email in
a `Row` pushes the row wider. `minW0` (on `Row`, `Col`, `Stack`, `Card`, the Grids, `Section` and
`Container`) lets it shrink, and a `truncate` text inside then ends in an ellipsis. A truncated or
clamped `Text`, `Title`, `SectionTitle`, `PageTitle`, `Blockquote`, `ListItem`, `Link` or `Label`
(and a NavLink's label) keeps the accents above its first line (`Å`, `É`, the stacked marks of
Vietnamese) and keeps its margin, padding and box, so a class of yours (`mt-4`) still wins and
nothing moves. A focused clamped link draws its ring outside its box and clips at its box while
focused, so tall marks above its first line can be cut then. A link inside a clamped text, on its
first line, shows its whole ring; in a browser without `overflow-clip-margin` (Safari), a link at
the start or end of the line loses that side of it. Nothing the clamp hides shows. The lines a
clamped text hides add no room to scroll to a scroll box around it, and a clamped text has no
baseline, so in a `Row itemsBaseline` it lines up by its bottom edge:

```tsx
<Row>
  <Avatar name="Maya Okafor" />
  <Col noGap minW0>
    <Text truncate>Maya Okafor</Text>
    <Text sm secondary truncate>maya.okafor@example.com</Text>
  </Col>
</Row>
```

`divided` on `Row`, `Col` and `Stack` draws a 1px line in the divider color between the
children, in place of the gap (the Grids draw lines around every cell). The children bring their
own padding. A row that stacks (`mobileStack`, `tabletStack`, `laptopStack`) turns its lines
horizontal below that width (in your own Tailwind build this needs the `@vaneui/ui/tokens` import,
like the stack props themselves). The line goes on every child after the first in the markup, so a
hidden first child (`mobileHide`) leaves a line at the top, and a wrapping row or Stack draws one at
the start of each new line; give a Stack `flexNowrap` when its items may wrap.

```tsx
<Col divided>
  {plans.map(plan => (
    <Row key={plan.name} sm paddingY justifyBetween>
      <Text>{plan.name}</Text>
      <Text secondary>{plan.value}</Text>
    </Row>
  ))}
</Col>
```

A long token in a `Text` in a `Row` (an email, a URL) wraps inside itself once the row runs out of
room: it can shrink to 12 characters, while ordinary words stay whole. This needs `calc-size()`
(Chrome 129); in other browsers give the value `breakAll`, or the token keeps its whole width.

In a `Row`, `flex1` makes a `Text` or a `Divider` take the free room and `noShrink` keeps a label
at its own width. A `Code` with `truncate minW0` ends a long key in an ellipsis:

```tsx
<Row>
  <Text sm secondary noShrink>12 Dec</Text>
  <Divider flex1 />
</Row>
<Row>
  <Text noShrink>Key</Text>
  <Code truncate minW0>{apiKey}</Code>
</Row>
```

A `vertical` `Divider` in a `Row` is as tall as the row. A height of yours (in its `style`, in a class or in
a provider's `extraClasses`) makes it shorter, and the row places it, or its `alignSelf*` prop does. In
Firefox and Safari, and in every browser in a `Row itemsBaseline`, one with a class that sets no height
(`mx-2`, a color) shows only in a row with a height of its own: use `style` in place of the class there.

```tsx
<Row>
  <Text>Draft</Text>
  <Divider vertical />
  <Text secondary>Edited yesterday</Text>
</Row>
```

### Full-height pages and balanced headings

`minHDvh` makes a `Section`, `Container`, `Row`, `Col`, `Stack`, `Card` or Grid at least as tall
as the visible viewport and lets it grow with its content: a sign-in or error page that centres
its card. `hDvh` makes it exactly that tall, for an app shell whose panes scroll on their own. Both
follow a phone's browser bars (`100dvh`), where `hScreen` (`100vh`) runs under them.

`textBalance` on a `Text`, `Title`, `SectionTitle`, `PageTitle`, `Link`, `Blockquote` or `ListItem`
gives a heading or a short centred line lines of even length; `textPretty` keeps a single word off
the last line of a paragraph.

```tsx
<Section minHDvh itemsCenter justifyCenter>
  <Card>
    <Title textBalance textCenter>Check your email to finish signing in</Title>
    <Text textPretty textCenter>We sent a link to the address you gave. It works for one hour.</Text>
  </Card>
</Section>
```

`srOnly` on a `Checkbox`, `Radio` or `Switch` hides the whole control and keeps its input in the
tab order, for a choice drawn by something else, such as a colour swatch: put the control in the
label that draws it (`<Col as="label" cursorPointer>`), and give the label an outline on
`:has(:checked)` and `:has(:focus-visible)` so the choice and the focus still show.

`alignSelfCenter` (and the other `alignSelf*` props) on an `Input`, `Select` or `Textarea` places
the field in a `Row` that stretches its items; on an Input with a section and on a Select it goes
to the wrapper around the field. On a `Checkbox`, `Radio` or `Switch` too, whatever places the
control (`alignSelf*`, `*Hide`, `*Show`, `hidden`, the position, width and flex props, and a margin,
position, inset, flex or `display: none` in `style`) goes to its outer box, and the drawn box keeps
its size. A width or height in `style` sizes the drawn box: `<Checkbox style={{ width: 24, height: 24 }} />`.

### Scroll effects

These props run CSS scroll-driven animations (Chrome 115, Safari 26, Firefox 159), with no
script. A browser without them renders the component as it does without the prop.

```tsx
<Text>Read the <Mark scrollHighlight>part that matters</Mark> first.</Text>
<Progress scrollProgress xs sharp style={{ position: 'fixed', top: 0, left: 0, right: 0 }} />
<Row sticky primary scrollShadow style={{ zIndex: 10 }}>Header</Row>
<Col scrollFade overflowYAuto style={{ height: '16rem' }}>{items}</Col>
```

`scrollHighlight` on `Mark` sweeps the highlight in from the start of the line as the mark
scrolls into view (from the right under `dir="rtl"`), in the mark's own color. With reduced
motion the highlight shows in full.

`scrollProgress` on `Progress` fills the bar with the page's scroll position, empty at the top
and full at the bottom, and needs no `value`. The bar is decoration (`aria-hidden`, no role or
value), and a browser without scroll timelines does not show it.

`scrollShadow` on `Section`, `Container`, `Row`, `Col`, `Stack` or `Card` fades a drop shadow in
over the first 32px of page scroll, for a sticky header at the top of the page; give the header a
surface (`primary`) so content does not show through. At the top the component keeps its own
box-shadow. `--scroll-shadow` sets the shadow (the md layout shadow by default). It follows the
page scroll, not the moment the component sticks.

`scrollFade` on `Col`, `Stack`, `Row`, `Card`, `ModalBody` or `Popup` fades the edges of a scroll
box where more content is scrolled away (`--scroll-fade-size`, 1.5rem). The box needs a height and
overflow (`overflowYAuto`, or `overflowXAuto` on a `Row`, which fades along the inline axis); a
`Stack` wraps by default, so add `flexNowrap`. A box that does not overflow does not fade. Menu
dropdowns fade by default. The fade masks the surface too, so the page shows through at a faded
edge of a `Card`; its border, shadow and focus outline stay.

### List

```tsx
<List>
  <ListItem>First item</ListItem>
  <ListItem>Second item</ListItem>
</List>

<List listDecimal>
  <ListItem>Step one</ListItem>
  <ListItem>Step two</ListItem>
</List>
```

A `List` nested in a `ListItem` changes its marker per level: a disc, a circle, then squares, and with
`listDecimal` numbers, letters, then roman numerals. `listCircle`, `listSquare`, `listLowerAlpha` and
`listLowerRoman` draw their marker on any level. `listDecimal`, `listLowerAlpha` and `listLowerRoman`
render an `<ol>`, and a marker set in a `ThemeProvider` does the same as the prop. Your own CSS wins:
`.toc, .toc ul { list-style: none }` takes the markers away.

`truncate` or `lineClamp2` to `lineClamp5` on a `ListItem` cuts its text inside the item and keeps
its marker or icon (the text sits in a `span.vane-list-item-text`).

An ordered list whose numbers outgrow the indent (`start={998}`, a long `listLowerRoman` list) is
indented by its widest number, counted from `start`, `reversed` and the number of items, so the
numbers stay inside the list and a Card's padding.

### Inline code in text

```tsx
<Text>Run <Code>npm install @vaneui/ui</Code> to get started.</Text>
```

Code wraps like the text around it: at its spaces, and a token longer than the line (a key, a
hash) anywhere, so a sentence with code fits a phone's column. Each line keeps the padding and the
corners. `whitespaceNowrap` keeps a short snippet on one line. In a table cell a token keeps its
whole width, so a column of prop names or keys is as wide as its longest one.

### Rendering another element

`as` sets the element a component renders: a tag name, or a component of yours such as a router's
link. `PopupTrigger` and `ModalCloseButton` do not take it.

```tsx
<Stack as="nav">...</Stack>
<Row as="header">...</Row>
<Card as="article">...</Card>
```

### External links

```tsx
{/* External link — auto target="_blank" and rel="noopener noreferrer" */}
<Link href="https://github.com" external>GitHub</Link>

{/* Manual target="_blank" — auto rel="noopener noreferrer" */}
<Link href="https://github.com" target="_blank">GitHub</Link>
```

### Sidebar navigation

```tsx
{/* noGap: NavLinks carry their own padding; icons take the NavLink's size */}
<Col noGap>
  <NavLink href="/dashboard" active><Home /> Dashboard</NavLink>
  <NavLink href="/settings"><Settings /> Settings</NavLink>
  <NavLink href="/profile"><User /> Profile</NavLink>
  <NavLink href="/help" disabled><HelpCircle /> Help</NavLink>
</Col>
```

NavLink is `wFull` so sidebar items fill the column. In a horizontal nav or tab bar, add `wFit`:

```tsx
<Row>
  <NavLink href="/overview" active wFit>Overview</NavLink>
  <NavLink href="/reviews" wFit>Reviews</NavLink>
</Row>
```

To mark the current item with a line instead of only a tint, add `indicatorStart` or `indicatorBottom`. The mark shows when `active` or `aria-selected="true"`, in the accent mark color (on a `filled` item, which paints its fill under the mark, in the item's own text color; on a filled Card, Section or Alert, in the fill's text color), and the text does not move. Its shape follows the item's shape:

- On a rounded, pill or squircle item (the default is `squircle`) the mark is a straight bar inside the item: `indicatorStart` draws a 3px bar half the item's height, 4px in from the start edge; `indicatorBottom` a 2px bar under the label, 2px above the bottom edge. Inactive items show nothing.
- On a `sharp` item the line sits on the edge: `indicatorStart` is a 1px rail in the divider color along the start edge that turns into a 2px accent mark, `indicatorBottom` a 2px accent bar on the bottom edge. Use it for a docs sidebar rail or a tab bar on a border.

```tsx
<Col noGap>
  <NavLink href="/billing" indicatorStart>Billing</NavLink>
  <NavLink href="/team" indicatorStart active>Team</NavLink>
</Col>
<Col noGap>
  <NavLink href="/install" indicatorStart ghost sharp secondary>Installation</NavLink>
  <NavLink href="/concepts" indicatorStart ghost sharp active>Core concepts</NavLink>
</Col>
<Row noGap borderB>
  <NavLink href="/docs" indicatorBottom ghost sharp active wFit>Docs</NavLink>
  <NavLink href="/playground" indicatorBottom ghost sharp secondary wFit>Playground</NavLink>
</Row>
```

`glide` on a `Row` or `Col` draws one pill for its NavLinks: it slides to the link under the pointer
or keyboard focus and goes back to the current one (`active`, or `aria-selected="true"`), in the
tint each link would paint itself. Rails, bars and focus rings stay on the links. While the pill is
on another link the current one paints nothing, and a filled one has the text of a filled link at
rest. Only NavLinks that are direct children take part. Browsers without CSS anchor positioning show
the links' own tints.

```tsx
<Col as="nav" aria-label="Settings" noGap glide>
  <NavLink href="/profile" active>Profile</NavLink>
  <NavLink href="/billing">Billing</NavLink>
</Col>
```

### Modal dialog

```tsx
const [open, setOpen] = useState(false);

<Button onClick={() => setOpen(true)}>Open Dialog</Button>
<Modal open={open} onClose={() => setOpen(false)}>
  <ModalHeader>
    <Title>Confirm Action</Title>
    <ModalCloseButton />
  </ModalHeader>
  <ModalBody>
    <Text>Are you sure you want to proceed?</Text>
  </ModalBody>
  <ModalFooter>
    <Button secondary onClick={() => setOpen(false)}>Cancel</Button>
    <Button filled onClick={() => setOpen(false)}>Confirm</Button>
  </ModalFooter>
</Modal>
```

An open Modal makes the rest of the page inert. VaneUI's own overlays stay usable. A child of `<body>` that has to stay usable too (a toast region, a container another library portals there) takes the `data-vane-overlay` attribute, or registers itself with the ref from `useOverlayRegistration()`. A registered element deeper in the page (a toast region rendered inside the app root) stays usable too, and the rest of the page around it is still made inert. `inertBackground={false}` turns the inert pass off for one modal.

An open `Modal`, `Overlay` or `Popup` (a Menu dropdown and a Tooltip too) sits in the browser's top layer, as a manual popover: nothing on the page covers it, whatever its `z-index`, and an ancestor with `overflow: hidden` or a `transform` does not clip a popup rendered in place (`portal={false}`). An `Overlay` rendered in place that is `absolute` stays in the page instead: it covers its nearest positioned ancestor (`<Card relative>`) and keeps its `z-index`. The latest one opened is on top (of those opened in one update, such as a scrim and a dropdown sheet opened by one click, the one rendered later in the markup), and a popup opened from a dialog sits above it. Everything outside the top layer paints under an open overlay, so an element of your own that must show above a Modal (a toast region) takes `data-vane-overlay` or `useOverlayRegistration()` as above: while a VaneUI overlay is open, VaneUI lifts it into the top layer too, above the overlay (the nearest `position: fixed` element at or around it, else the element itself), and puts it back when the last one closes. A popover of another library (an element with its own `popover` attribute) is left alone. Browsers without the popover API (before Chrome 114, Firefox 125 and Safari 17) stack the overlays by `z-index` as before.

The focus trap keeps Tab inside the dialog. Two invisible focus guards (`span.vane-focus-guard`)
sit before and after the dialog in its overlay: a key pressed inside an iframe never reaches the
page, so when Tab leaves an iframe at the end of the dialog the guard sends focus back to its first
stop.

### Dropdown menu

```tsx
<Menu trigger={<Button>Actions <ChevronDown size={14} /></Button>}>
  <MenuItem>Edit</MenuItem>
  <MenuItem>Duplicate</MenuItem>
  <Divider />
  <MenuItem danger>Delete</MenuItem>
</Menu>
```

A navigation menu (the links a phone header folds into a menu button) marks the page it is on with
`aria-current="page"` on its `MenuItem`: the item takes the tint and the weight of an active `NavLink`.

```tsx
<Menu trigger={<IconButton aria-label="Menu"><MenuIcon /></IconButton>}>
  <MenuItem href="/pricing">Pricing</MenuItem>
  <MenuItem href="/changelog" aria-current="page">Changelog</MenuItem>
</Menu>
```

A `MenuItem` with `href` is a link to the browser too: Ctrl/Cmd+Enter opens it in a new tab and
Shift+Enter in a new window.

### Popup placement

`Popup` positions itself against its anchor via one of 12 `place*` props: `placeTop`, `placeBottom`, `placeLeft`, `placeRight` plus each side's `*Start`/`*End` alignment (`placeTopStart`, `placeTopEnd`, `placeBottomStart`, `placeBottomEnd`, `placeLeftStart`, `placeLeftEnd`, `placeRightStart`, `placeRightEnd`).

`PopupTrigger` takes what the popup shows as `content`. It owns the anchor and the open state, so the placement goes in `popupProps`:

```tsx
<PopupTrigger content={<Text>Saved filters</Text>} popupProps={{ placeBottomStart: true }}>
  <Button>Filters</Button>
</PopupTrigger>
```

A handler in `popupProps` (`onMouseEnter`, `onFocus`) runs next to the ones that keep a hover card
open. With `triggerOnFocus` and `triggerOnClick` together, the first click opens the popup and the
next one closes it.

A `Popup` used on its own needs the anchor's ref (`anchorRef` is required):

```tsx
const anchorRef = useRef<HTMLButtonElement>(null);
const [open, setOpen] = useState(false);

<Button ref={anchorRef} onClick={() => setOpen(true)}>Filters</Button>
<Popup anchorRef={anchorRef} open={open} onClose={() => setOpen(false)} placeBottomStart>
  <Text>Saved filters</Text>
</Popup>
```

For size-driven floating dimensions, `constrainWidth` applies a size-dependent minimum width and `clampHeight` a size-dependent maximum height (12rem at `xs` to 28rem at `xl`, 20rem at `md`). A Popup's content already scrolls past that height without it, so on a Popup `clampHeight` only takes the padding into the cap. A Menu grows with its items until the room beside its trigger runs out; `clampHeight` caps it at that height. A Menu, and a Popup of its own width (`wFit`, the default), keeps the width of its content, up to half the screen, and opens past the other edge of its trigger, or above it, when the room on its own side is narrower or shorter (in browsers without `calc-size()` it keeps at least the size's minimum width, `--popup-min-w`, and may wrap its words). A popup given a width of its own (`matchWidth`, or a width or max-width in its `style` or `className`) keeps that width and wraps its content inside it. A Menu taller than the room on both sides of its trigger takes the roomier side and scrolls, and leaves the trigger in view.

### What the trigger of a Menu, Popup or Tooltip gets

The trigger of a `Menu` or a `PopupTrigger` takes the ARIA that fits the element it renders. A
`Button`, `IconButton`, link or `MenuItem` gets `aria-haspopup`, `aria-expanded` and, while open,
`aria-controls`. An `Input`, `Textarea` or `Select` (a search field that opens suggestions on
focus) gets only `aria-controls`, and the popup takes the field's label as its name; give the field
`role="combobox"` for the combobox pattern, which adds `aria-expanded`. Anything else (a `Badge`, an
`Avatar`, a `Card`) gets only `aria-controls` and a development warning, because a keyboard cannot
reach it: put it inside an `IconButton` or `Button` instead.

```tsx
<Menu trigger={<IconButton aria-label="Account"><Avatar name="Ada Lovelace" alt="" /></IconButton>}>
  <MenuItem>Profile</MenuItem>
</Menu>

<PopupTrigger triggerOnFocus content={<Text>Recent searches</Text>}>
  <Input aria-label="Search" />
</PopupTrigger>
```

A `Tooltip` around a `Menu` or a `PopupTrigger` goes onto the button that opens it, so the button
is described by the tooltip and the menu or popup opens as before. The trigger keeps an
`aria-describedby` or `aria-controls` of its own next to the popup's.

An open popup's content comes right after its trigger in the Tab order, though it is rendered at the
end of `<body>`: Tab from the trigger goes into a hover card, a focus popup or a Tooltip with a link,
and Tab from the last control of a popup goes on to the control after the trigger (Shift+Tab walks
back the same way; a Menu closes on Tab, as menus do). Focus goes back to the trigger when a popup
closes only if it was in the popup, so pointing at a trigger and away never moves focus. A popup
shown by keyboard focus stays open while the pointer passes over its trigger. The popup's scroll box
is a tab stop only while its content overflows and holds no control of its own.

```tsx
<Tooltip content="More actions">
  <Menu trigger={<IconButton aria-label="More"><MoreHorizontal /></IconButton>}>
    <MenuItem>Rename</MenuItem>
  </Menu>
</Tooltip>
```

### Card with sub-components

```tsx
<Card>
  <CardHeader>
    <Title>Settings</Title>
    <Badge success>Active</Badge>
  </CardHeader>
  <CardBody>
    <Text>Configure your preferences below.</Text>
  </CardBody>
  <CardFooter>
    <Button secondary>Cancel</Button>
    <Button filled>Save</Button>
  </CardFooter>
</Card>
```

With a part as its direct child, the Card drops its own padding and the parts carry the inset. That holds when the parts sit in a fragment, come from your own component or are rendered from a Server Component. A part nested inside another element does not count. An explicit `padding`, `paddingX` or `paddingY` on the Card keeps its own inset as well.

The parts of a Card or a Modal meet one inset apart: the body keeps its padding, the header drops its bottom padding and the footer its top padding, and the surface puts no gap between them. For a divider, add `borderB` to the header or `borderT` to the footer; a part with a line (or a `filled` part) keeps its padding on that side.

A Card or a Modal reads at a smaller scale than the page, and so do a `Popup` (not a `Tooltip`) and an `Accordion`'s content. A `Title` in the surface, in one of its parts or inside `Col`, `Stack`, `Row` or `Grid` wrappers, a `<form>` or a `<fieldset>` there (at any depth, such as a `Row` with an `Avatar` and a `Col` of name and role) is 18px on a 24px line by default (14/16/18/20/24px from `xs` to `xl` on 20/24/24/28/32px lines, the same at every width), and an unsized `Text`, `List` or `Blockquote` there is 14px, the size of `Text sm`. One with `xs`, `sm`, `lg` or `xl` keeps its size (`md` is the default, so it is 14px there too). A List nested in a `ListItem` and a `Text` inside a `Text`, `List` or `Blockquote` (an inline span) take the same size. Another element (a plain `<div>`) ends the panel scale for what is inside it. Text placed straight in the surface, without a `Text`, is 14px as well (the surface sets it on itself), but wrap card copy in `Text` so it takes the panel line height and the size props.

## Responsive Layout

VaneUI is **desktop-first**. Base styles target desktop. Use breakpoint props to adapt for smaller screens.

Every padded surface (`Section`, `Card`, `Stack`, `Container`, `Modal`, `Popup`, `Alert`) scales its
padding down on tablet and mobile, so a nested stack does not starve content on a phone. A `Card`
and a `Modal` pad 12 / 16 / 24 / 32 / 40px from `xs` to `xl` on a desktop, 12 / 16 / 20 / 24 /
32px on a tablet and 8 / 12 / 16 / 20 / 24px on a phone; a `Popup` and an `Alert` 8 / 12 / 16 /
20 / 24px on a desktop. A surface has 8 / 10 / 12 / 14 / 16px corners, an `Alert` tighter ones
(6 / 7 / 8 / 10 / 12px).
`Row`, `Col`, `Grid*` and `Container` default to `noPadding` and add nothing unless you opt
in. Prefer `Col` over `Stack` inside an already padded `Card` when you want no second inset.

```tsx
{/* Row on desktop, stacks to column on mobile */}
<Row mobileStack>
  <Card>Left</Card>
  <Card>Right</Card>
</Row>

{/* Row on desktop, stacks to column on tablet and below */}
<Row tabletStack>
  <Card>Left</Card>
  <Card>Right</Card>
</Row>

{/* Hide on mobile */}
<Col mobileHide>
  <Text>Desktop only sidebar</Text>
</Col>

{/* Hide on a laptop and below (< 1280px): shown only on wide screens */}
<Row laptopHide>
  <Text>Wide-screen toolbar</Text>
</Row>

{/* Show only below tablet (< 1024px): a menu button for small screens */}
<IconButton tabletShow aria-label="Menu"><MenuIcon/></IconButton>

{/* Full width on mobile, its fit width above */}
<Button mobileWFull>Get started</Button>
```

Breakpoints stack/hide **below** the width (exclusive): mobile < 768px, tablet < 1024px, laptop < 1280px. The boundary pixel itself (768/1024/1280) is the larger tier. In your own Tailwind classes the 1280px step is the `desktop` breakpoint (`desktop:` from it up, `max-desktop:` below it). `*Show` is the reverse of `*Hide`: the element shows only below the width and is hidden from it up. `*WFull` makes a component full width below the width and keeps its base width (`wFit` on a Button) above it. Hide and show are separate categories, so `mobileHide tabletShow` shows only between 768 and 1024px. Combining several `*Stack`, `*Hide`, `*Show` or `*WFull` props of one kind resolves to the widest = their union.

`*Stack` only affects **row-direction** components. It emits `flex-col`, so on `Col`/`Stack`/`Container`/`Section` (already column) it is a no-op — use it on `Row`.

Stacking a `Row` keeps its default `itemsCenter`, so the stacked children shrink to **content width** and center. For full-width stacked cards on mobile, add `itemsStretch` (or `wFull` on each child). Fit-width children such as `Button` and `Badge` keep their width either way; give them `mobileWFull` to fill the stacked row:

```tsx
<Row mobileStack itemsStretch>
  <Card>Full-width when stacked</Card>
  <Card>Full-width when stacked</Card>
</Row>
```

### Grid columns

`Grid2` to `Grid6` show fewer columns on smaller screens: below 1024px Grid3 shows 2, Grid4 2,
Grid5 3 and Grid6 4; below 768px Grid2 and Grid3 show 1, the others 2. These props change that:

```tsx
{/* stat cards: four across, two on a tablet, one on a phone */}
<Grid4 mobileCols1>
  {stats.map(stat => (
    <Card key={stat.label}><Text label>{stat.label}</Text><Text metric>{stat.value}</Text></Card>
  ))}
</Grid4>

{/* three short figures stay three across on a phone */}
<Grid3 noCollapse divided>
  <Col itemsCenter paddingY><Title>18</Title><Text sm secondary>Reports</Text></Col>
  <Col itemsCenter paddingY><Title>6</Title><Text sm secondary>Dashboards</Text></Col>
  <Col itemsCenter paddingY><Title>142</Title><Text sm secondary>Comments</Text></Col>
</Grid3>

{/* cards at least 16rem wide, as many as fit the grid, at most four */}
<Grid4 autoFit style={{ '--grid-min': '16rem' } as React.CSSProperties}>
  {plans.map(plan => <Card key={plan.id}>{plan.name}</Card>)}
</Grid4>
```

`mobileCols1` to `mobileCols3` set the columns below 768px, `tabletCols1` to `tabletCols4` those below
1024px. A phone shows no more columns than the tablet count, unless a `mobileCols*` prop sets its own.
Next to `noCollapse` or `autoFit` the set count wins on its screens.

`noCollapse` keeps the grid's column count at every width. `autoFit` lays the columns out by the
grid's own width instead of the screen's, so a grid in a sidebar or a narrow card fits it too:
columns at least `--grid-min` wide (12rem by default; set it on the grid or a parent), as many as
fit, never more than the grid's count, and one column when the grid is narrower than `--grid-min`.

## Size Props

All components support size props. Only one is active at a time. If two props of the same category are both set (e.g. `<Text xs lg>`, or `md` colliding with a spread), the canonical key order decides the winner — NOT JSX order — and dev builds log a console warning. Pass only one prop per category.

```tsx
<Text xs>Extra small</Text>
<Text sm>Small</Text>
<Text>Medium (default)</Text>
<Text lg>Large</Text>
<Text xl>Extra large</Text>
```

Defaults vary by component: most default to `md`, but the controls and the dense components default to `sm`: `Button`, `IconButton`, `Input`, `Textarea`, `Select`, `Field`, `Label`, `MenuItem`, `MenuLabel`, `NavLink`, `Tooltip`, `Badge`, `Table`, `Breadcrumb` and `SegmentedControl` (a bare `<Button>` or `<Input>` has 14px text). The controls are 24 / 32 / 36 / 40 / 48px tall from `xs` to `xl` (`Button`, `IconButton`, the fields, `NavLink`, `MenuItem`, `Avatar`), a `Chip` as tall as a `Badge` (16 to 32px), and their icons are a Button's (14 / 16 / 16 / 16 / 20px). A `Checkbox` or `Radio` is 14 / 15 / 16 / 18 / 20px, a `Spinner` 12 / 14 / 16 / 20 / 24px, and a `Badge` sets its text like a `Chip` of its height (11 / 12 / 14 / 16 / 18px); a `Tooltip`'s text grows at every size (11 to 15px). Inside a `Modal` a `ModalCloseButton` takes the size one step below the Modal's. `Icon` has its own scale: 12, 16, 20, 24 and 32px, 20px by default. Size controls font-size, padding, gap, and border-radius simultaneously via CSS variables. Do not use Tailwind size classes to override these.

## Appearance Props

One appearance per component. Controls text, background, and border colors.

```tsx
<Button>Primary (default)</Button>
<Button accent>Accent</Button>
<Button secondary>Secondary</Button>
<Button tertiary>Tertiary</Button>
<Button success>Success</Button>
<Button danger>Danger</Button>
<Button warning>Warning</Button>
<Button info>Info</Button>
```

A filled `warning` is a light amber under dark text, which shows little against the light page. Where that fill alone shows a state (the box or track of a checked `Checkbox`, `Radio` or `Switch`, a dot-only `Badge`, the selected segment of a `SegmentedControl`, the current, selected or open item of a filled `NavLink` or `MenuItem`), it draws a 1px edge in the warning ring color, and on a fill in the fill's text color. A selected segment keeps the ring color on a fill: it sits on the control's own track.

On a filled surface (a filled `Card`, `Section`, `Alert`) the fill decides the colors of whatever paints no surface of its own, so that they read on it. A component's appearance shows where the component paints a surface of its own:

- **Keeps its colors:** an outline or filled `Button`, `IconButton`, `Badge` (and its dot), `Chip`, `Code`, `Kbd`, `Mark`, `Avatar`, `SegmentedControl`, `Accordion` or field; a filled `NavLink` or `MenuItem` while it is current, selected or open; a filled `Text`, `Title`, `SectionTitle`, `PageTitle`, `Blockquote` or `ListItem`, which paints its fill (a filled `ListItem`'s marker, drawn outside the fill, takes the color an outline item's marker has there); an outline or filled `List` with `transparent={false}`, which paints its tint or fill; the box or track of a checked `Checkbox`, `Radio` or `Switch`; the open list of a `Select`.
- **Takes the fill's text color:** what paints no surface of its own, whatever its appearance: the typography, `Link`, `Label`, a `Field`'s messages, `Breadcrumb` and its separators, `MenuLabel`, a `Table` that is not filled and its `Caption`, a `Spinner`, the chevron and sections of a `ghost` field. A `filled` `Text`, `Title`, `SectionTitle`, `PageTitle` or `Blockquote` paints its fill, on a fill and on the page, so it keeps its colors; a `filled` `Label`, `List`, `MenuLabel`, `Caption`, `Spinner` or `ModalCloseButton` paints none, so it takes the text color an outline one has: its appearance's text color off a fill, the fill's text color on one (a `List` with `transparent={false}` paints its fill and keeps its own colors). What sits in it, or in a filled `NavLink` or `MenuItem` at rest, looks as it does in an outline one.
- **Takes the fill's text, hover and pressed colors:** any `ghost` component but a `Checkbox`, `Radio` or `Switch` (`Button`, `IconButton`, `Badge`, `Chip`, `Card`, `Mark`, a field, `Accordion`, `SegmentedControl`), a `ModalCloseButton`, and an outline `NavLink` or `MenuItem` (a filled one too while it is not current, selected or open). Under the pointer, pressed, selected or current it paints the fill's own steps, the colors a filled `Button` of the fill's appearance paints, so its text stays readable and its appearance does not show: `<Button ghost danger>Delete</Button>` and `<Button ghost>Cancel</Button>` look the same there, at rest, hovered, pressed and focused. A ghost `Accordion` keeps its dividers in its appearance's border color. For a destructive or colored action on a fill, use a component with a surface of its own: an outline or filled `Button` keeps its colors.
- **Rings, edges and marks:** the focus ring drawn around a control, `strongBorder`, the edges of a `Checkbox`, `Radio` or `Switch`, the line of a read-only or filled field (and of an outline field in the dark scheme) are the fill's text color in every appearance, and a `Progress` value is the fill's text color on a tint of it. A border (`borderB` on a `Row`, the line of a `Blockquote`) without an appearance is the line a `Divider` draws there, except in a `ghost` `Card`, where it is transparent; `strongBorder` or a `--border-color` of your own on the filled surface colors it instead. On a fill with dark text (a filled `warning`, a light seed) a `Divider` draws its line in that text's color, and in the light scheme so do the neutral lines of a `Table` that is not filled, of a `ghost` `Accordion`, and of a `Kbd` or `Code` with a `border`. In a filled `NavLink` or `MenuItem` while it paints its fill (current, selected, open, hovered, pressed or under a `glide` pill) a `Progress` takes the item's text color the same way; on the tint of an outline or ghost one it keeps its colors. A focus line or ring drawn on the control takes the color that reads on what it is drawn on: an outline field's line (on the field) and a segment's ring (on the track of an outline or filled `SegmentedControl`) keep the appearance's focus color; a filled field's line is its own text color, on its own fill; a ghost field's line and the ring of a ghost `SegmentedControl` sit on the fill and take the fill's text color, as does the halo around a ghost, filled or invalid field (a focused invalid field keeps its danger line, and its halo is at full strength). A `--focus-color` set on a field or segment itself still wins. An outline or ghost `NavLink`'s indicator follows the fill too: its mark is the fill's text color, and the rail of a `sharp` `indicatorStart` item the line a `Divider` draws on that fill; off a fill the mark is the accent mark color (derived from `--seed-accent` when one is set) whatever the NavLink's appearance. On a `filled` NavLink, which paints a fill of its own under the mark, the mark is the item's own text color, on the page and on a fill. A `Badge` with a dot and no text draws a 1px edge around the dot in the fill's text color (in a `NavLink` or `MenuItem` that paints its fill or tint, the item's text color), and so does a filled `warning` component that shows a state by its fill alone (above).

A surface that paints its own background inside the fill (an outline `Card` or `Alert`, a `Popup` rendered in place) starts over: what sits in it keeps its own colors, as in a `Card` on the page, and a fill inside it hands its text color on again. That holds two levels deep (a fill, an outline `Card`, a fill, an outline `Card`). A third fill inside those does not hand its text color on: the text and the ghost components in it keep their own appearance's colors, which can fall under 4.5:1 (an accent `Text` on the danger fill is 1.43:1), while focus rings, toggle edges and `Progress` still follow it. Do not nest fills more than two deep inside outline surfaces, or set the appearance of what sits in the innermost fill yourself, to one that reads on it.

Note: `Link` renders its blue link color by default (no explicit appearance). `Chip` defaults to `secondary` (not `primary`). Typography components (`Text`, `Title`, etc.) default to `inheritAppearance` (not `primary`).

## Variant Props

Controls whether colors are applied as background fill or as border/text only.

```tsx
<Button>Outline (default)</Button>
<Button filled>Filled background</Button>
<Button ghost>Ghost</Button>
```

`ghost` renders a transparent background with no border and appearance-colored text, plus a tinted background on hover and a further step when pressed, for low-emphasis actions. Every pressable item that tints under the pointer (a Button, a `NavLink`, a `MenuItem`, a linked `Card`, `Chip` or `Badge`, the Accordion row, a ghost or filled field, an option of the open `Select` list, the `ModalCloseButton`, a linked `BreadcrumbItem`, a segment that is not selected) moves its background the same OKLCH lightness step from what it paints at rest, in its own tint: 0.045 hovered and 0.08 pressed in the light scheme, 0.08 and 0.14 in the dark one, so the pressed step goes on beyond the hover step. Its text keeps 4.5:1 on both: where the step would take it lower, the text moves away from the background just enough. A browser without relative colors paints the tints instead. A `hoverable` Table row takes the hover step but is not pressable, so it has no pressed step. On a filled surface a ghost component (but a `Checkbox`, `Radio` or `Switch`) takes the fill's text, hover and pressed colors instead, so there its appearance does not show (see Appearance Props).

`outline` is the default for most components. Exceptions: `Checkbox`, `Radio`, `Switch` and `Tooltip` default to `filled`, and `Link` has no variant default (it renders as a link).

An appearance or variant on `Table` reaches its rows and cells, so set it once on the table: `<Table success>` colors the row rules and the header text, `<Table filled>` fills the table, its text follows the fill and its row rules take the divider color of a fill. A cell with its own appearance (`<Td danger>`) keeps it. A `Caption` renders outside the table's box, on what the table sits on, so the caption of a filled Table, in any variant, takes the text color of that surface (the page, a Card, a fill around the table), as a `Text` there would, and what sits in it (a `Link`, a `Text`, a ghost `Button`) takes the colors, hover and pressed steps and focus ring it would have beside the table; the caption of an outline or ghost Table is secondary text whatever the Table's appearance, and takes an appearance of its own (`<Caption danger>`).

## Shape Props

Controls border-radius. One per component.

```tsx
<Button>Squircle (default)</Button>
<Button rounded>Round corners</Button>
<Button pill>Pill / fully rounded</Button>
<Button sharp>No border-radius</Button>
```

`squircle`, the default shape of every component that is not a pill, draws `corner-shape: squircle`
corners at `--squircle-scale` (2.4) times the `rounded` radius: a smooth, soft curve. Browsers
without `corner-shape` (Firefox, Safari before 27.3) show it exactly like `rounded`. `rounded` draws
round corners at the plain radius. Set `--squircle-scale` to make the squircles tighter (1.8 reads
as round as `rounded`) or softer.

To make the whole library sharper or rounder, set `--br-scale` (1 by default) in your CSS instead
of giving every component a shape: it multiplies the corners of every component, and `pill` and
`sharp` keep their shape. A control (a Button, a field) already draws its squircle at half its
height at 1, so above about 0.84 the scale no longer changes a control: above 1 it rounds the
surfaces (a Card, a Modal, a Popup), below 1 it sharpens everything.

```css
:root { --br-scale: 0.5; } /* 0 for square corners; 2 makes the surfaces twice as round */
```

An `Img` that opens or closes a Card built from parts (`<Card><Img/><CardBody>...</CardBody></Card>`)
takes the Card's corners on that edge and is square where it meets the parts.

## Toggle Props

These are on/off switches. Check defaults before using — many are already true.

```tsx
{/* Layout toggles */}
<Card noGap>No gap between children</Card>
<Row gapSm>A fixed small gap at every size and width (gapXs–gapXl)</Row>
<Card aspectVideo>A 16:9 box (aspectSquare, aspectAuto)</Card>
<Card noPadding>No padding</Card>
<Card shadow>Add shadow</Card>
<Card noShadow>Remove shadow</Card>
<Card border>Add border</Card>
<Card noBorder>Remove border</Card>
<Row flexWrap>Allow wrapping</Row>

{/* Typography toggles */}
<Text fontBold>Bold text</Text>
<Text fontSemibold>Semibold text</Text>
<Text italic>Italic text</Text>
<Text underline>Underlined text</Text>
<Text uppercase>UPPERCASE TEXT</Text>
<Text fontMono>Monospace text</Text>
<Text textCenter>Centered</Text>
<Text textRight>Right-aligned</Text>
<Text srOnly>Read by screen readers, not shown</Text>
```

On a `Label` that wraps its control, `srOnly` hides only the label text: `<Label srOnly>Email <Input /></Label>`
keeps the field in view and named "Email".

## Text Alignment & RTL

Start/end-intent styling is logical by default: the List marker indent, the Blockquote accent border, and the ListItem icon margin use CSS logical properties, so they render identically in LTR and flip automatically under `dir="rtl"`.

Text alignment offers both modes:

- `textStart` / `textEnd` — direction-aware: start is left in LTR, right in RTL
- `textLeft` / `textRight` — physical: always that side, never flip

The components that show text (`Text`, the titles, `NavLink`, `MenuItem`, `MenuLabel`, `Th`, `Td`, `Caption` and a `Field`'s messages) default to `textStart`.

```tsx
<Text textStart>Aligns to the reading-direction start</Text>
<Text textEnd>Aligns to the reading-direction end</Text>
<Text textLeft>Always physically left, even under dir="rtl"</Text>
```

`Code` and `Kbd` are set apart from the sentence around them and read in the direction of their own first letter, so in right-to-left text `useTheme()`, `--fs-unit` and `Ctrl+/` keep their punctuation where it was written.

## Text Inside Boxed Components

Button, IconButton, Badge, Chip, MenuItem, MenuLabel, SegmentedControlItem, Alert and Tooltip render each run of their own text in a `<span class="vane-text-run">`, and NavLink renders its label in `vane-nav-link-label`. The stylesheet trims that span to the height of the capital letters, so the text sits in the middle of the component with any font. The size of the component does not change. Browsers without `text-box` (before Chrome 133, Safari 18.2, Firefox 154) render the text where the font's line box puts it.

```tsx
<Button><Save /> Save changes</Button>
{/* renders: <button><svg/><span class="vane-text-run"> Save changes</span></button> */}
```

- In tests, find a component by its role or class (`getByRole('button', { name: 'Save changes' })`). `getByText('Save changes')` returns the span, not the button.
- Text passed as an element (a translation component, a fragment, your own `<span>`) is not wrapped. Give your own span `className="vane-text-run"` to center it the same way.
- In the components whose text wraps (an Alert message, a Tooltip, a MenuItem, a MenuLabel) a token longer than the line, such as a URL or a key, breaks anywhere, so it stays inside the box; so does a `Link` or a `Label` outside a `Text`. Button, IconButton, Badge, Chip and Kbd keep their label on one line.
- Label renders each run of its own text in a plain `<span class="vane-label-text">`, which is not trimmed. The run takes in the inline elements within the sentence (`Code`, `Kbd`, `Mark`, `Link`, `<strong>`, `<em>`, `<a>` and the like, not a plain `<span>` or an icon), so `<Label row><Checkbox />Use <Code>xs</Code> here</Label>` is the control and one sentence that wraps as a paragraph.

## Anti-Patterns

### Don't use Tailwind classes for things VaneUI props handle

```tsx
// WRONG - Tailwind overrides
<Row className="flex items-center gap-4">
<Button className="bg-red-500 text-white rounded-full font-bold">
<Card className="p-4">
<Text className="font-bold text-center">

// RIGHT - VaneUI props
<Row>
<Button danger filled pill fontBold>
<Card>
<Text fontBold textCenter>
```

### Don't specify props that are already defaults

```tsx
// WRONG - redundant (these are already true by default)
<Row gap itemsCenter>
<Button primary outline fontMedium squircle padding insetRing>
<Card padding squircle gap border>
<Badge secondary pill fontMedium>
<Stack column gap padding>
<Link underline>

// RIGHT - just use the component
<Row>
<Button>
<Card>
<Badge>
<Stack>
<Link>
```

### Don't wrap Button or NavLink in Link for navigation

```tsx
// WRONG - nested interactive elements (accessibility violation)
<Link href="/docs">
  <Button>Documentation</Button>
</Link>

// RIGHT - Button supports href and as props
<Button href="/docs" as={Link}>Documentation</Button>

// RIGHT - or use NavLink for sidebar/header navigation
<NavLink href="/docs" as={Link}>Documentation</NavLink>
```

### Don't use Text or span as anchor — use Link

```tsx
// WRONG - Text is not a link component
<Text as="a" href="/about">About</Text>
<span><a href="/about">About</a></span>

// RIGHT - Link component with proper semantics and theming
<Link href="/about">About</Link>
```

### Don't use Button for navigation items — use NavLink

```tsx
// WRONG - Button is for actions, not navigation
<Button sm noShadow noInsetRing sharp justifyStart as={Link} href="/settings"
        className="w-full border-l-2">
  Settings
</Button>

// RIGHT - NavLink is purpose-built for navigation
<NavLink href="/settings" as={Link} active={isCurrentPage}>
  <Settings size={16} /> Settings
</NavLink>
```

### Don't use div wrappers when a VaneUI component exists

```tsx
// WRONG
<div className="flex flex-col gap-4 p-4">
  <div className="flex gap-2 items-center">

// RIGHT
<Stack>
  <Row>
```

### Don't hardcode colors

```tsx
// WRONG
<Button className="bg-green-500 hover:bg-green-600 text-white">

// RIGHT
<Button success filled>
```

### Don't use onClick on Card for navigation

```tsx
// WRONG - div with click handler, not accessible
<Card onClick={() => navigate('/page')}>

// RIGHT - renders as <a>, keyboard accessible
<Card href="/page">
```

### Don't mix className sizing with size props

```tsx
// WRONG - conflicting size systems
<Button lg className="text-sm p-1">

// RIGHT - pick one size
<Button sm>
```

## Margins

Layout components (`Card`, `Row`, `Col`, `Stack`, `Section`, `Container`, `Grid*`) **and block typography** (`Text`, `Title`, `SectionTitle`, `PageTitle`, `Blockquote`, `Link`) have size-driven external-spacing props — the margin scales with the size prop, like `gap`/`padding`. Block typography defaults to `noMargin` (it resets the browser's default block margin); opt in per element for document/prose rhythm:

```tsx
<Card margin>All-sides margin</Card>
<Section marginY>Vertical margin only</Section>
<Row marginX>Horizontal margin only</Row>
<SectionTitle marginT>Space above a heading</SectionTitle>
<Text marginB>Space below a paragraph</Text>
<Col noMargin>Reset margin</Col>
```

`marginT`/`marginB` cover top/bottom individually and **compose** — `marginT marginB` applies both (or use `marginY`); `noMargin` resets all sides and wins. Border side toggles compose the same way (`borderT borderL` applies both; `noBorder` resets and wins). `Link` is inline, so its vertical margins are ignored by CSS (only `marginX` takes effect). For the **inline sides** or an **exact value**, use `style` (`style={{ marginLeft: '1rem' }}`), or a class (`ml-4`/`mr-4`) in your own Tailwind build.

## Full-width children (Container / Section)

`Container` and `Section` align children on the cross axis (`itemsCenter` / `itemsStart`), so a child shrinks to its content width. To make a child fill the column, add `itemsStretch` on the parent (or `wFull` on the child):

```tsx
<Container itemsStretch>
  <Card>Fills the container width</Card>
</Container>
```

## Maximum width

`maxWXs`, `maxWSm`, `maxWMd`, `maxWLg` and `maxWXl` hold a component to 20, 24, 28, 32 or 36rem, and
`maxWProse` to about 80 characters of its own text, whatever its size prop. With `wFull` it still fills a
narrower box, such as a phone's screen:

```tsx
<Section minHDvh itemsCenter justifyCenter>
  <Card wFull maxWMd>
    <Title>Sign in</Title>
    <Field type="email" label="Email" />
    <Button filled>Continue</Button>
  </Card>
</Section>

<Text maxWProse>{article.intro}</Text>
```

They are on `Card`, `Row`, `Col`, `Stack`, `Section`, the Grids, `Text`, the titles, `Blockquote`,
`List`, `Input`, `Textarea`, `Select`, `Field`, `Alert`, `Accordion`, `Img`, `Skeleton`, `Progress` and
`Button`. A `Container` and a `Modal` take their maximum from their size prop. An `autosize` field
grows with its text up to the maximum.

## className Usage

`className` and `style` are for things VaneUI props don't cover (width, height, custom positioning, etc.). With the prebuilt `@vaneui/ui/css` a class works only when a VaneUI component uses it too, so give other values in `style`, or use your own Tailwind build (Option B):

```tsx
<Card className="w-full">Full-width card</Card>
<Input style={{ width: '16rem' }} placeholder="Fixed width" />
<Container className="max-w-3xl">Narrow container</Container>
<Row sticky primary style={{ zIndex: 10 }}>Sticky header</Row>  {/* sticks at top: 0 (set --sticky-top to clear a fixed bar); primary paints a surface so content doesn't show through */}
```

User `className` always wins over theme classes via `twMerge`. That holds at every width: a responsive component (`Section`, `Card`, `Stack`, `Container`, `Alert`, `Modal`, `Popup`, the titles) repeats its padding, gap and font size for tablet and mobile, and a class that overrides one of those values replaces all three, so in your own Tailwind build `<Section className="py-8">` keeps `py-8` on a phone, and so does a `py-8` given through the ThemeProvider's `extraClasses`. Override the whole value (`py-*`, `px-*`, `p-*`, `gap-*`, a font-size class): a one-sided class such as `pt-*` or `gap-x-*` still gives way to the theme below 1024px. Explicit responsive props (`mobileStack`, `tabletHide`, `mobileWFull`) and the Grid column collapse are not overridden by a class without a breakpoint.
