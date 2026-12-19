#!/usr/bin/env node
// Keeps each of the three agent roles (.claude/agents) to its own files.
//
// As a hook, Claude Code runs it before every Edit, Write and Bash call of the agent that names it in
// its `hooks` (PreToolUse), with the call as JSON on stdin. Exit code 2 refuses the call, and stderr
// tells the agent why. The agents add `|| exit 2`, so a hook that cannot run refuses too:
//
//   node .claude/hooks/role-guard.mjs tests    test-writer: edits test files and the test config
//   node .claude/hooks/role-guard.mjs code     implementer: edits anything else
//   node .claude/hooks/role-guard.mjs review   reviewer: edits nothing
//
// The hook refuses the plain ways to write: the edit tools, redirects, cp, mv, rm, sed -i and the
// like (a folder as a whole only when every file in it is the role's), git commands that change
// history, gh and curl calls that change GitHub (also through npx, npm exec, pnpm dlx, bunx, find
// -exec and the other wrappers), a command or a path built when the command runs, package installs
// and --fix runs. A script can still write anywhere, so the main session also checks what each role
// changed, with a copy of this file taken from HEAD once, before the first role:
//
//   git fsck --no-dangling --no-progress          must report nothing
//   guard="$(mktemp -d)/role-guard.mjs"
//   git --no-replace-objects show HEAD:.claude/hooks/role-guard.mjs > "$guard"
//   [ "$(git hash-object "$guard")" = "$(git rev-parse HEAD:.claude/hooks/role-guard.mjs)" ] && sha256sum "$guard"
//   node "$guard" snapshot                  before each role, with nothing uncommitted; prints a digest
//   node "$guard" verify <role> <digest>    after it; exit 1 lists what the role may not change
//
// The copy sits in the temporary directory, where roles may write, so `sha256sum "$guard"` must print
// the same sum before every snapshot and verify.
//
// verify first compares, without running any program, what git runs or reads (the git binary, its
// settings and hooks in .git, the attributes files), the settings outside the repository that git,
// npm, the shell and Claude Code read (OUTSIDE), the work tree and node_modules. Only when none of
// those changed does it run git, by the absolute path the snapshot found and with fsmonitor and hooks
// off, for the index, the refs, git fsck and the git status of the checkouts next to this one.
//
// It hashes every file of the work tree, tracked, untracked and ignored alike, so neither git's stat
// cache, an index flag nor a .gitignore hides a change from it. It leaves out node_modules at the
// root, which it compares package by package from the size, change time and mode of each file, .git,
// log files and the caches the checks read (CACHES), which every snapshot empties with the ones in
// node_modules and the temporary directory. In what the checks write (GENERATED and the reports) it
// hashes only the files a check loads from anywhere (LOADABLE): a test or a mock there is refused,
// anything else listed apart. It reports a new file git ignores and the `scripts` of package.json,
// and lists apart the files that steer the checks (STEERING). snapshot refuses a tree with
// uncommitted changes, so a write that lands after a role's verify stops the next step.
//
// It does not see other files outside the repository, a process a role left running or a push: the
// roles run with the session's credentials, so protect `main` and `prod` on GitHub too. It is a guard
// against a role straying from its job, not a sandbox.
//
// No role edits the guard itself (GUARD: everything under .claude but the rules, the workflows, the
// release check, the npm and git settings, .mcp.json and any .gitattributes), anything under .git, or
// node_modules. Outside the repository a role writes only to the temporary directory, and installs a
// local build into a sibling checkout (`npm install --no-save ../<this repo>`) for a browser check.
import { createHash, randomBytes } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { existsSync, lstatSync, readdirSync, readFileSync, readlinkSync, realpathSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { delimiter, dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

// ---- this repository ----------------------------------------------------------------------------

/** Test files, relative to the repository root (matched in lower case). */
const TEST_PATHS = [
  /^src\/(.*\/)?tests\//,
  /\.test\.[cm]?[jt]sx?$/,
  /^e2e\//,
  /(^|\/)__mocks__\//,
];
/** Configuration of the checks, and the rules the tests are written from: the test writer may
 *  change them, the implementer may not. */
const CHECK_CONFIG = [
  // how strict the type check is
  /^tsconfig(\.[\w-]+)?\.json$/,
  /^jest\.config\.[cm]?[jt]s$/,
  /^playwright(\.[\w-]+)?\.config\.[cm]?[jt]s$/,
  /^eslint\.config\.[cm]?[jt]s$/,
  /^src\/setuptests\.[cm]?[jt]sx?$/,
  // builds the stylesheet the `next` e2e project runs on
  /^scripts\/nextconsumercss\.ts$/,
  // what `check:package` lets pass
  /^\.attw\.json$/,
  /^\.claude\/rules\/(testing|e2e-testing)\.md$/,
];
/** What the build and the checks write, rebuilt on every run: verify does not walk it. */
const GENERATED = [
  /^dist$/,
  /^e2e\/fixtures\/dist$/,
  /^e2e\/fixtures\/(tailwind|next)-output\.css$/,
  /^src\/components\/css\/generated-scoped-preflight\.css$/,
  /^playground\/(dist|\.vite|node_modules)$/,
];
/** Tracked files a check rewrites: verify lists a change to them apart, to keep or restore. */
const BUILD_OUTPUTS = [];
/** Cache folders the checks read, emptied by every snapshot (with CACHES). */
const CACHE_DIRS = [];

/** Whether the build fetches the full git history: snapshot then refuses a shallow checkout. */
const FULL_HISTORY = false;

// ---- the same in every repository ---------------------------------------------------------------

/** What no role edits: the gate, and the files that decide how npm and git run the checks. */
const GUARD = [
  // everything Claude Code reads under .claude but the rules: the agents, this hook, the checklist,
  // the review records, the settings, skills, commands, output styles and worktrees
  /^\.claude\/(?!rules\/)/,
  /^\.mcp\.json$/,
  /^\.git(\/|$)/,
  /^\.github\//,
  /^scripts\/check-?review\.(mjs|ts)$/,
  // `script-shell` or `ignore-scripts` in an .npmrc changes what `npm test` runs, here and in CI
  /^\.npmrc$/,
  /^\.yarnrc(\.yml)?$/,
  /^\.pnpmfile\.c?js$/,
  /^bunfig\.toml$/,
  // in any folder: `-diff` hides a change from git diff, `filter=` runs a program on git status
  /(^|\/)\.gitattributes$/,
];
/** What npm installs, in any folder: no role changes it, and verify compares the root one by the
 *  size and change time of each file (MODULES_SKIP: the caches the checks keep there). */
const MODULES = /(^|\/)node_modules(\/|$)/;
const MODULES_SKIP = /^\.(?!bin$)/;
/** Left out of verify's walk everywhere: the dependencies at the root, git itself and the reports of
 *  the checks. A node_modules folder anywhere else is walked: Node resolves it before the root one. */
const GENERATED_ALWAYS = [
  /^node_modules$/,
  /^\.git$/,
  /^(coverage|test-results|playwright-report|blob-report|\.nyc_output)$/,
];
/** Log files, left out of the walk (a folder named like one is walked). */
const LOG_FILE = /(^|\/)[^/]+\.log$/;
/** In what the checks write (GENERATED, the reports): files a check loads from wherever they are. A
 *  mock or a test there is a role's file in the wrong place; a type declaration or a config is listed
 *  apart, for the main session to read. */
const LOADABLE = /(^|\/)(__mocks__|__tests__)\/|\.[cm]?tsx?$|(^|\/)(package\.json|tsconfig[\w.-]*\.json|jest\.config\.[cm]?[jt]s|babel\.config\.[cm]?js|\.babelrc(\.json)?)$/;
const TEST_LIKE = /(^|\/)(__mocks__|__tests__)\/|\.(test|spec)\.[cm]?[jt]sx?$/;
/** Caches the checks read (type-check, lint, the build): left out of the walk and emptied by every
 *  snapshot, with the caches of Jest and tsx in the temporary directory and the ones the build tools
 *  keep in node_modules (CACHE_DIRS_ALWAYS), so the next role and the reviewer run the checks without
 *  anything a role left there. */
const CACHES = [
  /(^|\/)[^/]+\.tsbuildinfo$/,
  /(^|\/)\.eslintcache$/,
  /^\.cache$/,
];
const CACHE_DIRS_ALWAYS = ['node_modules/.cache', 'node_modules/.vite', 'node_modules/.vite-temp'];
/** Programs on PATH that a check runs, compared by content in Claude Code's own folders under
 *  ~/.claude (the rest of those folders changes on every command it runs). */
const TOOLS = new Set(['git', 'node', 'npm', 'npx', 'tsx', 'tsc', 'jest', 'playwright', 'eslint', 'sh', 'bash', 'env']);
/** Files a role may change that steer the checks, the roles or the release: verify lists them apart,
 *  for the main session to read. */
const STEERING = [
  /(^|\/)claude(\.local)?\.md$/,
  /^package(-lock)?\.json$/,
  /^\.claude\/rules\//,
];

const ROLES = ['tests', 'code', 'review'];
const [MODE, ...REST] = process.argv.slice(2);

/** The work tree around `dir`: the nearest folder that holds `.git`, found without running git. */
function workTree(dir) {
  for (let at = resolve(dir); ; at = dirname(at)) {
    if (existsSync(join(at, '.git'))) return at;
    if (dirname(at) === at) {
      console.error('role-guard: not inside a git work tree');
      process.exit(1);
    }
  }
}
// as a hook, the repository this file sits in; for snapshot and verify, the one the main session is
// in, so it can run a copy of the file from HEAD
const ROOT = MODE === 'snapshot' || MODE === 'verify'
  ? workTree(process.cwd())
  : resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const TEMP = [...new Set([tmpdir(), '/tmp', process.env.TMPDIR].filter(Boolean).map(p => real(resolve(p))))];

/** The real path of a file that may not exist yet: the nearest existing parent, resolved. */
function real(path) {
  let head = path;
  const tail = [];
  while (!existsSync(head)) {
    const parent = dirname(head);
    if (parent === head) return path;
    tail.unshift(head.slice(parent.length).replace(/^[\\/]/, ''));
    head = parent;
  }
  try {
    return join(realpathSync.native(head), ...tail);
  } catch {
    return path;
  }
}

const ROOT_REAL = real(ROOT);
const inside = (path, dir) => path === dir || path.startsWith(dir.endsWith(sep) ? dir : dir + sep);

/** Stands for a value the hook cannot know before the command runs. */
const UNKNOWN = '\u0000unknown';
/** Stands for `$(mktemp)` (and a variable set from it): a new scratch directory. */
const TEMP_MARK = '\u0000temp';
/** The variables of a word, expanded: from assignments earlier in the same command (`vars`), else
 *  from the environment. What stays unknown (`$(…)`, a variable set elsewhere) is marked UNKNOWN. */
function expand(word, vars = {}) {
  const env = { TMPDIR: process.env.TMPDIR || tmpdir(), RUNNER_TEMP: process.env.RUNNER_TEMP || tmpdir(), ...process.env, ...vars };
  const value = name => (Object.prototype.hasOwnProperty.call(env, name) && typeof env[name] === 'string' ? env[name] : UNKNOWN);
  return word
    .replace(/\$\(mktemp\)/g, TEMP_MARK + UNKNOWN)
    .replace(/^~(?=\/|$)/, process.env.HOME ?? homedir())
    .replace(/\$\{([A-Za-z_][A-Za-z0-9_]*)\}|\$([A-Za-z_][A-Za-z0-9_]*)/g, (_, braced, bare) => value(braced ?? bare))
    .replace(/\$\(…\)|`…`|\$[{(]|\$[0-9#?@*!$-]/g, UNKNOWN);
}

/**
 * Why `role` may not write `file` (resolved against `cwd`), or null when it may. A path is judged
 * both as written and where it really leads, so a symbolic link does not change its owner.
 * @param {string} role @param {string} file @param {string} [cwd]
 */
function refusal(role, file, cwd = ROOT, vars = {}) {
  const expanded = expand(file, vars);
  // the shell expands a glob before the command runs: each file it names now is judged
  if (!expanded.includes(UNKNOWN) && GLOB.test(expanded)) {
    for (const match of globMatches(expanded, cwd)) {
      const why = plainRefusal(role, match, cwd, {});
      if (why) return `${file} names ${match}: ${why}`;
    }
  }
  return plainRefusal(role, file, cwd, vars);
}

/** Glob characters, as the shell reads them in a word. */
const GLOB = /[*?[]/;
/**
 * The paths an unquoted glob (`src/*.ts`) names on disk now, as absolute paths (at most 2000). `**`
 * counts as any depth, as with `globstar`; a glob that matches nothing stays as written.
 * @param {string} pattern @param {string} cwd
 */
function globMatches(pattern, cwd) {
  const parts = resolve(cwd, pattern).split(sep);
  const first = parts.findIndex(part => GLOB.test(part));
  const base = parts.slice(0, first).join(sep) || sep;
  const segments = parts.slice(first);
  const source = segments.map(seg => (seg === '**' ? '(?:.*)' : seg
    .replace(/[.+^${}()|\\]/g, '\\$&')
    .replace(/\[!/g, '[^')
    .replace(/\*/g, '[^/]*')
    .replace(/\?/g, '[^/]'))).join('/').replace(/\(\?:\.\*\)\//g, '(?:.*/)?');
  let re;
  try {
    re = new RegExp(`^${source}$`);
  } catch {
    return [];
  }
  const deep = segments.includes('**');
  /** @type {string[]} */
  const out = [];
  let seen = 0;
  const visit = (full, rel, depth) => {
    let entries;
    try {
      entries = readdirSync(full, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      if (out.length >= 2000 || ++seen > 50000) return;
      const path = rel ? `${rel}/${entry.name}` : entry.name;
      if (re.test(path)) out.push(join(full, entry.name));
      if (entry.isDirectory() && (deep || depth + 1 < segments.length)) visit(join(full, entry.name), path, depth + 1);
    }
  };
  visit(base, '', 0);
  return out;
}

/** `refusal` for a path that is not a glob. */
function plainRefusal(role, file, cwd = ROOT, vars = {}) {
  const expanded = expand(file, vars);
  if (expanded.includes(UNKNOWN)) {
    // `$(mktemp -d)` and the like, assigned earlier in the command, are scratch directories
    if (!expanded.startsWith(TEMP_MARK)) return `${file} is a path built when the command runs, which the guard cannot check; write the path out`;
    if (/(^|\/)\.\.(\/|$)/.test(expanded)) return `${file} climbs out of its scratch directory; write the path out`;
    return null;
  }
  const written = resolve(cwd, expanded);
  const abs = real(written);
  const paths = [];
  if (inside(abs, ROOT_REAL)) paths.push(relative(ROOT_REAL, abs));
  if (inside(written, ROOT)) paths.push(relative(ROOT, written));
  if (!paths.length) {
    if (TEMP.some(dir => inside(abs, dir))) return null;
    return `${file} is outside the repository; write scratch files under ${TEMP[0]}`;
  }
  for (const path of new Set(paths.map(p => p.split(sep).join('/')))) {
    const why = classify(role, path);
    if (why) return why;
  }
  return null;
}

/**
 * Why `role` may not change `path` (relative to the repository root), or null.
 * @param {string} role @param {string} path
 */
function classify(role, path) {
  const lower = path.toLowerCase();
  // a directory is judged as what it holds (`mkdir lib/__tests__`)
  const is = list => list.some(re => re.test(lower) || re.test(`${lower}/`));
  if (is(GUARD)) return `${path} belongs to the review gate, which no role edits`;
  if (role === 'review') return `the reviewer is read-only (${path}); report the change as a finding`;
  if (MODULES.test(lower) || MODULES.test(`${lower}/`)) {
    return `${path} is in node_modules, which npm installs and no role changes; say which package the change needs in your report`;
  }
  const isTest = is(TEST_PATHS);
  const isCheck = is(CHECK_CONFIG);
  if (role === 'tests' && !isTest && !isCheck) {
    return `the test writer edits test files only, and ${path} is not one; list the change the code needs in your report`;
  }
  if (role === 'code' && (isTest || isCheck)) {
    return `the implementer does not edit tests or their configuration (${path}); if a test is wrong, stop and say which and why`;
  }
  return null;
}

/** Left out of the walks: what GENERATED_ALWAYS, GENERATED and CACHES name, and log files. */
const skipped = (path, dir = true) => GENERATED_ALWAYS.some(re => re.test(path)) || GENERATED.some(re => re.test(path))
  || CACHES.some(re => re.test(path)) || (!dir && LOG_FILE.test(path));
/** Of the skipped paths, the ones the checks write (GENERATED and the reports): walked for LOADABLE
 *  files only. */
const output = path => (GENERATED_ALWAYS.some(re => re.test(path)) && !/^(node_modules|\.git)$/.test(path)) || GENERATED.some(re => re.test(path));

/**
 * Why `role` may not remove, replace or fill the directory `dir` as a whole (`rm -rf src`, `cp -r x
 * .claude/`, `tar -x`), or null: every file in it must be the role's. A path that is not an
 * existing directory in the repository is judged by `refusal` alone.
 * @param {string} role @param {string} dir @param {string} cwd @param {Record<string, string>} vars
 */
function dirRefusal(role, dir, cwd, vars) {
  const why = refusal(role, dir, cwd, vars);
  if (why) return why;
  const expanded = expand(dir, vars);
  if (expanded.includes(UNKNOWN)) return null;
  if (GLOB.test(expanded)) {
    for (const match of globMatches(expanded, cwd)) {
      const inner = dirRefusal(role, match, cwd, {});
      if (inner) return `${dir} names ${match}: ${inner}`;
    }
    return null;
  }
  const abs = real(resolve(cwd, expanded));
  if (!inside(abs, ROOT_REAL)) return null;
  let stat;
  try {
    stat = lstatSync(abs);
  } catch {
    return null;
  }
  if (!stat.isDirectory()) return null;
  const start = relative(ROOT_REAL, abs).split(sep).join('/');
  let seen = 0;
  /** @returns {string | null} */
  const visit = (full, rel) => {
    for (const entry of readdirSync(full, { withFileTypes: true })) {
      const path = rel ? `${rel}/${entry.name}` : entry.name;
      if (skipped(path, entry.isDirectory())) continue;
      if (++seen > 50000) return `${dir} holds too many files to check; name the files`;
      const inner = entry.isDirectory() ? visit(join(full, entry.name), path) : classify(role, path);
      if (inner) return entry.isDirectory() ? inner : `${dir} holds ${path}: ${inner}`;
    }
    return null;
  };
  return visit(abs, start);
}

/** Whether a word names a package or a folder on disk rather than one on the registry. */
const isLocalPath = word => /^(\.{1,2}([\\/]|$)|[\\/]|~[\\/]|file:|[A-Za-z]:[\\/])/.test(word);

// ---- reading a shell command --------------------------------------------------------------------

/**
 * Splits a command into simple commands: each an array of words with quotes removed, and the
 * targets of its output redirects. Command substitutions and here-documents are returned too.
 */
function parse(command) {
  /** @type {{ words?: string[], redirects?: string[], heredoc?: boolean, before?: string, after?: string, mark?: string }[]} */
  const list = [];
  let lastOp = ';';
  const inner = [];
  let words = [];
  let redirects = [];
  let heredoc = false;
  let word = null;
  let redirectNext = false;
  const flush = () => {
    if (word === null) return;
    if (redirectNext) redirects.push(word);
    else words.push(word);
    word = null;
    redirectNext = false;
  };
  // `op` is the operator after the command (`;`, `&&`, `||`, `|`, `&`): a `cd` in a pipeline or in
  // the background changes the directory of a subshell only
  const end = (op = ';') => {
    flush();
    if (words.length || redirects.length) list.push({ words, redirects, heredoc, before: lastOp, after: op });
    lastOp = op;
    words = [];
    redirects = [];
    heredoc = false;
  };
  /** `$(mktemp)` when the substitution only makes a scratch directory, else `$(…)`. */
  const placeholder = body => (SCRATCH_MKTEMP.test(body) ? '$(mktemp)' : '$(…)');
  /** The text of `$(...)` from index i (at the `(`), and the index after it. */
  const substitution = i => {
    let depth = 0;
    for (let j = i; j < command.length; j++) {
      if (command[j] === '(') depth++;
      else if (command[j] === ')' && --depth === 0) return [command.slice(i + 1, j), j];
    }
    return [command.slice(i + 1), command.length];
  };
  for (let i = 0; i < command.length; i++) {
    const c = command[i];
    if (c === '\\' && i + 1 < command.length) {
      word = (word ?? '') + command[++i];
    } else if (c === "'") {
      const close = command.indexOf("'", i + 1);
      const stop = close < 0 ? command.length : close;
      word = (word ?? '') + command.slice(i + 1, stop);
      i = stop;
    } else if (c === '"') {
      let j = i + 1;
      let text = '';
      for (; j < command.length && command[j] !== '"'; j++) {
        if (command[j] === '\\' && j + 1 < command.length) text += command[++j];
        else if (command[j] === '$' && command[j + 1] === '(') {
          const [body, stop] = substitution(j + 1);
          inner.push(body);
          text += placeholder(body);
          j = stop;
        } else if (command[j] === '`') {
          const close = command.indexOf('`', j + 1);
          const stop = close < 0 ? command.length : close;
          inner.push(command.slice(j + 1, stop));
          text += '`…`';
          j = stop;
        } else text += command[j];
      }
      word = (word ?? '') + text;
      i = j;
    } else if (c === '$' && command[i + 1] === '(') {
      const [body, stop] = substitution(i + 1);
      inner.push(body);
      word = (word ?? '') + placeholder(body);
      i = stop;
    } else if (c === '`') {
      const close = command.indexOf('`', i + 1);
      const stop = close < 0 ? command.length : close;
      inner.push(command.slice(i + 1, stop));
      word = (word ?? '') + '`…`';
      i = stop;
    } else if (c === '<' && command[i + 1] === '(') {
      const [body, stop] = substitution(i + 1);
      inner.push(body);
      word = (word ?? '') + '<(…)';
      i = stop;
    } else if (/\s/.test(c) && c !== '\n') {
      flush();
    } else if (c === '\n' || c === ';' || c === '|' || c === '&' || c === '(' || c === ')') {
      if (c === '&' && command[i + 1] === '>') {
        flush();
        redirectNext = true;
        i += command[i + 2] === '>' ? 2 : 1;
        continue;
      }
      let op = c === '\n' ? ';' : c;
      if ((c === '|' || c === '&') && command[i + 1] === c) {
        op = c + c;
        i++;
      } else if (c === '|' && command[i + 1] === '&') i++;
      end(op);
      // a subshell: what `cd` and assignments change inside it is gone after it
      if (c === '(' || c === ')') list.push({ mark: c });
    } else if (c === '>') {
      // `2>&1`, `>&2`: a descriptor, not a file
      const digits = word !== null && /^\d+$/.test(word) ? word : null;
      if (digits !== null) word = null;
      else flush();
      let j = i + 1;
      if (command[j] === '>' || command[j] === '|') j++;
      if (command[j] === '&') {
        j++;
        while (/\d|-/.test(command[j] ?? '')) j++;
        i = j - 1;
        continue;
      }
      redirectNext = true;
      i = j - 1;
    } else if (c === '<') {
      flush();
      if (command[i + 1] === '<' && command[i + 2] !== '<') {
        // a here-document: its body is input, not a command
        heredoc = true;
        const match = /^<<-?\s*(['"]?)([\w.-]+)\1/.exec(command.slice(i));
        if (match) {
          const newline = command.indexOf('\n', i);
          const close = newline < 0 ? -1 : command.indexOf(`\n${match[2]}`, newline);
          const lineEnd = newline < 0 ? command.length : newline;
          // keep the rest of the line (`node - <<EOF > out`), skip the body
          const rest = command.slice(i + match[0].length, lineEnd);
          const after = close < 0 ? command.length : command.indexOf('\n', close + 1);
          const tailStart = after < 0 ? command.length : after;
          command = command.slice(0, i) + rest + '\n' + command.slice(tailStart);
          i -= 1;
          continue;
        }
        i++;
      } else if (command[i + 1] === '<' && command[i + 2] === '<') {
        heredoc = true;
        i += 2;
      }
      // `< file` reads; skip the file name
      redirectNext = false;
      let j = i + 1;
      while (command[j] === ' ') j++;
      while (j < command.length && !/[\s;|&()]/.test(command[j])) j++;
      i = j - 1;
    } else {
      word = (word ?? '') + c;
    }
  }
  end();
  return { list, inner };
}

/** `mktemp` that makes a scratch file or directory in the temporary directory: no template, or a
 *  template without a slash under -t or --tmpdir. */
const SCRATCH_MKTEMP = /^\s*mktemp((\s+(-d|-q|-u|--directory|--quiet|--dry-run))*\s*|((\s+(-d|-q|-u|--directory|--quiet|--dry-run))*\s+(-t|--tmpdir)(\s+(-d|-q|-u|--directory|--quiet|--dry-run))*\s+['"]?[\w.-]*X{3,}[\w.-]*['"]?\s*))$/;
/** Shell words that come before a command (`if`, `then`, `do`, `!`, `{`). */
const KEYWORDS = new Set(['if', 'then', 'else', 'elif', 'fi', 'do', 'done', 'while', 'until', '!', '{', '}', 'esac']);

/** Commands that run the rest of their words as a command. */
const WRAPPERS = new Set([
  'sudo', 'doas', 'env', 'command', 'exec', 'time', 'nice', 'ionice', 'nohup', 'setsid', 'timeout', 'stdbuf',
  'unbuffer', 'chronic', 'busybox', 'xargs', 'npx', 'pnpx', 'bunx', 'flock', 'script', 'parallel', 'watch',
  'strace', 'ltrace',
]);
/** The options of a wrapper that take the next word as their value (`timeout -s KILL`, `npx -p pkg`). */
const WRAPPER_VALUES = {
  // (-i takes its replace string attached, if at all: `-i`, `-i{}`)
  xargs: /^-[ILnPsdEa]$|^--(arg-file|delimiter|max-args|max-procs|max-lines)$/,
  timeout: /^(-s|--signal|-k|--kill-after)$/,
  npx: /^(-p|--package)$/,
  pnpx: /^(-p|--package)$/,
  exec: /^(-p|--package)$/,
  watch: /^(-n|--interval|-g|--chgexit|-q|--equexit)$/,
  strace: /^(-o|-e|-p|-s|-u|-a|-E|-P|-X|-O|-S)$/,
  ltrace: /^(-o|-e|-p|-s|-u|-a|-E|-n)$/,
  nice: /^(-n|--adjustment)$/,
  ionice: /^(-c|-n|-p|-t)$/,
};
/** Programs that change the files named on their command line. */
const FILE_WRITERS = /^(rm|rmdir|unlink|shred|truncate|touch|mv|cp|ln|install|rsync|sed|perl|ruby|chmod|chown|tee|dd|tar|bsdtar|unzip|patch|sponge|sd|dos2unix|unix2dos|gzip|gunzip|bzip2|bunzip2|xz|unxz|lzma|unlzma|zstd|unzstd|lz4|brotli)$/;
/** Compressors: without -c they replace each file named with its packed or unpacked copy. */
const COMPRESSORS = /^(gzip|gunzip|bzip2|bunzip2|xz|unxz|lzma|unlzma|zstd|unzstd|lz4|brotli)$/;
/** Editors that write the files they open. */
const EDITORS = /^(vi|vim|nvim|view|ex|ed|nano|pico|emacs|micro|kak|hx)$/;
/** Programs that run code given on their command line or on stdin. */
const INTERPRETERS = /^(node|nodejs|deno|bun|tsx|ts-node|python[\d.]*|perl|ruby|php|bash|sh|zsh|dash|fish|pwsh|powershell)$/;
const READ_ONLY_GIT = new Set([
  'status', 'diff', 'log', 'show', 'blame', 'grep', 'ls-files', 'ls-tree', 'rev-parse', 'rev-list',
  'merge-base', 'describe', 'cat-file', 'shortlog', 'name-rev', 'for-each-ref', 'show-ref', 'range-diff',
  'whatchanged', 'help', 'version', 'check-ignore', 'diff-tree', 'diff-files', 'diff-index', 'count-objects',
]);
const NPM_PROGRAMS = new Set(['npm', 'pnpm', 'yarn', 'bun']);
const NPM_REFUSED = new Set([
  'publish', 'unpublish', 'version', 'pkg', 'link', 'unlink', 'deprecate', 'dist-tag', 'owner', 'access',
  'token', 'adduser', 'login', 'logout', 'team', 'org', 'set', 'config', 'patch', 'patch-commit',
]);
const NPM_PACKAGE_COMMANDS = new Set(['install', 'i', 'in', 'add', 'uninstall', 'remove', 'rm', 'r', 'un', 'unlink', 'update', 'up', 'upgrade']);
/** Commands that install, remove or rebuild what is in node_modules, or write a new package. */
const NPM_INSTALLS = new Set([
  'ci', 'clean-install', 'install-clean', 'isntall-clean', 'ic', 'install-test', 'it', 'cit', 'install-ci-test',
  'clean-install-test', 'sit', 'dedupe', 'ddp', 'prune', 'rebuild', 'rb', 'init', 'create',
  'innit', 'shrinkwrap', 'import',
]);
/** npm, pnpm and yarn options that take the next word as their value. */
const NPM_VALUES = /^(--prefix|-C|--dir|--cwd|--userconfig|--globalconfig|--cache|--registry|-w|--workspace|--filter|-F)$/;
/** `npm exec`, `pnpm dlx` and the like: they run the words after them as a command. */
const NPM_RUNS = new Set(['exec', 'x', 'dlx']);

/** The words of `args` that are not options or the values of the options in `valued`. */
function positional(args, valued) {
  const out = [];
  for (let k = 0; k < args.length; k++) {
    if (valued.test(args[k])) k++;
    else if (args[k] === '--') {
      out.push(...args.slice(k + 1));
      break;
    } else if (!/^-/.test(args[k])) out.push(args[k]);
  }
  return out;
}

/**
 * Why `role` may not run `command`, or null.
 * @param {string} role @param {string} command @param {string} cwd
 */
function commandRefusal(role, command, cwd, vars = {}) {
  const { list, inner } = parse(command);
  for (const body of inner) {
    const why = commandRefusal(role, body, cwd, vars);
    if (why) return why;
  }
  const state = { here: cwd, prev: cwd, stack: /** @type {string[]} */ ([]), vars: { ...vars } };
  /** @type {{ here: string, vars: Record<string, string> }[]} */
  const subshells = [];
  for (const entry of list) {
    if (entry.mark === '(') {
      subshells.push({ here: state.here, vars: { ...state.vars } });
      continue;
    }
    if (entry.mark === ')') {
      const outer = subshells.pop();
      if (outer) Object.assign(state, outer);
      continue;
    }
    const why = simpleRefusal(role, entry.words ?? [], entry.redirects ?? [], state, entry);
    if (why) return why;
  }
  return null;
}

/** Records `NAME=value` words (alone, or after export, local, declare, readonly) in `state.vars`. */
function assign(words, state) {
  for (const word of words) {
    const m = /^([A-Za-z_][A-Za-z0-9_]*)=(.*)$/s.exec(word);
    if (!m) continue;
    state.vars[m[1]] = expand(m[2], state.vars);
  }
}

/**
 * Why `role` may not run one simple command, or null. `state.here` is the directory it runs in,
 * which `cd` changes for the commands after it.
 * @param {string} role @param {string[]} all @param {string[]} redirects
 * @param {{ here: string, prev: string, stack: string[], vars: Record<string, string> }} state
 * @param {{ before?: string, after?: string }} [place] the operators around the command
 */
function simpleRefusal(role, all, redirects, state, place = {}) {
  for (const target of redirects) {
    if (target === '/dev/null' || target === '/dev/stdout' || target === '/dev/stderr') continue;
    const why = refusal(role, target, state.here, state.vars);
    if (why) return `this command writes to ${target}: ${why}`;
  }
  let start = 0;
  while (start < all.length && KEYWORDS.has(all[start])) start++;
  // `for f in …`, `select f in …`: the loop variable is known only when it runs
  if (/^(for|select)$/.test(all[start] ?? '')) {
    if (all[start + 1]) state.vars[all[start + 1]] = UNKNOWN;
    return null;
  }
  if (start) all = all.slice(start);
  start = 0;
  while (start < all.length && /^[A-Za-z_][A-Za-z0-9_]*=/.test(all[start])) start++;
  if (start === all.length) {
    assign(all, state);
    return null;
  }
  let words = all.slice(start);
  // xargs adds arguments read from its input: what they name is known only when it runs
  let fromInput = false;
  /** The string xargs -I, -i or --replace puts each input line in place of, if any. */
  let replaceWith = /** @type {string | null} */ (null);
  if (/^(export|local|declare|readonly|typeset)$/.test(words[0])) {
    assign(words.slice(1), state);
    return null;
  }
  for (;;) {
    const first = words[0]?.split('/').pop();
    // `npm exec`, `npm x`, `pnpm dlx`, `yarn exec`, `bun x`: a package runner, like npx
    const sub = first && NPM_PROGRAMS.has(first) ? words.slice(1).find(a => !/^-/.test(a)) : undefined;
    if (sub && NPM_RUNS.has(sub)) {
      words = ['exec', ...words.slice(words.indexOf(sub, 1) + 1)];
    } else if (!first || !WRAPPERS.has(first)) break;
    const wrapper = words.shift().split('/').pop();
    if ((wrapper === 'xargs' || wrapper === 'parallel') && role === 'review') {
      return `the reviewer does not run commands through ${wrapper}; run each command itself`;
    }
    if (wrapper === 'xargs' || wrapper === 'parallel') fromInput = true;
    // skip the wrapper's own options (`timeout 60`, `env -i`, `npx -y`); a command given as one
    // string (`env -S`, `npx -c`, `flock -c`, `script -c`) is checked like this one
    while (words.length && (/^-/.test(words[0]) || /^\d+[smh]?$/.test(words[0]) || /^[A-Za-z_][A-Za-z0-9_]*=/.test(words[0]))) {
      const option = words.shift();
      if (option === '--') break;
      const text = /^(-S|--split-string|-c|--call|--command)$/.test(option) ? words.shift()
        : /^(--split-string|--call|--command)=/.test(option) ? option.slice(option.indexOf('=') + 1)
        : /^-S./.test(option) && wrapper === 'env' ? option.slice(2) : null;
      if (text !== null) {
        const why = commandRefusal(role, text ?? '', state.here, state.vars);
        if (why) return why;
        return null;
      }
      if (wrapper === 'xargs') {
        const attached = /^-i(.*)$|^-I(.+)$|^--replace(?:=(.*))?$/.exec(option);
        if (attached) replaceWith = attached[1] || attached[2] || attached[3] || '{}';
      }
      if (WRAPPER_VALUES[wrapper]?.test(option)) {
        const value = words.shift();
        if (wrapper === 'xargs' && option === '-I' && value) replaceWith = value;
        // `strace -o file` writes the file
        if ((wrapper === 'strace' || wrapper === 'ltrace') && option === '-o' && value) {
          const why = refusal(role, value, state.here, state.vars);
          if (why) return `${wrapper} -o writes ${value}: ${why}`;
        }
      }
    }
    // `flock <file> command`, `script <file>` without -c: the next word is not the command
    if (wrapper === 'flock' && words.length) words.shift();
    if (wrapper === 'script') {
      if (role === 'review') return 'the reviewer does not run script; run the command itself';
      return null;
    }
    // watch runs its words through `sh -c`, joined: check them as a command line
    if (wrapper === 'watch') return commandRefusal(role, words.join(' '), state.here, state.vars);
  }
  if (!words.length) return null;
  if (fromInput) {
    // with -I the input goes in place of its string; otherwise it is added at the end (parallel puts
    // it in place of {} when the command has one: both count)
    words = replaceWith
      ? words.map(w => (w.includes(replaceWith) ? '$(…)' : w))
      : [...words.map(w => (w.includes('{}') ? '$(…)' : w)), '$(…)'];
  }
  const [written, ...args] = words;
  const program = expand(written, state.vars);
  // `$(echo gh) pr merge`, `$tool push`: a command the guard cannot read before it runs
  if (program.includes(UNKNOWN)) return `the command ${written} is named when it runs, which the guard cannot check; write the command out`;
  const name = program.split('/').pop();

  if (name === 'cd' || name === 'pushd' || name === 'popd') {
    // in a pipeline or in the background, cd changes the directory of a subshell only
    if (place.before === '|' || place.after === '|' || place.after === '&') return null;
    if (name === 'popd') {
      state.here = state.stack.pop() ?? state.here;
      return null;
    }
    const operand = args.find(a => a === '-' || !/^-/.test(a));
    if (operand === '-') {
      [state.here, state.prev] = [state.prev, state.here];
      return null;
    }
    const to = expand(operand ?? process.env.HOME ?? homedir(), state.vars);
    let next;
    if (to.startsWith(TEMP_MARK)) {
      if (/(^|\/)\.\.(\/|$)/.test(to)) return `cd ${operand} climbs out of its scratch directory; write the path out`;
      next = join(TEMP[0], '.scratch');
    } else if (to.includes(UNKNOWN)) {
      return `cd ${operand}: a directory named when the command runs, which the guard cannot follow; write the path out`;
    } else {
      next = resolve(state.here, to);
      // if cd fails, the commands after it run where the shell was
      if (!existsSync(next) && place.after !== '&&') return `cd ${operand}: the directory does not exist yet; make it first, or join the commands after cd with &&`;
    }
    if (name === 'pushd') state.stack.push(state.here);
    state.prev = state.here;
    state.here = next;
    return null;
  }
  if (name === 'read' || name === 'mapfile' || name === 'readarray') {
    for (const a of positional(args, /^-[pdntuNC]$/)) state.vars[a] = UNKNOWN;
    return null;
  }
  if (name === 'eval') return commandRefusal(role, args.join(' '), state.here, state.vars);
  if (name === 'source' || name === '.') {
    if (role === 'review') return `the reviewer does not run ${name}: run the command itself`;
    return null;
  }

  if (EDITORS.test(name)) return `${name} writes the files it opens; use the edit tools, which the guard can check`;

  if (name === 'git') {
    let i = 0;
    while (i < args.length && /^-/.test(args[i])) {
      // -c and --config-env set any configuration for one command (hooks, pagers, fsmonitor)
      if (/^(-c|--config-env|--exec-path)(=|$)/.test(args[i]) || /^-c./.test(args[i])) {
        return 'git -c and --config-env can run any command; run git without them';
      }
      if (/^-C$|^--(git-dir|work-tree|namespace)$/.test(args[i])) i++;
      i++;
    }
    const sub = args[i];
    const rest = args.slice(i + 1);
    if (rest.some(a => /^(-O|--open-files-in-pager|--ext-diff)(=|$)/.test(a) || /^-O./.test(a))) {
      return `git ${sub} ${rest.find(a => /^(-O|--open-files-in-pager|--ext-diff)/.test(a))} runs another program; leave it out`;
    }
    if (sub === undefined || READ_ONLY_GIT.has(sub)) {
      if ((sub === 'diff' || sub === 'log' || sub === 'show') && rest.some(a => /^--output(=|$)/.test(a))) {
        return 'git --output writes a file; send the output to the terminal';
      }
      return null;
    }
    const names = rest.filter(a => !/^-/.test(a));
    if (sub === 'branch') {
      const changes = rest.some(a => /^(-[dDmMcCfu]|--(delete|move|copy|force|set-upstream-to|unset-upstream|edit-description|track|no-track))(=|$)/.test(a));
      const lists = rest.some(a => /^(-l|--list|--contains|--no-contains|--merged|--no-merged|--points-at|--show-current)(=|$)/.test(a));
      if (!changes && (names.length === 0 || lists)) return null;
    }
    if (sub === 'tag') {
      const changes = rest.some(a => /^(-[dasfmuF]|--(delete|annotate|sign|force|message|file|local-user))(=|$)/.test(a));
      const lists = rest.some(a => /^(-l|--list|-n\d*|--contains|--no-contains|--merged|--no-merged|--points-at)(=|$)/.test(a));
      if (!changes && (names.length === 0 || lists)) return null;
    }
    if (sub === 'stash' && /^(list|show)$/.test(rest[0] ?? '')) return null;
    if (sub === 'worktree' && rest[0] === 'list') return null;
    if (sub === 'remote' && (rest.length === 0 || /^(-v|--verbose|show|get-url)$/.test(rest[0]))) return null;
    if (sub === 'config') {
      const changes = rest.some(a => /^(--unset|--unset-all|--add|--replace-all|--rename-section|--remove-section|-e|--edit)$/.test(a));
      const reads = rest.some(a => /^(--get|--get-all|--get-regexp|--list|-l)$/.test(a));
      if (!changes && (reads || names.length === 1)) return null;
    }
    if (sub === 'archive') {
      const output = rest.find(a => /^(-o|--output)(=|$)/.test(a));
      const file = output?.includes('=') ? output.split('=')[1] : output ? rest[rest.indexOf(output) + 1] : null;
      const why = file ? refusal(role, file, state.here, state.vars) : null;
      return why ? `git archive writes ${file}: ${why}` : null;
    }
    if (sub === 'clone') {
      const dest = names[1];
      const why = dest ? refusal(role, dest, state.here, state.vars) : 'git clone without a directory writes into the current one';
      return why ? `git clone: ${why}` : null;
    }
    return `git ${sub} changes the repository or its history; the main session commits and merges. Read with git status, diff, log and show`;
  }

  if (name === 'gh') {
    const sub = args[0];
    if (sub === 'api') {
      const method = args.find((a, k) => /^(-X|--method)$/.test(args[k - 1] ?? ''))
        ?? args.find(a => /^--method=/.test(a))?.slice(9)
        ?? args.find(a => /^-X./.test(a))?.slice(2);
      const sends = args.some(a => /^(-f|-F|--field|--raw-field|--input)(=|$)/.test(a) || /^-[fF]\S/.test(a));
      if ((method && method.toUpperCase() !== 'GET') || sends) return 'gh api with a method or fields writes to GitHub; no role does';
      return null;
    }
    if (/^(pr|issue|run|repo|release|workflow|search|label|cache)$/.test(sub ?? '') && /^(view|list|diff|checks|status|watch)$/.test(args[1] ?? '')) return null;
    if (sub === 'status' || sub === 'search' || sub === 'help' || sub === '--version') return null;
    return `gh ${args.slice(0, 2).join(' ')} acts on GitHub; no role does`;
  }

  if (name === 'curl') {
    const method = args.find((a, k) => /^(-X|--request)$/.test(args[k - 1] ?? ''))
      ?? args.find(a => /^--request=/.test(a))?.slice(10)
      ?? args.find(a => /^-X./.test(a))?.slice(2);
    const sends = args.some(a => /^(-d|--data|--data-[\w-]+|-F|--form|--form-string|-T|--upload-file|--json)(=|$)/.test(a) || /^-[dFT]./.test(a));
    if ((method && method.toUpperCase() !== 'GET' && method.toUpperCase() !== 'HEAD') || sends) {
      return 'curl with a method or data sends a change to a server; no role does';
    }
  }

  if (NPM_PROGRAMS.has(name)) {
    const words = positional(args, NPM_VALUES);
    const sub = words[0];
    if (sub && NPM_REFUSED.has(sub)) return `${name} ${sub} changes the package, its registry or its config; no role does`;
    // bare `yarn` (and `bun` with no command) installs; so do `npm ci`, `dedupe`, `rebuild`
    if ((!sub && /^(yarn|pnpm)$/.test(name)) || (sub && NPM_INSTALLS.has(sub)) || (sub === 'audit' && words[1] === 'fix')) {
      return `${[name, sub, sub === 'audit' ? 'fix' : ''].filter(Boolean).join(' ')} changes node_modules or the lock file, which no role does; say which package the change needs in your report`;
    }
    if (sub && NPM_PACKAGE_COMMANDS.has(sub)) {
      const packages = words.slice(1);
      // a local build installed into a sibling checkout for a browser check (`cd ../web && npm
      // install --no-save ../md`): it changes that checkout's node_modules, not this repository
      const sibling = !inside(real(state.here), ROOT_REAL) && args.includes('--no-save') && packages.length > 0 && packages.every(isLocalPath)
        && !args.some(a => NPM_VALUES.test(a) || /^--(prefix|dir|cwd)=/.test(a));
      if (!sibling) {
        return `${name} ${[sub, ...packages].join(' ')} changes the dependencies in node_modules, which no role does; say which package the change needs in your report`;
      }
    }
  }

  if (args.some(a => /^--(fix|fix-dry-run=false|write)$/.test(a) || /^--fix=/.test(a)) || (/^(prettier|eslint|biome)$/.test(name) && args.includes('-w'))) {
    return 'a --fix or --write run rewrites test and code files alike; change the lines it names by hand';
  }
  // `-u` means "update snapshots" only to a test runner (`sort -u` and `diff -u` are fine)
  const runner = /^(jest|playwright|vitest)$/.test(name) || (NPM_PROGRAMS.has(name) && args.some(a => /^(test|t|run|run-script)$/.test(a)));
  const updates = args.some(a => /^(--update-snapshots?|--updateSnapshot|--update-snapshot|--test-update-snapshots)(=|$)/.test(a)) || (runner && args.includes('-u'));
  if (role !== 'tests' && updates) {
    return 'updating snapshots changes the tests; only the test writer does';
  }

  if (INTERPRETERS.test(name)) {
    // the main session's check: a role that takes a snapshot again only spoils its own verify
    if (args.some(a => a === 'snapshot' || a === 'verify') && args.some(a => a === '-' || /role-guard/.test(a))) {
      return 'snapshot and verify are the main session\'s; read the guard or run its tests (node --test) instead';
    }
    const shell = /^(bash|sh|zsh|dash|fish)$/.test(name);
    // a shell's -c text is a command line: check it like this one
    const c = shell ? args.findIndex(a => /^-[a-z]*c[a-z]*$/.test(a)) : -1;
    if (c >= 0 && args[c + 1] !== undefined) return commandRefusal(role, args[c + 1], state.here, state.vars);
    // inline code and scripts can write anything; verify, not this hook, checks what they did
    if (/^(perl|ruby)$/.test(name) && args.some(a => /^-[a-zA-Z]*i/.test(a))) {
      for (const target of positional(args, /^(-e|-E|-I|-M)$/)) {
        const why = refusal(role, target, state.here, state.vars);
        if (why) return `${name} -i writes ${target}: ${why}`;
      }
    }
    return null;
  }

  if (name === 'find') {
    const roots = [];
    for (const a of args) {
      if (/^[-(!]/.test(a)) break;
      roots.push(a);
    }
    for (let k = 0; k < args.length; k++) {
      const action = args[k];
      if (action === '-delete' || /^-(fprint|fprintf|fls|fprint0)$/.test(action)) {
        if (role === 'review') return `find ${action} writes; the reviewer lists and reads only`;
        const targets = action === '-delete' ? (roots.length ? roots : ['.']) : [args[k + 1]];
        for (const target of targets) {
          const why = action === '-delete' ? dirRefusal(role, target ?? '.', state.here, state.vars) : refusal(role, target ?? '.', state.here, state.vars);
          if (why) return `find ${action} under ${target}: ${why}`;
        }
      }
      // -exec and its kin run the words up to `;` or `+` as a command, once per file found
      if (/^-(exec|execdir|ok|okdir)$/.test(action)) {
        const end = args.findIndex((a, n) => n > k && (a === ';' || a === '+'));
        const raw = args.slice(k + 1, end < 0 ? args.length : end);
        const exec = raw.map(a => a.replace('{}', roots[0] ?? '.'));
        const why = simpleRefusal(role, exec, [], { ...state, stack: [...state.stack], vars: { ...state.vars } });
        if (why) return `find ${action}: ${why}`;
        // a command that writes the files it is given writes every file found
        if (raw.some(a => a.includes('{}')) && FILE_WRITERS.test(expand(raw[0] ?? '', state.vars).split('/').pop() ?? '')) {
          for (const root of roots.length ? roots : ['.']) {
            const whole = dirRefusal(role, root, state.here, state.vars);
            if (whole) return `find ${action} ${raw[0]} under ${root}: ${whole}`;
          }
        }
        if (end > k) k = end;
      }
    }
    return null;
  }

  /** @type {string[]} */
  const targets = [];
  /** Directories the command removes, replaces or fills as a whole: every file in them counts. */
  const wholes = [];
  const operands = args.filter(a => !/^-/.test(a));
  const flag = re => args.some(a => re.test(a));
  /**
   * `cp`, `mv`, `rsync` and the like: what lands where. A source copied into an existing directory
   * lands under its own name there (`rsync src/ dest` copies the contents), and a directory copied
   * or moved brings every file in it.
   */
  const copies = (sources, dest, recursive, contentsOnSlash) => {
    const into = sources.length > 1 || /\/$/.test(dest) || isDir(dest, state);
    for (const source of sources) {
      const bare = source.replace(/\/+$/, '');
      const landing = !into ? dest : contentsOnSlash && /\/$/.test(source) ? dest : join(dest, bare.split('/').pop() ?? bare);
      targets.push(landing);
      if (!recursive) continue;
      wholes.push(landing);
      const from = expand(source, state.vars);
      if (from.includes(UNKNOWN) || !isDir(source, state)) continue;
      for (const file of filesUnder(resolve(state.here, from))) targets.push(join(landing, file));
    }
  };
  if (COMPRESSORS.test(name)) {
    // without -c (or a test or a listing) each file named is replaced by its packed or unpacked copy
    const toStdout = args.some(a => (/^-[a-zA-Z0-9]*[ctl]/.test(a) && !/^--/.test(a)) || /^--(stdout|to-stdout|test|list)$/.test(a));
    const o = args.findIndex(a => a === '-o' || a === '--output');
    if (o >= 0) targets.push(args[o + 1]);
    targets.push(...args.filter(a => /^--output=/.test(a)).map(a => a.slice(9)));
    if (!toStdout) {
      const recursive = flag(/^(-[a-zA-Z]*r[a-zA-Z]*|--recursive)$/);
      for (const file of positional(args, /^(-o|--output|-S|--suffix|-T|--threads|-M|--memory|-D|-q|-w)$/)) {
        if (file === '-') continue;
        targets.push(file, file.replace(/\.[^./]+$/, ''), `${file}.gz`);
        if (recursive) wholes.push(file);
      }
    }
  }
  switch (name) {
    case 'rm':
      (flag(/^(-[a-zA-Z]*[rR][a-zA-Z]*|--recursive)$/) ? wholes : targets).push(...operands);
      break;
    case 'rmdir': case 'touch': case 'mkdir': case 'truncate': case 'shred': case 'unlink':
      targets.push(...operands);
      break;
    case 'chmod': case 'chown':
      (flag(/^(-[a-zA-Z]*R[a-zA-Z]*|--recursive)$/) ? wholes : targets).push(...operands.slice(1));
      break;
    case 'cp': case 'ln': case 'install': case 'rsync': case 'scp': {
      const t = args.findIndex(a => a === '-t' || a === '--target-directory');
      const tEq = args.find(a => a.startsWith('--target-directory='));
      const dest = t >= 0 ? args[t + 1] : tEq ? tEq.split('=')[1] : operands[operands.length - 1];
      const sources = operands.filter(a => a !== dest);
      const recursive = name === 'rsync' || flag(/^(-[a-zA-Z]*[rRa][a-zA-Z]*|--recursive|--archive)$/);
      if (dest) copies(t >= 0 || tEq ? sources : operands.slice(0, -1), t >= 0 || tEq ? `${dest}/` : dest, recursive, name === 'rsync');
      break;
    }
    case 'mv': {
      const t = args.findIndex(a => a === '-t' || a === '--target-directory');
      const dest = t >= 0 ? args[t + 1] : operands[operands.length - 1];
      const sources = t >= 0 ? operands.filter(a => a !== dest) : operands.slice(0, -1);
      // a file moved away is removed where it was
      wholes.push(...sources);
      if (dest) copies(sources, t >= 0 ? `${dest}/` : dest, true, false);
      break;
    }
    case 'tee':
      targets.push(...operands);
      break;
    case 'sed':
      if (args.some(a => /^(-[a-zA-Z]*i|--in-place)/.test(a))) {
        const scripted = args.some(a => /^(-e|-f|--expression|--file)(=|$)/.test(a));
        const files = positional(args, /^(-e|-f|--expression|--file|-l|--line-length)$/).slice(scripted ? 0 : 1);
        targets.push(...(files.length ? files : ['.']));
      }
      break;
    case 'dd':
      targets.push(...args.filter(a => a.startsWith('of=')).map(a => a.slice(3)));
      break;
    case 'curl': {
      const o = args.findIndex(a => /^(-o|--output)$/.test(a));
      if (o >= 0) targets.push(args[o + 1]);
      if (args.some(a => /^(-O|--remote-name|-J)$/.test(a))) targets.push('./download');
      break;
    }
    case 'wget': {
      const o = args.findIndex(a => /^(-O|--output-document)$/.test(a));
      targets.push(o >= 0 ? args[o + 1] : './download');
      break;
    }
    case 'tar': case 'bsdtar': case 'gtar': {
      const c = args.findIndex(a => a === '-C' || a === '--directory');
      const cEq = args.find(a => a.startsWith('--directory='));
      const where = c >= 0 ? args[c + 1] : cEq ? cEq.slice(12) : '.';
      // an archive can hold any path: extracting it fills its directory as a whole
      if (args.some(a => /^-?[a-zA-Z]*x/.test(a) || a === '--extract' || a === '--get')) wholes.push(where);
      const f = args.findIndex(a => /^-[a-zA-Z]*f$/.test(a) || a === '--file');
      if (args.some(a => /^-?[a-zA-Z]*[cr]/.test(a) || a === '--create' || a === '--append') && f >= 0 && args[f + 1] !== '-') targets.push(args[f + 1]);
      break;
    }
    case 'unzip': {
      const d = args.indexOf('-d');
      wholes.push(d >= 0 ? args[d + 1] : '.');
      break;
    }
    case 'mktemp': {
      // a template without -t, --tmpdir or -p makes the file where the template says
      const p = args.findIndex(a => a === '-p');
      const inTemp = args.some(a => a === '-t' || a === '--tmpdir');
      for (const template of positional(args, /^-p$/)) {
        if (p >= 0) targets.push(join(args[p + 1] ?? '.', template));
        else if (!inTemp) targets.push(template);
      }
      break;
    }
    case 'patch':
      return 'patch changes the files its input names; edit them with the edit tools';
    case 'sort':
      // -o FILE, --output=FILE, and -o inside a group of short options (`-ro FILE`, `-roFILE`)
      args.forEach((a, k) => {
        const m = /^-([a-zA-Z]*?)o(.*)$/.exec(a);
        if (a === '--output') targets.push(args[k + 1]);
        else if (/^--output=/.test(a)) targets.push(a.slice(9));
        else if (m && !/^--/.test(a)) targets.push(m[2] || args[k + 1]);
      });
      break;
    case 'xxd': {
      // `xxd [-r] IN OUT` writes OUT
      const out = positional(args, /^(-c|-g|-l|-s|-o|-n|-cols|-groupsize|-len|-seek|-name)$/)[1];
      if (out && out !== '-') targets.push(out);
      break;
    }
    case 'openssl':
      args.forEach((a, k) => {
        if (/^-(out|keyout|signature)$/.test(a)) targets.push(args[k + 1]);
      });
      break;
    case 'zip': {
      // the archive, and with -m the files it moves into it, which are removed where they were
      const files = positional(args, /^(-b|-n|-t|-tt|-x|-i|-P|-Z|-O|--out)$/);
      if (files[0]) targets.push(/\.[^./]+$/.test(files[0]) ? files[0] : `${files[0]}.zip`);
      const o = args.findIndex(a => a === '-O' || a === '--out');
      if (o >= 0) targets.push(args[o + 1]);
      if (args.some(a => /^-[a-zA-Z]*m/.test(a) || a === '--move')) wholes.push(...files.slice(1));
      break;
    }
    case 'tsc':
      args.forEach((a, k) => {
        if (/^--?(outDir|declarationDir)$/i.test(a)) wholes.push(args[k + 1]);
        else if (/^--?(outFile|out|tsBuildInfoFile)$/i.test(a)) targets.push(args[k + 1]);
      });
      break;
    case 'uniq': {
      // `uniq IN OUT` writes OUT
      const out = positional(args, /^(-f|-s|-w|--skip-fields|--skip-chars|--check-chars)$/)[1];
      if (out && out !== '-') targets.push(out);
      break;
    }
    case 'sponge': case 'dos2unix': case 'unix2dos':
      targets.push(...operands);
      break;
    case 'sd':
      // `sd FIND REPLACE FILE…` rewrites the files in place
      targets.push(...positional(args, /^(-f|--flags|-n|--max-replacements)$/).slice(2));
      break;
    case 'yq':
      if (args.some(a => /^(-i|--inplace)$/.test(a) || /^-[a-zA-Z]*i/.test(a))) targets.push(...operands.slice(1));
      break;
    case 'iconv': {
      const o = args.findIndex(a => a === '-o' || a === '--output');
      if (o >= 0) targets.push(args[o + 1]);
      targets.push(...args.filter(a => /^--output=/.test(a)).map(a => a.slice(9)));
      break;
    }
    case 'split': case 'csplit': {
      if (args.some(a => /^--filter(=|$)/.test(a))) return `${name} --filter runs a command for every piece; run the command itself`;
      const pos = positional(args, /^(-a|-b|-C|-l|-n|-t|-f|-k|--prefix|--suffix-length|--bytes|--line-bytes|--lines|--number|--separator|--additional-suffix|--suffix-format|--digits|-b)$/);
      const f = args.findIndex(a => a === '-f' || a === '--prefix');
      const prefix = name === 'split' ? pos[1] ?? 'x' : f >= 0 ? args[f + 1] : args.find(a => /^--prefix=/.test(a))?.slice(9) ?? 'xx';
      targets.push(`${prefix}${name === 'split' ? 'aa' : '00'}`);
      break;
    }
    case 'cpio': {
      const d = args.findIndex(a => a === '-D' || a === '--directory');
      if (args.some(a => /^-[a-zA-Z]*i/.test(a) || a === '--extract')) wholes.push(d >= 0 ? args[d + 1] : '.');
      if (args.some(a => /^-[a-zA-Z]*p/.test(a) || a === '--pass-through')) wholes.push(operands[0] ?? '.');
      const f = args.findIndex(a => /^(-F|-O|--file)$/.test(a));
      if (f >= 0) targets.push(args[f + 1]);
      break;
    }
    case 'pax': {
      const read = args.some(a => /^-[a-zA-Z]*r/.test(a));
      const write = args.some(a => /^-[a-zA-Z]*w/.test(a));
      if (read && write) wholes.push(operands[operands.length - 1] ?? '.');
      else if (read) wholes.push('.');
      const f = args.indexOf('-f');
      if (write && !read && f >= 0) targets.push(args[f + 1]);
      break;
    }
    case '7z': case '7za': case '7zr': case '7zz': {
      const sub = operands[0];
      const out = args.find(a => /^-o/.test(a));
      if (sub === 'x' || sub === 'e') wholes.push(out ? out.slice(2) || '.' : '.');
      else if (sub && /^(a|u|d|rn)$/.test(sub)) targets.push(operands[1]);
      break;
    }
    case 'ar': {
      const key = (args[0] ?? '').replace(/^-/, '');
      const archive = /^-/.test(args[0] ?? '') ? operands[0] : operands[1];
      if (/x/.test(key)) wholes.push(args.find(a => /^--output=/.test(a))?.slice(9) ?? '.');
      if (/[rqdmst]/.test(key) && archive) targets.push(archive);
      break;
    }
    case 'awk': case 'gawk': case 'mawk':
      // gawk's inplace extension rewrites every file the program reads
      if (args.some((a, k) => (/^(-i|--include)$/.test(a) && /^inplace(\.awk)?$/.test(args[k + 1] ?? '')) || /^(-iinplace|--include=inplace)/.test(a))) {
        return `${name} -i inplace rewrites the files it reads; use the edit tools, which the guard can check`;
      }
      if (role === 'review' && args.some(a => /system\s*\(|print[^;}]*>|\|\s*getline|^inplace$/.test(a))) {
        return 'this awk program writes files or runs commands; the reviewer reads only';
      }
      break;
  }
  for (const target of targets) {
    if (!target || target === '/dev/null') continue;
    const why = refusal(role, target, state.here, state.vars);
    if (why) return `${name} writes ${target}: ${why}`;
  }
  for (const dir of wholes) {
    if (!dir) continue;
    const why = dirRefusal(role, dir, state.here, state.vars);
    if (why) return `${name} changes ${dir} as a whole: ${why}`;
  }
  return null;
}

/** Whether a word of a command names an existing directory (following links). */
function isDir(word, state) {
  const path = expand(word, state.vars);
  if (path.includes(UNKNOWN)) return false;
  try {
    return statSync(resolve(state.here, path)).isDirectory();
  } catch {
    return false;
  }
}

/** The files under a directory, relative to it: at most `cap`, without node_modules and .git. */
function filesUnder(dir, cap = 5000) {
  /** @type {string[]} */
  const out = [];
  const visit = (full, rel) => {
    let entries;
    try {
      entries = readdirSync(full, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      if (out.length >= cap) return;
      if (entry.name === 'node_modules' || entry.name === '.git') continue;
      const path = rel ? `${rel}/${entry.name}` : entry.name;
      if (entry.isDirectory()) visit(join(full, entry.name), path);
      else out.push(path);
    }
  };
  visit(dir, '');
  return out;
}

// ---- snapshot and verify ------------------------------------------------------------------------
//
// Order matters: a role can plant a program that git runs (an fsmonitor or a hook in .git/config, a
// filter in an attributes file, a git earlier on PATH). So verify first compares, without running
// any program, the git binary, everything under .git that is not an object or a ref, the settings
// outside the repository, the work tree and node_modules. Only when none of those changed does it
// run git (by the absolute path the snapshot found, with fsmonitor and hooks off) for the index, the
// refs, fsck and the checkouts next to this one.

const HOME = process.env.HOME || homedir();
const digestOf = text => createHash('sha256').update(text).digest('hex').slice(0, 16);

/** The git directory of a checkout, found without running git: `.git`, or the folder a `.git` file
 *  names (a worktree), and the common folder that holds its config. */
function gitDirs(dir) {
  const dotgit = join(dir, '.git');
  let stat;
  try {
    stat = lstatSync(dotgit);
  } catch {
    return null;
  }
  let gitDir = null;
  if (stat.isDirectory()) gitDir = dotgit;
  else if (stat.isFile()) {
    const m = /^gitdir:\s*(.+?)\s*$/m.exec(readFileSync(dotgit, 'utf8'));
    if (m) gitDir = resolve(dir, m[1]);
  }
  if (!gitDir) return null;
  let common = gitDir;
  try {
    common = resolve(gitDir, readFileSync(join(gitDir, 'commondir'), 'utf8').trim());
  } catch {
    // not a worktree
  }
  return { gitDir, common };
}

const DIRS = MODE === 'snapshot' || MODE === 'verify' ? gitDirs(ROOT) : null;
const SNAPSHOT = () => join(DIRS.gitDir, 'role-guard-snapshot.json');

/** The first git on PATH outside the repository and outside Claude Code's own folders (a wrapper
 *  there is not the program the snapshot should trust), as a real path. */
function findGit() {
  const names = process.platform === 'win32' ? ['git.exe'] : ['git'];
  for (const dir of (process.env.PATH ?? '').split(delimiter).filter(Boolean).map(d => resolve(d))) {
    if (inside(dir, ROOT) || inside(real(dir), ROOT_REAL) || inside(dir, join(HOME, '.claude'))) continue;
    for (const name of names) {
      try {
        const file = realpathSync.native(join(dir, name));
        if (statSync(file).isFile()) return file;
      } catch {
        // not here
      }
    }
  }
  console.error('role-guard: no git on PATH outside the repository');
  process.exit(1);
}

/** Set by snapshot, and by verify from the snapshot: the git every call runs. */
let GIT_BIN = '';
/** Options of every git call here: no fsmonitor, no hooks (a path under .git, which no role may
 *  create) and no untracked cache, whatever a config says. */
const SAFE_GIT = () => ['-c', 'core.fsmonitor=false', '-c', `core.hooksPath=${join(DIRS.gitDir, 'role-guard-no-hooks')}`, '-c', 'core.untrackedCache=false'];
const gitRun = (cwd, args, input) => spawnSync(GIT_BIN, [...SAFE_GIT(), ...args], { cwd, input, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });
const git = (...args) => {
  const run = gitRun(ROOT, args);
  if (run.status !== 0) throw new Error(`git ${args.join(' ')}: ${(run.stderr ?? '').trim() || `exit ${run.status}`}`);
  return run.stdout;
};

/** A file's content, or where a symbolic link points, as a short hash. */
function hash(file) {
  let stat;
  try {
    stat = lstatSync(file);
  } catch {
    return 'deleted';
  }
  if (stat.isSymbolicLink()) return `link:${readlinkSync(file)}`;
  if (!stat.isFile()) return 'other';
  return createHash('sha1').update(readFileSync(file)).digest('hex');
}

/**
 * Every file of the work tree, tracked, untracked and ignored alike, by its own content: read from
 * the disk, so neither git's stat cache, an index flag nor a .gitignore hides a change. Left out:
 * node_modules at the root, .git, the caches and log files. In what the checks write (GENERATED and
 * the reports), only the files a check loads from wherever they are (LOADABLE) are hashed, apart.
 */
function walk() {
  /** @type {Record<string, string>} */
  const files = {};
  /** @type {Record<string, string>} */
  const loadable = {};
  const visit = (dir, rel, inOutput) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = rel ? `${rel}/${entry.name}` : entry.name;
      const isDir = entry.isDirectory();
      const full = join(dir, entry.name);
      if (inOutput) {
        // a link to a directory is a link, not a directory to walk
        if (isDir && entry.name !== 'node_modules') visit(full, path, true);
        else if (!isDir && LOADABLE.test(path)) loadable[path] = hash(full);
        continue;
      }
      if (skipped(path, isDir)) {
        if (output(path)) {
          if (isDir) visit(full, path, true);
          else if (LOADABLE.test(path)) loadable[path] = hash(full);
        }
        continue;
      }
      if (isDir) visit(full, path, false);
      else files[path] = hash(full);
    }
  };
  visit(ROOT, '', false);
  return { files, loadable };
}

/**
 * The packages in node_modules at the root, each as one digest of its files' paths, sizes, change
 * times and modes: what npm installed, compared without reading a file (about half a second for
 * 30,000 files). A change of content changes the change time. The caches the build tools keep there
 * (MODULES_SKIP) are left out, and every snapshot empties them.
 */
function modules() {
  /** @type {Record<string, string>} */
  const out = {};
  const base = join(ROOT, 'node_modules');
  const digest = dir => {
    const lines = [];
    const visit = (full, rel) => {
      let entries;
      try {
        entries = readdirSync(full, { withFileTypes: true });
      } catch {
        return;
      }
      for (const entry of entries) {
        const path = rel ? `${rel}/${entry.name}` : entry.name;
        const child = join(full, entry.name);
        let st;
        try {
          st = lstatSync(child);
        } catch {
          continue;
        }
        lines.push(`${path} ${st.size} ${st.ctimeMs} ${st.mode}`);
        if (entry.isDirectory()) visit(child, path);
      }
    };
    visit(dir, '');
    return digestOf(lines.sort().join('\n'));
  };
  let top;
  try {
    top = readdirSync(base, { withFileTypes: true });
  } catch {
    return out;
  }
  for (const entry of top) {
    if (MODULES_SKIP.test(entry.name)) continue;
    const full = join(base, entry.name);
    if (entry.name.startsWith('@') && entry.isDirectory()) {
      for (const inner of readdirSync(full, { withFileTypes: true })) {
        out[`${entry.name}/${inner.name}`] = inner.isDirectory() ? digest(join(full, inner.name)) : hash(join(full, inner.name));
      }
    } else out[entry.name] = entry.isDirectory() ? digest(full) : hash(full);
  }
  return out;
}

/** Under .git, what the checks leave alone: objects and refs (fsck and for-each-ref read them), logs,
 *  the index (compared entry by entry) and what git rewrites on its own. Everything else counts:
 *  config, hooks, info, and an operation left in progress (MERGE_HEAD makes the next commit a merge). */
const GIT_SKIP = /^(objects|refs|logs|lfs)(\/|$)|^(index|FETCH_HEAD|COMMIT_EDITMSG|packed-refs|role-guard-snapshot\.json|gc\.log|gc\.pid)$|\.lock$/;

/** A directory's files and links, by content, as one hash (at most `cap` entries). */
function hashTree(dir, cap = 2000) {
  const lines = [];
  const visit = (full, rel) => {
    let entries;
    try {
      entries = readdirSync(full, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries.sort((a, b) => (a.name < b.name ? -1 : 1))) {
      if (lines.length >= cap) return;
      const path = rel ? `${rel}/${entry.name}` : entry.name;
      if (entry.isDirectory()) visit(join(full, entry.name), path);
      else lines.push(`${path} ${hash(join(full, entry.name))}`);
    }
  };
  if (!existsSync(dir)) return 'none';
  visit(dir, '');
  return digestOf(lines.join('\n'));
}

/** What git runs or reads its settings from, compared without running git: the git binary, the
 *  files under .git (GIT_SKIP aside), and the scripts of package.json. */
function gitFiles(gitBin) {
  /** @type {Record<string, string>} */
  const state = { 'git binary': `${gitBin} ${hash(gitBin)}` };
  const visit = (base, dir, rel) => {
    let entries;
    try {
      entries = readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      const path = rel ? `${rel}/${entry.name}` : entry.name;
      if (GIT_SKIP.test(path)) continue;
      if (entry.isDirectory()) visit(base, join(dir, entry.name), path);
      else state[`${base}/${path}`] = hash(join(dir, entry.name));
    }
  };
  visit('.git', DIRS.gitDir, '');
  if (DIRS.common !== DIRS.gitDir) {
    for (const part of ['config', 'config.worktree', 'info', 'hooks']) {
      const full = join(DIRS.common, part);
      state[`.git common/${part}`] = existsSync(full) && statSync(full).isDirectory() ? hashTree(full) : hash(full);
    }
  }
  for (const file of ['objects/info/alternates', 'objects/info/http-alternates']) {
    if (existsSync(join(DIRS.common, file))) state[`.git/${file}`] = hash(join(DIRS.common, file));
  }
  // the scripts decide which checks `npm test` and the workflows run
  const pkg = join(ROOT, 'package.json');
  if (existsSync(pkg)) {
    try {
      state['the scripts of package.json'] = JSON.stringify(JSON.parse(readFileSync(pkg, 'utf8')).scripts ?? {});
    } catch {
      state['the scripts of package.json'] = 'unreadable';
    }
  }
  return state;
}

/** What git keeps outside the work tree, read with git: each index entry and every ref. */
function gitState() {
  /** @type {Record<string, string>} */
  const state = {};
  // the index, what the main session commits from: each entry, with the flags (skip-worktree,
  // assume-unchanged) that keep a changed file out of `git status`
  for (const line of git('ls-files', '-s', '-v', '-z').split('\0')) {
    const tab = line.indexOf('\t');
    if (tab > 0) state[`index: ${line.slice(tab + 1)}`] = line.slice(0, tab);
  }
  // every branch, tag, remote and replace ref: a replace ref swaps what `git show` returns
  for (const line of git('for-each-ref', '--format=%(refname) %(objectname)').split('\n')) {
    const space = line.lastIndexOf(' ');
    if (space > 0) state[`ref: ${line.slice(0, space)}`] = line.slice(space + 1);
  }
  const symbolic = gitRun(ROOT, ['symbolic-ref', '-q', 'HEAD']);
  state['ref: HEAD'] = symbolic.status === 0 ? symbolic.stdout.trim() : 'detached';
  return state;
}

/** The files git's settings include, at every scope (read once, by snapshot). */
function configFiles() {
  const listed = gitRun(ROOT, ['config', '--list', '--show-origin']);
  const files = new Set();
  for (const line of (listed.stdout ?? '').split('\n')) {
    const m = /^file:(.+?)\t/.exec(line);
    if (m) files.add(resolve(ROOT, m[1]));
  }
  return [...files].sort();
}

/**
 * Files outside the repository that decide what the main session's next command runs: git's, npm's
 * and the shell's settings, Claude Code's settings, agents, skills, commands and CLAUDE.md files in
 * the home folder and above the repository, and the programs on PATH. No role changes them.
 * @param {string[]} includes the files git's settings include, from the snapshot
 */
function outside(includes) {
  /** @type {Record<string, string>} */
  const state = {};
  const xdg = process.env.XDG_CONFIG_HOME || join(HOME, '.config');
  const prefix = process.env.NPM_CONFIG_PREFIX || process.env.npm_config_prefix || dirname(dirname(process.execPath));
  const files = [
    ...includes,
    join(HOME, '.gitconfig'), join(xdg, 'git/config'), join(xdg, 'git/attributes'), join(xdg, 'git/ignore'), '/etc/gitconfig',
    process.env.GIT_CONFIG_GLOBAL, process.env.GIT_CONFIG_SYSTEM,
    process.env.NPM_CONFIG_USERCONFIG || process.env.npm_config_userconfig || join(HOME, '.npmrc'),
    process.env.NPM_CONFIG_GLOBALCONFIG || process.env.npm_config_globalconfig || join(prefix, 'etc/npmrc'),
    join(prefix, 'lib/node_modules/npm/npmrc'), '/etc/npmrc',
    join(HOME, '.yarnrc'), join(HOME, '.yarnrc.yml'), join(xdg, 'pnpm/rc'), join(HOME, '.bunfig.toml'),
    join(HOME, '.bashrc'), join(HOME, '.bash_profile'), join(HOME, '.bash_login'), join(HOME, '.profile'),
    join(HOME, '.zshrc'), join(HOME, '.zshenv'), join(HOME, '.zprofile'),
    '/etc/profile', '/etc/bash.bashrc', '/etc/environment', process.env.BASH_ENV, process.env.ENV,
    join(HOME, '.claude/settings.json'), join(HOME, '.claude/settings.local.json'), join(HOME, '.claude/CLAUDE.md'),
    '/etc/claude-code/managed-settings.json', '/etc/claude-code/managed-mcp.json',
  ];
  // Claude Code rewrites ~/.claude.json all the time (counters, history): only the MCP servers and
  // tool permissions in it are compared
  const claudeJson = join(HOME, '.claude.json');
  try {
    const json = JSON.parse(readFileSync(claudeJson, 'utf8'));
    const keep = o => ({ mcpServers: o?.mcpServers, enabledMcpjsonServers: o?.enabledMcpjsonServers, disabledMcpjsonServers: o?.disabledMcpjsonServers, allowedTools: o?.allowedTools });
    const projects = Object.fromEntries(Object.entries(json.projects ?? {}).map(([key, value]) => [key, keep(value)]));
    state[`outside: ${claudeJson} (MCP servers and tools)`] = digestOf(JSON.stringify({ ...keep(json), projects }));
  } catch {
    state[`outside: ${claudeJson} (MCP servers and tools)`] = hash(claudeJson);
  }
  const claudeDirs = ['agents', 'commands', 'skills', 'output-styles', 'hooks'];
  const dirs = [...claudeDirs.map(d => join(HOME, '.claude', d)), '/etc/profile.d'];
  // CLAUDE.md files, Claude settings, agents, skills and commands in every folder above the
  // repository, and a node_modules there, which Node searches for a package the repository lacks
  for (let dir = dirname(ROOT); ; dir = dirname(dir)) {
    files.push(join(dir, 'CLAUDE.md'), join(dir, 'CLAUDE.local.md'), join(dir, '.claude/CLAUDE.md'),
      join(dir, '.claude/settings.json'), join(dir, '.claude/settings.local.json'), join(dir, '.mcp.json'));
    dirs.push(...claudeDirs.map(d => join(dir, '.claude', d)));
    const nodeModules = join(dir, 'node_modules');
    if (existsSync(nodeModules)) state[`outside: ${nodeModules}`] = digestOf(readdirSync(nodeModules).sort().join('\n'));
    if (dirname(dir) === dir) break;
  }
  for (const file of new Set(files.filter(Boolean).map(f => resolve(f)))) state[`outside: ${file}`] = hash(file);
  for (const dir of new Set(dirs.map(d => resolve(d)))) state[`outside: ${dir}/`] = hashTree(dir);
  // a program put on PATH ahead of git, node or npm runs in their place. Claude Code rewrites its own
  // folders under ~/.claude on every command, so there only the programs the checks run (TOOLS) are
  // compared, by content
  for (const dir of new Set((process.env.PATH ?? '').split(delimiter).filter(Boolean).map(d => resolve(d)))) {
    if (inside(dir, ROOT)) continue;
    let names;
    try {
      names = readdirSync(dir).sort();
    } catch {
      continue;
    }
    if (inside(dir, join(HOME, '.claude'))) {
      const tools = names.filter(name => TOOLS.has(name.replace(/\.(exe|cmd|bat|ps1)$/i, '')));
      state[`outside: ${dir}/ (PATH)`] = digestOf(tools.map(name => `${name} ${hash(join(dir, name))}`).join('\n'));
      continue;
    }
    const lines = names.map(name => {
      try {
        const st = lstatSync(join(dir, name));
        return `${name} ${st.size} ${st.mtimeMs} ${st.ctimeMs} ${st.mode}`;
      } catch {
        return name;
      }
    });
    state[`outside: ${dir}/ (PATH)`] = digestOf(lines.join('\n'));
  }
  return state;
}

/** The checkouts next to this one (`../web`), each with its git directory. */
function siblingDirs() {
  const parent = dirname(ROOT);
  /** @type {{ name: string, dir: string, dirs: { gitDir: string, common: string } }[]} */
  const out = [];
  let names;
  try {
    names = readdirSync(parent).sort();
  } catch {
    return out;
  }
  for (const name of names) {
    const dir = join(parent, name);
    if (dir === ROOT) continue;
    const dirs = gitDirs(dir);
    if (dirs) out.push({ name, dir, dirs });
  }
  return out;
}

/** What git runs or reads in each sibling checkout, compared without running git. */
function siblingFiles() {
  /** @type {Record<string, string>} */
  const state = {};
  for (const { name, dirs } of siblingDirs()) {
    for (const part of ['config', 'config.worktree', 'info/attributes']) state[`../${name}/.git/${part}`] = hash(join(dirs.common, part));
    state[`../${name}/.git/hooks/`] = hashTree(join(dirs.common, 'hooks'));
  }
  return state;
}

/** The git status of each checkout next to this one: a role may install a local build there for a
 *  browser check, which changes only its ignored node_modules. */
function siblings() {
  /** @type {Record<string, string>} */
  const state = {};
  for (const { name, dir } of siblingDirs()) {
    const status = gitRun(dir, ['status', '--porcelain=v1', '--untracked-files=all']);
    const at = gitRun(dir, ['rev-parse', 'HEAD']);
    state[`../${name}`] = `${(at.stdout ?? '').trim()}\n${status.stdout ?? ''}`;
  }
  return state;
}

/** What git fsck finds wrong in the object store, or ''. A role can rewrite an object file (a loose
 *  object or a pack) so that `git show` returns other content for the same id. */
function fsck() {
  const run = gitRun(ROOT, ['fsck', '--no-progress', '--no-dangling']);
  if (run.status === 0) return '';
  return `${run.stderr ?? ''}${run.stdout ?? ''}`.trim().split('\n').slice(0, 3).join('; ') || `git fsck exited ${run.status}`;
}

/** Empties the caches the checks read (CACHES, CACHE_DIRS, the ones in node_modules, and Jest's and
 *  tsx's in the temporary directory), so what a role left there does not reach the next role or
 *  the reviewer. */
function clearCaches() {
  const remove = path => rmSync(path, { recursive: true, force: true });
  const visit = (dir, rel) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = rel ? `${rel}/${entry.name}` : entry.name;
      if (CACHES.some(re => re.test(path))) remove(join(dir, entry.name));
      else if (entry.isDirectory() && !skipped(path, true)) visit(join(dir, entry.name), path);
    }
  };
  visit(ROOT, '');
  for (const dir of [...CACHE_DIRS, ...CACHE_DIRS_ALWAYS]) remove(join(ROOT, dir));
  const uid = typeof process.getuid === 'function' ? process.getuid() : undefined;
  remove(join(tmpdir(), `jest_${uid === undefined ? 'rs' : uid.toString(36)}`));
  remove(join(tmpdir(), uid === undefined ? 'tsx' : `tsx-${uid}`));
}

const head = () => git('rev-parse', 'HEAD').trim();

/** Of `paths`, the ones git ignores: a change there is never committed, though a check may read it. */
function ignored(paths) {
  if (!paths.length) return new Set();
  const run = gitRun(ROOT, ['check-ignore', '--no-index', '--stdin', '-z'], paths.join('\0'));
  return new Set((run.stdout ?? '').split('\0').filter(Boolean));
}

function snapshot() {
  if (!DIRS) {
    console.error(`role-guard: ${ROOT} has no readable .git`);
    process.exit(1);
  }
  GIT_BIN = findGit();
  // this repository's build fetches the full history (`git fetch --unshallow`), which would change
  // .git under a role: fetch it before the first role instead
  if (FULL_HISTORY && existsSync(join(DIRS.common, 'shallow'))) {
    console.error('role-guard: this checkout is shallow and its build fetches the rest of the history, which verify would report; run `git fetch --unshallow` first');
    process.exit(1);
  }
  // what an earlier role left is committed first, so a late write of its shows up as a change
  const uncommitted = git('status', '--porcelain=v1', '-z', '--untracked-files=all').split('\0').filter(Boolean);
  if (uncommitted.length) {
    console.error(`role-guard: ${uncommitted.length} uncommitted change${uncommitted.length === 1 ? '' : 's'} (${uncommitted.slice(0, 5).map(e => e.slice(3)).join(', ')}${uncommitted.length > 5 ? ', …' : ''}): commit the last role's work, or set it aside, before the next role starts`);
    process.exit(1);
  }
  const broken = fsck();
  if (broken) {
    console.error(`role-guard: git fsck finds the object store changed (${broken}); do not start a role here`);
    process.exit(1);
  }
  clearCaches();
  const includes = configFiles();
  const { files, loadable } = walk();
  const text = JSON.stringify({
    nonce: randomBytes(16).toString('hex'), root: ROOT, git: GIT_BIN, includes, head: head(), files, loadable,
    modules: modules(), gitFiles: gitFiles(GIT_BIN), outside: outside(includes), siblingFiles: siblingFiles(),
    gitState: gitState(), siblings: siblings(),
  });
  writeFileSync(SNAPSHOT(), text);
  console.log(`role-guard: snapshot ${digestOf(text)} of ${ROOT} at ${head().slice(0, 9)}; pass the digest to verify`);
}

/** The keys of two records whose values differ, sorted. */
const differ = (was, is) => [...new Set([...Object.keys(was ?? {}), ...Object.keys(is ?? {})])].filter(key => (was ?? {})[key] !== (is ?? {})[key]).sort();

function verify(role, digest) {
  const fail = message => {
    console.error(`role-guard: ${message}`);
    process.exit(1);
  };
  if (!DIRS) fail(`${ROOT} has no readable .git`);
  if (!existsSync(SNAPSHOT())) fail('no snapshot; run `snapshot` before starting a role');
  const text = readFileSync(SNAPSHOT(), 'utf8');
  if (digestOf(text) !== digest) fail(`the snapshot is not the one with digest ${digest}: it was taken again or changed after the main session took it`);
  const before = JSON.parse(text);
  if (before.root !== ROOT) fail(`the snapshot is of ${before.root}, not ${ROOT}`);
  GIT_BIN = before.git;

  // 1. without running any program: what git runs or reads, the settings outside, the work tree
  const problems = [];
  const plain = { ...gitFiles(GIT_BIN), ...outside(before.includes), ...siblingFiles() };
  for (const key of differ({ ...before.gitFiles, ...before.outside, ...before.siblingFiles }, plain)) {
    if (key === 'git binary') problems.push(`the git program at ${GIT_BIN} changed: no role changes it`);
    else if (key.startsWith('.git')) problems.push(`${key} changed: a role does not touch git's hooks, config or excludes, or leave a merge, rebase or cherry-pick in progress`);
    else if (key.startsWith('../')) problems.push(`${key} changed: a role does not change git's settings or hooks in another checkout`);
    else if (key === 'the scripts of package.json') problems.push('the scripts of package.json changed: they decide which checks run, and only the main session changes them');
    else if (key.startsWith('outside: ')) problems.push(`${key.slice(9)} changed: git, npm, the shell or Claude Code read it, and no role changes it`);
  }
  const { files: now, loadable } = walk();
  const changed = differ(before.files, now);
  const isOutput = path => BUILD_OUTPUTS.some(re => re.test(path));
  const rebuilt = changed.filter(isOutput);
  const own = changed.filter(path => !isOutput(path));
  for (const path of own) {
    if (now[path]?.startsWith('link:') && !before.files[path]?.startsWith('link:')) {
      problems.push(`${path} is a symbolic link now; a role does not make links`);
      continue;
    }
    const why = classify(role, path);
    if (why) problems.push(`${path}: ${why}`);
  }
  const loaded = differ(before.loadable, loadable).filter(path => loadable[path] !== undefined);
  for (const path of loaded.filter(p => TEST_LIKE.test(p))) {
    problems.push(`${path} is a test or a mock in a folder the checks write: Jest and the type check load it from there, and no role puts one there`);
  }
  const packages = differ(before.modules, modules());
  if (packages.length) {
    problems.push(`node_modules changed (${packages.slice(0, 8).join(', ')}${packages.length > 8 ? `, and ${packages.length - 8} more` : ''}): no role installs, removes or edits a package`);
  }
  // with any of those, git may already run a program of the role's: stop before running it
  if (problems.length) fail(`the ${role} role changed what it may not (git was not run):\n- ${problems.join('\n- ')}`);

  // 2. with git, by the path the snapshot found, fsmonitor and hooks off
  if (before.head !== head()) problems.push(`HEAD moved from ${before.head.slice(0, 9)} to ${head().slice(0, 9)}: a role does not commit`);
  const hiddenFromGit = ignored(own.filter(path => now[path] !== undefined));
  for (const path of own) if (hiddenFromGit.has(path) && !classify(role, path)) problems.push(`${path} is ignored by git: it would not be committed, but a check here reads it`);
  const broken = fsck();
  if (broken) problems.push(`git fsck finds an object whose content does not match its id (${broken}): a role does not touch the object store`);
  const stateNow = gitState();
  for (const key of differ(before.gitState, stateNow)) {
    if (key.startsWith('index: ')) problems.push(`the index entry of ${key.slice(7)} changed: a role does not stage, and an index flag hides a change from git status`);
    else if (key.startsWith('ref: ')) problems.push(`${key.slice(5)} changed (${before.gitState[key] ?? 'none'} → ${stateNow[key] ?? 'none'}): a role does not move branches, tags or replace refs`);
  }
  const notes = [];
  if (rebuilt.length) {
    notes.push(role === 'code'
      ? `rewritten by a build, keep only if the change is meant to: ${rebuilt.join(', ')}`
      : `rewritten by a build, restore from HEAD before committing (this role does not change them): ${rebuilt.join(', ')}`);
  }
  const other = loaded.filter(p => !TEST_LIKE.test(p));
  if (other.length) {
    // a build rewrites thousands: the whole list goes to a file, new ones first
    const fresh = other.filter(p => before.loadable?.[p] === undefined);
    const list = [...fresh.map(p => `new      ${p}`), ...other.filter(p => !fresh.includes(p)).map(p => `changed  ${p}`)];
    let where = '';
    if (list.length > 10) {
      where = join(tmpdir(), `role-guard-loadable-${digest}-${role}.txt`);
      writeFileSync(where, `${list.join('\n')}\n`);
    }
    notes.push(`${fresh.length} new and ${other.length - fresh.length} changed files in folders the checks write that a check can load (a build rewrites most; read any you do not expect)${where ? `, all listed in ${where}` : `: ${list.join(', ')}`}`);
  }
  const steering = own.filter(path => STEERING.some(re => re.test(path.toLowerCase())));
  if (steering.length) notes.push(`read these by hand, they steer the checks, the roles or the release: ${steering.join(', ')}`);
  const siblingsNow = siblings();
  const movedSiblings = differ(before.siblings, siblingsNow);
  if (movedSiblings.length) notes.push(`the git status of ${movedSiblings.join(', ')} changed: restore what this role should not have changed there`);
  const note = notes.map(line => `\n${line}`).join('');
  if (problems.length) fail(`the ${role} role changed what it may not:\n- ${problems.join('\n- ')}${note}`);
  console.log(`role-guard: the ${role} role changed ${own.length} file${own.length === 1 ? '' : 's'}, all its own${own.length ? `: ${own.join(', ')}` : ''}${note}`);
}

// ---- entry --------------------------------------------------------------------------------------

function refuse(message) {
  process.stderr.write(`role-guard: ${message}\n`);
  process.exit(2);
}

const mode = MODE;
if (mode === 'snapshot') {
  snapshot();
} else if (mode === 'verify') {
  const [role, digest] = REST;
  if (!ROLES.includes(role) || !digest) {
    console.error(`role-guard: usage: verify <${ROLES.join('|')}> <the digest snapshot printed>`);
    process.exit(1);
  }
  verify(role, digest);
} else {
  if (!ROLES.includes(mode)) refuse(`unknown role "${mode ?? ''}"; the hook takes ${ROLES.join(', ')}`);
  let input = '';
  for await (const chunk of process.stdin) input += chunk;
  let call;
  try {
    call = JSON.parse(input);
  } catch {
    refuse('could not read the tool call, so it is refused');
  }
  const tool = String(call?.tool_name ?? '');
  const args = call?.tool_input ?? {};
  const cwd = typeof call?.cwd === 'string' && call.cwd ? call.cwd : ROOT;
  if (/^(Edit|Write|MultiEdit|NotebookEdit)$/.test(tool)) {
    const file = args.file_path ?? args.notebook_path;
    if (typeof file !== 'string' || !file) refuse(`${tool} without a file path`);
    const why = refusal(mode, file, cwd);
    if (why) refuse(why);
  } else if (tool === 'Bash') {
    const why = commandRefusal(mode, String(args.command ?? ''), cwd);
    if (why) refuse(why);
  }
  process.exit(0);
}
