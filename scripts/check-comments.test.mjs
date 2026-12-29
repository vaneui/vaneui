import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { longComments } from './check-comments.mjs';

const full = 'x'.repeat(120);

/** @type {Array<[name: string, file: string, text: string]>} */
const allowed = [
  ['a line of 120 characters', 'a.ts', `// ${full}\nconst a = 1;`],
  ['a JSDoc of one line', 'a.ts', `/** ${full} */\nconst a = 1;`],
  ['a JSDoc whose one line has its own markers', 'a.ts', '/**\n * One line.\n */\nconst a = 1;'],
  ['one line for the text and one for each tag', 'a.js', `/**\n * One line.\n * @param {string} a\n * @returns {string} ${full.slice(9)}\n */\nfunction f(a) { return a; }`],
  ['a long type in a JSDoc tag', 'a.js', `/**\n * @typedef {{\n *   a: string,\n *   b: { c: '${full}' },\n * }} Name\n */\nconst a = 1;`],
  ['JSDoc types under each other and under a comment', 'a.js', '// One.\n/** @typedef {string} A */\n/** @typedef {string} B */\n/** @type {A} */\nconst a = 1;'],
  ['comments with code or an empty line between them', 'a.ts', '// One.\nconst a = 1; // Two.\n// Three.\n\n// Four.'],
  ['a comment under a directive', 'a.ts', '// @ts-expect-error -- One.\n// eslint-disable-next-line no-console\n// Two.\nf(1);'],
  ['a long directive', 'a.ts', `// eslint-disable-next-line no-console -- ${full}\nf(1);`],
  ['type references under each other', 'a.ts', '/// <reference types="node" />\n/// <reference types="react" />\nf();'],
  ['a licence notice', 'a.js', '/*!\n * Licence.\n * Notice.\n */\nf();'],
  ['text that only looks like a comment', 'a.tsx', `const a = \`\n// one\n// two\n\`;\nconst b = /\\/\\*/;\nconst c = <p>\n// one\n// two\n</p>;`],
  ['a CSS comment of one line, and markers in a CSS string', 'a.css', `/* ${full} */\na { content: "/*"; }\nb { content: "*/"; }`],
  ['a shell line under a YAML comment, and # in a YAML string', 'a.yml', `run: |\n  # One.\n  echo "# two"\na: "b \\" # ${full}"\n`],
  ['Windows line endings', 'a.ts', `// ${full}\r\nconst a = 1;\r\n\r\n// Two.\r\n`],
];

for (const [name, file, text] of allowed) {
  test(`allows ${name}`, () => assert.deepEqual(longComments(file, text), []));
}

/** @type {Array<[name: string, file: string, text: string, line: number]>} */
const refused = [
  ['a line of 121 characters', 'a.ts', `// ${full}x\nconst a = 1;`, 1],
  ['two line comments under each other', 'a.ts', 'const a = 1;\n// One.\n// Two.', 2],
  ['two line comments with Windows line endings', 'a.ts', 'const a = 1;\r\n// One.\r\n// Two.\r\n', 2],
  ['a block of two lines', 'a.ts', '/* One.\n   Two. */\nconst a = 1;', 1],
  ['two blocks under each other', 'a.ts', '/* One. */\n/* Two. */\nconst a = 1;', 1],
  ['a JSDoc under a line comment', 'a.ts', '// One.\n/** Two. */\nconst a = 1;', 1],
  ['a JSDoc of two lines', 'a.ts', '\n/**\n * One.\n * Two.\n */\nconst a = 1;', 2],
  ['a JSDoc tag of two lines', 'a.js', '/**\n * @param {string} a One.\n *   Two.\n */\nfunction f(a) {}', 1],
  ['a comment after code on its line', 'a.ts', `const a = 1; // ${full}x`, 1],
  ['a comment in JSX', 'a.tsx', 'const a = (\n  <p>\n    {/* One.\n        Two. */}\n  </p>\n);', 3],
  ['a directive with a text under it', 'a.ts', '/**\n * @jest-environment node\n *\n * One.\n */\nf();', 1],
  ['a text that starts with the name of a tool', 'a.ts', `// eslint ${full}\n\n// webpack ${full}\nf();`, 1],
  ['a comment at the end of a file', 'a.mjs', 'f();\n// One.\n// Two.\n', 2],
  ['a JSDoc at the end of a file', 'a.mjs', 'f();\n/**\n * One.\n * Two.\n */\n', 2],
  ['two lines above a type at the end of a file', 'a.mjs', 'f();\n// One.\n// Two.\n/** @typedef {string} A */\n', 2],
  ['two lines in CSS', 'a.css', 'a {\n  /* One.\n     Two. */\n}', 2],
  ['two CSS comments under each other', 'a.css', 'a {\n  /* One. */\n  /* Two. */\n}', 2],
  ['two lines in YAML', 'a.yml', 'a: 1\n# One.\n# Two.\nb: 2\n', 2],
  ['a long comment after a YAML value', 'a.yml', `a: 1 # ${full}x\n`, 1],
  ['two lines in HTML', 'a.html', '<p>a</p>\n<!-- One.\nTwo. -->\n', 2],
];

for (const [name, file, text, line] of refused) {
  test(`refuses ${name}`, () => assert.equal(longComments(file, text)[0]?.line, line));
}

test('the command names the long comments and fails', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'check-comments-'));
  t.after(() => rmSync(dir, { recursive: true }));
  const script = fileURLToPath(new URL('check-comments.mjs', import.meta.url));
  /** @param {string[]} args */
  const run = (...args) => spawnSync(process.execPath, [script, ...args], { cwd: dir, encoding: 'utf8' });

  writeFileSync(join(dir, 'é.ts'), '\uFEFF// One.\n// Two.\nf();\n');
  assert.match(run().stdout, /not a git checkout/);
  assert.equal(run('é.ts').status, 1);
  assert.match(run('é.ts').stderr, /^é\.ts:1 {2}One\.\n\n1 long comment\(s\)/);

  spawnSync('git', ['init', '-q'], { cwd: dir });
  assert.match(run().stderr, /^é\.ts:1 {2}One\./);
  writeFileSync(join(dir, 'é.ts'), '// One.\nf();\n');
  assert.deepEqual([run().status, run().stderr], [0, '']);
});
