// Fails on a comment longer than one line of 120 characters: node scripts/check-comments.mjs [file ...]

import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const MAX_LENGTH = 120;
const CHECKED = /\.([cm]?[jt]sx?|css|html|ya?ml)$/;

/** One line that a tool reads, such as `eslint-disable-next-line`. */
const DIRECTIVE =
  /^(@ts-|eslint-(dis|en)able|eslint-env |prettier-ignore|(istanbul|[cv]8) ignore|@jest-|@vite-|webpack[A-Z]\w+:|<reference ).*$/;

/** @typedef {{ start: number, end: number }} Range */

/**
 * @param {string} file
 * @param {string} text
 * @returns {Range[]}
 */
function commentsInCode(file, text) {
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
  /** @type {Map<number, Range>} */
  const found = new Map();
  /** @param {ts.Node} node */
  const visit = (node) => {
    if (ts.isJSDoc(node) || ts.isJsxText(node)) return;
    const children = node.getChildren(source);
    children.forEach(visit);
    const isEnd = node.kind === ts.SyntaxKind.EndOfFileToken;
    if (children.length > 0 && !isEnd) return;
    const onSameLine = ts.getTrailingCommentRanges(text, node.pos) ?? [];
    const onLinesBefore = ts.getLeadingCommentRanges(text, node.pos) ?? [];
    for (const { pos, end } of [...onSameLine, ...onLinesBefore]) found.set(pos, { start: pos, end });
  };
  visit(source);
  return [...found.values()].sort((a, b) => a.start - b.start);
}

/**
 * @param {string} file
 * @param {string} text
 * @returns {Range[]}
 */
function commentsIn(file, text) {
  /** @param {RegExp} pattern */
  const matches = (pattern) =>
    [...text.matchAll(pattern)].map((match) => ({ start: match.index, end: match.index + match[0].length }));
  if (/\.css$/.test(file)) {
    const stringsAndComments = /"(\\.|[^"\\\n])*"|'(\\.|[^'\\\n])*'|\/\*[^]*?\*\//g;
    return matches(stringsAndComments).filter(({ start }) => text[start] === '/');
  }
  if (/\.html$/.test(file)) return matches(/<!--[^]*?-->/g);
  if (/\.ya?ml$/.test(file)) {
    const stringsAndComments = /"(\\.|[^"\\\n])*"|'[^'\n]*'|(?<!\S)#.*/g;
    return matches(stringsAndComments).filter(({ start }) => text[start] === '#');
  }
  return commentsInCode(file, text);
}

/** @param {string} comment */
function withoutMarkers(comment) {
  if (/^(\/\/|#)/.test(comment)) return comment.replace(/^[ \t]*(\/\/+|#+) ?/gm, '').trim();
  return comment.replace(/^(\/\*+|<!--)|(\*+\/|-->)$/g, '').replace(/^[ \t]*\* ?/gm, '').trim();
}

/** @param {string} comment */
const isForTools = (comment) => {
  const words = withoutMarkers(comment);
  return DIRECTIVE.test(words) || (comment.startsWith('/**') && words.startsWith('@'));
};

/**
 * Comments under each other read as one.
 * @param {string} text
 * @param {Range[]} comments
 */
function grouped(text, comments) {
  /** @param {Range} comment */
  const isOwnLine = ({ start }) => /(^|\n)[ \t]*$/.test(text.slice(text.lastIndexOf('\n', start - 1) + 1, start));
  /** @type {Range[][]} */
  const groups = [];
  for (const comment of comments) {
    const above = groups.at(-1)?.at(-1);
    const joins =
      above &&
      /^\r?\n[ \t]*$/.test(text.slice(above.end, comment.start)) &&
      [above, comment].every((one) => isOwnLine(one) && !isForTools(text.slice(one.start, one.end)));
    if (joins) groups.at(-1)?.push(comment);
    else groups.push([comment]);
  }
  return groups;
}

/**
 * Leaves the type out of a JSDoc tag: only the words are for a reader.
 * @param {string} tag
 */
function withoutType(tag) {
  const opening = /^@\w+\s*\{/.exec(tag);
  if (!opening) return tag;
  let end = opening[0].length;
  for (let depth = 1; depth > 0 && end < tag.length; end++) {
    if (tag[end] === '{') depth++;
    if (tag[end] === '}') depth--;
  }
  return tag.slice(end).trim();
}

/** @param {string} comment */
function isLong(comment) {
  const words = withoutMarkers(comment);
  if (DIRECTIVE.test(words) || comment.startsWith('/*!')) return false;
  const parts = comment.startsWith('/**') ? words.split(/^(?=@\w)/m).map((part) => withoutType(part).trim()) : [words];
  return parts.some((part) => part.includes('\n') || part.length > MAX_LENGTH);
}

/**
 * @param {string} file Its extension says which language the text is in.
 * @param {string} text
 */
export function longComments(file, text) {
  return grouped(text, commentsIn(file, text))
    .map((group) => group.map(({ start, end }) => ({ start, comment: text.slice(start, end) })))
    .filter((group) => group.length > 1 || isLong(group[0].comment))
    .map(([{ start, comment }]) => ({
      line: text.slice(0, start).split('\n').length,
      words: withoutMarkers(comment).split('\n')[0].slice(0, 80),
    }));
}

function filesInRepository() {
  const { status, stdout } = spawnSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], {
    encoding: 'utf8',
    maxBuffer: 1e8,
  });
  if (status === 0) return stdout.split('\0');
  console.log('Comments not checked: this folder is not a git checkout, so name the files to check.');
  return [];
}

function main() {
  const files = process.argv.length > 2 ? process.argv.slice(2) : filesInRepository();
  const found = files
    .filter((file) => CHECKED.test(file) && existsSync(file))
    .flatMap((file) =>
      longComments(file, readFileSync(file, 'utf8').replace(/^\uFEFF/, '')).map(({ line, words }) => `${file}:${line}  ${words}`),
    );
  if (found.length === 0) return;
  console.error(found.join('\n'));
  console.error(`\n${found.length} long comment(s). Say why in one line of ${MAX_LENGTH} characters, or make the code say it.`);
  process.exitCode = 1;
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) main();
