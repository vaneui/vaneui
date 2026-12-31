/** @jest-environment node */
import { spawnSync } from 'child_process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import postcss from 'postcss';
import { compare, filedUnder, parseList } from './utils/selectorMeaning';

/** The step that lets the browser file rules by a class, run on every stylesheet the build writes. */

const ROOT = path.resolve(__dirname, '../../..');
const COMMAND = path.join(ROOT, 'scripts/indexSelectors.ts');
const { scripts } = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')) as { scripts: Record<string, string> };

const sheetsIn = (command: string): string[] => command.match(/\bdist\/[\w-]+\.css\b/g) ?? [];

describe('a package script that writes stylesheets', () => {
  it.each([
    ['build', ['dist/ui.css', 'dist/vars.css']],
    ['build:css:ui', ['dist/ui.css']],
    ['build:css:vars', ['dist/vars.css']],
  ])('%s runs the step on each sheet after Tailwind wrote it', (name, sheets) => {
    const commands = scripts[name].split('&&').map(command => command.trim());
    const written = commands.flatMap((command, at) => (/@tailwindcss\/cli\b/.test(command) ? sheetsIn(command).map(sheet => ({ sheet, at })) : []));
    expect(written.map(({ sheet }) => sheet).sort()).toEqual(sheets);
    const missed = written.filter(({ sheet, at }) =>
      !commands.some((command, later) => later > at && /^tsx scripts\/indexSelectors\.ts\s/.test(command) && sheetsIn(command).includes(sheet)));
    expect(missed.map(({ sheet }) => sheet)).toEqual([]);
  });
});

describe('the command', () => {
  let folder: string;
  beforeEach(() => { folder = fs.mkdtempSync(path.join(os.tmpdir(), 'index-selectors-')); });
  afterEach(() => fs.rmSync(folder, { recursive: true, force: true }));

  const run = (...files: string[]) => spawnSync(process.execPath, [require.resolve('tsx/cli'), COMMAND, ...files], { cwd: ROOT, encoding: 'utf8' });

  it('rewrites each stylesheet it is given in place', () => {
    const sheets = [':is(.a, .b){color:red}', '@layer base{:where(.c, .d)[data-size="md"]{color:red}}'];
    const files = sheets.map((css, i) => {
      const file = path.join(folder, `${i}.css`);
      fs.writeFileSync(file, css);
      return file;
    });
    const { status, stderr } = run(...files);
    expect({ status, stderr }).toEqual({ status: 0, stderr: '' });
    const listOf = (css: string) => {
      const lists: string[] = [];
      postcss.parse(css).walkRules(rule => { lists.push(rule.selector); });
      return parseList(lists.join());
    };
    files.forEach((file, i) => {
      const [before, after] = [sheets[i], fs.readFileSync(file, 'utf8')].map(listOf);
      expect(after.map(filedUnder)).toEqual(['class', 'class']);
      expect(compare(before, after).difference).toBeUndefined();
    });
    expect(fs.readdirSync(folder)).toEqual(files.map(file => path.basename(file)));
  });

  it('fails the build when a stylesheet is not there', () => {
    expect(fs.existsSync(COMMAND)).toBe(true);
    const missing = path.join(folder, 'missing.css');
    const { status, stderr } = run(missing);
    expect(status).not.toBe(0);
    expect(stderr).toContain('missing.css');
    expect(fs.existsSync(missing)).toBe(false);
  });
});
