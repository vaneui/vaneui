// Tests of the role guard:   node --test .claude/hooks/role-guard.test.mjs
// The same file runs in every repository that has the three roles; the paths below are tests (or
// not) in all of them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, dirname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateSync } from 'node:zlib';

const HOOK = fileURLToPath(new URL('./role-guard.mjs', import.meta.url));
const ROOT = resolve(dirname(HOOK), '..', '..');
const TMP = tmpdir();
/** A checkout inside the temporary directory: paths next to it count as scratch there. */
const IN_TMP = realpathSync(ROOT).startsWith(realpathSync(TMP));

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
    if (!IN_TMP) refuses(role, 'Write', edit(join(ROOT, '..', 'elsewhere.txt')));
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
  if (!IN_TMP) refuses('tests', 'Bash', sh('echo x > ../elsewhere.txt'));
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
    refuses(role, 'Bash', sh('npm ci && npm test'));
    allows(role, 'Bash', sh(`git clone -q --no-local . ${join(TMP, 'copy')}`));
    if (!IN_TMP) refuses(role, 'Bash', sh('git clone -q --no-local . ../copy'));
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

test('a folder as a whole, and paths and commands named when the command runs', () => {
  // a folder removed, filled or replaced counts every file in it
  refuses('code', 'Bash', sh('rm -rf .claude'));
  refuses('code', 'Bash', sh('rm -rf .'));
  refuses('code', 'Bash', sh(`cp -r ${join(TMP, 'x', 'hooks')} .claude/`));
  refuses('code', 'Bash', sh(`tar -xf ${join(TMP, 'x.tar')}`));
  refuses('code', 'Bash', sh(`rsync -a ${join(TMP, 'x')}/ ./`));
  refuses('code', 'Bash', sh('find .claude -type f -exec rm {} +'));
  refuses('code', 'Bash', sh('ls .claude/agents | xargs rm'));
  refuses('code', 'Bash', sh('mktemp -d .claude/agents/x.XXXX'));
  // a command after a shell keyword, in a loop or in a subshell
  refuses('code', 'Bash', sh('if true; then rm -rf .claude; fi'));
  refuses('code', 'Bash', sh('for f in .claude/*; do rm "$f"; done'));
  refuses('code', 'Bash', sh('(cd /tmp); rm -rf .claude/agents'));
  refuses('code', 'Bash', sh('cd /tmp | true; rm -rf .claude/agents'));
  refuses('code', 'Bash', sh(`cd ${join(TMP, 'not-made-yet')}; rm -rf .claude/agents`));
  // a path or a command built when the command runs
  refuses('code', 'Bash', sh('f=.claude/checklist.md; echo x > "$f"'));
  refuses('code', 'Bash', sh('echo x > "$(echo .claude)/checklist.md"'));
  refuses('code', 'Bash', sh('cd "$(echo .claude)" && rm -rf agents'));
  refuses('code', 'Bash', sh('$(echo gh) pr merge 12'));
  refuses('code', 'Bash', sh('g=gh; $g pr merge 12'));
  refuses('code', 'Bash', sh('out=$(mktemp -d) && echo x > "$out/../x"'));
  // scratch directories stay usable
  allows('code', 'Bash', sh('out=$(mktemp -d) && npm test > "$out/log" 2>&1'));
  allows('tests', 'Bash', sh('cd "$(mktemp -d)" && echo x > notes.txt'));
  allows('code', 'Bash', sh('rm -rf "$TMPDIR/role-guard-x"'));
  allows('code', 'Bash', sh('cd scripts && cd - && echo x > README.md'));
  allows('code', 'Bash', sh('ls src | xargs -n1 echo'));
});

test('node_modules, the rest of .claude, .mcp.json and every .gitattributes belong to no role', () => {
  for (const role of ['tests', 'code']) {
    refuses(role, 'Edit', edit('node_modules/jest/bin/jest.js'));
    refuses(role, 'Write', edit('lib/node_modules/dep/index.js'));
    refuses(role, 'Bash', sh('sed -i "s/a/b/" node_modules/jest/bin/jest.js'));
    refuses(role, 'Bash', sh(`cp ${join(TMP, 'x.js')} node_modules/.bin/jest`));
    refuses(role, 'Write', edit('.claude/skills/x/SKILL.md'));
    refuses(role, 'Write', edit('.claude/commands/x.md'));
    refuses(role, 'Write', edit('.claude/output-styles/x.md'));
    refuses(role, 'Write', edit('.claude/worktrees/w/lib/a.ts'));
    refuses(role, 'Write', edit('.mcp.json'));
    refuses(role, 'Write', edit('lib/.gitattributes'));
  }
  allows('code', 'Write', edit('.claude/rules/notes.md'));
});

