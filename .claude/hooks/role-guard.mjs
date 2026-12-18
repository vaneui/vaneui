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
// like, git commands that change history, gh and curl calls that change GitHub (also through npx,
// npm exec, pnpm dlx, bunx, find -exec and the other wrappers), package installs and --fix runs. A
// script can still write anywhere, so the main session also checks what each role changed when it
// hands the work on, with a copy of this file taken from HEAD before the role starts:
//
//   guard="$(mktemp -d)/role-guard.mjs"
//   git --no-replace-objects show HEAD:.claude/hooks/role-guard.mjs > "$guard" && sha256sum "$guard"
//   node "$guard" snapshot                  before a role, with nothing uncommitted; prints a digest
//   node "$guard" verify <role> <digest>    after it, once `sha256sum "$guard"` prints the same sum;
//                                           exit 1 lists what the role may not change
//
// verify walks the work tree itself and hashes every file, tracked, untracked and ignored alike, so
// neither git's stat cache, an index flag nor a .gitignore hides a change from it. It leaves out
// node_modules, .git and what the checks write (GENERATED below). It also compares the index, every
// ref (replace refs included), .git/config, .git/hooks, .git/info, the object store's alternates and
// the `scripts` of package.json, and it reports a new file git ignores. snapshot refuses a tree with
// uncommitted changes, so a write that lands after a role's verify stops the next step.
//
// It does not see node_modules, files outside the repository, the content of git's object store or
// a push: the roles run with the session's credentials, so protect `main` and `prod` on GitHub too.
// It is a guard against a role straying from its job, not a sandbox.
//
// No role edits the guard itself (GUARD: the agents, this hook, the checklist, the review records, the
// Claude settings, the workflows, the release check and the npm and git settings), nor anything under
// .git. Outside the repository a role writes only to the temporary directory, and installs a local
// build into a sibling checkout (`npm install --no-save ../<this repo>`) for a browser check.
import { createHash, randomBytes } from 'node:crypto';
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, lstatSync, readdirSync, readFileSync, readlinkSync, realpathSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve, sep } from 'node:path';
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
  /^jest\.config\.[cm]?[jt]s$/,
  /^playwright(\.[\w-]+)?\.config\.[cm]?[jt]s$/,
  /^eslint\.config\.[cm]?[jt]s$/,
  /^src\/setuptests\.[cm]?[jt]sx?$/,
  // builds the stylesheet the `next` e2e project runs on
  /^scripts\/nextconsumercss\.ts$/,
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

// ---- the same in every repository ---------------------------------------------------------------

/** What no role edits: the gate, and the files that decide how npm and git run the checks. */
const GUARD = [
  /^\.claude\/agents\//,
  /^\.claude\/hooks\//,
  /^\.claude\/checklist\.md$/,
  /^\.claude\/reviews\//,
  /^\.claude\/settings(\.[\w-]+)?\.json$/,
  /^\.git(\/|$)/,
  /^\.github\//,
  /^scripts\/check-?review\.(mjs|ts)$/,
  // `script-shell` or `ignore-scripts` in an .npmrc changes what `npm test` runs, here and in CI
  /^\.npmrc$/,
  /^\.yarnrc(\.yml)?$/,
  /^\.pnpmfile\.c?js$/,
  /^bunfig\.toml$/,
  /^\.gitattributes$/,
];
/** Left out of verify's walk everywhere: dependencies, git itself, worktrees, caches and reports. */
const GENERATED_ALWAYS = [
  /(^|\/)node_modules$/,
  /^\.git$/,
  /^\.claude\/worktrees$/,
  /^(coverage|test-results|playwright-report|blob-report|\.cache|\.nyc_output)$/,
  /(^|\/)[^/]+\.log$/,
  /(^|\/)\.eslintcache$/,
  /(^|\/)[^/]+\.tsbuildinfo$/,
];

const ROLES = ['tests', 'code', 'review'];
const [MODE, ...REST] = process.argv.slice(2);
// as a hook, the repository this file sits in; for snapshot and verify, the one the main session is
// in, so it can run a copy of the file from HEAD
const ROOT = MODE === 'snapshot' || MODE === 'verify'
  ? execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim()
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

