#!/usr/bin/env node
// Keeps each of the three agent roles (.claude/agents) to its own files.
//
// As a hook, Claude Code runs it before every Edit, Write and Bash call of the agent that names it in
// its `hooks` (PreToolUse), with the call as JSON on stdin. Exit code 2 refuses the call, and stderr
// tells the agent why:
//
//   node .claude/hooks/role-guard.mjs tests    test-writer: edits test files and the test config
//   node .claude/hooks/role-guard.mjs code     implementer: edits anything else
//   node .claude/hooks/role-guard.mjs review   reviewer: edits nothing
//
// The hook refuses the plain ways to write: the edit tools, redirects, cp, mv, rm, sed -i and the
// like, git commands that change history, gh and curl calls that change GitHub, package installs and
// --fix runs. A script can still write anywhere, so the main session also checks the files each role
// changed when it hands the work on, with the copy of this file in HEAD (roles cannot change that):
//
//   git show HEAD:.claude/hooks/role-guard.mjs | node --input-type=module - snapshot
//       before a role; prints a digest
//   git show HEAD:.claude/hooks/role-guard.mjs | node --input-type=module - verify <role> <digest>
//       after it; exit 1 lists what the role may not change
//
// verify compares the work tree and the index with the snapshot (renames, deletions and symbolic
// links included), the index flags that hide a change from `git status`, .git/config, .git/hooks and
// .git/info, the ignored files under .claude/, and the `scripts` of package.json. It does not see
// node_modules, files outside the repository, or a push: the roles run with the session's
// credentials, so protect `main` and `prod` on GitHub too.
//
// No role edits the guard itself (GUARD: the agents, this hook, the checklist, the review records, the
// Claude settings, the workflows and the release check), nor anything under .git. Outside the
// repository a role writes only to the temporary directory.
import { createHash, randomBytes } from 'node:crypto';
import { execFileSync } from 'node:child_process';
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
];
/** Configuration of the checks: the test writer may change it, the implementer may not. */
const CHECK_CONFIG = [
  /^jest\.config\.[cm]?[jt]s$/,
  /^playwright(\.[\w-]+)?\.config\.[cm]?[jt]s$/,
  /^eslint\.config\.[cm]?[jt]s$/,
  /^src\/setuptests\.[cm]?[jt]sx?$/,
];

// ---- the same in every repository ---------------------------------------------------------------

/** What no role edits. */
const GUARD = [
  /^\.claude\/agents\//,
  /^\.claude\/hooks\//,
  /^\.claude\/checklist\.md$/,
  /^\.claude\/reviews\//,
  /^\.claude\/settings(\.[\w-]+)?\.json$/,
  /^\.git(\/|$)/,
  /^\.github\//,
  /^scripts\/check-?review\.(mjs|ts)$/,
];

