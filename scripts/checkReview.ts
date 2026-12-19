/**
 * The gate before a stable release (npm-publish-stable.yml): a version goes to prod only after the
 * read-only reviewer (.claude/agents/reviewer.md) passed everything it ships.
 *
 *   npm run check:review -- 1.14.0
 *
 * Fails unless `.claude/reviews/<version>.md` exists and
 * - says `Verdict: pass`;
 * - names in `Range:` a range from the previous release to the reviewed commit (`v1.13.2..HEAD`), so the review
 *   covered the whole release and not one branch of it. The previous release is the highest stable
 *   version below this one on npm, and its tag, which must point at the commit npm says that
 *   version was published from (its `gitHead`), so a stray or moved tag cannot move the start;
 * - names in `Commit:` a commit of this branch after which nothing but release files changed: the
 *   CHANGELOG, the README, the review records, and the `version` field of package.json and
 *   package-lock.json (any other change there, such as a dependency, a script or `exports`, changes
 *   what ships and needs a new review).
 *
 * The roles' hook (.claude/hooks/role-guard.mjs) keeps the test writer and the implementer out of
 * `.claude/reviews/`; the main session saves the reviewer's verdict there word for word.
 *
 * npm-publish-stable.yml runs this file in a job of its own, before anything of the release commit
 * runs (no install, test or build), with Node alone. That job first checks that the record names one
 * commit of this branch and that this file is the same there and here, so a release commit cannot
 * weaken the check it is checked by. A release commit that rewrites the workflow itself still runs
 * its own workflow: only a branch ruleset on `prod` on GitHub stops that.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';

/** What a release commit may change after the review, besides the version fields. */
const RELEASE_FILES = [/^CHANGELOG\.md$/, /^README\.md$/, /^\.claude\/reviews\//];
/** Files whose `version` fields a release commit may change, and nothing else in them. */
const VERSION_FILES = ['package.json', 'package-lock.json'];
/** npm is asked from the temporary directory, with the public registry named for the package's
 *  scope too: a project .npmrc there (a scoped `@vaneui:registry` beats `--registry`) cannot answer. */
const PUBLIC_REGISTRY = ['--registry=https://registry.npmjs.org/', '--@vaneui:registry=https://registry.npmjs.org/'];

const git = (...args: string[]) => execFileSync('git', args, { encoding: 'utf8' }).trim();

function fail(message: string): never {
  console.error(`::error::${message}`);
  process.exit(1);
}

type Semver = [number, number, number];
const parse = (v: string): Semver | null => {
  const m = /^v?(\d+)\.(\d+)\.(\d+)$/.exec(v);
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
};
const compare = (a: Semver, b: Semver) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];

/** The commit a ref names, or null when it names none. */
const commitOf = (ref: string) => {
  try {
    return git('rev-parse', '--verify', '--quiet', `${ref}^{commit}`);
  } catch {
    return null;
  }
};

/** package.json or package-lock.json without the fields a release bumps. */
function withoutVersion(text: string): string {
  const json = JSON.parse(text);
  delete json.version;
  if (json.packages?.['']) delete json.packages[''].version;
  return JSON.stringify(json);
}

const version: string = process.argv[2] ?? JSON.parse(readFileSync('package.json', 'utf8')).version;
const current = parse(version);
if (!current) fail(`"${version}" is not a release version (x.y.z).`);
const file = `.claude/reviews/${version}.md`;
if (!existsSync(file)) fail(`No review of ${version}: run the reviewer agent over the release and save its record as ${file}.`);

const lines = readFileSync(file, 'utf8').split(/\r?\n/);
/**
 * The value of the one line that starts with `key:`, in the exact form `key: value`. The workflow
 * reads `Commit:` the same way, so the two never pick different lines.
 */
function field(key: string, form: RegExp): string | null {
  const found = lines.filter(line => line.startsWith(`${key}:`));
  if (found.length > 1) fail(`${file} has ${found.length} "${key}:" lines; it needs exactly one.`);
  return found.length ? (form.exec(found[0])?.[1] ?? null) : null;
}
const verdict = field('Verdict', /^Verdict: (\S.*)$/)?.trim();
const commit = field('Commit', /^Commit: ([0-9a-f]{40})$/);
const range = /^(\S+?)\.\.\.?(\S+)$/.exec(field('Range', /^Range: (\S+)/) ?? '');
if (verdict !== 'pass') fail(`${file} says "Verdict: ${verdict ?? '(none)'}". A release needs "Verdict: pass".`);
if (!commit) fail(`${file} names no reviewed commit ("Commit: <the full 40-character id>").`);
if (!range) fail(`${file} names no reviewed range ("Range: v<previous version>..HEAD").`);
if (commitOf(commit) !== commit) fail(`${file} names ${commit}, which is not a commit.`);

