# CLAUDE.md

## Project Overview

VaneUI (`@vaneui/ui`, v1.15.0) is a React component library with 40+ customizable React components (50+ named exports including sub-components). Built with TypeScript, React 19, Tailwind CSS v4, and Rollup. Uses a boolean props API (`<Button primary lg filled>`) and CSS variable-based theming via `ThemeProvider`.

## CRITICAL: Verification After ANY Code Change

**After making ANY code changes** (new features, bug fixes, refactoring, import changes, theme updates, etc.), you MUST run the full verification pipeline. Do NOT report work as complete until all checks pass.

```bash
npm run type-check    # TypeScript type validation
npm run lint          # ESLint — zero errors required
npm test              # Jest — all tests must pass
npm run build         # Full build (includes type-check + lint + rollup + CSS)
npm run test:e2e      # Playwright e2e tests (after visual/CSS/theme changes, new components, or before publishing)
```

**`npm run build` is the most comprehensive check** — it runs type-check, lint, rollup bundling, and CSS generation. If build passes, type-check and lint also passed. However, it does NOT run tests, so always run `npm test` separately.

**E2e tests** validate computed CSS styles in a real browser (color inheritance, font-size scaling, border rendering). Run them after any visual/CSS/theme changes, when adding new components, or before publishing.

**Common pitfall**: `tsc --noEmit` (type-check) can pass while runtime tests fail due to circular dependencies. Always run BOTH type-check AND tests.

## Component Implementation Workflow

When creating or modifying components, **ALL steps below must be completed**. Use the `component-implementation` agent for guidance or `pre-commit-checker` agent to verify.

### Required Steps for New Components

1. **Create Component**
   - Component file: `src/components/ui/{component}/{Component}.tsx`
   - Theme files: `src/components/ui/{component}/{Component}Theme.ts` + `default{Component}Theme.ts`
   - Add categories to `src/components/ui/props/keys.ts` if needed
   - **Key Type Pattern**: Define keys in `ComponentKeys`, export Key type from `keys.ts`, theme files import from `../../props`

2. **Integrate with Theme System**
   - Update `src/components/themeTypes.ts` (import, ThemeProps) and `src/components/defaultTheme.ts` (defaultTheme); ThemeDefaults/ThemeExtraClasses derive from ThemeProps
   - Update `src/index.ts` (export component and props type)

3. **Write Tests (REQUIRED)**
   - Create `src/components/tests/{component}.test.tsx`
   - Test: default rendering, size variants, appearance variants, variant modifiers, shape variants, ref forwarding, prop leak prevention, className merging, tag switching (if applicable)
   - **Add to `componentThemeCoverage.test.ts`** — every component with categories + theme must have an entry in this test file to validate that all category keys have theme mappers and all boolean defaults have handlers. See `.claude/rules/testing.md` for details.
   - See `.claude/rules/testing.md` for patterns

4. **Add Playground Examples (REQUIRED)**
   - Add visual examples to `playground/src/App.tsx` showcasing the new/changed component
   - Include: default usage, size variants, appearance variants, key props, real-world context
   - Follow the existing section pattern: `Divider` + `SectionTitle` + multiple `Card` examples
   - **Cleanup**: Before adding new sections, remove or condense older examples so `App.tsx` stays focused (~3-5 sections, ~500 lines). It is a living showcase, not an append-only log.
   - See `.claude/rules/playground-examples.md` for patterns

5. **Add E2E Fixtures & Tests**
   - Add test fixtures to `e2e/fixtures/test-fixtures.tsx` with `data-testid` attributes
   - Add e2e spec in `e2e/` validating computed CSS styles (see `.claude/rules/e2e-testing.md`)
   - Cover the four places where bugs shipped before (see "Done means four fixtures" in `.claude/rules/e2e-testing.md`):
     **phone** (its everyday use with long content in `e2e/fixtures/phone-fixtures.tsx`, checked at 320 and 375px),
     **dark** (every appearance and variant that shows text in `e2e/fixtures/contrast-fixtures.tsx`, checked on the light page, dark page, dark Card and filled Cards),
     **nested** (the same assertion one wrapper deeper: in a `Col`, `Row` or `Card` part inside the parent that styles it),
     **edge** (anything that floats or follows the pointer at the screen's edges and corners)

6. **Verify (ALL must pass)**
   ```bash
   npm run type-check    # TypeScript
   npm run lint          # ESLint — zero errors required
   npm test              # Jest — all tests must pass
   npm run build         # Full build
   npm run test:e2e      # Playwright e2e tests
   ```

**Work is NOT complete until tests are written and all verification passes.**

### Agent Delegation (REQUIRED)

When a task matches an agent's trigger below, you **MUST** delegate to that agent. Do not perform the work inline when a matching agent exists.

| Task Pattern | Agent | Why |
|-------------|-------|-----|
| Creating new components or full implementation workflow | `component-implementation` | Guides all required steps end-to-end |
| Before committing any code changes | `pre-commit-checker` | Runs type-check → lint → test → build gate |
| After writing or modifying tests | `test-runner` | Runs Jest + reports results efficiently (haiku) |
| Auditing component completeness (theme, tests, exports) | `component-auditor` | Validates all layers are wired correctly |
| Debugging component rendering, prop, or styling issues | `debugger` | Traces 3-layer prop system end-to-end |
| Debugging theme/CSS variable issues specifically | `theme-debugger` | Specializes in CSS variable chain and theme inheritance |
| Reviewing code quality, patterns, security | `code-reviewer` | Cross-layer review with VaneUI conventions |
| Writing the tests for a change to `src/`, before its code | `test-writer` | Spec-first tests from the ask and `.claude/checklist.md`; edits tests only |
| Writing the code that makes those tests pass | `implementer` | Cannot edit tests |
| Gate before a merge to `main` and before `prod` | `reviewer` | Read-only, fresh context; its verdict is the review record |

**Exception:** Do not delegate tasks completable in 1-2 tool calls (reading a file, checking a type, small inline edit).

## Commands

- `npm run build` — Full build (type-check + lint + rollup + CSS generation to `dist/`)
- `npm test` — Jest test suite (ts-jest, jsdom)
- `npm run test:e2e` — Playwright e2e tests (visual & computed style validation)
- `npm run test:e2e:ui` — Playwright interactive UI mode
- `npm run test:e2e:shard -- 3/12` — one of n even shares of the browser tests, as each CI job runs them
- `npm run check:push` — the Firefox, Safari and React 18 tests; a push needs them (see "Before a Push")
- `npm run playground` — Dev server with CSS hot reload
- `npm run build:css:ui` — Tailwind CLI for component styles, then the class fallbacks (`scripts/writeClassFallbacks.ts`)
- `npm run build:css:vars` — Tailwind CLI for CSS variables, then the same script, which makes its selectors pass over the fallback names and see a background of the app

## Before a Push

Most failed runs in GitHub Actions came from a bug only Firefox or Safari has, seen there for the first
time and then fixed one push at a time, and from unfinished work that was pushed. So:

1. **Push finished work only.** A test goes up in the same push as the code that makes it pass: commit
   the test writer's work on its own, but push it with the implementer's. No debug probes in a pull
   request that is ready for review.
2. **Commit, then run `npm run check:push`.** It runs the unit tests on React 18 and every Firefox and
   Safari spec, with CI's retries and workers. Fix everything it finds before you push, not one failure
   per push. The browsers come from `npx playwright install --with-deps firefox webkit`.
3. **The pre-push hook holds you to it** (`.githooks/pre-push`, turned on by `npm install`). It refuses a
   commit whose code, tests or dependencies the check has not passed on. A change to the docs or the
   version alone goes through, and so does code that is on `main`. Merging `main` into a branch
   brings new code, so run the check again.
4. **Keep a pull request a draft until it is finished.** CI skips the tests of a draft and runs them when
   it is marked ready for review; until that run ends, "skipped" does not mean passed.
   `git push --no-verify` is for unfinished work on a branch with a draft or no pull request, never for
   `main`, `prod` or a pull request that is ready.

A test that passes only on a retry is a bug: find what it reads too early (a color or a box in the middle
of an animation, a listener that is not attached yet) and fix it.

## Release Policy

Releases run off branch pushes, so the branch you push decides what ships:

- `git push origin main` — runs the full CI gate, and publishes a **pre-release (alpha)** while the version in `package.json` is not on npm yet. After a stable release, pushes to `main` publish nothing until the version is bumped: npmjs.com shows the README only while the newest publish is the `latest` one, so an alpha published after a stable release would leave the package page without its README.
- `git push origin main:prod` — publishes the **stable** release, tags it, and cuts the GitHub release. It needs the reviewer's
  record of that version, `.claude/reviews/<version>.md` (see "Three Roles" below).

**Only a patch bump may be released without asking.** In `X.Y.Z`, that is `Z` — the third
number. Bumping `Y` (minor) or `X` (major) requires explicit approval from the maintainer
first.

When a change warrants a minor or major under the versioning rules at the top of
[CHANGELOG.md](./CHANGELOG.md) — additive props/components, or a change to an existing prop
name, default, or rendered element — implement it, verify it, and push `main` as normal, then
**stop and ask** before bumping the version and pushing `main:prod`. State what the change is
and why it is not a patch, and let the maintainer choose the number.

Do not reclassify a genuine minor as a patch to avoid the question. The CHANGELOG's rules
still decide what the bump should be; this policy only decides who authorises it.

## Fixing a Bug: Fix the Family

A bug is rarely alone. Of the 178 bugs found in the November and December reviews, 30 were the same
mistake found again in a sibling: a `white-space: nowrap` label that cannot shrink on a phone (8),
a style that stops one wrapper deep (4), a color that fails in one more appearance, variant or
surface (13), a component that ignores the `Field` or `Label` around it (6). Before closing a bug:

1. **Name the mistake, not the component**: the default, the selector, the prop or the token that
   was wrong (`whitespaceNowrap` with no way to shrink; a `> *` selector that stops at one level;
   a text token that is only checked on the page color).
2. **Search for it everywhere**: grep the defaults files, `rules.css` and the class mappers for the
   same default, selector or token, and list every component that has it.
3. **Fix or test each one**: fix the siblings in the same change, or add a fixture that shows they
   are fine. Each one gets a test that fails without its fix.
4. **Say so in the CHANGELOG**: one short entry for the family, naming the components it touched.

## Three Roles: Tests, Code, Review

A change to `src/` is written by three agents, each in a fresh context with only the tools its job
needs, because one agent that writes the code, its tests and its checklist shares its own blind
spots with all three:

1. **`test-writer`** writes the tests first, from the ask and `.claude/checklist.md`, and shows that
   each fails on the current code. It edits test files only (`src/**/tests`, `*.test.*`, `e2e/`).
2. **`implementer`** makes those tests pass. It cannot edit a test, a fixture or a snapshot; a test
   it thinks is wrong goes back to the test writer.
3. **`reviewer`** reads the diff against `.claude/checklist.md` in a fresh context, runs the checks
   and returns a verdict. It is read-only. A merge to `main` waits for its `pass`; so does `prod`.

`.claude/hooks/role-guard.mjs` holds each role to its files. As a `PreToolUse` hook in each agent's
frontmatter it refuses the plain ways to write outside the role's files (the edit tools, redirects,
`cp`, `mv`, `rm`, `sed -i`, `tar`, `rsync`, editors; a folder as a whole only when every file in it
is the role's; a glob by the files it matches now; a path or a command named only when the command
runs, and the files `xargs` adds), git commands that change history, `gh` and `curl` calls that
change GitHub (also through `npx`, `npm exec`, `find -exec` and the other wrappers), package installs
(`npm ci` and a bare `npm install` too), more writing commands (`sort -o`, `sponge`, compressors,
archivers, `awk -i inplace`) and `--fix` runs. The test configuration belongs to the test writer, and no role edits the gate itself
(everything under `.claude` but the rules, `.mcp.json`, `.github/`, the release check, `.npmrc`,
any `.gitattributes`), nor `node_modules`. Start a role at the repository root: its
hook runs `node .claude/hooks/role-guard.mjs` from there and refuses every call when it cannot run.