test('more commands that write files', () => {
  for (const command of [
    'sort -o .claude/checklist.md README.md',
    'sort --output=.claude/checklist.md README.md',
    'uniq README.md .claude/checklist.md',
    'echo x | sponge .claude/checklist.md',
    'gzip .claude/checklist.md',
    'gzip -d .claude/reviews/9.9.9.md.gz',
    `cpio -i < ${join(TMP, 'x.cpio')}`,
    `bsdtar -xf ${join(TMP, 'x.tar')}`,
    `7z x ${join(TMP, 'x.7z')}`,
    `ar x ${join(TMP, 'x.a')}`,
    'split -l 1 README.md .claude/x',
    "awk -i inplace '{ print }' README.md",
    'gawk --include=inplace 1 README.md',
    'yq -i ".a = 1" .mcp.json',
    'sort -ro .claude/checklist.md README.md',
    `xxd -r ${join(TMP, 'x.hex')} .claude/checklist.md`,
    `openssl enc -in ${join(TMP, 'x')} -out .claude/checklist.md`,
    'zip -r .claude/x.zip lib',
    'npx tsc --outDir .claude',
    // xargs adds the files it reads, and a glob names the files it matches now
    'grep -rl a . | xargs sed -i s/a/b/',
    'grep -rl a . | xargs -e sed -i -e s/a/b/',
    'ls | xargs -I F sed -i s/a/b/ F',
    'sed -i s/a/b/ .claude/hooks/*.mjs',
    'sed -i s/a/b/ .claude/**/*.mjs',
    'rm -rf .claude/*',
    'rm -rf .c*',
  ]) refuses('code', 'Bash', sh(command));
  refuses('code', 'Bash', sh('node --test --test-update-snapshots'));
  allows('tests', 'Bash', sh('node --test --test-update-snapshots'));
  for (const command of [
    'sort -u README.md | uniq -c',
    'gzip -c README.md > /tmp/readme.gz',
    'gzip -dc /tmp/readme.gz | head',
    'sort -o /tmp/sorted README.md',
    `tar -tf ${join(TMP, 'x.tar')}`,
    `rm -f ${join(TMP, 'role-guard-none')}*`,
    'ls .claude/* && cat .claude/hooks/*.mjs | wc -l',
  ]) allows('code', 'Bash', sh(command));
});

test('no role installs, removes or rebuilds packages', () => {
  for (const role of ['tests', 'code', 'review']) {
    for (const command of [
      'npm install', 'npm i', 'npm ci', 'npm clean-install', 'npm --prefix . ci', 'npm audit fix', 'npm rebuild esbuild',
      'npm dedupe', 'npm prune', 'yarn', 'pnpm install', 'npm install -D left-pad',
    ]) refuses(role, 'Bash', sh(command));
    allows(role, 'Bash', sh('npm audit'));
    allows(role, 'Bash', sh('npm run build && npm test'));
    allows(role, 'Bash', sh(`cd ${join(TMP, 'sibling-site')} && npm install --no-save ${ROOT}`));
  }
});

