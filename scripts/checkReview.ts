/**
 * The gate before a stable release (npm-publish-stable.yml): a version goes to prod only after the
 * read-only reviewer (.claude/agents/reviewer.md) passed everything it ships.
 *
 *   npm run check:review -- 1.14.0
 *
 * Fails unless `.claude/reviews/<version>.md` exists and
 * - says `Verdict: pass`;
 * - names in `Range:` a range that starts at the previous release tag (`v1.13.2..HEAD`), so the
 *   review covered the whole release and not one branch of it;
 * - names in `Commit:` a commit of this branch after which nothing but release files changed: the
 *   CHANGELOG, the README, the review records, and the `version` field of package.json and
 *   package-lock.json (any other change there, such as a dependency, a script or `exports`, changes
 *   what ships and needs a new review).
 *
 * The roles' hook (.claude/hooks/role-guard.mjs) keeps the test writer and the implementer out of
 * `.claude/reviews/`; the main session saves the reviewer's verdict there word for word.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';

/** What a release commit may change after the review, besides the version fields. */
const RELEASE_FILES = [/^CHANGELOG\.md$/, /^README\.md$/, /^\.claude\/reviews\//];
/** Files whose `version` fields a release commit may change, and nothing else in them. */
const VERSION_FILES = ['package.json', 'package-lock.json'];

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

const record = readFileSync(file, 'utf8');
const verdict = record.match(/^Verdict:\s*(.+)$/m)?.[1].trim();
const commit = record.match(/^Commit:\s*([0-9a-f]{7,40})\s*$/m)?.[1];
const range = record.match(/^Range:\s*(\S+?)\.\.\.?(\S+)/m);
if (verdict !== 'pass') fail(`${file} says "Verdict: ${verdict ?? '(none)'}". A release needs "Verdict: pass".`);
if (!commit) fail(`${file} names no reviewed commit ("Commit: <sha>").`);
if (!range) fail(`${file} names no reviewed range ("Range: v<previous version>..HEAD").`);

// the review starts where the last release ended
const previous = git('tag', '--list', 'v*', '--merged', 'HEAD').split('\n')
  .map(tag => ({ tag, semver: parse(tag) }))
  .filter((t): t is { tag: string; semver: Semver } => t.semver !== null && compare(t.semver, current) < 0)
  .sort((a, b) => compare(b.semver, a.semver))[0];
if (!previous) fail(`No release tag before ${version} on this branch: fetch the tags (fetch-depth: 0) before the check.`);
const commitOf = (ref: string) => {
  try {
    return git('rev-parse', '--verify', '--quiet', `${ref}^{commit}`);
  } catch {
    return null;
  }
};
if (commitOf(range[1]) !== commitOf(previous.tag)) {
  fail(`${file} reviewed ${range[1]}..${range[2]}, but ${version} ships everything since ${previous.tag}. Review ${previous.tag}..HEAD.`);
}

try {
  git('merge-base', '--is-ancestor', commit, 'HEAD');
} catch {
  fail(`${file} reviewed ${commit}, which is not part of this branch.`);
}

const changed = git('diff', '--name-only', commit, 'HEAD').split('\n').filter(Boolean);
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