A script can still write anywhere, so the main session checks each role's work with one copy of the
guard, taken from `HEAD` before the first role, which no role can change, and commits that role's
work on its own right after:

```bash
git fsck --no-dangling --no-progress  # must print nothing: a rewritten object changes what git show returns
guard="$(mktemp -d)/role-guard.mjs"
git --no-replace-objects show HEAD:.claude/hooks/role-guard.mjs > "$guard"
[ "$(git hash-object "$guard")" = "$(git rev-parse HEAD:.claude/hooks/role-guard.mjs)" ] && sha256sum "$guard"
node "$guard" snapshot                # before each role, with nothing uncommitted; prints a digest
node "$guard" verify code <digest>    # after it (tests, code or review)
```

The copy sits in the temporary directory, where roles may write, so `sha256sum "$guard"` must print
the first sum again before every `snapshot` and `verify`. `snapshot` refuses a tree with uncommitted
changes or an object store that fails `git fsck`, and empties the caches the checks read
(`*.tsbuildinfo`, `.eslintcache`, `.cache`, the caches in `node_modules`, and Jest's and tsx's caches
in the temporary directory), so the next role and the reviewer run the checks without
anything a role left there.

`verify` first compares, without running any program, what git runs or reads (the git program the
snapshot found on `PATH`, and everything under `.git` but objects, refs and logs: config, hooks,
info, a merge or rebase left in progress), the files outside the repository that git, npm, the shell
and Claude Code read (git's and npm's global settings and the files they include, shell startup
files, Claude settings, agents, skills, commands, hooks and `CLAUDE.md` files in the home folder and above
the repository, the programs on `PATH`), the work tree and the root `node_modules`. Only when none of
those changed does it run git, by that program's absolute path with fsmonitor and hooks off, for the
index, every ref (replace refs too), `git fsck` and the git status of the checkouts next to this one.
It hashes every file of the work tree, tracked, untracked and ignored alike, a `node_modules` below
the root too, so neither git's stat cache, an index flag nor a `.gitignore` hides a change from it,
and it lists a new file that git ignores. It compares the root `node_modules` package by package
from the size, change time and mode of each file, and the `scripts` of `package.json`. It leaves out
`.git`, log files and the caches. In what the checks write (`GENERATED` in the guard, the coverage and
test reports) it hashes only the files a check loads from anywhere: a test or a mock there fails, and
the rest are listed. It lists apart, for the main session to read: a file the build rewrites
(`BUILD_OUTPUTS`, kept only when the change is meant), the files that steer the checks and the roles
(`CLAUDE.md`, `package.json`, `package-lock.json`, `.claude/rules/`) and a change in the git status
of the checkouts next to this one. It does not see other files outside the repository, a process a
role left running or a push. The roles run with the session's credentials,
so this is a guard against a role straying from its job, not a sandbox. The main session hands the
work from one role to the next and does not write the code or the tests itself.
`node --test .claude/hooks/role-guard.test.mjs` tests the guard. Changes to tests, docs or tooling alone skip the implementer.

**Before prod**, the reviewer reads everything the version ships (`<previous tag>..HEAD`) and its
verdict is saved word for word as `.claude/reviews/<version>.md`. `npm run check:review` (a step of
`npm-publish-stable.yml`) refuses to publish without that record, without `Verdict: pass`, when its
`Range:` does not run from the previous release (the highest stable version below this one on npm,
and its tag) to the reviewed commit, or when anything but the release files (the CHANGELOG, the README, the review records
and the `version` fields) changed after the commit it names. The record holds exactly one `Commit:`
line with the full 40-character id, one `Verdict:` line and one `Range:` line. The workflow runs the
check in a job of its own before anything of the release commit runs (no install, test or build),
with Node and git alone, and only when the check is the same file in the reviewed commit; publishing
waits for that job. A release commit that rewrites the workflow itself still runs its own workflow:
a branch ruleset on `prod` on GitHub is what stops that. Merges to `main` are made locally, so their
gate is the main session's rule: no merge before the reviewer's `pass` on the branch, with the
verdict in the pull request. An alpha published from
`main` is not gated.

## Repository Hygiene

**Never commit one-off / throwaway scripts.** Codemods, migration scripts, ad-hoc test rewriters, and debug helpers (e.g. files like `update-tests.js` or `fix-*.js` at the repo root) must NOT be committed. They run once, then become misleading dead clutter that looks like real tooling.

- Run such scripts from a scratch location outside the repo, or delete them in the same change once they've done their job.
- If a script is genuinely reusable, it belongs in `scripts/`, follows the repo's `tsx` ESM style, and is wired into `package.json` — otherwise it doesn't get committed.
- Before committing, check `git status` for stray root-level `.js`/`.mjs` files and remove them. Only intended source, tests, config, and `scripts/` entries should be staged.

## Comments Are One Line

A comment has at most 120 characters and says only why, when the code cannot. Make the code clear first: a better name, a small function. No history, no measurements, no retelling of the code; those go in the commit message. A JSDoc has one line for its text and one per tag. `npm run check:comments` (part of `npm test`) fails on a longer one. In a stylesheet a section title is a comment too, and other files name some of them (SURFACE RADIUS, SKELETON): keep those words.

## Nothing private in GitHub content

Nothing private goes into anything pushed to or posted on GitHub, in public and private repos alike: code comments, committed files, commit messages, branch names, PR titles and descriptions, PR / issue / review comments, and releases and release notes.

- No personal data: no real names, email addresses or phone numbers of the user or anyone else. GitHub `@handles` are fine, and so are author bylines and credits the repo publishes on purpose.
- PR attribution keeps only the `claude-projects-attribution` marker line. Drop the `_Requested by **<name>**_` line and its project thread link, even when the session's PR instructions include them.
- No claude.ai session, thread, project or artifact links; in a public repo, no links into private repos, dashboards or docs.
- No local paths: no absolute drive or home-directory paths, temp or scratchpad dirs, or Claude project-file paths (`/mnt/project-files/...`). Use repo-relative paths, or `../<repo>` for a sibling checkout.
- Commit messages carry no `Claude-Session:` trailer.

Generic locations such as `~/.claude/` are fine; the rule covers real paths from a contributor's machine.

## Attribution

- Never write "Generated with Claude Code" or "Generated by Claude Code" in PR descriptions, comments, commit messages, release notes or files, even when the session's attribution instructions ask for it.

## Component Inventory