const ROLES = ['tests', 'code', 'review'];
const [MODE, ...REST] = process.argv.slice(2);
// as a hook, the repository this file sits in; for snapshot and verify, the one the main session is
// in, so it can run the copy from HEAD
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
  'unbuffer', 'chronic', 'busybox', 'xargs', 'npx', 'flock', 'script', 'parallel',
]);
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
  if (/role-guard|\.claude[\\/]+hooks/i.test(command)) {
    return 'the role guard and its snapshot belong to the main session; leave them alone';
  }
  const { list, inner } = parse(command);
  for (const body of inner) {
    const why = commandRefusal(role, body, cwd);
    if (why) return why;
  }
  let here = cwd;
  for (const { words: all, redirects } of list) {
    for (const target of redirects) {
      if (target === '/dev/null' || target === '/dev/stdout' || target === '/dev/stderr') continue;
      const why = refusal(role, target, here);
      if (why) return `this command writes to ${target}: ${why}`;
    }
    let start = 0;
    while (start < all.length && /^[A-Za-z_][A-Za-z0-9_]*=/.test(all[start])) start++;
    let words = all.slice(start);
    while (words.length && WRAPPERS.has(words[0].split('/').pop())) {
      const wrapper = words.shift().split('/').pop();
      if ((wrapper === 'xargs' || wrapper === 'parallel') && role === 'review') {
        return `the reviewer does not run commands through ${wrapper}; run each command itself`;
      }
      // skip the wrapper's own options (`timeout 60`, `env -i`, `npx -y`); a command given as one
      // string (`env -S`, `npx -c`, `flock -c`, `script -c`) is checked like this one
      while (words.length && (/^-/.test(words[0]) || /^\d+[smh]?$/.test(words[0]) || /^[A-Za-z_][A-Za-z0-9_]*=/.test(words[0]))) {
        const option = words.shift();
        const text = /^(-S|--split-string|-c|--call|--command)$/.test(option) ? words.shift()
          : /^(--split-string|--call|--command)=/.test(option) ? option.slice(option.indexOf('=') + 1)
          : /^-S./.test(option) && wrapper === 'env' ? option.slice(2) : null;
        if (text !== null) {
          const why = commandRefusal(role, text ?? '', here);
          if (why) return why;
          words = [];
          break;
        }
        if (wrapper === 'xargs' && /^-[IiLnPsd]$/.test(option)) words.shift();
        if (wrapper === 'timeout' && /^(-s|--signal|-k|--kill-after)$/.test(option)) words.shift();
      }
      // `flock <file> command`, `script <file>` without -c: the next word is not the command
      if (wrapper === 'flock' && words.length) words.shift();
      if (wrapper === 'script') {
        if (role === 'review') return 'the reviewer does not run script; run the command itself';
        words = [];
      }
    }
    if (!words.length) continue;
    const [program, ...args] = words;
    const name = program.split('/').pop();

    if (name === 'cd' || name === 'pushd') {
      here = resolve(here, args[0] ?? process.env.HOME ?? ROOT);
      continue;
    }
    if (name === 'eval') {
      const why = commandRefusal(role, args.join(' '), here);
      if (why) return why;
      continue;
    }
    if (name === 'source' || name === '.') {
      if (role === 'review') return `the reviewer does not run ${name}: run the command itself`;
      continue;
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
        continue;
      }
      const names = rest.filter(a => !/^-/.test(a));
      if (sub === 'branch') {
        const changes = rest.some(a => /^(-[dDmMcCfu]|--(delete|move|copy|force|set-upstream-to|unset-upstream|edit-description|track|no-track))(=|$)/.test(a));
        const lists = rest.some(a => /^(-l|--list|--contains|--no-contains|--merged|--no-merged|--points-at|--show-current)(=|$)/.test(a));
        if (!changes && (names.length === 0 || lists)) continue;
      }
      if (sub === 'tag') {
        const changes = rest.some(a => /^(-[dasfmuF]|--(delete|annotate|sign|force|message|file|local-user))(=|$)/.test(a));
        const lists = rest.some(a => /^(-l|--list|-n\d*|--contains|--no-contains|--merged|--no-merged|--points-at)(=|$)/.test(a));
        if (!changes && (names.length === 0 || lists)) continue;
      }
      if (sub === 'stash' && /^(list|show)$/.test(rest[0] ?? '')) continue;
      if (sub === 'worktree' && rest[0] === 'list') continue;
      if (sub === 'remote' && (rest.length === 0 || /^(-v|--verbose|show|get-url)$/.test(rest[0]))) continue;
      if (sub === 'config') {
        const changes = rest.some(a => /^(--unset|--unset-all|--add|--replace-all|--rename-section|--remove-section|-e|--edit)$/.test(a));
        const reads = rest.some(a => /^(--get|--get-all|--get-regexp|--list|-l)$/.test(a));
        if (!changes && (reads || names.length === 1)) continue;
      }
      if (sub === 'archive') {
        const output = rest.find(a => /^(-o|--output)(=|$)/.test(a));
        const file = output?.includes('=') ? output.split('=')[1] : output ? rest[rest.indexOf(output) + 1] : null;
        const why = file ? refusal(role, file, here) : null;
        if (why) return `git archive writes ${file}: ${why}`;
        continue;
      }
      if (sub === 'clone') {
        const dest = names[1];
        const why = dest ? refusal(role, dest, here) : 'git clone without a directory writes into the current one';
        if (why) return `git clone: ${why}`;
        continue;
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
        continue;
      }
      if (/^(pr|issue|run|repo|release|workflow|search|label|cache)$/.test(sub ?? '') && /^(view|list|diff|checks|status|watch)$/.test(args[1] ?? '')) continue;
      if (sub === 'status' || sub === 'search' || sub === 'help' || sub === '--version') continue;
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
      if (sub === 'exec' || sub === 'x' || sub === 'dlx') {
        const c = args.findIndex(a => /^(-c|--call)$/.test(a));
        const eq = args.find(a => /^--call=/.test(a));
        const text = c >= 0 ? args[c + 1] : eq?.slice(7);
        if (text !== undefined) {
          const why = commandRefusal(role, text, here);
          if (why) return why;
          continue;
        }
      }
      if (sub && NPM_REFUSED.has(sub)) return `${name} ${sub} changes the package, its registry or its config; no role does`;
      if (sub && NPM_PACKAGE_COMMANDS.has(sub)) {
        const packages = args.slice(args.indexOf(sub) + 1).filter(a => !/^-/.test(a));
        if (packages.length) return `${name} ${sub} ${packages.join(' ')} changes the dependencies; say which package the change needs in your report`;
      }
    }

    if (args.some(a => /^--(fix|fix-dry-run=false|write)$/.test(a) || /^--fix=/.test(a)) || (/^(prettier|eslint|biome)$/.test(name) && args.includes('-w'))) {
      return 'a --fix or --write run rewrites test and code files alike; change the lines it names by hand';
    }
    // `-u` means "update snapshots" only to a test runner (`sort -u` and `diff -u` are fine)
    const runner = /^(jest|playwright|vitest)$/.test(name) || (NPM_PROGRAMS.has(name) && args.some(a => /^(test|t|run|run-script|exec|x)$/.test(a)));
    const updates = args.some(a => /^(--update-snapshots?|--updateSnapshot|--update-snapshot)(=|$)/.test(a)) || (runner && args.includes('-u'));
    if (role !== 'tests' && updates) {
      return 'updating snapshots changes the tests; only the test writer does';
    }

    if (INTERPRETERS.test(name)) {
      const shell = /^(bash|sh|zsh|dash|fish)$/.test(name);
      // a shell's -c text is a command line: check it like this one
      const c = shell ? args.findIndex(a => /^-[a-z]*c[a-z]*$/.test(a)) : -1;
      if (c >= 0 && args[c + 1] !== undefined) {
        const why = commandRefusal(role, args[c + 1], here);
        if (why) return why;
        continue;
      }
      // inline code and scripts can write anything; verify, not this hook, checks what they did
      if (/^(perl|ruby)$/.test(name) && args.some(a => /^-[a-zA-Z]*i/.test(a))) {
        for (const target of positional(args, /^(-e|-E|-I|-M)$/)) {
          const why = refusal(role, target, here);
          if (why) return `${name} -i writes ${target}: ${why}`;
        }
      }
      continue;
    }

    if (name === 'find') {
      if (args.some(a => /^-(delete|exec|execdir|ok|okdir|fprint|fprintf|fls|fprint0)$/.test(a))) {
        if (role === 'review') return 'find with -delete or -exec can change files; the reviewer lists and reads only';
        const roots = [];
        for (const a of args) {
          if (/^[-(!]/.test(a)) break;
          roots.push(a);
        }
        for (const root of roots.length ? roots : ['.']) {
          const why = refusal(role, root, here);
          if (why) return `find with -delete or -exec under ${root}: ${why}`;
        }
      }
      continue;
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
      const why = refusal(role, target, here);
      if (why) return `${name} writes ${target}: ${why}`;
    }
  }
  return null;
}

