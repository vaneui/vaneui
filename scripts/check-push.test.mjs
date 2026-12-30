import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { devNull, tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const folder = mkdtempSync(join(tmpdir(), 'check-push-'));
const work = join(folder, 'work');

/** Without the variables git sets for its hooks, which would point these commands at the real repository. */
const inherited = Object.entries(process.env).filter(([name]) => !name.startsWith('GIT_'));
/** Without the developer's own git settings, whose hooks these tests would run. */
const env = { ...Object.fromEntries(inherited), GIT_CONFIG_GLOBAL: devNull, GIT_CONFIG_NOSYSTEM: '1' };

/** @param {string} command @param {string[]} args */
const run = (command, ...args) => runWith('', command, ...args);

/** @param {string} input @param {string} command @param {string[]} args */
function runWith(input, command, ...args) {
  const { status, stdout, stderr } = spawnSync(command, args, { cwd: work, encoding: 'utf8', env, input });
  return { ok: status === 0, output: stdout + stderr };
}

/** @param {string[]} args */
function git(...args) {
  const { ok, output } = run('git', '-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'commit.gpgsign=false', ...args);
  assert.ok(ok, output);
}

/** @param {Record<string, string>} files */
function commit(files) {
  for (const [file, text] of Object.entries(files)) writeFileSync(join(work, file), text);
  git('add', '.');
  git('commit', '-q', '-m', 'change');
}

const push = (/** @type {string[]} */ ...args) => run('git', 'push', 'origin', ...args);
/** @param {string} version */
const packages = (version, extra = {}) => ({
  'package.json': JSON.stringify({ version, ...extra }),
  'package-lock.json': JSON.stringify({ version, packages: { '': { version, ...extra } } }),
});

before(() => {
  mkdirSync(join(work, 'src'), { recursive: true });
  git('init', '-q', '-b', 'main');
  run('git', 'init', '-q', '--bare', join(folder, 'remote.git'));
  git('remote', 'add', 'origin', join(folder, 'remote.git'));
  for (const path of ['.githooks', 'scripts/check-push.mjs']) cpSync(join(root, path), join(work, path), { recursive: true });
  commit({ 'src/button.ts': 'one', 'README.md': 'one', ...packages('1.0.0') });
  git('push', '-q', 'origin', 'main');
  git('config', 'core.hooksPath', '.githooks');
  git('switch', '-q', '-c', 'work');
});

after(() => rmSync(folder, { recursive: true, force: true }));

test('a change to the docs or the version goes through', () => {
  commit({ 'README.md': 'two', ...packages('1.0.1') });
  const { ok, output } = push('work');
  assert.ok(ok, output);
});

test('a change to the code is refused, and the message names the command', () => {
  commit({ 'src/button.ts': 'two' });
  const { ok, output } = push('work');
  assert.equal(ok, false);
  assert.match(output, /npm run check:push/);
});

test('a new dependency is refused', () => {
  git('switch', '-q', '-c', 'dependency', 'main');
  commit(packages('1.0.0', { dependencies: { a: '1' } }));
  assert.equal(push('dependency').ok, false);
  git('switch', '-q', 'work');
});

test('a commit the tests passed on goes through, on any branch and with other docs', () => {
  const passed = "import('./scripts/check-push.mjs').then(({ fingerprint, remember }) => remember(fingerprint('HEAD')))";
  assert.ok(run(process.execPath, '-e', passed).ok);
  assert.ok(push('work').ok);
  git('switch', '-q', 'main');
  git('merge', '-q', 'work');
  commit({ 'README.md': 'three' });
  const { ok, output } = push('main');
  assert.ok(ok, output);
});

test('what is on main already can be released', () => {
  rmSync(join(work, '.git/checked-pushes'));
  const { ok, output } = push('main:prod');
  assert.ok(ok, output);
});

test('code that was on main before goes through: an old commit, a tag on it, docs on a branch from it', () => {
  git('tag', 'v1.0.0', 'main~2');
  git('switch', '-q', '-c', 'docs', 'main~2');
  commit({ 'README.md': 'four' });
  for (const target of ['main~2:refs/heads/older', 'v1.0.0', 'docs']) {
    const { ok, output } = push(target);
    assert.ok(ok, `${target}: ${output}`);
  }
  git('switch', '-q', 'main');
});

test('a change to a config the tests read is refused', () => {
  git('switch', '-q', '-c', 'config', 'main');
  commit({ 'postcss.config.js': 'export default {}' });
  assert.equal(push('config').ok, false);
  git('switch', '-q', 'main');
});

test('the scripts do their work when the folder is reached through a link', () => {
  const link = join(folder, 'link');
  symlinkSync(root, link, 'junction');
  const unchecked = run('git', 'rev-parse', 'config').output.trim();
  const pushed = `refs/heads/config ${unchecked} refs/heads/config ${'0'.repeat(40)}`;
  assert.match(runWith(pushed, process.execPath, join(link, 'scripts/check-push.mjs'), '--hook').output, /Push refused/);
  assert.match(run(process.execPath, join(link, 'scripts/e2e-shard.mjs'), 'no share').output, /usage/);
});

test('an install turns the hook on, and leaves hooks set up before alone', () => {
  const install = () => spawnSync(process.execPath, [join(root, 'scripts/use-git-hooks.mjs')], {
    cwd: work, encoding: 'utf8', env: { ...env, CI: '' },
  }).stdout;
  const hooksPath = () => run('git', 'config', 'core.hooksPath').output.trim();
  git('config', '--unset', 'core.hooksPath');
  const own = join(work, '.git/hooks/pre-commit');
  mkdirSync(join(work, '.git/hooks'), { recursive: true });
  writeFileSync(own, '');
  assert.match(install(), /npm run check:push/);
  assert.equal(hooksPath(), '');
  rmSync(own);
  git('config', 'core.hooksPath', devNull);
  assert.match(install(), /npm run check:push/);
  assert.equal(hooksPath(), devNull);
  git('config', '--unset', 'core.hooksPath');
  assert.equal(install(), '');
  assert.equal(hooksPath(), '.githooks');
  assert.equal(install(), '');
});

test('deleting a branch goes through', () => {
  assert.ok(push('--delete', 'work').ok);
});

test('--no-verify lets unfinished work through', () => {
  commit({ 'src/button.ts': 'three' });
  assert.equal(push('main').ok, false);
  assert.ok(push('--no-verify', 'main').ok);
});