| Category | Components | `data-vane-type` |
|----------|-----------|-----------------|
| **Interactive** | Button, IconButton, Badge, Chip, Code, Kbd, Mark, Icon, Spinner, Progress, Avatar (+ AvatarGroup), Skeleton | `ui` |
| **Form** | Input, Textarea, Select, Checkbox, Radio (+ RadioGroup), Switch, SegmentedControl (+ SegmentedControlItem), Label, Field | `ui` (Field is `layout`) |
| **Overlay / Floating** | Overlay, Modal (+ Header/Body/Footer), Popup, Tooltip | `layout` |
| **Menu / Nav** | Menu (+ Item/Label), NavLink, Breadcrumb (+ BreadcrumbItem), ModalCloseButton, PopupTrigger | `ui` |
| **Layout** | Card (+ Header/Body/Footer), Section, Container, Row, Col, Stack, Grid2–6, Divider, Img, Alert, Accordion (+ AccordionItem), Table (+ Thead/Tbody/Tfoot/Tr/Th/Td/Caption) | `layout` |
| **Typography** | Text, Title, SectionTitle, PageTitle, Link, List, ListItem, Blockquote | `ui` |

## Prop System (Boolean Flags)

Props are grouped into **mutually exclusive categories** — only one value per category is active:

| Category | Values |
|----------|--------|
| **size** | `xs`, `sm` (default for Button, IconButton, Input, Textarea, Select, Field, Label, NavLink, MenuItem, MenuLabel, Tooltip, Badge, Table, Breadcrumb, SegmentedControl), `md` (default for others), `lg`, `xl` |
| **appearance** | `primary`, `accent`, `secondary`, `tertiary`, `success`, `danger`, `warning`, `info` |
| **variant** | `filled`, `outline` (default), `ghost` |
| **shape** | `pill`, `rounded`, `sharp`, `squircle` (the default of every component that is not a pill or sharp; `corner-shape: squircle` at `--squircle-scale` (2.4, `tokens.css`) times the rounded radius where supported, else exactly `rounded`; `vane-squircle rounded-(--br-squircle)`, SQUIRCLE in `rules.css`) |
| **display** | `flex`, `inlineFlex`, `block`, `inline`, `grid`, etc. |
| **flexDirection** | `row`, `column`, `rowReverse`, `columnReverse` |
| **fontWeight** | `fontThin` through `fontBlack` |
| **textAlign** | `textLeft`, `textCenter`, `textRight`, `textJustify` |

Additional toggle props: `gap`/`noGap` (`gapXs`–`gapXl` fix the step at every size), `padding`/`noPadding`, `shadow`/`noShadow` (`shadowXs`–`shadowXl` fix the size), `insetRing`/`noInsetRing`, `border`/`noBorder`, `underline`, `uppercase`, `italic`, `fontBold`, `fontSemibold`, `fontMono`, `transparent`, `responsiveSizing`, `sticky`, `flexWrap`, `itemsCenter`, `justifyBetween`, `srOnly` (typography and Label; a Label around its control hides only its text; on Checkbox, Radio and Switch it hides the whole control and the input stays in the tab order), `textBalance`/`textPretty` (text-wrap, on the typography), `flex1`/`flexAuto`/`flexNone`/`noShrink` on the typography and Divider, `truncate` and `minW0` on Code, `alignSelf*` on Input, Select and Textarea (the wrapper of a sectioned Input and of a Select), etc. Truncated and clamped text (Text, Title, SectionTitle, PageTitle, Blockquote, ListItem, Link, Label and the NavLink label) keeps the accents above its first line, half the font size of room, and its margin, padding and painted box (TRUNCATED AND CLAMPED TEXT in `rules.css`): a truncated line (a NavLink label and a segment's run too) clips only across (`overflow: clip visible`); a clamp clips past its box with `overflow-clip-margin`, and without it (Safari) clips only across; on both paths it hides the lines below with a clip path and takes `contain: layout`, so they add no scroll room and the clamp has no baseline for `itemsBaseline`. A focused clamp clips at its own box while it has focus, so its ring shows whole outside it and nothing hidden shows; while a control inside it has focus the clip path reaches out at the top and the sides for that ring, never below the box.

Layout extras: Grid2–6 drop to fewer columns below 1024px and 768px (Grid2 2→1, Grid3 3→2→1, Grid4 4→2, Grid5 5→3→2, Grid6 6→4→2, the `max-tablet:`/`max-mobile:` classes in each theme); `noCollapse` keeps the count at every width and `autoFit` fits columns at least `--grid-min` (12rem) wide into the grid's own width, at most N (`GridColumnsClassMapper`, the track lists `--vane-grid-all`/`--vane-grid-fit` on `.vane-grid` in `rules.css`). `divided` (Grid2–6: 1px lines around and between the cells instead of the gap, as outlines; Row, Col and Stack: a 1px line between the children instead of the gap, the start border of every child after the first, `FlexDividedClassMapper`, direction- and `*Stack`-aware), `minW0` (`min-w-0`) and `minHDvh` (`min-h-dvh`) on Row, Col, Stack, Card, Grid, Section and Container, `hDvh` (`h-dvh`, next to `hScreen`) wherever the height props are, `cursor*` on Row, Col, Stack and Card, `tabularNums`/`proportionalNums` (font-variant-numeric, inherited) on the typography, Badge, Table, Th, Td and those layout boxes, `strongBorder` (border in the appearance's strong color), `pointerEvents*` and `whitespace*` on layout components. NavLink takes `indicatorStart` or `indicatorBottom` (accent mark when active or `aria-selected`; on a `filled` item, whose fill is under the mark, the item's own text color; on a fill an outline or ghost item's mark is the fill's text color and its rail the fill's divider line, `--vane-fill-divider`): on a `sharp` item edge shadows (a start rail with a 2px mark, or a bottom bar); on any other shape a straight bar inside the item, drawn as a background image by the marker classes `vane-indicator-start-bar` / `vane-indicator-bottom-bar` (NAVLINK INDICATOR BARS in `rules.css`), because an edge shadow bends with the corner. `glide` on Row and Col draws one pill for the NavLinks that are its direct children: it slides to the link under the pointer or keyboard focus and rests on the current one (`aria-current="page"` or `aria-selected`), in each link's own tint; the links' own tints turn transparent and their rails, bars and focus rings stay; a current link the pill leaves for a hovered or focused one paints nothing, and a filled one takes the text of a filled link at rest. Two anchor layers in `rules.css` (`.vane-glide`), inside `@supports (anchor-name: --a)`; a popup on a link keeps the pill's anchor through `--vane-anchor-name` (`utils/anchorName.ts`). `aspectSquare`/`aspectVideo`/`aspectAuto` on Img, Card, Row, Col and Stack.

