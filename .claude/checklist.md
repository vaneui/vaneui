# Change checklist

What a change to a component is checked against, by the test writer before the code exists and by
the reviewer before it merges. Each line is a place where a VaneUI bug reached users because no test
looked there. A line that does not apply is skipped with the reason.

- **Catalogue.** A new component, part, appearance or state has a recipe in
  `e2e/fixtures/catalogue/recipes.tsx` (or an `EXEMPT` entry with the reason);
  `catalogue-coverage.test.tsx` fails until it does, and `e2e/catalogue.spec.ts` then runs every
  sweep below on it.
- **Text contrast.** 4.5:1 for text in every appearance and variant, on the light page, the dark
  page, a dark Card and each filled Card. A disabled component is exempt; a read-only one is not.
- **Non-text contrast.** 3:1 for the edge of a field or toggle, a focus ring, a selected or checked
  mark, against what is next to it, on a fill too.
- **Phone.** 320 and 375px with long content (a 40-character label, an unbroken token): nothing
  runs out of its box and the page does not scroll sideways.
- **Nesting.** The same assertion one wrapper deeper (a `Col`, `Row` or Card part between the parent
  and the child it styles).
- **Context.** Inside a `ThemeProvider` with `themeDefaults`, inside `Field` and `Label` (size, id,
  invalid, disabled), in a Card or Modal panel, in a portal.
- **Keyboard.** Real Tab and Shift+Tab through it, into and out of anything it opens; a visible
  focus ring in light, dark and on a fill; Escape and the arrow keys where they apply.
- **States.** disabled, read-only, invalid (the prop and `:user-invalid`), checked, indeterminate,
  active, current, open, loading: each looks different from the base on screen and in forced colors,
  and the native attribute matches the prop. A state set only by a prop (no theme category) is a
  recipe state; `catalogue-coverage.test.tsx` fails until it is. Two exceptions, the maintainer's
  choice: a read-only toggle keeps the colors of an editable one (aria-readonly and the default
  cursor carry it), and a read-only field looks like an editable one in forced colors, as the
  browser draws native fields.
- **Forced colors.** In a Windows contrast theme every state, edge and focus still shows (light and
  dark system palettes).
- **Print.** Text reaches 4.5:1 on paper; anything a background shows (a fill, a check, a value)
  prints with `print-color-adjust: exact`.
- **Right to left.** Under `dir="rtl"` the component is the mirror image of itself; start/end props
  and logical properties, never left/right.
- **Edges.** Anything that floats (Popup, Menu, Tooltip) at the screen's edges and corners, and in a
  scrolled page.
- **Server markup.** Renders on the server with the same markup as the first client render (no
  hydration warning), and nothing reads `window` during render.
- **Engines.** CSS that one engine lacks (anchor positioning, `base-select`, `corner-shape`,
  `calc-size()`) has a fallback, and the spec that tests it is in `CROSS_ENGINE_SPECS`.
- **Docs.** `CLAUDE.md`, `.claude/rules/component-usage.md` and the docs page say what the component now
  does; a claim about a browser names the version. The CHANGELOG entry says it in one or two plain
  sentences for someone who uses the library (`CONTRIBUTING.md`, "Adding an entry"); measurements, color
  values and browser versions go in the pull request.
- **Comments.** One line of 120 characters at most, saying why, and only where the code cannot
  (`npm run check:comments`). No history and no retelling of the code or the test name.
