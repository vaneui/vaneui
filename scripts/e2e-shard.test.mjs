import assert from 'node:assert/strict';
import { test } from 'node:test';
import { listed, shareOf, testsOf } from './e2e-shard.mjs';

/** @param {string} name @param {number} timeout */
const named = (name, timeout = 30_000) => ({ project: 'prebuilt', file: 'a.spec.ts', titles: [name], timeout });
/** @param {string} projectName */
const run = (projectName) => ({ projectName, timeout: 30_000 });

test('reads every run of every test from a Playwright report, with the titles around it', () => {
  const report = [{
    title: 'a.spec.ts',
    file: 'a.spec.ts',
    specs: [{ title: 'on its own', tests: [run('prebuilt'), run('webkit')] }],
    suites: [{
      title: 'outer',
      file: 'a.spec.ts',
      suites: [{ title: 'inner', file: 'a.spec.ts', specs: [{ title: 'nested', tests: [run('prebuilt')] }] }],
    }],
  }];
  assert.deepEqual(testsOf(report).map(listed), [
    '[prebuilt] › a.spec.ts › on its own',
    '[webkit] › a.spec.ts › on its own',
    '[prebuilt] › a.spec.ts › outer › inner › nested',
  ]);
});

const tests = Array.from({ length: 31 }, (_, i) => named(`test ${i}`, i >= 10 && i < 18 ? 300_000 : 30_000));
const shares = [1, 2, 3, 4].map((share) => shareOf(tests, share, 4));

test('the shares together hold every test once', () => {
  assert.deepEqual(shares.flat().map(listed).sort(), tests.map(listed).sort());
});

test('the shares differ by one test at most', () => {
  assert.deepEqual(shares.map((share) => share.length), [8, 8, 8, 7]);
});

test('long tests written next to each other land in different shares', () => {
  const long = shares.map((share) => share.filter(({ timeout }) => timeout === 300_000).length);
  assert.deepEqual(long, [2, 2, 2, 2]);
});
