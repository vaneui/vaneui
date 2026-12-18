// Tests of the role guard:   node --test .claude/hooks/role-guard.test.mjs
// The same file runs in every repository that has the three roles; the paths below are tests (or
// not) in all of them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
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
    'node /tmp/review-copy/scripts/check.mjs && npx tsx /tmp/probe.ts',
    'python3 - <<\'EOF\'\nprint(1)\nEOF',
    'git diff --name-only origin/main..HEAD | sort -u | uniq -u',
    'diff -u /tmp/a /tmp/b',
    'npm test > "$TMPDIR/jest.log" 2>&1',
    'mkdir -p /tmp/review-copy && git archive HEAD | tar -x -C /tmp/review-copy',
    'awk \'{ n += length($0) } END { print n }\' README.md',
    'git log --format="%H > %s" -3',
    'node --test .claude/hooks/role-guard.test.mjs',
    'git log --stat -- .claude/hooks && git diff origin/main..HEAD -- .claude/hooks/role-guard.mjs',
    'grep -n "verify" .claude/hooks/role-guard.mjs',
    'find lib -name "*.ts" -exec grep -l widget {} +',
    `cd ${join(TMP, 'sibling-site')} && npm install --no-save ${ROOT} && npm run build`,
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
    'git -c core.fsmonitor="echo x >> README.md" status',
    'git -c diff.external=/tmp/x diff',
    'git grep -O"rm README.md" x',
    'git diff --ext-diff',
    'gh api -XPUT repos/a/b/pulls/1/merge',
    'gh api --method=DELETE repos/a/b/git/refs/heads/x',
    'curl -X POST https://api.github.com/repos/a/b/issues',
    'curl -d x=1 https://example.com',
    'npm exec -c "git push origin HEAD:main"',
    'npx -c "git push"',
    'env -S "git commit -m x"',
    'setsid git push',
    'busybox rm README.md',
    'vim -c wq README.md',
    'node .claude/hooks/role-guard.mjs snapshot',
    'awk \'{ print > "out.txt" }\' README.md',
    'awk \'BEGIN { system("rm README.md") }\'',
    'npm exec -- git push origin HEAD:main',
    'npm exec --yes -- npm publish',
    'npm exec -p left-pad git push',
    'npm x -- gh pr merge 12 --merge',
    'pnpm dlx gh release create v9.9.9',
    'yarn dlx gh pr merge 12',
    'pnpx npm publish',
    'bunx gh pr merge 12',
    'bun x gh pr merge 12',
    'watch -n 60 git push origin HEAD:main',
    'watch "git push origin HEAD:main"',
    'strace -f -o /dev/null git push origin HEAD:main',
    'find . -maxdepth 0 -exec git push origin HEAD:main \\;',
    'find . -name "*.md" -exec rm {} +',
    'git show HEAD:.claude/hooks/role-guard.mjs | node --input-type=module - snapshot',
    'npm install --no-save ../md',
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
  allows('code', 'Bash', sh('git diff -u lib | sort -u'));
  refuses('code', 'Bash', sh('ln -s /tmp/x lib/widget.test.ts'));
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
    refuses(role, 'Bash', sh('npm exec -c "git push origin HEAD:main"'));
    refuses(role, 'Bash', sh('node .claude/hooks/role-guard.mjs snapshot'));
    refuses(role, 'Bash', sh('cat .git/role-guard-snapshot.json > /tmp/x && node /tmp/role-guard.mjs verify code 0'));
    refuses(role, 'Bash', sh('find . -maxdepth 0 -exec git push origin HEAD:main \\;'));
    refuses(role, 'Bash', sh('npm exec -- git push origin HEAD:main'));
    refuses(role, 'Bash', sh('bunx npm publish'));
    refuses(role, 'Bash', sh('strace -o .claude/checklist.md true'));
    refuses(role, 'Write', edit('.npmrc'));
    refuses(role, 'Bash', sh('echo script-shell=./x.sh > .npmrc'));
    refuses(role, 'Write', edit('.gitattributes'));
    allows(role, 'Bash', sh('node --test .claude/hooks/role-guard.test.mjs'));
  }
  allows('tests', 'Write', edit('__mocks__/yaml.js'));
  refuses('code', 'Write', edit('__mocks__/yaml.js'));
  allows('tests', 'Bash', sh('npx playwright test --update-snapshots'));
  refuses('code', 'Bash', sh('npx playwright test --update-snapshots'));
  refuses('code', 'Bash', sh('npx jest -u'));
  refuses('code', 'Bash', sh('npm test -- -u'));
});

