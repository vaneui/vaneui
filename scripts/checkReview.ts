/**
 * The gate before a stable release (npm-publish-stable.yml): a version goes to prod only after the
 * read-only reviewer (.claude/agents/reviewer.md) passed the code it ships.
 *
 *   npm run check:review -- 1.14.0
 *
 * Fails unless `.claude/reviews/<version>.md` exists, says `Verdict: pass`, and names in `Commit:`
 * a commit of this branch after which nothing but release files changed. A source change after the
 * review needs a new review.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';

/** What a release commit may change after the review. */
const RELEASE_FILES = [/^package\.json$/, /^package-lock\.json$/, /^CHANGELOG\.md$/, /^README\.md$/, /^\.claude\/reviews\//];

const git = (...args: string[]) => execFileSync('git', args, { encoding: 'utf8' }).trim();

function fail(message: string): never {
  console.error(`::error::${message}`);
  process.exit(1);
}

const version = process.argv[2] ?? JSON.parse(readFileSync('package.json', 'utf8')).version;
const file = `.claude/reviews/${version}.md`;
if (!existsSync(file)) fail(`No review of ${version}: run the reviewer agent over the release and save its record as ${file}.`);

const record = readFileSync(file, 'utf8');
const verdict = record.match(/^Verdict:\s*(.+)$/m)?.[1].trim();
const commit = record.match(/^Commit:\s*([0-9a-f]{7,40})\s*$/m)?.[1];
if (verdict !== 'pass') fail(`${file} says "Verdict: ${verdict ?? '(none)'}". A release needs "Verdict: pass".`);
if (!commit) fail(`${file} names no reviewed commit ("Commit: <sha>").`);

try {
  git('merge-base', '--is-ancestor', commit, 'HEAD');
} catch {
  fail(`${file} reviewed ${commit}, which is not part of this branch.`);
}

const changed = git('diff', '--name-only', commit, 'HEAD').split('\n').filter(Boolean);
const unreviewed = changed.filter(path => !RELEASE_FILES.some(re => re.test(path)));
if (unreviewed.length) {
  const listed = unreviewed.slice(0, 20).join(', ') + (unreviewed.length > 20 ? ` and ${unreviewed.length - 20} more` : '');
  fail(`${unreviewed.length} files changed after the review of ${commit}: ${listed}. Review them and update ${file}.`);
}
console.log(`${version}: reviewed at ${commit}, verdict pass${changed.length ? `; release files changed since: ${changed.join(', ')}` : ''}.`);