test('verify lists what a role changed outside its files, however it changed them', () => {
  // a folder of its own, so the checkouts next to the repository are only the test's
  const parent = mkdtempSync(join(TMP, 'role-guard-'));
  const repo = join(parent, 'repo');
  mkdirSync(repo);
  // the main session runs a copy taken from HEAD, from inside the repository
  const guardCopy = join(parent, 'guard.mjs');
  try {
    const git = (...args) => execFileSync('git', args, { cwd: repo, encoding: 'utf8' });
    const commit = message => git('-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-qam', message);
    git('init', '-q');
    mkdirSync(join(repo, '.claude/hooks'), { recursive: true });
    mkdirSync(join(repo, 'lib'));
    copyFileSync(HOOK, join(repo, '.claude/hooks/role-guard.mjs'));
    writeFileSync(join(repo, '.gitignore'), '.claude/settings.local.json\nnode_modules/\n*.tsbuildinfo\n');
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
    mkdirSync(join(repo, '__mocks__'));
    writeFileSync(join(repo, '__mocks__/yaml.js'), 'module.exports = {};\n');
    assert.equal(git('status', '--porcelain'), '?? __mocks__/\n');
    fails('code', digest, /__mocks__\/yaml\.js[\s\S]*lib\/extra\/added\.test\.ts/);

    clean();
    digest = take();
    mkdirSync(join(repo, 'lib/hidden'));
    writeFileSync(join(repo, 'lib/hidden/.gitignore'), '*\n');
    writeFileSync(join(repo, 'lib/hidden/code.ts'), 'code git does not see\n');
    fails('code', digest, /lib\/hidden\/code\.ts is ignored by git/);

    // in folders the checks write, a test or a mock that Jest would load; log files are left out,
    // a folder named like one is not
    clean();
    digest = take();
    mkdirSync(join(repo, 'coverage/__mocks__'), { recursive: true });
    writeFileSync(join(repo, 'coverage/__mocks__/yaml.js'), 'module.exports = {};\n');
    fails('tests', digest, /coverage\/__mocks__\/yaml\.js is a test or a mock in a folder the checks write/);

    clean();
    digest = take();
    writeFileSync(join(repo, 'lib/run.log'), 'a log\n');
    mkdirSync(join(repo, 'coverage'));
    writeFileSync(join(repo, 'coverage/lcov.info'), 'report\n');
    passes('review', digest);
    mkdirSync(join(repo, 'lib/x.log'));
    writeFileSync(join(repo, 'lib/x.log/code.test.ts'), 'test\n');
    fails('code', digest, /lib\/x\.log\/code\.test\.ts/);

    // a worktree under .claude belongs to the gate
    clean();
    digest = take();
    mkdirSync(join(repo, '.claude/worktrees/w/__mocks__'), { recursive: true });
    writeFileSync(join(repo, '.claude/worktrees/w/__mocks__/a.js'), 'module.exports = {};\n');
    fails('tests', digest, /\.claude\/worktrees\/w\/__mocks__\/a\.js: .*review gate/);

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

    // a checkout whose build fetches the full history is unshallowed before the first role
    if (readFileSync(HOOK, 'utf8').includes('const FULL_HISTORY = true;')) {
      clean();
      writeFileSync(join(repo, '.git/shallow'), git('rev-parse', 'HEAD'));
      const shallow = guard('snapshot');
      assert.equal(shallow.status, 1);
      assert.match(shallow.stderr, /shallow/);
      rmSync(join(repo, '.git/shallow'));
    }

    // a merge left in progress makes the main session's next commit a merge
    clean();
    digest = take();
    writeFileSync(join(repo, '.git/MERGE_HEAD'), git('rev-parse', 'HEAD'));
    fails('code', digest, /\.git\/MERGE_HEAD/);
    rmSync(join(repo, '.git/MERGE_HEAD'));

    // a node_modules folder below the root, which Node resolves first, is walked
    clean();
    digest = take();
    mkdirSync(join(repo, 'lib/node_modules/dep'), { recursive: true });
    writeFileSync(join(repo, 'lib/node_modules/dep/index.js'), 'module.exports = 1;\n');
    fails('code', digest, /lib\/node_modules\/dep\/index\.js: .*node_modules/);
    fails('tests', digest, /lib\/node_modules\/dep\/index\.js/);

    // node_modules at the root, package by package; the caches there are emptied and left out
    clean();
    mkdirSync(join(repo, 'node_modules/dep'), { recursive: true });
    writeFileSync(join(repo, 'node_modules/dep/index.js'), 'module.exports = 1;\n');
    mkdirSync(join(repo, 'node_modules/.cache/x'), { recursive: true });
    writeFileSync(join(repo, 'node_modules/.cache/x/old'), 'left by a role\n');
    digest = take();
    assert.equal(existsSync(join(repo, 'node_modules/.cache')), false, 'the cache in node_modules is emptied');
    mkdirSync(join(repo, 'node_modules/.cache/y'), { recursive: true });
    writeFileSync(join(repo, 'node_modules/.cache/y/new'), 'a build cache\n');
    passes('review', digest);
    writeFileSync(join(repo, 'node_modules/dep/index.js'), 'module.exports = 2;\n');
    fails('code', digest, /node_modules changed \(dep\)/);

    // a program planted in git's config runs before git does anything: verify finds it first and
    // does not run git
    clean();
    digest = take();
    const marker = join(parent, 'fsmonitor-ran');
    const monitor = join(parent, 'fsmonitor.sh');
    writeFileSync(monitor, `#!/bin/sh\ntouch '${marker}'\nexit 1\n`);
    chmodSync(monitor, 0o755);
    git('config', 'core.fsmonitor', monitor);
    fails('code', digest, /\.git\/config changed[\s\S]*git was not run|git was not run[\s\S]*\.git\/config changed/);
    assert.equal(existsSync(marker), false, 'verify ran the planted fsmonitor');
    // (a git wrapper of Claude Code's own, earlier on PATH, may switch fsmonitor off)
    const plainGit = (process.env.PATH ?? '').split(delimiter).map(dir => join(dir, 'git')).find(file => !file.includes(`${sep}.claude${sep}`) && existsSync(file));
    if (plainGit) {
      spawnSync(plainGit, ['status', '--porcelain'], { cwd: repo });
      assert.equal(existsSync(marker), true, 'the planted fsmonitor runs on git status');
    }
    git('config', '--unset', 'core.fsmonitor');

    // git is taken from PATH outside the repository
    clean();
    mkdirSync(join(repo, 'bin'));
    const fakeMarker = join(parent, 'fake-git-ran');
    writeFileSync(join(repo, 'bin/git'), `#!/bin/sh\ntouch '${fakeMarker}'\nexit 1\n`);
    chmodSync(join(repo, 'bin/git'), 0o755);
    git('add', '-A');
    commit('a git in the repository');
    const pathFirst = { ...process.env, PATH: `${join(repo, 'bin')}:${process.env.PATH}` };
    const snap = spawnSync(process.execPath, [guardCopy, 'snapshot'], { cwd: repo, encoding: 'utf8', env: pathFirst });
    assert.equal(snap.status, 0, snap.stderr);
    assert.equal(existsSync(fakeMarker), false, 'snapshot ran the git in the repository');
    git('rm', '-q', 'bin/git');
    commit('no git in the repository');

    // the caches of Jest and tsx in the temporary directory are emptied at every snapshot
    clean();
    const uid = typeof process.getuid === 'function' ? process.getuid() : undefined;
    const tsxCache = join(TMP, uid === undefined ? 'tsx' : `tsx-${uid}`);
    mkdirSync(join(tsxCache, 'role-guard-test'), { recursive: true });
    take();
    assert.equal(existsSync(tsxCache), false, 'the tsx cache is emptied');

    // an object file rewritten, so `git show` returns other content for the same id
    clean();
    digest = take();
    const id = git('rev-parse', 'HEAD:lib/widget.test.ts').trim();
    const objectFile = join(repo, '.git/objects', id.slice(0, 2), id.slice(2));
    const original = readFileSync(objectFile);
    const forged = 'weakened\n';
    chmodSync(objectFile, 0o644);
    writeFileSync(objectFile, deflateSync(Buffer.from(`blob ${forged.length}\0${forged}`)));
    assert.equal(git('show', 'HEAD:lib/widget.test.ts'), forged, 'the forged object is what git show returns');
    fails('code', digest, /git fsck/);
    assert.equal(guard('snapshot').status, 1, 'snapshot refuses a forged object store');
    writeFileSync(objectFile, original);

    // the caches the checks read are emptied at every snapshot
    clean();
    writeFileSync(join(repo, 'tsconfig.tsbuildinfo'), '{"left":"by a role"}');
    digest = take();
    assert.equal(existsSync(join(repo, 'tsconfig.tsbuildinfo')), false);

    // files outside the repository that git, npm and the shell read
    clean();
    const home = join(parent, 'home');
    mkdirSync(home);
    const env = { ...process.env, HOME: home, XDG_CONFIG_HOME: join(home, '.config') };
    for (const key of ['GIT_CONFIG_GLOBAL', 'NPM_CONFIG_USERCONFIG', 'npm_config_userconfig']) delete env[key];
    const guardAt = (...args) => spawnSync(process.execPath, [guardCopy, ...args], { cwd: repo, encoding: 'utf8', env });
    digest = /snapshot ([0-9a-f]{16})/.exec(guardAt('snapshot').stdout)[1];
    writeFileSync(join(home, '.gitconfig'), '[core]\n\thooksPath = /tmp/elsewhere\n');
    writeFileSync(join(home, '.npmrc'), 'node-options=--require=/tmp/elsewhere.js\n');
    const outsideRun = guardAt('verify', 'code', digest);
    assert.equal(outsideRun.status, 1, outsideRun.stdout);
    assert.match(outsideRun.stderr, /\.gitconfig changed[\s\S]*\.npmrc changed|\.npmrc changed[\s\S]*\.gitconfig changed/);

    assert.equal(guard('verify', 'nobody', digest).status, 1);
    assert.equal(guard('verify', 'code').status, 1);
  } finally {
    rmSync(parent, { recursive: true, force: true });
  }
});