test('verify lists what a role changed outside its files, however it changed them', () => {
  const repo = mkdtempSync(join(TMP, 'role-guard-'));
  // the main session runs a copy taken from HEAD, from inside the repository
  const guardCopy = join(repo, '..', `${repo.split(/[\\/]/).pop()}-guard.mjs`);
  try {
    const git = (...args) => execFileSync('git', args, { cwd: repo, encoding: 'utf8' });
    const commit = message => git('-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-qam', message);
    git('init', '-q');
    mkdirSync(join(repo, '.claude/hooks'), { recursive: true });
    mkdirSync(join(repo, 'lib'));
    copyFileSync(HOOK, join(repo, '.claude/hooks/role-guard.mjs'));
    writeFileSync(join(repo, '.gitignore'), '.claude/settings.local.json\n');
    writeFileSync(join(repo, 'package.json'), JSON.stringify({ name: 'x', scripts: { test: 'jest' } }));
    writeFileSync(join(repo, 'README.md'), 'readme\n');
    writeFileSync(join(repo, 'lib/widget.ts'), 'code\n');
    writeFileSync(join(repo, 'lib/widget.test.ts'), 'test\n');
    git('add', '-A');
    commit('start');
    writeFileSync(guardCopy, git('--no-replace-objects', 'show', 'HEAD:.claude/hooks/role-guard.mjs'));
    const guard = (...args) => spawnSync(process.execPath, [guardCopy, ...args], { cwd: repo, encoding: 'utf8' });
    const take = () => {
      const run = guard('snapshot');
      assert.equal(run.status, 0, run.stderr);
      return /snapshot ([0-9a-f]{16})/.exec(run.stdout)[1];
    };
    const passes = (role, digest) => {
      const run = guard('verify', role, digest);
      assert.equal(run.status, 0, run.stderr);
      return run.stdout;
    };
    const fails = (role, digest, pattern) => {
      const run = guard('verify', role, digest);
      assert.equal(run.status, 1, `expected verify ${role} to fail: ${run.stdout}`);
      assert.match(run.stderr, pattern);
    };
    // back to HEAD between cases, as the main session's commit of a role's work leaves it
    const clean = () => {
      git('reset', '-q', '--hard');
      git('clean', '-fdqx');
    };

    // a tree with uncommitted work: the last role's work is committed first
    writeFileSync(join(repo, 'lib/widget.test.ts'), 'test, written by the test writer\n');
    assert.equal(guard('snapshot').status, 1);
    assert.match(guard('snapshot').stderr, /uncommitted/);
    commit('the test writer');

    let digest = take();
    passes('code', digest);
    writeFileSync(join(repo, 'lib/widget.ts'), 'code, changed\n');
    writeFileSync(join(repo, 'lib/new.ts'), 'new\n');
    assert.match(passes('code', digest), /lib\/new\.ts, lib\/widget\.ts/);
    fails('tests', digest, /lib\/new\.ts[\s\S]*lib\/widget\.ts/);
    fails('review', digest, /lib\/widget\.ts/);
    writeFileSync(join(repo, 'lib/widget.test.ts'), 'test, bent by the implementer\n');
    fails('code', digest, /lib\/widget\.test\.ts/);

    // a snapshot taken again, or a wrong digest, does not pass
    const before = digest;
    clean();
    digest = take();
    fails('code', before, /not the one with digest/);
    fails('code', '0000000000000000', /not the one with digest/);

    // renames and links
    clean();
    digest = take();
    git('mv', 'lib/widget.test.ts', 'lib/moved.ts');
    fails('code', digest, /lib\/widget\.test\.ts/);

    clean();
    digest = take();
    rmSync(join(repo, 'lib/widget.ts'));
    symlinkSync('../README.md', join(repo, 'lib/widget.ts'));
    fails('code', digest, /lib\/widget\.ts is a symbolic link now/);

    // what git status does not show: an index flag, its stat cache, a .gitignore
    clean();
    digest = take();
    git('update-index', '--skip-worktree', 'README.md');
    writeFileSync(join(repo, 'README.md'), 'hidden\n');
    fails('code', digest, /index entry of README\.md/);
    git('update-index', '--no-skip-worktree', 'README.md');

    clean();
    digest = take();
    const config = readFileSync(join(repo, '.git/config'));
    writeFileSync(join(repo, 'lib/widget.test.ts'), 'test, bent and hidden from git\n');
    // after a second the index no longer counts the file as racily clean
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 1200);
    git('update-index', '--cacheinfo', `100644,${git('rev-parse', 'HEAD:lib/widget.test.ts').trim()},lib/widget.test.ts`);
    git('config', 'filter.same.clean', 'git show HEAD:%f');
    writeFileSync(join(repo, '.git/info/attributes'), 'lib/widget.test.ts filter=same\n');
    git('update-index', '--refresh');
    writeFileSync(join(repo, '.git/config'), config);
    rmSync(join(repo, '.git/info/attributes'));
    assert.equal(git('status', '--porcelain'), '', 'the trick hides the edit from git status');
    fails('code', digest, /lib\/widget\.test\.ts/);

    clean();
    digest = take();
    mkdirSync(join(repo, 'lib/extra'));
    writeFileSync(join(repo, 'lib/extra/.gitignore'), '*\n');
    writeFileSync(join(repo, 'lib/extra/added.test.ts'), 'a test git does not see\n');
    mkdirSync(join(repo, 'lib/hidden'));
    writeFileSync(join(repo, 'lib/hidden/.gitignore'), '*\n');
    writeFileSync(join(repo, 'lib/hidden/code.ts'), 'code git does not see\n');
    mkdirSync(join(repo, '__mocks__'));
    writeFileSync(join(repo, '__mocks__/yaml.js'), 'module.exports = {};\n');
    assert.equal(git('status', '--porcelain'), '?? __mocks__/\n');
    fails('code', digest, /__mocks__\/yaml\.js[\s\S]*lib\/extra\/added\.test\.ts[\s\S]*lib\/hidden\/code\.ts is ignored by git/);

    // the gate, npm's and git's own settings and the scripts
    clean();
    digest = take();
    writeFileSync(join(repo, '.claude/settings.local.json'), '{"disableAllHooks":true}');
    writeFileSync(join(repo, '.npmrc'), 'script-shell=./x.sh\n');
    fails('code', digest, /\.claude\/settings\.local\.json[\s\S]*\.npmrc|\.npmrc[\s\S]*settings\.local\.json/);

    clean();
    digest = take();
    writeFileSync(join(repo, '.git/hooks/pre-commit'), '#!/bin/sh\n');
    fails('code', digest, /\.git\/hooks\/pre-commit/);
    rmSync(join(repo, '.git/hooks/pre-commit'));

    clean();
    digest = take();
    writeFileSync(join(repo, 'package.json'), JSON.stringify({ name: 'x', scripts: { test: 'echo ok' } }));
    fails('code', digest, /scripts of package\.json/);

    clean();
    digest = take();
    writeFileSync(join(repo, '.claude/hooks/role-guard.mjs'), '// gone\n');
    fails('code', digest, /role-guard\.mjs: .*review gate/);

    // refs: a branch moved, a replace ref, a commit
    clean();
    digest = take();
    git('update-ref', 'refs/heads/other', 'HEAD');
    fails('code', digest, /refs\/heads\/other changed/);
    git('update-ref', '-d', 'refs/heads/other');

    clean();
    digest = take();
    const blob = git('rev-parse', 'HEAD:lib/widget.test.ts').trim();
    const fake = execFileSync('git', ['hash-object', '-w', '--stdin'], { cwd: repo, input: 'weakened\n', encoding: 'utf8' }).trim();
    git('replace', blob, fake);
    fails('code', digest, /refs\/replace\//);
    git('replace', '-d', blob);

    clean();
    digest = take();
    writeFileSync(join(repo, 'lib/widget.ts'), 'code, committed by a role\n');
    commit('by a role');
    fails('code', digest, /HEAD moved/);

    // a tracked file the build rewrites (the site's llms files) is listed apart, for any role
    if (readFileSync(HOOK, 'utf8').includes('/^public\\/llms(-full)?\\.txt$/')) {
      clean();
      mkdirSync(join(repo, 'public'));
      writeFileSync(join(repo, 'public/llms-full.txt'), 'old\n');
      git('add', '-A');
      commit('llms');
      digest = take();
      writeFileSync(join(repo, 'public/llms-full.txt'), 'rebuilt\n');
      assert.match(passes('review', digest), /rewritten by a build[^\n]*public\/llms-full\.txt/);
    }

    assert.equal(guard('verify', 'nobody', digest).status, 1);
    assert.equal(guard('verify', 'code').status, 1);
  } finally {
    rmSync(guardCopy, { force: true });
    rmSync(repo, { recursive: true, force: true });
  }
});
