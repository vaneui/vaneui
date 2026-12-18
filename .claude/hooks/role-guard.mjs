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
// A hook reads commands, and a command can always be written in a way it does not recognise (a
// script that writes files). So the main session also checks the files each role changed, whatever
// changed them, when it hands the work on:
//
//   node .claude/hooks/role-guard.mjs snapshot          before starting a role
//   node .claude/hooks/role-guard.mjs verify <role>     after it returns; exit 1 lists what it may not change
//
// No role edits the guard itself: the agents, this hook, the checklist, the review records and the
// Claude settings (GUARD), nor anything under .git. Outside the repository a role writes only to the
// temporary directory.
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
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
];

const ROLES = ['tests', 'code', 'review'];
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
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

/**
 * Why `role` may not write `file` (resolved against `cwd`), or null when it may.
 * @param {string} role @param {string} file @param {string} [cwd]
 */
function refusal(role, file, cwd = ROOT) {
  const abs = real(resolve(cwd, file.replace(/^~(?=\/|$)/, process.env.HOME ?? '~')));
  if (!inside(abs, ROOT_REAL)) {
    if (TEMP.some(dir => inside(abs, dir))) return null;
    return `${file} is outside the repository; write scratch files under ${TEMP[0]}`;
  }
  const path = relative(ROOT_REAL, abs).split(sep).join('/');
  const lower = path.toLowerCase();
  if (GUARD.some(re => re.test(lower))) return `${path} belongs to the review gate, which no role edits`;
  if (role === 'review') return `the reviewer is read-only (${path}); report the change as a finding`;
  const isTest = TEST_PATHS.some(re => re.test(lower));
  const isCheck = CHECK_CONFIG.some(re => re.test(lower));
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
const WRAPPERS = new Set(['sudo', 'env', 'command', 'exec', 'time', 'nice', 'nohup', 'timeout', 'stdbuf', 'xargs', 'npx']);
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
  const { list, inner } = parse(command);
  for (const body of inner) {
    const why = commandRefusal(role, body, cwd);
    if (why) return why;
  }
  let here = cwd;
  for (const { words: all, redirects, heredoc } of list) {
    for (const target of redirects) {
      if (target === '/dev/null' || target === '/dev/stdout' || target === '/dev/stderr') continue;
      const why = refusal(role, target, here);
      if (why) return `this command writes to ${target}: ${why}`;
    }
    let start = 0;
    while (start < all.length && /^[A-Za-z_][A-Za-z0-9_]*=/.test(all[start])) start++;
    let words = all.slice(start);
    while (words.length && WRAPPERS.has(words[0])) {
      const wrapper = words.shift();
      if (wrapper === 'xargs' && role !== 'tests' && role !== 'code') {
        return 'the reviewer does not run commands through xargs; run each command itself';
      }
      // skip the wrapper's own options (`timeout 60`, `env -i`, `npx -y`)
      while (words.length && (/^-/.test(words[0]) || /^\d+[smh]?$/.test(words[0]) || /^[A-Za-z_][A-Za-z0-9_]*=/.test(words[0]))) {
        const option = words.shift();
        if (wrapper === 'xargs' && /^-[IiLnPsd]$/.test(option)) words.shift();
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

    if (name === 'git') {
      let i = 0;
      while (i < args.length && /^-/.test(args[i])) {
        if (/^-[Cc]$|^--(git-dir|work-tree|namespace|exec-path)$/.test(args[i])) i++;
        i++;
      }
      const sub = args[i];
      const rest = args.slice(i + 1);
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
        const method = args.find((a, k) => /^(-X|--method)$/.test(args[k - 1] ?? '')) ?? args.find(a => /^--method=/.test(a))?.slice(9);
        const sends = args.some(a => /^(-f|-F|--field|--raw-field|--input)(=|$)/.test(a) || /^-[fF]\S/.test(a));
        if ((method && method.toUpperCase() !== 'GET') || sends) return 'gh api with a method or fields writes to GitHub; no role does';
        continue;
      }
      if (/^(pr|issue|run|repo|release|workflow|search|label|cache)$/.test(sub ?? '') && /^(view|list|diff|checks|status|watch)$/.test(args[1] ?? '')) continue;
      if (sub === 'status' || sub === 'search' || sub === 'help' || sub === '--version') continue;
      return `gh ${args.slice(0, 2).join(' ')} acts on GitHub; no role does`;
    }

    if (NPM_PROGRAMS.has(name)) {
      const sub = args.find(a => !/^-/.test(a));
      if (sub && NPM_REFUSED.has(sub)) return `${name} ${sub} changes the package, its registry or its config; no role does`;
      if (sub && NPM_PACKAGE_COMMANDS.has(sub)) {
        const packages = args.slice(args.indexOf(sub) + 1).filter(a => !/^-/.test(a));
        if (packages.length) return `${name} ${sub} ${packages.join(' ')} changes the dependencies; say which package the change needs in your report`;
      }
    }

    if (args.some(a => /^--(fix|fix-dry-run=false|write)$/.test(a) || /^--fix=/.test(a)) || (/^(prettier|eslint|biome)$/.test(name) && args.includes('-w'))) {
      return 'a --fix or --write run rewrites test and code files alike; change the lines it names by hand';
    }
    if (role !== 'tests' && args.some(a => /^(--update-snapshots?|--updateSnapshot|-u)$/.test(a) || /^--update-snapshots=/.test(a))) {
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
      const inline = heredoc || args.length === 0 || args.some(a => /^(-e|-p|-c|-pe|-ne|-pi|-ni|-pie|-i|-ie|--eval|--print|-)$/.test(a) || /^--eval=/.test(a));
      if (role === 'review' && inline) return `the reviewer does not run inline code (${name}); run the repository's scripts and checks`;
      const script = positional(args, /^(-e|-r|--require|--import|--loader|-m|-W|-X|--eval|--input-type)$/)[0];
      if (role === 'review' && script && !inside(real(resolve(here, script)), ROOT_REAL)) {
        return `the reviewer runs the repository's own scripts only, not ${script}`;
      }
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

const SNAPSHOT = () => join(resolve(ROOT, execFileSync('git', ['rev-parse', '--git-dir'], { cwd: ROOT, encoding: 'utf8' }).trim()), 'role-guard-snapshot.json');

/** Every file that differs from HEAD (changed, staged, deleted or new), with a hash of its content. */
function dirty() {
  const out = execFileSync('git', ['status', '--porcelain=v1', '-z', '--untracked-files=all'], { cwd: ROOT, encoding: 'utf8' });
  const entries = out.split('\0').filter(Boolean);
  /** @type {Record<string, string>} */
  const files = {};
  for (let k = 0; k < entries.length; k++) {
    const status = entries[k].slice(0, 2);
    const path = entries[k].slice(3);
    if (/R|C/.test(status)) files[entries[++k]] = hash(entries[k]);
    files[path] = hash(path);
  }
  return files;
}
function hash(path) {
  const file = join(ROOT, path);
  return existsSync(file) ? createHash('sha1').update(readFileSync(file)).digest('hex') : 'deleted';
}
const head = () => execFileSync('git', ['rev-parse', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).trim();

function snapshot() {
  writeFileSync(SNAPSHOT(), JSON.stringify({ head: head(), files: dirty() }));
  console.log(`role-guard: snapshot of ${ROOT} at ${head().slice(0, 9)}`);
}

function verify(role) {
  if (!existsSync(SNAPSHOT())) {
    console.error('role-guard: no snapshot; run `node .claude/hooks/role-guard.mjs snapshot` before starting a role');
    process.exit(1);
  }
  const before = JSON.parse(readFileSync(SNAPSHOT(), 'utf8'));
  const problems = [];
  if (before.head !== head()) problems.push(`HEAD moved from ${before.head.slice(0, 9)} to ${head().slice(0, 9)}: a role does not commit`);
  const now = dirty();
  const changed = [...new Set([...Object.keys(before.files), ...Object.keys(now)])]
    .filter(path => (before.files[path] ?? 'clean') !== (now[path] ?? 'clean'))
    .sort();
  for (const path of changed) {
    const why = refusal(role, join(ROOT, path));
    if (why) problems.push(`${path}: ${why}`);
  }
  if (problems.length) {
    console.error(`role-guard: the ${role} role changed what it may not:\n- ${problems.join('\n- ')}`);
    process.exit(1);
  }
  console.log(`role-guard: the ${role} role changed ${changed.length} file${changed.length === 1 ? '' : 's'}, all its own${changed.length ? `: ${changed.join(', ')}` : ''}`);
}

// ---- entry --------------------------------------------------------------------------------------

function refuse(message) {
  process.stderr.write(`role-guard: ${message}\n`);
  process.exit(2);
}

const [mode, arg] = process.argv.slice(2);
if (mode === 'snapshot') {
  snapshot();
} else if (mode === 'verify') {
  if (!ROLES.includes(arg)) {
    console.error(`role-guard: verify needs a role (${ROLES.join(', ')})`);
    process.exit(1);
  }
  verify(arg);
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