// ---- the main session's check -------------------------------------------------------------------

const git = (...args) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' });
const SNAPSHOT = () => join(resolve(ROOT, git('rev-parse', '--git-dir').trim()), 'role-guard-snapshot.json');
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

/** Every file that differs from HEAD (changed, staged, deleted or new), by its own path. */
function dirty() {
  const entries = git('status', '--porcelain=v1', '-z', '--untracked-files=all', '--no-renames').split('\0').filter(Boolean);
  /** @type {Record<string, string>} */
  const files = {};
  for (const entry of entries) files[entry.slice(3)] = hash(join(ROOT, entry.slice(3)));
  return files;
}

/** What `git status` does not show but a role could change to hide or run something. */
function hidden() {
  /** @type {Record<string, string>} */
  const state = {};
  const gitDir = resolve(ROOT, git('rev-parse', '--git-dir').trim());
  state['.git/config'] = hash(join(gitDir, 'config'));
  for (const dir of ['hooks', 'info']) {
    const full = join(gitDir, dir);
    if (!existsSync(full)) continue;
    for (const name of readdirSync(full)) {
      if (!name.endsWith('.sample')) state[`.git/${dir}/${name}`] = hash(join(full, name));
    }
  }
  // skip-worktree (S) and assume-unchanged (lower case) keep a changed file out of `git status`
  for (const line of git('ls-files', '-v', '-z').split('\0')) {
    if (line && !line.startsWith('H ')) state[`index flag on ${line.slice(2)}`] = line[0];
  }
  // ignored files under .claude, such as settings.local.json
  for (const entry of git('status', '--porcelain=v1', '-z', '--ignored=matching', '--untracked-files=all', '--', '.claude').split('\0')) {
    if (entry.startsWith('!! ')) state[entry.slice(3)] = hash(join(ROOT, entry.slice(3)));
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

function snapshot() {
  const text = JSON.stringify({ nonce: randomBytes(16).toString('hex'), root: ROOT, head: head(), files: dirty(), hidden: hidden() });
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
  const now = dirty();
  const changed = [...new Set([...Object.keys(before.files), ...Object.keys(now)])]
    .filter(path => (before.files[path] ?? 'clean') !== (now[path] ?? 'clean'))
    .sort();
  for (const path of changed) {
    if (now[path]?.startsWith('link:') && !before.files[path]?.startsWith('link:')) {
      problems.push(`${path} is a symbolic link now; a role does not make links`);
      continue;
    }
    const why = classify(role, path);
    if (why) problems.push(`${path}: ${why}`);
  }
  const was = before.hidden ?? {};
  const is = hidden();
  for (const key of [...new Set([...Object.keys(was), ...Object.keys(is)])].sort()) {
    if (was[key] === is[key]) continue;
    if (key.startsWith('.git/')) problems.push(`${key} changed: a role does not touch git's hooks, config or excludes`);
    else if (key.startsWith('index flag on ')) problems.push(`${key} changed: the flag hides a change from git status`);
    else if (key === 'the scripts of package.json') problems.push('the scripts of package.json changed: they decide which checks run, and only the main session changes them');
    else {
      const why = classify(role, key);
      if (why) problems.push(`${key} (ignored by git): ${why}`);
    }
  }
  if (problems.length) fail(`the ${role} role changed what it may not:\n- ${problems.join('\n- ')}`);
  console.log(`role-guard: the ${role} role changed ${changed.length} file${changed.length === 1 ? '' : 's'}, all its own${changed.length ? `: ${changed.join(', ')}` : ''}`);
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