Component extras: Accordion/AccordionItem on native `<details>`: items share a generated `name` (so one stays open) unless `multiple`; `title`, `defaultOpen`, controlled `open` + `onOpenChange(open)`, `disabled`; the height animates through `::details-content` where `interpolate-size` is supported too (Chrome 131; Safari and Firefox open at once), and the content clips only while it moves (`overflow-y` steps to `visible` at the end of the opening transition), so the accents of its first line and a focus ring at its top show. SegmentedControl takes `value`/`defaultValue`/`onChange`/`name`/`disabled`/`readOnly`/`required`/`invalid` like RadioGroup, and a segment's `className` and `style` go to its `<label>` while `ref` and the other attributes go to its radio. With anchor positioning the control draws the selected surface as its sliding `::before` (anchor `--vane-segment`, scoped to the control) and the selected segment turns transparent; a segment with its own appearance, size, variant or shape, or a disabled one, paints itself (rules in `@supports (anchor-name: --a)` in `rules.css`). `prefix`/`suffix` on Input (Select takes `prefix`; Field passes both to the control it renders), `autosize` on Textarea (height), Input and Select (width: content width up to the container, the wrapper fits the field; `AutosizeWidthClassMapper` drops the base width class), Textarea `resizeY` (default)/`resizeX`/`resize`/`resizeNone`, Table `striped`/`hoverable` (a filled Table's `Caption`, outside the table's box, takes the text color of the element that holds the Table, `--vane-caption-ink`, as a Text there would, in any variant, and starts over as a painted outline surface on a fill does: it takes back what holds the Table, the `--vane-caption-*` variables, so what sits in it is drawn as beside the Table; an outline or ghost one the Table's), table cell alignment `alignTop` (default)/`alignMiddle`/`alignBottom`/`alignBaseline` on Table, Thead, Tbody, Tfoot, Tr, Th and Td (each sets `--vane-cell-align`, which `.vane-table-cell` reads in `rules.css`, so the nearest one wins; `.vane-table` resets it to top for a nested table), Badge `dot` (a dot before the text 6 / 6 / 7 / 8 / 9px and a dot-only Badge 7 / 8 / 9 / 10 / 11px from `xs` to `xl`, half and 0.625 of its text rounded to whole pixels by `round()`, BADGE DOT SIZE in `rules.css`; with no text the Badge is the dot, and its inset ring is the dot's 1px edge, so the dot reaches 3:1: the fill's text color on every fill in every appearance, the item's text color on a NavLink or MenuItem while it paints its fill or tint (current, selected, open, hovered, pressed, under a `glide` pill: `--vane-item-ink`, which a Progress there reads too), the warning edge around a filled warning dot elsewhere, transparent otherwise; BADGE DOT EDGE in `rules.css`), Progress `indeterminate`. Text roles (`textRole` category, on `Text` only, `TEXT_CATEGORIES`): `lead` (lg secondary), `label` (sm fontMedium), `caption` (xs secondary), `metric` (xl fontSemibold tabularNums). `ComponentTheme.resolveExtractedKeys` expands the role into the keys of their categories (`TEXT_ROLES` in `props/textRoles.ts`, `ROLE_CATEGORIES` in `ComponentTheme.tsx`), after the props and defaults are resolved: a prop of the same category on the element wins without a warning, and two roles warn like two keys of any category.

Scroll effects (CSS scroll-driven animations behind `@supports`, no script; the SCROLL EFFECTS section of `rules.css`, registered properties prefixed `--vane-`): Mark `scrollHighlight` sweeps its highlight in on a `view()` timeline (full highlight without support or with reduced motion). Progress `scrollProgress` fills with the page scroll (`scroll(root block)`), needs no `value`, renders `aria-hidden` with no role or value, and is hidden without support. `scrollShadow` on Section, Container, Row, Col, Stack and Card (not Grid) fades `--scroll-shadow` (the md layout shadow) in over the first 32px of page scroll, keeping the component's own box-shadow; none without support. `scrollFade` on Col, Stack, Row, Card, ModalBody and Popup (Menu dropdowns by default, `menuPopupDefaults`) masks the scroll box's edges on a `scroll(self)` timeline (inline axis on a row, the Popup's inner `.vane-popup-scroll`), `--scroll-fade-size` long (1.5rem); the box needs a height and overflow; no fade without support.

Loading placeholders: `skeleton` on any component sets `data-skeleton`, `aria-busy` and `inert`; the unlayered SKELETON rules in `rules.css` then draw it and every component inside it as a placeholder (text as line-through bars, the box components as solid shapes, containers keep their surface). The pass-down is CSS only, so children carry no attribute. An empty text component draws one default bar (`random(8ch, 16ch)` per element, 12ch without `random()`; `--skeleton-text-width` sets one length) and an empty Button, Badge, Chip, Code, Kbd or Mark the room of a 6ch label (`--skeleton-label-width`), so no filler text is needed. `Skeleton` is the plain box for areas with no component. On `Modal` and `Popup` the attributes go to the content instead (the Modal's body, footer and title through `ModalContext`, the Popup's scroll box), the dialog only gets `aria-busy`, so it stays focusable and closable; its initial focus runs again when `skeleton` turns off.

**Breakpoints** (layout components): `mobileStack`, `tabletStack`, `laptopStack`
**Hide**: `mobileHide`, `tabletHide`, `laptopHide`; **Show** (only below the width): `mobileShow`, `tabletShow`, `laptopShow`
**Responsive width** (full width below the width): `mobileWFull`, `tabletWFull`, `laptopWFull`

**Old names**: `tag` (now `as`), `startSection`/`endSection` (`prefix`/`suffix`), PopupTrigger `popup` (`content`), `desktopHide`/`desktopShow`/`desktopStack`/`desktopWFull` (`laptop*`; they act below 1280px, where a desktop does not), `flexNoWrap` (`flexNowrap`) and Field `radiogroup` (`radioGroup`) keep working and are `@deprecated`. Write the new ones. `ComponentKeys` holds both names of an on/off prop, the new one right before the old one, and `DeprecatedKeys` (`props/deprecatedKeys.ts`, exported) maps the old to the new. The engine resolves a key to its new name: `readKey` reads a value under either name (the new one wins when it is not `undefined`), and a class mapper's old field is an accessor of the new one. A theme's `defaults` and `extraClasses` hold a renamed key under both names with one value, so app code in a `themeOverride` or after `useTheme()` reads, changes or removes either: `withBothNames` settles the two whenever values go into a theme (merged by a provider, given to `withDefaults`, left behind by an override), by the name that no longer holds the value stored there before (a symbol key on the values, which a spread copy keeps). A component that reads its element itself calls `givenTag(props)` (`utils/givenTag.ts`: `as`, else `tag`). See "Renaming a prop" in `.claude/rules/naming-law.md`.

## Key Defaults (Do NOT Redundantly Specify)

> **Source of truth:** each component's `src/components/ui/{component}/{component}Defaults.ts` (typography components mirror under `ui/typography/{component}/{component}Defaults.ts`). The table below is curated for the defaults that are most commonly forgotten — it drifts faster than the source. When in doubt, read the defaults file.

| Component | Defaults |
|-----------|----------|
| **Button** | sm, primary, outline, fontMedium, squircle, padding, gap, insetRing, focusVisible, cursorPointer, transition (no `shadow`) |
| **Card** | md, primary, outline, squircle, border, padding, gap, flex, column |
| **Row** | md, row, flex, itemsCenter, gap, noPadding, noBorder, noInsetRing, outline, sharp |
| **Col** | md, column, flex, gap, noPadding, noBorder, noInsetRing, outline, sharp |
| **Stack** | md, flex, column, flexWrap, gap, padding, noBorder, noInsetRing, outline, sharp |
| **Badge** | sm, secondary (neutral default; color via success/danger/…), outline, pill, fontMedium |
| **Chip** | md, secondary (not primary!), outline, squircle, fontSans, fontMedium |
| **NavLink** | sm, primary, outline, squircle, noBorder, noShadow, noInsetRing, wFull, textStart, focusVisible |
| **Progress** | md, primary, pill, transition, overflowHidden, wFull, noMargin (`value` required unless `indeterminate` or `scrollProgress`, `max` 100). Fill sub-theme `progress.fill`: accent, filled, wFull, hFull (the fill takes the track's appearance only when one is set; in the dark scheme it paints the appearance's text color, and on a filled surface the value takes the fill's text color on a tint of it, `--vane-fill-ink` in `rules.css`, which also gives the edges of toggles on a fill; the value takes the item's text color the same way on a filled NavLink or MenuItem while it paints its fill (current, selected, open, hovered, pressed or under a `glide` pill: `--vane-item-ink`), and keeps its colors on the tint of an outline or ghost one) |
| **Link** | md, underline, fontSans, cursorPointer, inheritSize, wFit, focusVisible (link color by default; no appearance or variant default) |
| **Input** | sm, primary, outline, squircle, wFull, insetRing, focusVisible |
| **Textarea** | the Input defaults plus resizeY |
| **Avatar** | md, secondary, outline, pill, noBorder, inlineFlex, itemsCenter, justifyCenter, overflowHidden, relative, noShrink, noInsetRing, fontMedium. AvatarGroup: md, flex, row, itemsCenter |
| **Skeleton** | md, squircle, block, wFull, skeleton (aria-hidden; one line of text tall at its size) |
| **Breadcrumb** | sm, secondary, fontSans (`breadcrumb.main`; no variant: `filled`/`outline`/`ghost` are deprecated and ignored). Parts: `breadcrumb.list` (flex, flexWrap, itemsCenter, gap), `breadcrumb.item` (focusVisible, transition; a long item wraps), `breadcrumb.separator` |
| **SegmentedControl** | sm, primary, outline, squircle, inlineFlex, itemsStretch, padding, wFit (`segmentedControl.main`, a neutral track as tall as a Button; `wFull` fills the width). `segmentedControl.item`: sm, primary, outline, squircle, inlineFlex, itemsCenter, justifyCenter, relative, padding, gap, fontSans, fontMedium, cursorPointer, transition, whitespaceNowrap. The control's size, appearance, variant and shape reach the segments. It never runs past its container: the segments shrink and a label without room ends in an ellipsis |
| **Accordion** | md, flex, column, primary, outline, squircle, border, overflowHidden (`accordion.main`, a Card split into rows; one item open at a time unless `multiple`). Parts: `accordion.item` (the `<details>`, md), `accordion.summary` (flex, itemsCenter, justifyBetween, gap, padding, responsiveSizing, fontMedium, fontSans, cursorPointer, transition, focusVisible), `accordion.content` (flex, column, gap, padding, responsiveSizing), `accordion.chevron`. The Accordion's size reaches the parts by context |
| **Icon** | md, inlineFlex, itemsCenter, justifyCenter, outline, squircle, noPadding, noBorder, noInsetRing, noShadow, noShrink, noTransition, wFit |
| **Checkbox** | md, accent (checked controls take the accent; Radio and Switch too), border, squircle, filled, focusVisible, cursorPointer |
| **Alert** | md, primary (a gray strip; a status appearance tints it and colors its border, icon and title, or the text of a plain message), outline, squircle, border, padding, gap, flex, row, itemsStart, wFull |
| **Table** | sm, primary, outline, wFull, noBorder, fontSans. Th: fontMedium, borderB |
| **Kbd** | md, secondary, outline, squircle, fontSans, fontMedium, noBorder (a flat gray key) |
| **Label** | sm, flex, column, itemsStart, gap, inheritAppearance, fontMedium (use `row` for inline controls like Checkbox) |
| **Modal** | md, wFull, flex, column, overflowAuto, relative, noPadding, gap, squircle, shadow, primary, outline. A ModalCloseButton without a label inside it is square and one size below it (xs, xs, sm, md, lg) |
| **Container** | md, wFull, flex, column, itemsCenter, gap, noPadding, outline, sharp |
| **Section** | md, wFull, flex, column, itemsStart, gap, padding, noBorder, noInsetRing, noShadow, outline, sharp, responsiveSizing |
| **Typography** (Text, Title, etc.) | md, inheritAppearance (not primary!), outline |
| **Layout** (Row, Col, Stack, Card, Grid*) | gap, md, outline |

## Architecture

```
src/
├── components/
│   ├── ui/                      # One subdirectory per component; layout.tsx is the only flat file
│   │   ├── {component}/         # button/, card/, badge/, icon/, kbd/, mark/, modal/, menu/,
│   │   │                        # popup/, navLink/, etc. — each contains {C}.tsx, {C}Props.ts,
│   │   │                        # {C}Categories.ts, default{C}Theme.ts, {component}Defaults.ts,
│   │   │                        # index.ts
│   │   ├── typography/          # text/, title/, sectionTitle/, pageTitle/, link/, list/,
│   │   │                        # listItem/, blockquote/ — sibling of theme/, not under it
│   │   ├── props/               # Shared prop type files + keys.ts + categoryBuilders.ts
│   │   ├── theme/               # Shared theme modules: common/ (interactiveClassMappers),
│   │   │                        # layout/, defaults.ts aggregator
│   │   ├── classes/             # CSS class mappings
│   │   └── layout.tsx           # Re-exports layout components (Card, Row, Col, Stack, Grid*,
│   │                            # Section, Container, Table)
│   ├── css/                     # vars.css, tokens.css, rules.css
│   ├── tests/                   # 133 test files (Jest + Testing Library)
│   ├── utils/                   # deepMerge, componentUtils, stackingContext, topLayer, textRuns
│   ├── themeContext.tsx         # ThemeContext & useTheme
│   ├── ThemeProvider.tsx        # ThemeProvider
│   └── themedComponent.tsx      # Generic themed component wrapper
└── index.ts                     # Barrel exports
```

**Component pattern**: `forwardRef` + `useTheme()` + `ThemedComponent` wrapper. All components support `className` (merged by `mergeClasses`, see **Class merge**), `ref` and the `as` prop (the element to render; `tag` is its old name), except `PopupTrigger`, which renders only its child, and `ModalCloseButton`, which has no `as`. `href` renders an `<a>` on these components only: `Button`, `IconButton`, `NavLink`, `MenuItem`, `Badge`, `Chip`, `Code`, `Card`, `Row`, `Col`, `Stack`, `Text`, `Title`, `SectionTitle`, `PageTitle` and `BreadcrumbItem`, and `Link` is always an `<a>`. The others keep their own element: most reject `href` in TypeScript, and `ListItem` and `Blockquote` accept it but render `<li href>` and `<blockquote href>`, which are not links.

**Class merge**: `mergeClasses` (`theme/common/mergeClasses.ts`, a pure function of the theme classes, the `extraClasses`, `className` and the theme's responsive classes) lets a class of the app take out the theme classes it replaces, with `twMerge` and `dropOverriddenResponsiveClasses`. The prebuilt stylesheet has no rule for most classes of an app, so a theme class that is taken out stays in the list as `vane-fallback:<class>`, and a theme class that still counts but sat under it (`max-tablet:py-*` over `py-*`) gets that name as well as its own. `addClassFallbacks` (`scripts/classFallbacks.ts`, the last step of `build:css:ui`, and a plugin in `playground/vite.config.ts` for the watch build) gives every utility of `ui.css` that styles its own element a second selector of zero weight for that name, `:where(.vane-fallback\:<class>)`: it wins over the component layer and loses to any class of the app that has a rule outside every layer, whichever loads first, or in the utilities layer after this stylesheet. A plain rule that a fallback can sit over (padding, margin, gap, font size, border width, display, width and the like) steps aside for its own fallback at no change of weight. The disabled cursor (NATIVE DISABLED in `rules.css`) leaves room for a cursor of the app, so the step also gives the fallback of `cursor-pointer` `not-allowed` on a disabled control. `vars.css` has no rule that paints a fallback, so an app's own Tailwind build looks the same with it. A rule of `rules.css` that asks for a utility class (`.truncate`, `.rounded-\(--br\)`, `.bg-\(--bg-color\)`) is written with the plain class. In `ui.css` the same step lets it match the fallback too, at the same weight, except next to a class of the sheet that replaces it (`:is(.C, .vane-fallback\:C:not(:where(...)))`), so the parts inside a component and its pseudo-elements stay as they are as well. In `vars.css` such a rule sees the plain class only, but for the surface: where a background of the app that hides what is under it (`bg-white`, not `bg-white/10`, `bg-[#ffffff80]`, `bg-inherit` or `bg-transparent`: `coversSurface` in `mergeClasses.ts`, which takes a named color or a variable as solid and a `color-mix()` as see-through) takes the place of `bg-(--bg-color)`, the merge adds `vane-own-background`, and `ignoreClassFallbacks` (the last step of `build:css:vars`) writes `.bg-\(--bg-color\)` as `:is(.bg-\(--bg-color\), .vane-own-background)`. So a surface on a fill with such a class starts over for what sits in it, and with a see-through one it does not. A component without `className` and `extraClasses` renders none of these names. A selector on a part of the class attribute (`[class*="border-b-"]`) matches the fallback name too, and `ignoreClassFallbacks` makes it pass over the name in `vars.css`. `[class~="..."]` sees the plain class only, in both stylesheets: use it where a rule must, as the disabled cursor and the width of a fit-width Popup do (a width class of the app counts as the popup's own, with or without a rule). An icon size has no `size-*` check: it sits in the components layer, so a class with a rule wins and one without changes nothing. In a test compare class tokens (`toHaveClass`), not substrings of the attribute.

**Theming**: unit variables set per `data-size`/`data-vane-type` in `rules.css` (`.vane-button[data-size="md"] { --fs-unit: ... }`) -> computed in `rules.css` (`calc(var(--fs-unit) * var(--fs-base))`) -> consumed by utility classes (`text-(length:--fs)`). Colors driven by `data-appearance` + `data-variant` attributes. Every radius formula (`--br` in `rules.css`, the Select list, the Card media corners) is multiplied by `--br-scale` from `tokens.css` (1 by default); keep it in any new one. A control's squircle at 1 is already past the browser's cap of half its height, so a scale above about 0.84 changes no control: above 1 the scale rounds the surfaces only, below 1 it sharpens everything. Surfaces (layout type and a Popup; SURFACE RADIUS in `rules.css`) take one corner curve, 8 / 10 / 12 / 14 / 16px from `xs` to `xl`; an Alert of any variant has tighter corners, 6 / 7 / 8 / 10 / 12px, so it does not read as one more Card; the open Select list takes a Popup's of the field's size, a Tooltip keeps its own. A Card, a Modal and their parts pad on one curve (SURFACE PADDING: 12 / 16 / 24 / 32 / 40px on a desktop, 12 / 16 / 20 / 24 / 32 on a tablet, 8 / 12 / 16 / 20 / 24 on a phone), an Alert pads like a Popup, and an Accordion row takes a Card's inline padding. An outline Alert paints its appearance's tint and border; the neutral appearances share `--color-bg-tertiary` with the primary border; in the dark scheme it is 40% of the tint on the raised surface, so the outline Buttons, Badges and Chips of its color still show on it and the focus halos that reach 3:1 on the page reach it there. It hands its content `--vane-alert-*` variables, which the next surface inside it unsets (ON AN OUTLINE ALERT in `rules.css`): on any outline Alert the parts that paint the light gray themselves (a secondary Button, IconButton, Badge, Chip or Avatar, Code, Kbd, the SegmentedControl track) paint `--color-bg-hover-secondary` in the light scheme (`--vane-alert-gray`; a new part that paints `--color-bg-tertiary` reads it first too), in the dark scheme the fills that alone show a state (the off track of a filled Switch, a checked filled toggle, a filled dot-only Badge) take 10% white for 3:1 (`--vane-alert-lift`), and in the light scheme the parts whose hover tint would not show on the Alert (a primary ghost Button, NavLink, MenuItem, Breadcrumb or ModalCloseButton, a gray part, a segment, a warning ghost on a danger Alert) hover to their pressed tint and press past it (`--vane-alert-step`). Controls are 24 / 32 / 36 / 40 / 48px tall (Button, IconButton, the fields, NavLink, MenuItem, Avatar), a MenuLabel pads its sides as the MenuItem of its size does (its `--aspect-ratio` makes up for its smaller `--py-unit`; change the two together), a Chip as tall as a Badge (16 to 32px), with the icon of a Button of the size (14 / 16 / 16 / 16 / 20px; NavLink, MenuItem, MenuLabel, field section icons, the Select chevron, the error icon), no text under 11px, the lines of `Text`, `Title`, `SectionTitle` and `PageTitle` on the 4px grid, in whole pixels at every width and no shorter than their text, in every context that sets a scale (the page, a Card or Modal and their parts, a Popup, an Accordion's content, an Alert of each size; a responsive `Title`, `SectionTitle` or `PageTitle` takes `--lh-tablet` and `--lh-mobile` below 1024 and 768px; a `Text` in an Alert takes the line of its size there, `--alert-lh-xs` to `--alert-lh-xl`, and never goes under 11px, so `xs` and `sm` share 11px in an `xs` Alert), and a table cell a whole number of pixels tall (the first row of a Table trims the half of its cells' bottom line that the collapsed border moves up). In these scales every size is a step apart from the next (the icons are not: 16px from `sm` to `lg`): a Checkbox and Radio 14 / 15 / 16 / 18 / 20px, a Badge's text 11 / 12 / 14 / 16 / 18px (a Chip's at its height), a Tooltip's 11 / 12 / 13 / 14 / 15px, a Spinner 12 / 14 / 16 / 20 / 24px, an Alert's gap 4 / 6 / 8 / 12 / 16px, and the text of a `Title`, `SectionTitle` and `PageTitle` at every width. Inside a Card or Modal, a Popup that is not a Tooltip or an Accordion's content (the surface, its parts, or Col/Stack/Row/Grid wrappers, a `<form>` or `<fieldset>` there, at any depth, and a List nested in a ListItem or a Text inside a Text, List or Blockquote; an `@scope` rule) a `Title` runs 14 to 24px on 20 to 32px lines (18px on 24px at `md`, no responsive step) and an unsized `Text`, `List` or `Blockquote` is 14px; those panel rules sit next to the PageTitle rules in `rules.css`. Seed colours (`--seed-accent`, `--seed-success`, `--seed-danger`, `--seed-warning`, `--seed-info`) feed the `--app-*` palette of their appearance through `--vane-seed-*` variables declared on the `[data-appearance]` element in `rules.css` (relative OKLCH colours, `contrast-color()` with a luminance fallback), each as `var(--vane-seed-x, var(--color-...))`, so an unseeded page keeps its tokens. The seeded text is held to a luminance (at most 0.101 in light, at least 0.45 as painted in dark) and the seeded steps move one way (the filled hover and pressed shades lighten a dark-text seed below luminance 0.275 in the light scheme and 0.36 in the dark (each shade written for both and mixed by `--vane-dark-mix`), and a seed below 0.03; a seed takes dark text from luminance 0.17913, where `contrast-color()` turns), so the text keeps 4.5:1 at rest, hovered and pressed for any seed; `e2e/seed-colors.spec.ts` sweeps thirteen seeds. Classes that read a danger or accent token directly use `--vane-danger-ink` and `--vane-accent-mark` instead, so the seed reaches them; a new direct reader must too. A focus ring is there in the first frame of focus: `TransitionClassMapper` fades the colors, shadows and transforms but not `outline-color`, and `FieldTransitionClassMapper` (Input, Textarea, Select) not `box-shadow`, which draws a field's focus. A focus ring is drawn on the surface around its control, so `--focus-color` is `var(--vane-ring-on-fill, var(--app-focus))`: a filled layout surface hands the controls inside it its text color (`--vane-ring-on-fill`, FOCUS RING ON A FILL in `rules.css`) and a painted outline surface resets it. Fields and segments draw their focus (FIELD FOCUS and the segment ring in `rules.css`; a field a 1px line and a 3px halo, both at full strength) in `--focus-color` as well, and declare it where it reads, in the components layer after the variant rules (THE FOCUS COLOR OF A FIELD OR SEGMENT), so a `--focus-color` set on the element itself (`style`, a utility class) wins over it: an outline field (its line on its own background, its halo outside the field on the surface around it, where a fill of a near color can hide it) and a segment of an outline or filled SegmentedControl (its ring on the track) declare `--app-focus`; a ghost field or segment, which has no surface of its own under its focus, and an invalid field (danger line kept, halo at full strength on the surface around it) keep the ring color; a valid filled field sets `--focus-color: initial`, and FIELD FOCUS falls back to its own `--text-color` for the line on its fill and to the ring color for the halo. On a fill, whatever paints no surface of its own (the typography, `Link`, `Label`, `Breadcrumb`, `MenuLabel`, a `Table` that is not filled and its `Caption`, a `Spinner`, an outline `NavLink` or `MenuItem`) and every ghost component but a toggle take the fill's text color, and the ghost ones and those NavLinks and MenuItems its hover and pressed steps too (FILL STEPS in `rules.css`), so their appearance does not show there; what paints a surface of its own keeps it. A `filled` `Text`, `Title`, `SectionTitle`, `PageTitle` or `Blockquote` paints its fill, on the page and on a fill, and a `filled` `Label`, `List`, `MenuLabel`, `Caption` or `Spinner`, which paints none, takes the text color an outline one has, its appearance's text color off a fill and the fill's text color on one (FILLED TYPOGRAPHY in `rules.css`), and is no fill for what sits in it, nor is a filled NavLink or MenuItem at rest (ON A FILL), so that looks as in an outline one; a `List` with `transparent={false}` paints its fill or tint (`bg-(--bg-color)`) and keeps its own colors, on the page and on a fill. A filled `warning` (a light amber) that alone shows a state draws a 1px edge, `--vane-warning-edge` (the warning ring color, the fill's text color on a fill; THE WARNING EDGE and WARNING STATES in `rules.css`): the box of a checked toggle, a dot-only Badge, the current, selected or open item of a filled NavLink or MenuItem (on the item, also under a `glide` pill), and the selected segment of a filled SegmentedControl, which keeps the ring color on a fill (it sits on the track). A painted outline surface on a fill starts over, a stop written out for two levels of nesting: in a third fill the content keeps its own colors (`KNOWN_DEEP_FILL` in `e2e/catalogue.spec.ts`). Input, Textarea, Select, Checkbox, Radio and Switch also take the `invalid` look from `:user-invalid` (a components-layer rule after the checkbox, radio and switch colours; the read-only line rules leave a `:user-invalid` field out, so a required read-only Select takes it too); only the prop, or a Field's `error`, sets `aria-invalid` and the error icon. An outline Input, Textarea or Select draws its line at 3:1 on the page, a Card and its own background: `--color-border-form` (neutral-500 light, the tuned neutral-475, 58%, dark) for the neutral appearances, `--app-focus` for the status ones, and a read-only field (gray, outline or filled) the same line, in the fill's text color (`--vane-fill-ink`) on a fill. A filled field draws a line too: the fill's text color on a fill, and off one in the dark scheme 80% of its own text color into its fill (none on the light page, where its background is the edge, but a light field with dark text, the warning one, draws its own text color there). On a fill in the dark scheme an outline field's line is the fill's text color as well, and so it is on a fill under dark text in the light scheme (the amber-300 warning fill, a light seed: `--vane-fill-ink-dark` picks it where the fill's text is darker than lightness 0.5). An invalid field shows it by its line on every surface, at 3:1 on the field's own background and apart from its valid line (the field lines after the read-only ones in `rules.css`): a filled one draws 80% of its own text color into the danger ink in the light scheme, and in the dark scheme 35% danger ink in white (light text) or in its own dark text color (the primary field), a filled `danger` one its white text off a fill (`--vane-danger-tone`, behind `@supports` relative colors); an outline one on a dark fill the danger ink 70% of the way to the primary text, and an outline or read-only `danger` one in the dark scheme off a fill 40% of the way, since its valid line is the danger ink itself. A field read-only and invalid at once, outline or filled, draws the line of an invalid outline field (so on a dark fill that 70% tone, not the plain danger ink, which was 1.82 to 2.22:1 on the mid-tone fills). A ghost field paints no surface and no line, so it shows only by its context (inline editing), never in a form; a SegmentedControl's divider between segments reads `--color-divider-segment`. Every pressable part that tints under the pointer (a Button or IconButton in every appearance and variant, NavLink, MenuItem, a linked Card, Chip or Badge, the Accordion row, a ghost or filled field, an option of the open Select list, ModalCloseButton, a linked BreadcrumbItem, a segment that is not selected) moves its background one OKLCH lightness step from what it paints at rest (`--vane-rest`), in the hue of its tint (`--vane-hover-tint`, `--vane-press-tint`, the `--color-bg-hover-*`/`--color-bg-active-*` tokens) and the direction it goes: 0.045 hovered and 0.08 pressed in the light scheme, 0.08 and 0.14 in the dark (HOVER AND PRESSED STEPS in `rules.css`, behind `@supports` relative colors; a browser without them keeps the tints). The variant rules set `--bg-hover-color`/`--bg-active-color` to the tints (the fallback), and the steps replace them in one rule per selector after the variant rules, at the same weight (`[data-variant]`, the Breadcrumb, the table parts, the Select options, a `hoverable` row), so a state rule after them still wins at its own weight; a build that copies a rule into a `color-mix()` fallback wraps a selector list in `:is()`, which would take its heaviest selector's weight. Where a step takes the text under 4.5:1 the text moves away from it just enough (a `--text-color` on `:hover` and `:active` that weighs what a variant rule and the state weigh, so a later rule that sets a part's text wins); the pressed step stays at least 1.06:1 from hover; a `hoverable` Table row takes the hover step and, not pressable, no pressed step. A disabled control is dimmed once and shows `not-allowed`, over the Label or Field label around it too (NATIVE DISABLED in `rules.css`, unlayered, for the prop and a `<fieldset disabled>` alike, which also reaches a Chip, Badge or Code rendered as a `<button>`); a disabled or loading Button, IconButton, NavLink, MenuItem or Accordion item, and a disabled Chip, Badge, Code, Kbd, Mark or ModalCloseButton, keeps pointer events (`DisabledVisualClassMapper`), so a Tooltip around it opens on hover (PopupTrigger opens from `pointerenter` for a mouse or pen, which reaches a disabled `<button>`; React drops its mouse events), takes no click and no hover or pressed tint (a `cursor*` prop on any of them but the Accordion item wins over `not-allowed`), and a disabled link renders without its `href`. One rendered with a tag that cannot be disabled natively (a span, a div, a `<code>`, `<kbd>` or `<mark>`, a component passed as `as`), a disabled Link without `href` and a disabled AccordionItem drop their `onClick` (`resolveDisabledControl` in `utils/disabledLink.ts`). React holds back a click only by the `disabled` prop, so the button-like components and Input, Textarea and Select check the prop and `:disabled` on each click and run no `onClick` while either is on, a click dispatched from script under a `<fieldset disabled>` too, so a PopupTrigger or Menu around one stays closed (`useDisabledControl`, and `cancelIfDisabled` in MenuItem and ModalCloseButton; VaneUI's own controls only); a control in the fieldset's first `<legend>` stays on. A disabled Checkbox, Radio, Switch or segment keeps the pointer on its `<input>` (`cursor-not-allowed` from `DisabledInteractiveClassMapper`), so a Tooltip around it opens on hover, and a listener on the input (`useDisabledInputClickGuard`) cancels a dispatched click while it is `:disabled`, before React sees it, so the control does not change and runs no `onClick` or `onChange`. A disabled Link takes no hover step.

**Tokens**: `tokens.css` holds the `@theme` values (the light scheme) and the scheme rules: `data-theme="dark"`, `"light"` and `"system"`, which sets `color-scheme: light dark` and takes the dark values under `prefers-color-scheme: dark`; its selectors join every rule both schemes share (the color pairs, the shadows composed again on a subtree, more contrast, print). Under `prefers-contrast: more` (MORE CONTRAST in `tokens.css`) primary, secondary and tertiary text stay 1.25:1 apart (the dark secondary is neutral-300; neutral-200 read as primary) and the edges of surfaces, fields and toggles reach 3:1 (a Progress track too: it takes the gray track and a 1px edge, so its value meets the track at 3:1 and the track stands out from its surface; the edge is the fill's text color on a fill and the item's, `--vane-item-ink`, on a NavLink or MenuItem that paints): the neutral borders by their tokens, a status border, ring or divider of a layout-type component by taking its focus color, or the fill's text color straight on a fill (`--app-border`, after the palettes in `rules.css`). Page tokens, for a page's own elements: the role colors (`--color-surface`, `-surface-raised`, `-surface-overlay`, `--color-ink`, `-ink-secondary`, `-ink-tertiary`, `-ink-placeholder`, `--color-line`, `-line-strong`, `--color-selected`, `--color-on-selected`), a copy of the chart palette of `@vaneui/charts` (`--color-chart-1` to `8`), elevation (`--shadow-raised`, `-overlay`, `-dialog`: a `<Card shadow>` at `md`, every Popup (a Menu dropdown, a Tooltip) and the open Select list, a Modal, rising in offset and blur; `--shadow-popup` and `--shadow-modal` in the first `@theme` block, set as `--shadow-base` by `.vane-popup` and `.vane-modal` in `rules.css`, LAYER SHADOWS) and motion (`--transition-duration-fast`, `-slow`, `--transition-timing-enter`, `-exit`; no component reads them). The components read `--transition-duration` (200ms) and `--transition-timing` (the ease-out, which `-enter` names): those two are no page tokens and stay in the first `@theme` block, where 1.14.0 declared them, so `vars.css` declares them outside any layer and `ui.css` in its theme layer, and an app's value of them times the components exactly where it did before (`e2e/design-tokens.spec.ts`, the last block); never move them. An app's own declaration of a page token should win, so the page tokens are named for Tailwind's utilities only in a second `@theme default reference` block (no build declares them from it, and an app's own `@theme` value wins in either order of the imports), and their values are declared in PAGE TOKENS in `tokens.css`: `@layer theme` rules on `:where(:root, :host, [data-theme])` (motion on `:where(:root, :host)`), so the app's declaration on the same element wins outside any layer, in the theme layer or in a layer after it (one in a layer before the theme layer loses), and an app's value on `:root` alone does not reach a `data-theme` subtree for the colors and shadows. No other rule may declare a page token: the scheme and the seed reach them through their values (the chart pairs as `--vane-chart-*` in the scheme pairs, the `--vane-seed-*` variables of SEEDS, the component colors they read), which is why the role colors, chart and elevation tokens are declared on every `data-theme` element. `scripts/generateDesignTokens.ts` fails the build when a copy differs from the `@theme default reference` value, a page token has no copy, or another rule declares one; its `transition` group is the page tokens' motion plus the two the components read. `--color-selected`, `--color-on-selected` and `--color-chart-1` follow a `--seed-accent` set on `:root` or a `data-theme` element (SEEDS in `tokens.css`). The 250ms duration from before the motion set stays in the first `@theme` block, declared only where a class reads it, and is no part of `tokens.json`. Do not write its variable or class name in a file outside `tokens.css`: the Tailwind builds scan source files (`ui.css` the library's, `vars.css` the repository's) and declare a theme variable whose name they find in one. Keep `color-mix()` over a `var()` out of `@theme`: when Tailwind 4.1 drops such a variable unread, it deletes the last declaration of the block in its place (it took `--fs-unit-lg`, `--fs-unit-xl`, `--lh-base` and the letter spacing with it). The build writes the tokens to `dist/tokens.json` in the DTCG format (`palette.neutral.*`, `light|dark.color.*` with the same keys in both schemes, `moreContrast.light|dark.color.*` (what `prefers-contrast: more` changes), `light|dark.shadow.*` with the shadow `color` (`--shadow-color` holds its RGB channels, which the description says how to read), `alpha` and `alpha-soft` they are made of, `transition.*`, `breakpoint.*`, `typography.*` (the families, sans, serif, heading and mono, the letter spacing as a number, which `--ls-*` hold in `em`, and the `fontSizeUnit` steps too), `spacing.*`, `radius.*`, `controlHeight.*`, `containerWidth.*`, `surfacePadding.*` (a Card's, per width), `zIndex.*`, `opacity.disabled` (`--disabled-opacity: 0.5`, a number like its token), `borderWidth.default`, `focusRing.*`, `overlay.*` (the scrim as `overlay.background.light|dark`); role colors as aliases, every gray an alias of a ramp step, the hover and pressed tints described as the fallback once, on their group; no `$description` names a source file). The type scale, corners, heights and widths are read from `rules.css` and the typography defaults; any other public token, and every `transition.*` and `breakpoint.*` one, carries its CSS name in `$extensions["com.vaneui"].css`. Every gray of `tokens.css` is a step of the neutral ramp at its top (`--color-neutral-50` to `950`, the Tailwind values, and six tuned steps between them, each with a comment saying which contrast it keeps); `neutralRamp.test.ts` checks it. A build declares a variable of `@theme` only where a rule reads it, and the scheme pairs write their grays out, so THE NEUTRAL RAMP ON THE PAGE in `tokens.css` reads every step (as STACKING LAYERS in `rules.css` reads the `--z-*` tokens, the rule after it `--color-text-filled-link`, which no component reads, and `src/components/index.css` the breakpoints for the prebuilt sheet alone), and both stylesheets declare the whole ramp; `e2e/token-export.spec.ts` checks that every custom property `tokens.json` names is declared in `ui.css` and `vars.css` and holds a value on the page. A new public token nothing reads needs such a reader too.