/** The variables a path in a command most often starts with, expanded. */
function expand(word) {
  const vars = { TMPDIR: process.env.TMPDIR || tmpdir(), HOME: process.env.HOME ?? '~', RUNNER_TEMP: process.env.RUNNER_TEMP ?? tmpdir() };
  return word
    .replace(/^~(?=\/|$)/, vars.HOME)
    .replace(/\$\{?(TMPDIR|HOME|RUNNER_TEMP)\}?/g, (_, name) => vars[name]);
}

/**
 * Why `role` may not write `file` (resolved against `cwd`), or null when it may. A path is judged
 * both as written and where it really leads, so a symbolic link does not change its owner.
 * @param {string} role @param {string} file @param {string} [cwd]
 */
function refusal(role, file, cwd = ROOT) {
  const written = resolve(cwd, expand(file));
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

/** Whether a word names a package or a folder on disk rather than one on the registry. */
const isLocalPath = word => /^(\.{1,2}([\\/]|$)|[\\/]|~[\\/]|file:|[A-Za-z]:[\\/])/.test(word);

// ---- reading a shell command --------------------------------------------------------------------

/**
 * Splits a command into simple commands: each an array of words with quotes removed, and the
 * targets of its output redirects. Command substitutions and here-documents are returned too.
 */
function parse(command) {
  /** @type {{ words: string[], redirects: string[], heredoc: boolean }[]} */
  const list = [];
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
  const end = () => {
    flush();
    if (words.length || redirects.length) list.push({ words, redirects, heredoc });
    words = [];
    redirects = [];
    heredoc = false;
  };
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
          text += '$(…)';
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
      word = (word ?? '') + '$(…)';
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
      end();
      if ((c === '|' || c === '&') && command[i + 1] === c) i++;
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

/** Commands that run the rest of their words as a command. */
const WRAPPERS = new Set([
  'sudo', 'doas', 'env', 'command', 'exec', 'time', 'nice', 'ionice', 'nohup', 'setsid', 'timeout', 'stdbuf',
  'unbuffer', 'chronic', 'busybox', 'xargs', 'npx', 'pnpx', 'bunx', 'flock', 'script', 'parallel', 'watch',
  'strace', 'ltrace',
]);
/** The options of a wrapper that take the next word as their value (`timeout -s KILL`, `npx -p pkg`). */
const WRAPPER_VALUES = {
  xargs: /^-[IiLnPsdEa]$|^--(arg-file|delimiter|max-args|max-procs|max-lines|replace)$/,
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
function commandRefusal(role, command, cwd) {
  const { list, inner } = parse(command);
  for (const body of inner) {
    const why = commandRefusal(role, body, cwd);
    if (why) return why;
  }
  const state = { here: cwd };
  for (const { words, redirects } of list) {
    const why = simpleRefusal(role, words, redirects, state);
    if (why) return why;
  }
  return null;
}

/**
 * Why `role` may not run one simple command, or null. `state.here` is the directory it runs in,
 * which `cd` changes for the commands after it.
 * @param {string} role @param {string[]} all @param {string[]} redirects @param {{ here: string }} state
 */
function simpleRefusal(role, all, redirects, state) {
  for (const target of redirects) {
    if (target === '/dev/null' || target === '/dev/stdout' || target === '/dev/stderr') continue;
    const why = refusal(role, target, state.here);
    if (why) return `this command writes to ${target}: ${why}`;
  }
  let start = 0;
  while (start < all.length && /^[A-Za-z_][A-Za-z0-9_]*=/.test(all[start])) start++;
  let words = all.slice(start);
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
    // skip the wrapper's own options (`timeout 60`, `env -i`, `npx -y`); a command given as one
    // string (`env -S`, `npx -c`, `flock -c`, `script -c`) is checked like this one
    while (words.length && (/^-/.test(words[0]) || /^\d+[smh]?$/.test(words[0]) || /^[A-Za-z_][A-Za-z0-9_]*=/.test(words[0]))) {
      const option = words.shift();
      if (option === '--') break;
      const text = /^(-S|--split-string|-c|--call|--command)$/.test(option) ? words.shift()
        : /^(--split-string|--call|--command)=/.test(option) ? option.slice(option.indexOf('=') + 1)
        : /^-S./.test(option) && wrapper === 'env' ? option.slice(2) : null;
      if (text !== null) {
        const why = commandRefusal(role, text ?? '', state.here);
        if (why) return why;
        return null;
      }
      if (WRAPPER_VALUES[wrapper]?.test(option)) {
        const value = words.shift();
        // `strace -o file` writes the file
        if ((wrapper === 'strace' || wrapper === 'ltrace') && option === '-o' && value) {
          const why = refusal(role, value, state.here);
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
    if (wrapper === 'watch') return commandRefusal(role, words.join(' '), state.here);
  }
  if (!words.length) return null;
  const [program, ...args] = words;
  const name = program.split('/').pop();

  if (name === 'cd' || name === 'pushd') {
    state.here = resolve(state.here, expand(args[0] ?? process.env.HOME ?? ROOT));
    return null;
  }
  if (name === 'eval') return commandRefusal(role, args.join(' '), state.here);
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
      const why = file ? refusal(role, file, state.here) : null;
      return why ? `git archive writes ${file}: ${why}` : null;
    }
    if (sub === 'clone') {
      const dest = names[1];
      const why = dest ? refusal(role, dest, state.here) : 'git clone without a directory writes into the current one';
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
    const sub = args.find(a => !/^-/.test(a));
    if (sub && NPM_REFUSED.has(sub)) return `${name} ${sub} changes the package, its registry or its config; no role does`;
    if (sub && NPM_PACKAGE_COMMANDS.has(sub)) {
      const packages = args.slice(args.indexOf(sub) + 1).filter(a => !/^-/.test(a));
      // a local build installed into a sibling checkout for a browser check (`cd ../web && npm
      // install --no-save ../md`): it changes that checkout's node_modules, not this repository
      const sibling = !inside(real(state.here), ROOT_REAL) && args.includes('--no-save') && packages.every(isLocalPath);
      if (packages.length && !sibling) return `${name} ${sub} ${packages.join(' ')} changes the dependencies; say which package the change needs in your report`;
    }
  }

  if (args.some(a => /^--(fix|fix-dry-run=false|write)$/.test(a) || /^--fix=/.test(a)) || (/^(prettier|eslint|biome)$/.test(name) && args.includes('-w'))) {
    return 'a --fix or --write run rewrites test and code files alike; change the lines it names by hand';
  }
  // `-u` means "update snapshots" only to a test runner (`sort -u` and `diff -u` are fine)
  const runner = /^(jest|playwright|vitest)$/.test(name) || (NPM_PROGRAMS.has(name) && args.some(a => /^(test|t|run|run-script)$/.test(a)));
  const updates = args.some(a => /^(--update-snapshots?|--updateSnapshot|--update-snapshot)(=|$)/.test(a)) || (runner && args.includes('-u'));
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
    if (c >= 0 && args[c + 1] !== undefined) return commandRefusal(role, args[c + 1], state.here);
    // inline code and scripts can write anything; verify, not this hook, checks what they did
    if (/^(perl|ruby)$/.test(name) && args.some(a => /^-[a-zA-Z]*i/.test(a))) {
      for (const target of positional(args, /^(-e|-E|-I|-M)$/)) {
        const why = refusal(role, target, state.here);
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
          const why = refusal(role, target ?? '.', state.here);
          if (why) return `find ${action} under ${target}: ${why}`;
        }
      }
      // -exec and its kin run the words up to `;` or `+` as a command, once per file found
      if (/^-(exec|execdir|ok|okdir)$/.test(action)) {
        const end = args.findIndex((a, n) => n > k && (a === ';' || a === '+'));
        const exec = args.slice(k + 1, end < 0 ? args.length : end).map(a => a.replace('{}', roots[0] ?? '.'));
        const why = simpleRefusal(role, exec, [], { here: state.here });
        if (why) return `find ${action}: ${why}`;
        if (end > k) k = end;
      }
    }
    return null;
  }

  /** @type {string[]} */
  let targets = [];
  const operands = args.filter(a => !/^-/.test(a));
  switch (name) {
    case 'rm': case 'rmdir': case 'touch': case 'mkdir': case 'truncate': case 'chmod': case 'chown': case 'shred': case 'unlink':
      targets = name === 'chmod' || name === 'chown' ? operands.slice(1) : operands;
      break;
    case 'cp': case 'ln': case 'install': case 'rsync': case 'scp': {
      const t = args.findIndex(a => a === '-t' || a === '--target-directory');
      const tEq = args.find(a => a.startsWith('--target-directory='));
      targets = t >= 0 ? [args[t + 1]] : tEq ? [tEq.split('=')[1]] : operands.slice(-1);
      break;
    }
    case 'mv':
      targets = operands;
      break;
    case 'tee':
      targets = operands;
      break;
    case 'sed':
      if (args.some(a => /^(-[a-zA-Z]*i|--in-place)/.test(a))) {
        const scripted = args.some(a => /^(-e|-f|--expression|--file)(=|$)/.test(a));
        const files = positional(args, /^(-e|-f|--expression|--file|-l|--line-length)$/).slice(scripted ? 0 : 1);
        targets = files.length ? files : ['.'];
      }
      break;
    case 'dd':
      targets = args.filter(a => a.startsWith('of=')).map(a => a.slice(3));
      break;
    case 'curl': {
      const o = args.findIndex(a => /^(-o|--output)$/.test(a));
      if (o >= 0) targets = [args[o + 1]];
      if (args.some(a => /^(-O|--remote-name|-J)$/.test(a))) targets.push('./download');
      break;
    }
    case 'wget': {
      const o = args.findIndex(a => /^(-O|--output-document)$/.test(a));
      targets = o >= 0 ? [args[o + 1]] : ['./download'];
      break;
    }
    case 'tar':
      if (args.some(a => /^-?[a-zA-Z]*x/.test(a) || a === '--extract')) {
        const c = args.findIndex(a => a === '-C' || a === '--directory');
        targets = [c >= 0 ? args[c + 1] : '.'];
      }
      break;
    case 'unzip': {
      const d = args.indexOf('-d');
      targets = [d >= 0 ? args[d + 1] : '.'];
      break;
    }
    case 'patch':
      return 'patch changes the files its input names; edit them with the edit tools';
    case 'awk': case 'gawk': case 'mawk':
      if (role === 'review' && args.some(a => /system\s*\(|print[^;}]*>|\|\s*getline|^inplace$/.test(a))) {
        return 'this awk program writes files or runs commands; the reviewer reads only';
      }
      break;
  }
  for (const target of targets) {
    if (!target || target === '/dev/null') continue;
    const why = refusal(role, target, state.here);
    if (why) return `${name} writes ${target}: ${why}`;
  }
  return null;
}

// ---- the main session's check -------------------------------------------------------------------

const git = (...args) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });
const GIT_DIR = () => resolve(ROOT, git('rev-parse', '--git-dir').trim());
const SNAPSHOT = () => join(GIT_DIR(), 'role-guard-snapshot.json');
const digestOf = text => createHash('sha256').update(text).digest('hex').slice(0, 16);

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
 * node_modules, .git and what the checks write (GENERATED).
 */