// the review starts where the last release ended: the highest stable version below this one on npm
const name: string = JSON.parse(git('show', 'HEAD:package.json')).name;
let published: string[];
try {
  published = JSON.parse(execFileSync('npm', ['view', ...PUBLIC_REGISTRY, name, 'versions', '--json'], { encoding: 'utf8', cwd: tmpdir() }));
} catch (error) {
  fail(`Could not read the published versions of ${name} from npm: ${(error as Error).message.split('\n')[0]}`);
}
const below = (Array.isArray(published) ? published : [published])
  .map(v => ({ v, semver: parse(v) }))
  .filter((t): t is { v: string; semver: Semver } => t.semver !== null && compare(t.semver, current) < 0)
  .sort((a, b) => compare(b.semver, a.semver))[0];
if (!below) fail(`No stable release of ${name} below ${version} on npm: the first release is published by hand.`);
const previous = { tag: `v${below.v}` };
if (!commitOf(previous.tag)) fail(`The tag ${previous.tag} of the previous release is missing: fetch the tags (fetch-depth: 0) before the check.`);
// a tag can be moved; npm keeps the commit each version was published from (`gitHead`), so the
// previous release starts where npm says it was built, not where its tag points now
let gitHead = '';
try {
  gitHead = execFileSync('npm', ['view', ...PUBLIC_REGISTRY, `${name}@${below.v}`, 'gitHead'], { encoding: 'utf8', cwd: tmpdir() }).trim();
} catch (error) {
  fail(`Could not read the commit ${name}@${below.v} was published from: ${(error as Error).message.split('\n')[0]}`);
}
if (!/^[0-9a-f]{40}$/.test(gitHead)) {
  fail(`npm names no commit that ${name}@${below.v} was published from, so the tag ${previous.tag} where the review starts cannot be checked against it. Check the tag by hand and publish this release by hand.`);
}
if (commitOf(previous.tag) !== gitHead) {
  fail(`The tag ${previous.tag} points at ${commitOf(previous.tag)}, but npm says ${name}@${below.v} was published from ${gitHead}: put the tag back on that commit.`);
}
try {
  git('merge-base', '--is-ancestor', previous.tag, 'HEAD');
} catch {
  fail(`${previous.tag} is not part of this branch, so ${version} does not follow the previous release.`);
}
if (commitOf(range[1]) !== commitOf(previous.tag)) {
  fail(`${file} reviewed ${range[1]}..${range[2]}, but ${version} ships everything since ${previous.tag}. Review ${previous.tag}..HEAD.`);
}
// the range ends at the reviewed commit: `HEAD` as the reviewer saw it, or the commit itself
if (range[2] !== 'HEAD' && commitOf(range[2]) !== commit) {
  fail(`${file} reviewed ${range[1]}..${range[2]}, which does not end at the reviewed commit ${commit}. Review ${previous.tag}..HEAD.`);
}

try {
  git('merge-base', '--is-ancestor', commit, 'HEAD');
} catch {
  fail(`${file} reviewed ${commit}, which is not part of this branch.`);
}

// --no-renames: a file moved into .claude/reviews/ is a deletion where it was, not a release file
const changed = git('diff', '--name-only', '--no-renames', commit, 'HEAD').split('\n').filter(Boolean);
const unreviewed = changed.filter(path => {
  if (RELEASE_FILES.some(re => re.test(path))) return false;
  if (!VERSION_FILES.includes(path)) return true;
  let before: string;
  try {
    before = git('show', `${commit}:${path}`);
  } catch {
    return true;
  }
  let after: string;
  try {
    after = git('show', `HEAD:${path}`);
  } catch {
    return true;
  }
  return withoutVersion(before) !== withoutVersion(after);
});
if (unreviewed.length) {
  const listed = unreviewed.slice(0, 20).join(', ') + (unreviewed.length > 20 ? ` and ${unreviewed.length - 20} more` : '');
  fail(`${unreviewed.length} file${unreviewed.length === 1 ? '' : 's'} changed after the review of ${commit}: ${listed}. Review them and update ${file}.`);
}
console.log(`${version}: reviewed ${previous.tag}..${commit}, verdict pass${changed.length ? `; release files changed since: ${changed.join(', ')}` : ''}.`);