**Top layer**: an open Modal, Overlay or Popup is shown with `showPopover()` as a manual popover (`utils/topLayer.ts`, driven from `stackingContext.ts` so the top-layer order follows the z-index order; the attribute is set in script, never rendered, so server markup stays visible). An Overlay rendered in place (`portal={false}`) that is not `fixed` (an `absolute` scrim over a card) stays out of the top layer, which would place it against the viewport, and keeps its z-index (`Overlay.tsx`, the `inTopLayer` argument of `useStackingContext`). Marked (`data-vane-overlay`) and registered (`useOverlayRegistration`) overlays of other libraries are lifted above while one is open. The `[data-vane-top-layer][popover]` reset in the base layer of `rules.css` undoes the browser's popover box. Focus trap, inert background, Escape and outside clicks stay in script. A Modal (and a `modal` Popup) opens on `initialFocus`, on what took focus itself (`autoFocus`), else on its first form field that can take focus, the checked radio of a group, if no scroll box in the dialog cuts it off (`isInView`), else on its first focusable element, else on itself (`focusInitial` in `utils/focusTrap.ts`); focus on a field scrolls neither the dialog nor the page. A Popup names its anchor as the popover's `source` (`showPopover({ source })`), which puts its content after the anchor in the Tab order, and a keydown listener in `utils/focusTrap.ts` (`handlePopupTabOrder`, registered by every open Popup) moves Tab along the same order in every engine, because not all of them leave a popup the same way (`getTabSequence`, also walked by the focus trap). A portaled overlay takes the direction, `lang`, `data-theme`, seed colours, corner scales and font stacks of the place it was opened from, where they differ from `<body>` (`utils/portalContext.ts`: a Popup reads its anchor in the render that opens it; a Modal or Overlay renders an empty `<template>` in place for one commit and opens in the render after, before paint). It still takes its place in the stacking order and the Escape order in the render that asks it to open (`useStackingContext` gets that as `open` and the render that shows it as `shown`, and puts the element in the top layer at its place then; its Escape entry finds the element when a key is pressed), so overlays opened in one update (one click, the first commit after hydration) stack in markup order, and one opened later goes on top.