function walk() {
  /** @type {Record<string, string>} */
  const files = {};
  const skip = path => GENERATED_ALWAYS.some(re => re.test(path)) || GENERATED.some(re => re.test(path));
  const visit = (dir, rel) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = rel ? `${rel}/${entry.name}` : entry.name;
      if (skip(path)) continue;
      const full = join(dir, entry.name);
      // a link to a directory is a link, not a directory to walk
      if (entry.isDirectory()) visit(full, path);
      else files[path] = hash(full);
    }
  };
  visit(ROOT, '');
  return files;
}

/** What else a role could change to hide a change or run something: git's own state. */
function hidden() {
  /** @type {Record<string, string>} */
  const state = {};
  const gitDir = GIT_DIR();
  state['.git/config'] = hash(join(gitDir, 'config'));
  for (const dir of ['hooks', 'info']) {
    const full = join(gitDir, dir);
    if (!existsSync(full)) continue;
    for (const name of readdirSync(full)) {
      if (!name.endsWith('.sample')) state[`.git/${dir}/${name}`] = hash(join(full, name));
    }
  }
  for (const file of ['objects/info/alternates', 'shallow', 'commondir']) {
    if (existsSync(join(gitDir, file))) state[`.git/${file}`] = hash(join(gitDir, file));
  }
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
  try {
    state['ref: HEAD'] = git('symbolic-ref', '-q', 'HEAD').trim();
  } catch {
    state['ref: HEAD'] = 'detached';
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

const head = () => git('rev-parse', 'HEAD').trim();

/** Of `paths`, the ones git ignores: a change there is never committed, though a check may read it. */
function ignored(paths) {
  if (!paths.length) return new Set();
  const run = spawnSync('git', ['check-ignore', '--no-index', '--stdin', '-z'], { cwd: ROOT, input: paths.join('\0'), encoding: 'utf8' });
  return new Set((run.stdout ?? '').split('\0').filter(Boolean));
}

function snapshot() {
  // what an earlier role left is committed first, so a late write of its shows up as a change
  const uncommitted = git('status', '--porcelain=v1', '-z', '--untracked-files=all').split('\0').filter(Boolean);
  if (uncommitted.length) {
    console.error(`role-guard: ${uncommitted.length} uncommitted change${uncommitted.length === 1 ? '' : 's'} (${uncommitted.slice(0, 5).map(e => e.slice(3)).join(', ')}${uncommitted.length > 5 ? ', …' : ''}): commit the last role's work, or set it aside, before the next role starts`);
    process.exit(1);
  }
  const text = JSON.stringify({ nonce: randomBytes(16).toString('hex'), root: ROOT, head: head(), files: walk(), hidden: hidden() });
  writeFileSync(SNAPSHOT(), text);
  console.log(`role-guard: snapshot ${digestOf(text)} of ${ROOT} at ${head().slice(0, 9)}; pass the digest to verify`);
}

function verify(role, digest) {
  const fail = message => {
    console.error(`role-guard: ${message}`);
    process.exit(1);
  };
  if (!existsSync(SNAPSHOT())) fail('no snapshot; run `snapshot` before starting a role');
  const text = readFileSync(SNAPSHOT(), 'utf8');
  if (digestOf(text) !== digest) fail(`the snapshot is not the one with digest ${digest}: it was taken again or changed after the main session took it`);
  const before = JSON.parse(text);
  if (before.root !== ROOT) fail(`the snapshot is of ${before.root}, not ${ROOT}`);

  const problems = [];
  if (before.head !== head()) problems.push(`HEAD moved from ${before.head.slice(0, 9)} to ${head().slice(0, 9)}: a role does not commit`);
  const now = walk();
  const changed = [...new Set([...Object.keys(before.files), ...Object.keys(now)])]
    .filter(path => before.files[path] !== now[path])
    .sort();
  const isOutput = path => BUILD_OUTPUTS.some(re => re.test(path));
  const rebuilt = changed.filter(isOutput);
  const own = changed.filter(path => !isOutput(path));
  const hiddenFromGit = ignored(own.filter(path => now[path] !== undefined));
  for (const path of own) {
    if (now[path]?.startsWith('link:') && !before.files[path]?.startsWith('link:')) {
      problems.push(`${path} is a symbolic link now; a role does not make links`);
      continue;
    }
    const why = classify(role, path);
    if (why) problems.push(`${path}: ${why}`);
    else if (hiddenFromGit.has(path)) problems.push(`${path} is ignored by git: it would not be committed, but a check here reads it`);
  }
  const was = before.hidden ?? {};
  const is = hidden();
  for (const key of [...new Set([...Object.keys(was), ...Object.keys(is)])].sort()) {
    if (was[key] === is[key]) continue;
    if (key.startsWith('.git/')) problems.push(`${key} changed: a role does not touch git's hooks, config, excludes or object store`);
    else if (key.startsWith('index: ')) problems.push(`the index entry of ${key.slice(7)} changed: a role does not stage, and an index flag hides a change from git status`);
    else if (key.startsWith('ref: ')) problems.push(`${key.slice(5)} changed (${was[key] ?? 'none'} → ${is[key] ?? 'none'}): a role does not move branches, tags or replace refs`);
    else if (key === 'the scripts of package.json') problems.push('the scripts of package.json changed: they decide which checks run, and only the main session changes them');
  }
  const note = rebuilt.length ? `\nrewritten by a build, keep only if the change is meant to: ${rebuilt.join(', ')}` : '';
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
