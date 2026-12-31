import { spawnSync } from 'child_process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';

/** A stylesheet as the production build of an app writes it for the browsers it supports. */

const TAILWIND = path.join(path.dirname(require.resolve('@tailwindcss/cli/package.json')), 'dist/index.mjs');

function inFolder(css: string, build: (input: string, output: string, folder: string) => void): string {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'app-build-'));
  const [input, output] = ['in.css', 'out.css'].map(name => path.join(folder, name));
  try {
    fs.writeFileSync(input, css);
    build(input, output, folder);
    return fs.readFileSync(output, 'utf8');
  } finally {
    fs.rmSync(folder, { recursive: true, force: true });
  }
}

/** What `tailwindcss --minify` writes, in the build of this library too. */
export const tailwindBuild = (css: string): string => inFolder(css, (input, output, cwd) => {
  const { status, stderr } = spawnSync(process.execPath, [TAILWIND, '-i', input, '-o', output, '--minify'], { cwd, encoding: 'utf8' });
  if (status !== 0) throw new Error(stderr);
});

/** Runs the command `scripts/nextConsumerCss.ts` in this process. Its warnings are of parts it does not know and leaves. */
export const nextBuild = (css: string): string => inFolder(css, (input, output) => {
  const { argv } = process;
  const warnings = jest.spyOn(console, 'warn').mockImplementation();
  process.argv = [argv[0], 'nextConsumerCss.ts', input, output];
  try {
    jest.isolateModules(() => { jest.requireActual('../../../../scripts/nextConsumerCss'); });
  } finally {
    process.argv = argv;
    warnings.mockRestore();
  }
});

/** By the name of the build. Tailwind in Next.js runs the one after the other. */
export const APP_BUILDS: Record<string, (css: string) => string> = {
  'Tailwind CSS': tailwindBuild,
  'Next.js': nextBuild,
  'Tailwind CSS in Next.js': css => nextBuild(tailwindBuild(css)),
};
