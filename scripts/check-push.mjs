// Runs what a push usually breaks in CI, and lets the pre-push hook refuse a commit it never ran on (--hook).

import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

/** The code and config the tests run on. The docs a few unit tests read stay out, so a docs push is quick. */
const TESTED = ['src', 'e2e', 'scripts', 'jest.config.js', 'playwright.config.ts', 'postcss.config.js', 'tsconfig.json'];
/** Compared without their `version`, which is all a release changes in them. */
const PACKAGE_FILES = ['package.json', 'package-lock.json'];
const ENGINES = ['firefox', 'webkit'];
const REACT_18 = 'node_modules/.cache/react-18';
const REMEMBERED = 50;

/** @param {string[]} args */
function git(...args) {
  const { status, stdout, stderr } = spawnSync('git', args, { encoding: 'utf8', maxBuffer: 1 << 28 });
  if (status !== 0) throw new Error(`git ${args.join(' ')}: ${stderr.trim()}`);
  return stdout.trim();
}

/** @param {string} text */
function withoutVersion(text) {
  const json = JSON.parse(text);
  delete json.version;
  delete json.packages?.['']?.version;
  return JSON.stringify(json);
}

/**
 * The same for two commits exactly when the tests read the same files in both.
 * @param {string} commit
 */
export function fingerprint(commit) {
  const files = git('ls-tree', '-r', commit, '--', ...TESTED);
  const packages = PACKAGE_FILES.map((file) => withoutVersion(git('show', `${commit}:${file}`)));
  return createHash('sha256').update([files, ...packages].join('\n')).digest('hex');
}

const recordFile = () => join(resolve(git('rev-parse', '--git-common-dir')), 'checked-pushes');

/** @returns {string[]} */
const checkedFingerprints = () =>
  existsSync(recordFile()) ? readFileSync(recordFile(), 'utf8').split('\n').filter(Boolean) : [];

/** @param {string} passed */
export function remember(passed) {
  const others = checkedFingerprints().filter((known) => known !== passed);
  writeFileSync(recordFile(), [...others, passed].slice(-REMEMBERED).join('\n'));
}

/** @param {string} commit */
const isKnown = (commit) => spawnSync('git', ['cat-file', '-e', `${commit}^{commit}`]).status === 0;

/**
 * The files of the commit on main that this one started from: their tests ran when main was pushed.
 * @param {string} commit
 */
function onMainAlready(commit) {
  const { status, stdout } = spawnSync('git', ['merge-base', 'origin/main', commit], { encoding: 'utf8' });
  return status === 0 && fingerprint(stdout.trim()) === fingerprint(commit);
}

/**
 * The commits of a push that need a run first, from the lines git gives a pre-push hook.
 * @param {string} lines
 */
export function uncheckedCommits(lines) {
  const checked = new Set(checkedFingerprints());
  return lines.split('\n').filter(Boolean).flatMap((line) => {
    const [, local, , remote] = line.split(' ');
    const isDeletion = /^0+$/.test(local);
    if (isDeletion) return [];
    const now = fingerprint(local);
    const changesNothing = isKnown(remote) && fingerprint(remote) === now;
    return checked.has(now) || changesNothing || onMainAlready(local) ? [] : [local];
  });
}

function hook() {
  const unchecked = uncheckedCommits(readFileSync(0, 'utf8'));
  if (unchecked.length === 0) return;
  console.error(`
Push refused: the Firefox, Safari and React 18 tests have not passed on ${unchecked.map((c) => c.slice(0, 9)).join(', ')}.

  npm run check:push       runs them (about 20 minutes) and then lets this commit through
  git push --no-verify     for unfinished work, on a branch with a draft pull request or none
`);
  process.exit(1);
}

/**
 * @param {string} title
 * @param {string[]} args
 * @param {NodeJS.ProcessEnv} env
 */
function step(title, args, env = {}) {
  console.log(`\n${title}`);
  const { status } = spawnSync(process.execPath, args, { stdio: 'inherit', env: { ...process.env, ...env } });
  if (status !== 0) {
    console.error(`\n${title}: failed. Fix it before you push.`);
    process.exit(1);
  }
}

const uncommitted = () => git('status', '--porcelain', '--', ...TESTED, ...PACKAGE_FILES);

async function check() {
  const npm = process.env.npm_execpath;
  if (!npm) {
    console.error('Start it as npm run check:push.');
    process.exit(1);
  }
  const changed = uncommitted();
  if (changed) {
    console.error(`Commit these first, since the tests would run on them and the push would not hold them:\n${changed}`);
    process.exit(1);
  }
  const tested = fingerprint('HEAD');
  const { resolve: find } = createRequire(import.meta.url);
  const playwright = await import('@playwright/test');
  const missing = ENGINES.filter((engine) => !existsSync(playwright[engine].executablePath()));
  if (missing.length > 0) {
    console.error(`Install the browsers first: npx playwright install --with-deps ${missing.join(' ')}`);
    process.exit(1);
  }

  step('React 18', [npm, 'install', '--prefix', REACT_18, '--no-audit', '--no-fund', 'react@18', 'react-dom@18']);
  step('Unit tests on React 18', [find('jest/bin/jest')], { REACT_FOLDER: resolve(REACT_18) });
  const projects = ENGINES.map((engine) => `--project=${engine}`);
  const asInCI = { CI: '1' };
  step('Browser tests in Firefox and Safari', [find('@playwright/test/cli'), 'test', '--reporter=list', ...projects], asInCI);

  if (uncommitted() || fingerprint('HEAD') !== tested) {
    console.error('\nThe files changed while the tests ran, so nobody knows which they passed on. Run it again.');
    process.exit(1);
  }
  remember(tested);
  console.log('\nYou can push. A test listed as flaky above passed on a retry only: find out why.');
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv.includes('--hook')) hook();
  else await check();
}
