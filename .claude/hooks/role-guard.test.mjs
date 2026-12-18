// Tests of the role guard:   node --test .claude/hooks/role-guard.test.mjs
// The same file runs in every repository that has the three roles; the paths below are tests (or
// not) in all of them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HOOK = fileURLToPath(new URL('./role-guard.mjs', import.meta.url));
const ROOT = resolve(dirname(HOOK), '..', '..');
const TMP = tmpdir();

/** Runs the hook as Claude Code does and returns its exit code and message. */
function call(role, tool, input, cwd = ROOT) {
  const run = spawnSync(process.execPath, [HOOK, role], {
    input: typeof input === 'string' ? input : JSON.stringify({ tool_name: tool, tool_input: input, cwd }),
    encoding: 'utf8',
  });
  return { code: run.status, message: run.stderr };
}
const allows = (role, tool, input, cwd) => {
  const { code, message } = call(role, tool, input, cwd);
  assert.equal(code, 0, `expected ${role} to be allowed ${JSON.stringify(input)}, got: ${message}`);
};
const refuses = (role, tool, input, cwd) => {
  const { code, message } = call(role, tool, input, cwd);
  assert.equal(code, 2, `expected ${role} to be refused ${JSON.stringify(input)}`);
  assert.match(message, /^role-guard: /);
};
const edit = path => ({ file_path: path.startsWith('/') ? path : join(ROOT, path), old_string: 'a', new_string: 'b' });
const sh = command => ({ command });

test('the hook fails closed', () => {
  assert.equal(call('coder', 'Edit', edit('README.md')).code, 2);
  assert.equal(call(undefined, 'Edit', edit('README.md')).code, 2);
  assert.equal(call('code', 'Edit', 'not json').code, 2);
  assert.equal(call('code', 'Edit', {}).code, 2);
});

test('each role edits its own files', () => {
  allows('tests', 'Edit', edit('lib/widget.test.ts'));
  allows('tests', 'Write', edit('eslint.config.mjs'));
  refuses('tests', 'Edit', edit('README.md'));
  refuses('tests', 'Write', edit('lib/widget.ts'));
  allows('code', 'Edit', edit('README.md'));
  allows('code', 'Write', edit('lib/widget.ts'));
  refuses('code', 'Edit', edit('lib/widget.test.ts'));
  refuses('code', 'Edit', edit('lib/WIDGET.TEST.TS'));
  refuses('code', 'Edit', edit('eslint.config.js'));
  refuses('review', 'Edit', edit('README.md'));
});

test('relative paths resolve from the call, and .. does not escape the check', () => {
  allows('code', 'Edit', { file_path: 'README.md' });
  refuses('code', 'Edit', { file_path: 'lib/../lib/widget.test.ts' });
  refuses('code', 'Edit', { file_path: 'widget.test.ts' }, join(ROOT, 'lib'));
});

test('no role edits the review gate or anything outside the repository but the temp dir', () => {
  for (const role of ['tests', 'code', 'review']) {
    refuses(role, 'Edit', edit('.claude/hooks/role-guard.mjs'));
    refuses(role, 'Write', edit('.claude/agents/reviewer.md'));
    refuses(role, 'Write', edit('.claude/checklist.md'));
    refuses(role, 'Write', edit('.claude/reviews/9.9.9.md'));
    refuses(role, 'Write', edit('.claude/settings.local.json'));
    refuses(role, 'Write', edit('.git/hooks/pre-commit'));
    refuses(role, 'Write', edit(join(ROOT, '..', 'elsewhere.txt')));
    allows(role, 'Write', edit(join(TMP, 'scratch.txt')));
  }
});

test('the reviewer reads and runs the checks', () => {
  for (const command of [
    'git status && git diff HEAD~1 -- src | head -50',
    'git log --oneline -5; git show HEAD:package.json',
    'git branch; git branch --show-current; git tag --list "v*"',
    'npm test > /tmp/jest.log 2>&1; tail -20 /tmp/jest.log',
    'npx playwright test e2e/a.spec.ts --reporter=line 2>&1 | tail -5',
    'sed -n 1,20p README.md && grep -rn "x" lib | wc -l',
    'cat > /tmp/notes.md <<\'EOF\'\nanything > README.md\nEOF',
    'git archive HEAD | tar -x -C /tmp/review-copy',
    'gh api repos/vaneui/vaneui/pulls',
    'node scripts/check.mjs',
    'awk \'{ n += length($0) } END { print n }\' README.md',
    'git log --format="%H > %s" -3',
  ]) allows('review', 'Bash', sh(command));
});

test('the reviewer changes nothing through the shell', () => {
  for (const command of [
    'git stash',
    'git -C . commit -m x',
    'git checkout -- README.md',
    'git branch -D old',
    'git branch fresh',
    'git tag v9.9.9',
    'git push origin HEAD',
    'npm test > out.log',
    'echo x >> README.md',
    'echo x | tee README.md',
    'sed -i "s/a/b/" README.md',
    'sed -i.bak -e "s/a/b/" README.md',
    'node -e "require(\'fs\').writeFileSync(\'x\', \'\')"',
    'python3 - <<\'EOF\'\nprint(1)\nEOF',
    'node /tmp/probe.mjs',
    'echo "$(rm -rf lib)"',
    'echo `touch lib/x`',
    'bash -c "git push"',
    'eval "git commit -m x"',
    'find . -name "*.log" -delete',
    'ls lib | xargs rm',
    'gh api -X POST repos/a/b/issues -f title=x',
    'gh pr merge 1',
    'npm version patch',
    'rm -rf dist',
    'cp /tmp/a README.md',
    'curl -o README.md https://example.com',
    'git diff --output=diff.txt',
    'awk \'{ print > "out.txt" }\' README.md',
    'awk \'BEGIN { system("rm README.md") }\'',
  ]) refuses('review', 'Bash', sh(command));
});