**ThemeProvider**: Supports `themeDefaults`, `extraClasses`, `themeOverride`, nested providers with `mergeStrategy` ("merge" | "replace"). A key a `themeOverride` turns on in a node's `defaults` (`{ ...defaults, lg: true }`) wins over the keys of its group that were on before (`snapshotDefaults`/`resolveOverriddenDefaults` in `utils/deepMerge.ts`). A size passed down by a parent (Label, Field, RadioGroup, AvatarGroup) carries whether it was chosen (`LabelSizeChosenContext`, `withLabelSizeDefault`): a chosen parent size beats a provider default for the control, the parent's built-in size does not (`ComponentTheme.hasCustomDefault`). A Modal hands its ModalCloseButton its size one step down the same way (`closeButtonSize` in `ModalContext`, `MODAL_CLOSE_BUTTON_SIZE`); a provider default for `modal.content` counts as chosen, also when it names `md` (`ComponentTheme.setsDefault`).

## Exports

- `@vaneui/ui` — All components + ThemeProvider + useTheme + defaultTheme + types
- `@vaneui/ui/vars` — CSS variables and component rules (`vars.css`), for a Tailwind v4 build. No rule tells anything by a `vane-fallback:` class; the surface rules read `vane-own-background` (**Class merge** above)
- `@vaneui/ui/tokens` — Design tokens and the `mobile` / `tablet` / `desktop` breakpoints (`tokens.css`); import it next to `vars` in a Tailwind v4 build, or the responsive props emit no CSS
- `@vaneui/ui/css` — Pre-built component styles (`ui.css`), self-contained. It holds the utilities of the library's own components and no others: `src/components/index.css` scans `src/components` without its tests (`prebuiltCssScan.test.ts`), and a bare `transition` in it runs on `--transition-duration` and `--transition-timing`. A class it does not hold changes nothing on a component (**Class merge** above). The e2e harness and the playground build the classes they add themselves (`e2e/fixtures/fixture-utilities.css`, `playground/src/playground-utilities.css`)
- `@vaneui/ui/tokens.json` — The design tokens in the DTCG format (`dist/tokens.json`, written by `scripts/generateDesignTokens.ts` at the end of the build)
- The three stylesheet entries also carry a `types` target (an empty module that `scripts/generateDualTypes.ts` writes to `dist/types/stylesheet.d.mts` and `.d.cts`), so `import '@vaneui/ui/css'` in a TypeScript file resolves. Keep their top-level `default`: Tailwind resolves `@import "@vaneui/ui/vars"` under the `style` condition alone and fails without it
- `@vaneui/ui/{component}` — Per-component entry points (`@vaneui/ui/button`, `@vaneui/ui/alert`, ...). The `exports` map in `package.json` is written by hand: a new component directory needs its entry there, and `export-surface.test.ts` fails until it has one

