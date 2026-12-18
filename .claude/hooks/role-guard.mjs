#!/usr/bin/env node
// Keeps each of the three agent roles (.claude/agents) to its own files. Claude Code runs it before
// a tool call of the agent that names it in its `hooks` (PreToolUse), with the call as JSON on
// stdin; exit code 2 refuses the call and stderr tells the agent why.
//
//   node .claude/hooks/role-guard.mjs tests   test-writer: edits test files only
//   node .claude/hooks/role-guard.mjs code    implementer: edits anything but test files
//   node .claude/hooks/role-guard.mjs review  reviewer: runs read-only shell commands only
//
// A guard, not a sandbox: the reviewer reads the diff of both other roles.
import { relative, isAbsolute } from 'node:path';

/** Test files of this repository, relative to its root. */
const TEST_PATHS = [
  /^src\/.*\/tests\//,
  /\.test\.[cm]?[jt]sx?$/,
  /^e2e\//,
];

/** Shell commands that change the repository, its history or the outside world. */
const WRITES = [
  /\bgit\s+(commit|push|reset|checkout|switch|merge|rebase|stash|tag|add|rm|mv|restore|cherry-pick|revert|apply|am|clean)\b/,
  /\bnpm\s+(publish|version|install|i|ci|uninstall|update|pkg)\b/,
  /(^|[\s;&|(])(rm|mv|cp|touch|tee|truncate|chmod|ln|mkdir)\s/,
  /\bsed\s+(-[a-zA-Z]*i|--in-place)/,
  /\bgh\s+.*(-X\s*(POST|PATCH|PUT|DELETE)|\s-[fF]\s|--field|--raw-field|--input)/,
  // a redirect into anything but /dev/null or /tmp
  /(^|[^0-9&>])>{1,2}\s*(?!\/dev\/null|\/tmp\/|&)\S/,
];

const role = process.argv[2];
let input = '';
for await (const chunk of process.stdin) input += chunk;
const call = JSON.parse(input || '{}');
const tool = call.tool_name ?? '';
const args = call.tool_input ?? {};
const root = process.env.CLAUDE_PROJECT_DIR || call.cwd || process.cwd();

function refuse(message) {
  process.stderr.write(`${message}\n`);
  process.exit(2);
}

if (role === 'review') {
  if (/^(Edit|Write|MultiEdit|NotebookEdit)$/.test(tool)) refuse('The reviewer is read-only: report the change as a finding instead.');
  if (tool === 'Bash') {
    const command = String(args.command ?? '');
    const hit = WRITES.find(re => re.test(command));
    if (hit) refuse(`The reviewer is read-only, and this command can change files or history (${hit}). Read, run the checks, and report.`);
  }
  process.exit(0);
}

const file = args.file_path ?? args.notebook_path;
if (!file) process.exit(0);
const path = relative(root, isAbsolute(file) ? file : `${root}/${file}`).split('\\').join('/');
// files outside the repository (scratch space) are not this guard's business
if (path.startsWith('..')) process.exit(0);
const isTest = TEST_PATHS.some(re => re.test(path));

if (role === 'tests' && !isTest) {
  refuse(`The test writer edits test files only (${TEST_PATHS.join(', ')}), not ${path}. Describe the change the code needs in your report instead.`);
}
if (role === 'code' && isTest) {
  refuse(`The implementer does not edit tests: ${path} is a test file. If a test is wrong, stop and say which one and why; the test writer changes it.`);
}
process.exit(0);