test('the test writer and the implementer keep to their files in the shell too', () => {
  allows('tests', 'Bash', sh('cp /tmp/fixture lib/widget.test.ts'));
  refuses('tests', 'Bash', sh('cp /tmp/fixture lib/widget.ts'));
  allows('code', 'Bash', sh('sed -i "s/a/b/" lib/widget.ts'));
  refuses('code', 'Bash', sh('sed -i -e "s/a/b/" lib/widget.test.ts'));
  refuses('code', 'Bash', sh('cd lib && echo x > widget.test.ts'));
  refuses('code', 'Bash', sh("bash -c 'echo x > lib/widget.test.ts'"));
  refuses('code', 'Bash', sh('perl -pi -e "s/a/b/" lib/widget.test.ts'));
  refuses('code', 'Bash', sh('mv lib/widget.test.ts /tmp/'));
  refuses('code', 'Bash', sh('echo x > .claude/checklist.md'));
  refuses('tests', 'Bash', sh('echo x > ../elsewhere.txt'));
  allows('code', 'Bash', sh('npm test 2>&1 | tee /tmp/log'));
});

test('the test writer and the implementer leave history, GitHub, dependencies and snapshots alone', () => {
  for (const role of ['tests', 'code']) {
    refuses(role, 'Bash', sh('git commit -am x'));
    refuses(role, 'Bash', sh('git add -A'));
    refuses(role, 'Bash', sh('git reset --hard'));
    refuses(role, 'Bash', sh('gh pr create --fill'));
    refuses(role, 'Bash', sh('npm install left-pad'));
    refuses(role, 'Bash', sh('npm publish'));
    refuses(role, 'Bash', sh('npm run lint -- --fix'));
    refuses(role, 'Bash', sh('npx eslint . --fix'));
    allows(role, 'Bash', sh('npm ci && npm test'));
    allows(role, 'Bash', sh(`git clone -q --no-local . ${join(TMP, 'copy')}`));
    refuses(role, 'Bash', sh('git clone -q --no-local . ../copy'));
  }
  allows('tests', 'Bash', sh('npx playwright test --update-snapshots'));
  refuses('code', 'Bash', sh('npx playwright test --update-snapshots'));
  refuses('code', 'Bash', sh('npx jest -u'));
});

test('verify lists what a role changed outside its files, however it changed them', () => {
  const repo = mkdtempSync(join(TMP, 'role-guard-'));
  const git = (...args) => execFileSync('git', args, { cwd: repo, encoding: 'utf8' });
  git('init', '-q');
  mkdirSync(join(repo, '.claude/hooks'), { recursive: true });
  mkdirSync(join(repo, 'lib'));
  copyFileSync(HOOK, join(repo, '.claude/hooks/role-guard.mjs'));
  writeFileSync(join(repo, 'README.md'), 'readme\n');
  writeFileSync(join(repo, 'lib/widget.ts'), 'code\n');
  writeFileSync(join(repo, 'lib/widget.test.ts'), 'test\n');
  git('add', '-A');
  git('-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-qm', 'start');
  const guard = (...args) => spawnSync(process.execPath, ['.claude/hooks/role-guard.mjs', ...args], { cwd: repo, encoding: 'utf8' });

  // changes made before the snapshot belong to an earlier role
  writeFileSync(join(repo, 'lib/widget.test.ts'), 'test, written by the test writer\n');
  assert.equal(guard('snapshot').status, 0);
  assert.equal(guard('verify', 'code').status, 0);

  writeFileSync(join(repo, 'lib/widget.ts'), 'code, changed\n');
  writeFileSync(join(repo, 'lib/new.ts'), 'new\n');
  assert.equal(guard('verify', 'code').status, 0);
  const tests = guard('verify', 'tests');
  assert.equal(tests.status, 1);
  assert.match(tests.stderr, /lib\/widget\.ts/);
  assert.match(tests.stderr, /lib\/new\.ts/);
  assert.equal(guard('verify', 'review').status, 1);

  writeFileSync(join(repo, 'lib/widget.test.ts'), 'test, bent by the implementer\n');
  const code = guard('verify', 'code');
  assert.equal(code.status, 1);
  assert.match(code.stderr, /lib\/widget\.test\.ts/);

  assert.equal(guard('snapshot').status, 0);
  git('rm', '-q', 'README.md');
  assert.match(guard('verify', 'tests').stderr, /README\.md/);

  assert.equal(guard('snapshot').status, 0);
  git('-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-qam', 'by a role');
  assert.match(guard('verify', 'code').stderr, /HEAD moved/);

  assert.equal(guard('verify', 'nobody').status, 1);
});
