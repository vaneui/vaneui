// Runs one of n even shares of the browser tests: node scripts/e2e-shard.mjs <share>/<n>

import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const PLAYWRIGHT = fileURLToPath(new URL('../node_modules/@playwright/test/cli.js', import.meta.url));

/** @typedef {{ project: string, file: string, titles: string[], timeout: number }} Test */
/** @typedef {{ projectName: string, timeout: number }} Run */
/** @typedef {{ title: string, file: string, specs?: { title: string, tests: Run[] }[], suites?: Suite[] }} Suite */

/**
 * The tests of a Playwright JSON report, in the order they run.
 * @param {Suite[]} suites
 * @param {string[]} parents
 * @returns {Test[]}
 */
export function testsOf(suites, parents = []) {
  return suites.flatMap((suite) => {
    const isFile = suite.title === suite.file;
    const titles = isFile ? parents : [...parents, suite.title];
    const own = (suite.specs ?? []).flatMap((spec) => spec.tests.map((run) => ({
      project: run.projectName, file: suite.file, titles: [...titles, spec.title], timeout: run.timeout,
    })));
    return [...own, ...testsOf(suite.suites ?? [], titles)];
  });
}

/**
 * Deals the tests out one by one, those allowed the longest first: long tests are written next to each other.
 * @param {Test[]} tests
 * @param {number} share
 * @param {number} count
 */
export function shareOf(tests, share, count) {
  return [...tests].sort((a, b) => b.timeout - a.timeout).filter((_, index) => index % count === share - 1);
}

/** @param {Test} test */
export const listed = ({ project, file, titles }) => `[${project}] › ${file} › ${titles.join(' › ')}`;

/**
 * @param {string[]} args
 * @param {import('node:child_process').SpawnSyncOptions} options
 */
const playwright = (args, options) =>
  spawnSync(process.execPath, [PLAYWRIGHT, 'test', ...args], { maxBuffer: 1 << 30, ...options });

/** @param {string} message */
function fail(message) {
  console.error(`::error::${message}`);
  process.exit(1);
}

function main() {
  const [, share, count] = (/^(\d+)\/(\d+)$/.exec(process.argv[2] ?? '') ?? []).map(Number);
  if (!(share >= 1 && share <= count)) fail('usage: node scripts/e2e-shard.mjs <share>/<n>, for example 3/12');

  const list = playwright(['--list', '--reporter=json'], { stdio: ['ignore', 'pipe', 'inherit'] });
  if (list.status !== 0) fail('Playwright could not list the tests.');
  const all = testsOf(JSON.parse(String(list.stdout)).suites);
  const mine = shareOf(all, share, count);
  console.log(`Share ${share} of ${count}: ${mine.length} of ${all.length} tests`);

  const scratch = mkdtempSync(join(tmpdir(), 'e2e-shard-'));
  const testList = join(scratch, 'tests.txt');
  const report = join(scratch, 'report.json');
  writeFileSync(testList, mine.map(listed).join('\n'));
  const reporter = process.env.CI ? 'github' : 'list';
  const run = playwright([`--test-list=${testList}`, `--reporter=${reporter},json`], {
    stdio: 'inherit',
    env: { ...process.env, PLAYWRIGHT_JSON_OUTPUT_FILE: report },
  });
  if (run.status !== 0) process.exit(run.status ?? 1);

  const ran = new Set(testsOf(JSON.parse(readFileSync(report, 'utf8')).suites).map(listed));
  rmSync(scratch, { recursive: true });
  const left = mine.map(listed).filter((test) => !ran.has(test));
  if (left.length > 0) fail(`Playwright left out ${left.length} tests of this share, the first of them ${left[0]}`);
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) main();