## Critical Rules

1. **Prefer VaneUI props over Tailwind classes** — Use `fontBold` not `className="font-bold"`, `textCenter` not `className="text-center"`, `pill` not `className="rounded-full"`, etc.
2. **Don't override themed properties with className** — Use `danger` not `className="bg-red-500"`. Use size props not `className="gap-*"`.
3. **Don't specify default props** — `<Row gap>` is redundant (gap is true by default).
4. **Boolean props must not leak to DOM** — They are consumed by the theme system and stripped by `getComponentConfig()`.
5. **Desktop-first responsive** — Breakpoints: mobile (48rem/768px), tablet (64rem/1024px), desktop (80rem/1280px). Use `tabletStack`/`mobileStack` to adapt layouts for smaller screens.
6. **No replaceable Tailwind classes in base class strings** — When a Tailwind class has an equivalent boolean prop (e.g., `items-center` → `itemsCenter`, `cursor-pointer` → `cursorPointer`, `relative` → `relative`), it MUST go in the component's defaults object, not in the base class string of `new ComponentTheme(...)`. The base class string is only for classes that have NO boolean prop equivalent (e.g., `align-middle`, `aspect-square`, `w-full`, child selectors like `[&_svg]:shrink-0`, conditional selectors like `hover:underline`). This is enforced by the `theme-collections.test.ts` quality check. When adding a boolean prop default, ensure the component's categories include the prop's category, the theme has the corresponding class mapper, and the prop type includes the prop interface.
7. **No hardcoded visual props on child components** — When a parent component renders a child VaneUI component (e.g., Menu renders Popup), visual defaults (size, appearance, variant, shape, layout) must come from the theme system via a sub-theme + ThemeProvider `themeDefaults`, NOT from hardcoded boolean props on the JSX element. Only functional/ARIA props (open, onClose, role, id, ref, anchorRef, etc.) should be set directly. This ensures all visual aspects are customizable via ThemeProvider.
8. **No hardcoded inline defaults in ComponentTheme constructors** — Every component's defaults MUST be extracted to a separate `{component}Defaults.ts` file (e.g., `menuDividerDefaults.ts`, `menuPopupDefaults.ts`), never passed as inline object literals in `new ComponentTheme(...)`. This makes ALL defaults customizable via ThemeProvider's `themeDefaults` and discoverable in the `theme/defaults.ts` aggregator. When a sub-theme reuses a parent theme (like MenuDivider reuses DividerTheme), create a separate defaults file for the sub-theme variant.
9. **Size-dependent padding and border-radius** — Padding (`padding`, `paddingX`, `paddingY`) and border-radius (`rounded`, `pill`, `sharp`) values MUST scale with the component's size prop (`xs`/`sm`/`md`/`lg`/`xl`). A component cannot use the same padding or border-radius across different size variants — these are driven by CSS variables that change per size (e.g., `--py-unit`, `--br-unit`). Always verify that size-dependent properties actually change when different size props are applied. If a padding or radius value is hardcoded and ignores size, it is a bug.

## Detailed Conventions

Path-scoped rules in `.claude/rules/` provide detailed guidance when working with specific file types:
- `component-patterns.md` — Component structure, categories, defaults (for `src/components/**`)
- `css-conventions.md` — CSS variable system, Tailwind v4 patterns (for `**/*.css` and theme files)
- `testing.md` — Test patterns and conventions (for `**/*.test.*`)
- `props-and-theme.md` — Theme internals, prop resolution pipeline (for props/ and theme/ files)
- `playground-examples.md` — Playground example requirements (for `playground/src/App.tsx`)

## Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md) for architecture details, CSS variable system internals, and development workflows.

---

## Third-party UI frameworks

**Do not name third-party UI frameworks anywhere in this repository**: not in source, comments, tests, CSS, or docs. Describe the technical behavior generically instead.

---

## Superpowers Overrides for VaneUI

### The Component Implementation Workflow IS the plan
For component work, the "Component Implementation Workflow" section in this file IS the authoritative plan. The `superpowers:writing-plans` skill should NOT generate an alternative plan that conflicts with it. When adding a new component, the plan is:
1. Follow the 6-step workflow in this CLAUDE.md (Create → Integrate → Test → Playground → E2E → Verify)
2. Use `pre-commit-checker` agent at the end
3. Done — do not invent additional steps

### Do not use Superpowers' code-reviewer for component structure
Component structure validation is done by:
- `component-auditor` agent (structure compliance, 3-layer prop system)
- `pre-commit-checker` agent (type-check → lint → test → build gate)
- `componentThemeCoverage.test.ts` (automated category/mapper coverage)

Superpowers' generic code-reviewer does not understand the 3-layer prop system, barrel export circular dependency traps, or the shared mapper collections. Do not use it for VaneUI component reviews — use the project-specific `code-reviewer` or `component-auditor` instead.

### TDD for VaneUI components
VaneUI already requires tests per the Component Implementation Workflow. Superpowers' TDD Iron Law aligns with this, BUT the test file is created alongside the component per the workflow order:
1. Component file → 2. Theme integration → 3. Tests → 4. Playground → 5. E2E → 6. Verify

Do not rearrange this order to satisfy strict test-first TDD. Tests written before the component file would fail to compile due to missing imports. The workflow order is authoritative.

### Brainstorming scope for VaneUI
New components DO need brainstorming, but brainstorm the **API** (which props, which variants, which defaults), not the file structure. The file structure is already defined by the workflow above.

Skip brainstorming entirely for:
- Adding a new prop to an existing component
- Fixing a theme/CSS variable issue (use `theme-debugger` agent)
- Updating defaults for an existing component
- Playground tweaks

### Debugging skills
For VaneUI-specific debugging, prefer the project agents:
- Rendering/prop/styling issues → `debugger` agent
- Theme/CSS variable issues → `theme-debugger` agent

Fall back to `superpowers:systematic-debugging` only when the issue is not VaneUI-specific (e.g., a Rollup or Tailwind v4 config bug).
